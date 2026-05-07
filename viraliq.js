let allData = [];
let sortCol = "date";
let sortAsc = false;

function showError(msg) {
  const el = document.getElementById("errorBox");
  el.textContent = msg;
  el.style.display = "block";
}
function hideError() {
  document.getElementById("errorBox").style.display = "none";
}
function setProgress(pct, txt) {
  document.getElementById("progressBar").style.width = pct + "%";
  document.getElementById("progressText").textContent = txt;
}

async function startFetch() {
  hideError();
  const apiKey = document.getElementById("apiKey").value.trim();
  const channelInput = document.getElementById("channelUrl").value.trim();
  const maxResults = parseInt(document.getElementById("maxResults").value);

  if (!apiKey) {
    showError("Please enter your YouTube Data API v3 key.");
    return;
  }
  if (!channelInput) {
    showError("Please enter a channel URL or handle.");
    return;
  }

  document.getElementById("fetchBtn").disabled = true;
  document.getElementById("progressWrap").style.display = "block";
  document.getElementById("statusBox").innerHTML =
    '<div class="loader"></div><div>Fetching data...</div>';
  document.getElementById("statsRow").style.display = "none";
  document.getElementById("tableSection").style.display = "none";
  document.getElementById("exportBtn").style.display = "none";
  setProgress(5, "Resolving channel ID...");

  try {
    const channelId = await resolveChannelId(apiKey, channelInput);
    if (!channelId)
      throw new Error(
        "Could not find channel. Check the URL or handle and try again.",
      );

    setProgress(15, "Found channel. Fetching uploads playlist...");
    const uploadsPlaylistId = await getUploadsPlaylist(apiKey, channelId);
    if (!uploadsPlaylistId)
      throw new Error("Could not retrieve uploads playlist.");

    setProgress(25, "Fetching video list...");
    const videoIds = await fetchVideoIds(
      apiKey,
      uploadsPlaylistId,
      maxResults * 3,
    );

    setProgress(45, `Got ${videoIds.length} videos. Filtering Shorts...`);
    const videoDetails = await fetchVideoDetails(apiKey, videoIds);

    setProgress(65, "Filtering and classifying Shorts...");
    const shorts = videoDetails
      .filter((v) => v.duration <= 60 && v.duration > 0)
      .slice(0, maxResults);

    if (shorts.length === 0)
      throw new Error(
        "No Shorts found on this channel (videos <= 60 seconds).",
      );

    setProgress(80, "Analyzing content patterns...");
    allData = shorts.map((v, i) => enrichData(v, i));

    setProgress(95, "Building table...");
    renderStats();
    renderTable(allData);
    sortTable(
      document.getElementById("sortBy").value === "date"
        ? "date"
        : document.getElementById("sortBy").value === "views"
          ? "views"
          : document.getElementById("sortBy").value === "engagement"
            ? "engagement"
            : "virality",
    );

    document.getElementById("statsRow").style.display = "grid";
    document.getElementById("tableSection").style.display = "block";
    document.getElementById("exportBtn").style.display = "inline-block";
    document.getElementById("statusBox").style.display = "none";
    setProgress(100, "Done!");
    setTimeout(() => {
      document.getElementById("progressWrap").style.display = "none";
    }, 1500);
  } catch (e) {
    showError("Error: " + e.message);
    document.getElementById("statusBox").innerHTML =
      '<div style="font-size:28px;">⚠️</div><div>' + e.message + "</div>";
  }
  document.getElementById("fetchBtn").disabled = false;
}

async function resolveChannelId(apiKey, input) {
  let handle = "";
  if (input.startsWith("UC") && input.length > 20) return input;
  const handleMatch = input.match(/@([\w.-]+)/);
  if (handleMatch) handle = "@" + handleMatch[1];
  const customMatch = input.match(/\/(c|channel|user)\/([\w.-]+)/);
  if (customMatch) {
    if (customMatch[1] === "channel") return customMatch[2];
    handle = customMatch[2];
  }
  if (!handle && !input.includes("/"))
    handle = input.startsWith("@") ? input : "@" + input;

  if (handle) {
    const r = await apiGet(apiKey, "channels", {
      forHandle: handle.replace("@", ""),
      part: "id",
    });
    if (r.items && r.items.length) return r.items[0].id;
    const r2 = await apiGet(apiKey, "search", {
      q: handle,
      type: "channel",
      part: "snippet",
      maxResults: 1,
    });
    if (r2.items && r2.items.length) return r2.items[0].snippet.channelId;
  }
  return null;
}

async function getUploadsPlaylist(apiKey, channelId) {
  const r = await apiGet(apiKey, "channels", {
    id: channelId,
    part: "contentDetails",
  });
  return r.items?.[0]?.contentDetails?.relatedPlaylists?.uploads || null;
}

async function fetchVideoIds(apiKey, playlistId, maxCount) {
  let ids = [],
    pageToken = "",
    fetched = 0;
  while (fetched < maxCount) {
    const params = { playlistId, part: "contentDetails", maxResults: 50 };
    if (pageToken) params.pageToken = pageToken;
    const r = await apiGet(apiKey, "playlistItems", params);
    if (!r.items) break;
    r.items.forEach((item) => ids.push(item.contentDetails.videoId));
    fetched += r.items.length;
    pageToken = r.nextPageToken || "";
    if (!pageToken) break;
  }
  return ids;
}

async function fetchVideoDetails(apiKey, ids) {
  const results = [];
  for (let i = 0; i < ids.length; i += 50) {
    const chunk = ids.slice(i, i + 50).join(",");
    const r = await apiGet(apiKey, "videos", {
      id: chunk,
      part: "snippet,statistics,contentDetails",
    });
    if (r.items) {
      r.items.forEach((item) => {
        const dur = parseISO8601(item.contentDetails?.duration || "PT0S");
        const pub = item.snippet?.publishedAt || "";
        results.push({
          id: item.id,
          title: item.snippet?.title || "",
          description: item.snippet?.description || "",
          publishedAt: pub,
          duration: dur,
          views: parseInt(item.statistics?.viewCount || 0),
          likes: parseInt(item.statistics?.likeCount || 0),
          comments: parseInt(item.statistics?.commentCount || 0),
        });
      });
    }
  }
  return results;
}

function parseISO8601(dur) {
  const m = dur.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!m) return 0;
  return (
    parseInt(m[1] || 0) * 3600 + parseInt(m[2] || 0) * 60 + parseInt(m[3] || 0)
  );
}

async function apiGet(apiKey, endpoint, params) {
  const base = "https://www.googleapis.com/youtube/v3/" + endpoint;
  const p = new URLSearchParams({ ...params, key: apiKey });
  const r = await fetch(base + "?" + p.toString());
  const data = await r.json();
  if (data.error) throw new Error(data.error.message || "API Error");
  return data;
}

function enrichData(v, idx) {
  const eng = v.views > 0 ? ((v.likes + v.comments) / v.views) * 100 : 0;
  const pub = new Date(v.publishedAt);
  const dateStr = pub.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "2-digit",
  });
  const timeStr = pub.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });

  const title = v.title.toLowerCase();
  const desc = (v.description || "").toLowerCase().substring(0, 300);

  const contentType = detectContentType(title, desc);
  const topic = detectTopic(title, desc);
  const emotion = detectEmotion(title, desc);
  const cta = detectCTA(title, desc);
  const virality =
    v.views >= 500000 ? "Viral" : v.views >= 50000 ? "Average" : "Flop";
  const hook = extractHook(v.description, v.title);

  return {
    num: idx + 1,
    title: v.title,
    url: "https://youtu.be/" + v.id,
    date: dateStr,
    time: timeStr,
    duration: v.duration,
    views: v.views,
    likes: v.likes,
    comments: v.comments,
    engagement: eng,
    hook: hook,
    contentType: contentType,
    topic: topic,
    emotion: emotion,
    cta: cta,
    virality: virality,
    _raw_date: pub.getTime(),
    _raw_views: v.views,
    _raw_eng: eng,
  };
}

function detectContentType(title, desc) {
  if (/podcast|interview|conversation|talk|chat/.test(title + desc))
    return "Podcast";
  if (/meme|funny|lol|comedy|joke|bhai|yaar|toh|wtf/.test(title + desc))
    return "Meme";
  if (/text|facts|did you know|tip|trick|hack|steps|list/.test(title))
    return "Text";
  return "Talking";
}

function detectTopic(title, desc) {
  const t = title + " " + desc;
  if (
    /job|hiring|salary|career|placement|interview|resume|fresher|naukri/.test(t)
  )
    return "Jobs/Career";
  if (
    /coding|programming|python|java|react|dsa|leetcode|algorithm|code/.test(t)
  )
    return "Coding";
  if (/motivation|success|mindset|hustle|grind|inspire/.test(t))
    return "Motivation";
  if (/money|income|earn|paise|kamao|revenue|profit|finance/.test(t))
    return "Finance";
  if (/tech|ai|startup|product|app|software|gadget/.test(t)) return "Tech";
  if (/news|update|latest|breaking|2025|trend/.test(t)) return "News/Trends";
  if (/youtube|social media|content|vlog|channel/.test(t))
    return "YouTube/Creator";
  if (/study|exam|college|university|education|student/.test(t))
    return "Education";
  return "General";
}

function detectEmotion(title, desc) {
  const t = title + " " + desc;
  if (/fear|warning|danger|mistake|avoid|wrong|don't|never|risk|loss/.test(t))
    return "Fear";
  if (/now|hurry|limited|last chance|deadline|fast|quick|today only/.test(t))
    return "Urgency";
  if (/motivat|inspire|dream|achieve|success|believe|you can|power/.test(t))
    return "Motivation";
  return "Informational";
}

function detectCTA(title, desc) {
  if (/subscribe|press bell|hit bell|join/.test(title + desc))
    return "Subscribe";
  if (/comment|tell me|let me know|share|thoughts/.test(title + desc))
    return "Comment";
  return "None";
}

function extractHook(desc, title) {
  if (!desc) return title.substring(0, 60) + "...";
  const lines = desc
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.length > 10);
  if (lines.length > 0)
    return lines[0].substring(0, 80) + (lines[0].length > 80 ? "..." : "");
  return title.substring(0, 60) + "...";
}

function fmtNum(n) {
  if (n >= 1000000) return (n / 1000000).toFixed(1) + "M";
  if (n >= 1000) return (n / 1000).toFixed(1) + "K";
  return n.toString();
}

function renderStats() {
  const data = allData;
  const avgViews = Math.round(
    data.reduce((s, v) => s + v.views, 0) / data.length,
  );
  const avgEng = (
    data.reduce((s, v) => s + v.engagement, 0) / data.length
  ).toFixed(2);
  const viral = data.filter((v) => v.virality === "Viral").length;

  const catCount = {};
  data.forEach((v) => (catCount[v.topic] = (catCount[v.topic] || 0) + 1));
  const topCat =
    Object.entries(catCount).sort((a, b) => b[1] - a[1])[0]?.[0] || "—";
  const emoCount = {};
  data.forEach((v) => (emoCount[v.emotion] = (emoCount[v.emotion] || 0) + 1));
  const topEmo =
    Object.entries(emoCount).sort((a, b) => b[1] - a[1])[0]?.[0] || "—";

  document.getElementById("s-total").textContent = data.length;
  document.getElementById("s-avgviews").textContent = fmtNum(avgViews);
  document.getElementById("s-avgeng").textContent = avgEng + "%";
  document.getElementById("s-viral").textContent = viral;
  document.getElementById("s-topcat").textContent = topCat;
  document.getElementById("s-topemo").textContent = topEmo;
}

function renderTable(data) {
  const tbody = document.getElementById("tableBody");
  tbody.innerHTML = "";
  data.forEach((v, i) => {
    const vTag =
      v.virality === "Viral"
        ? "badge-viral"
        : v.virality === "Average"
          ? "badge-average"
          : "badge-flop";
    const emoTag =
      v.emotion === "Fear"
        ? "badge-neutral"
        : v.emotion === "Urgency"
          ? "badge-average"
          : v.emotion === "Motivation"
            ? "badge-viral"
            : "badge-info";
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td class="num-cell" style="color:var(--text3)">${i + 1}</td>
      <td class="title-cell"><a href="${v.url}" target="_blank">${escHtml(v.title.substring(0, 60))}${v.title.length > 60 ? "…" : ""}</a></td>
      <td class="num-cell">${v.date}</td>
      <td class="num-cell" style="color:var(--text3)">${v.time}</td>
      <td class="num-cell">${v.duration}s</td>
      <td class="num-cell">${fmtNum(v.views)}</td>
      <td class="num-cell">${fmtNum(v.likes)}</td>
      <td class="num-cell">${fmtNum(v.comments)}</td>
      <td class="num-cell">${v.engagement.toFixed(2)}%</td>
      <td class="hook-text">${escHtml(v.hook)}</td>
      <td><span class="badge badge-info">${v.contentType}</span></td>
      <td style="font-size:11px; color:var(--text2)">${v.topic}</td>
      <td><span class="badge ${emoTag}">${v.emotion}</span></td>
      <td style="font-size:11px; color:var(--text2)">${v.cta}</td>
      <td><span class="badge ${vTag}">${v.virality}</span></td>
    `;
    tbody.appendChild(tr);
  });
  document.getElementById("rowCount").textContent =
    `Showing ${data.length} Shorts`;
}

function applyFilters() {
  const viral = document.getElementById("filterViral").value;
  const type = document.getElementById("filterType").value;
  const emo = document.getElementById("filterEmo").value;
  const search = document.getElementById("searchBox").value.toLowerCase();
  let filtered = allData.filter((v) => {
    if (viral && v.virality !== viral) return false;
    if (type && v.contentType !== type) return false;
    if (emo && v.emotion !== emo) return false;
    if (search && !v.title.toLowerCase().includes(search)) return false;
    return true;
  });
  renderTable(filtered);
}

function sortTable(col) {
  if (sortCol === col) sortAsc = !sortAsc;
  else {
    sortCol = col;
    sortAsc = col === "title";
  }
  document
    .querySelectorAll("th")
    .forEach((th) => th.classList.remove("sorted"));

  const keyMap = {
    title: "title",
    date: "_raw_date",
    duration: "duration",
    views: "_raw_views",
    likes: "likes",
    comments: "comments",
    engagement: "_raw_eng",
    virality: "virality",
  };
  const key = keyMap[col] || col;
  allData.sort((a, b) => {
    let av = a[key],
      bv = b[key];
    if (col === "virality") {
      const o = { Viral: 2, Average: 1, Flop: 0 };
      av = o[av] || 0;
      bv = o[bv] || 0;
    }
    if (typeof av === "string")
      return sortAsc ? av.localeCompare(bv) : bv.localeCompare(av);
    return sortAsc ? av - bv : bv - av;
  });
  applyFilters();
}

function exportCSV() {
  const headers = [
    "#",
    "Title",
    "URL",
    "Upload Date",
    "Upload Time",
    "Duration(s)",
    "Views",
    "Likes",
    "Comments",
    "Engagement%",
    "Hook",
    "Content Type",
    "Topic Category",
    "Emotion Trigger",
    "CTA Used",
    "Virality Tag",
  ];
  const rows = allData.map((v) => [
    v.num,
    csvEsc(v.title),
    v.url,
    v.date,
    v.time,
    v.duration,
    v.views,
    v.likes,
    v.comments,
    v.engagement.toFixed(2),
    csvEsc(v.hook),
    v.contentType,
    v.topic,
    v.emotion,
    v.cta,
    v.virality,
  ]);
  const csv = [headers, ...rows]
    .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(","))
    .join("\n");
  const blob = new Blob(["\uFEFF" + csv], {
    type: "text/csv;charset=utf-8",
  });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "youtube_shorts_analysis.csv";
  a.click();
}

function csvEsc(s) {
  return String(s || "").replace(/"/g, '""');
}
function escHtml(s) {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function clearAll() {
  allData = [];
  document.getElementById("tableSection").style.display = "none";
  document.getElementById("statsRow").style.display = "none";
  document.getElementById("exportBtn").style.display = "none";
  document.getElementById("errorBox").style.display = "none";
  document.getElementById("progressWrap").style.display = "none";
  document.getElementById("statusBox").style.display = "block";
  document.getElementById("statusBox").innerHTML =
    '<div class="icon">🎬</div><div style="font-size:14px; font-weight:500; margin-bottom:4px;">Enter your API Key and Channel URL</div><div style="font-size:12px;">Fetch up to 100 Shorts with full analytics</div>';
  document.getElementById("channelUrl").value = "";
}
