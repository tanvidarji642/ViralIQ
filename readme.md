# YouTube Shorts Analyzer

A modern **ViralIq** built using **HTML, CSS, and Vanilla JavaScript**.
This tool fetches Shorts data directly from the **YouTube Data API v3**, analyzes video performance, classifies content patterns, and exports everything into an **Excel-ready CSV file**.

---

## ✨ Features

* Fetch latest YouTube Shorts from any channel
* Support for:

  * `@handle`
  * Channel URL
  * Channel ID
* Analyze up to **100 Shorts**
* Automatic Shorts filtering (`<= 60 sec`)
* Engagement rate calculation
* Virality classification
* Topic detection
* Emotion trigger analysis
* CTA (Call To Action) detection
* Hook extraction
* Export to CSV for Excel
* Responsive UI
* Dark mode support

---

# 📊 Analytics Included

Each Short includes:

| Metric          | Description                              |
| --------------- | ---------------------------------------- |
| Views           | Total video views                        |
| Likes           | Total likes                              |
| Comments        | Total comments                           |
| Engagement Rate | `(likes + comments) / views * 100`       |
| Hook            | First attention-grabbing line            |
| Content Type    | Talking / Meme / Podcast / Text          |
| Topic           | Coding, Finance, Jobs, Motivation, etc.  |
| Emotion Trigger | Fear, Motivation, Urgency, Informational |
| CTA Used        | Subscribe / Comment / None               |
| Virality Tag    | Viral / Average / Flop                   |

---

# 🛠️ Tech Stack

* HTML5
* CSS3
* Vanilla JavaScript
* YouTube Data API v3

---

# 📦 Project Structure

```bash
youtube-shorts-analyzer/
│
├── viraliq.html
├── viraliq.css
├── viraliq.js
├── README.md
```

---

# 🚀 Getting Started

## 1. Clone the Project

```bash
git clone https://github.com/tanvidarji642/ViralIQ.git
```

---

## 2. Open the Project

Simply open:

```bash
viraliq.html
```

in your browser.

No installation required.

---

# 🔑 Get YouTube API Key

1. Open:
   [Google Cloud Console](https://console.cloud.google.com/?utm_source=chatgpt.com)

2. Create a new project

3. Enable:

```text
YouTube Data API v3
```

4. Go to:

```text
APIs & Services → Credentials
```

5. Create API Key

6. Paste the key inside the app

---

# 📥 How To Use

1. Enter your YouTube API Key
2. Paste:

   * Channel URL
   * OR @handle
   * OR Channel ID
3. Select number of Shorts
4. Click:

```text
Fetch & Analyze Shorts
```

5. Export CSV if needed

---

# 🧠 Content Classification Logic

## Content Type Detection

The app detects:

* Podcast
* Meme
* Talking Head
* Text-based Shorts

using keyword matching.

---

## Topic Detection

Supported topics:

* Coding
* Finance
* Motivation
* Tech
* Jobs/Career
* News
* Education
* Creator Economy

---

## Emotion Detection

Detects emotional triggers such as:

* Fear
* Motivation
* Urgency
* Informational

---

# 📈 Virality System

| Views     | Tag     |
| --------- | ------- |
| 500K+     | Viral   |
| 50K+      | Average |
| Below 50K | Flop    |

---

# 📤 CSV Export

The exported CSV contains:

```text
Title
URL
Views
Likes
Comments
Engagement %
Hook
Content Type
Topic
Emotion
CTA
Virality
```

Compatible with:

* Microsoft Excel
* Google Sheets
* Airtable
* Notion

---

# 🎨 UI Features

* Clean YouTube-inspired design
* Sticky table headers
* Responsive layout
* Dark mode support
* Real-time filtering
* Sorting support

---

# ⚠️ API Quota Notes

YouTube Data API free quota:

```text
10,000 units/day
```

Heavy usage may consume quota faster.

---

# 🔒 Privacy

* No backend used
* API key stays in browser
* No data stored anywhere

---

# 🐛 Limitations

* Shorts are identified using duration (`<= 60 sec`)
* Keyword-based classification may not always be accurate
* Some videos may hide likes/comments

---

# 💡 Future Improvements

* Thumbnail previews
* AI-powered hook analysis
* Sentiment analysis
* Trend prediction
* Graph visualizations
* Multi-channel comparison
* Save reports locally

---

# 📸 Screenshot

Add your screenshot here:

```bash
/assets/screenshot.png
```

---

# 🤝 Contributing

Pull requests are welcome.

For major changes:

1. Fork the repository
2. Create feature branch
3. Commit changes
4. Open PR

---

# 📄 License

MIT License

---

# 👨‍💻 Author

Built with ❤️ using JavaScript and YouTube API.
