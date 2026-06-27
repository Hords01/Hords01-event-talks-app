# BigQuery Release Notes Hub 🚀

A premium, responsive web application built with **Python Flask** and **Vanilla HTML, JavaScript, and CSS** that aggregates, styles, and categorizes BigQuery Release Notes in real time. It enables you to instantly parse details and share them directly on X (formerly Twitter) using customized draft templates.

---

## 🌟 Key Features

- **Real-Time Parser**: Fetches live XML Atom feed from `https://docs.cloud.google.com/feeds/bigquery-release-notes.xml` and parsed using Beautiful Soup to categorize updates by type (Features, Changes, Deprecations, etc.).
- **Dynamic Stats Dashboard**: Highlights the volume of recent features, changes, deprecations, and logs the last update date.
- **Client-Side Live Filtering & Search**: Instantly find updates by searching keywords (e.g. `vector_search`, `odbc`) or clicking category tags.
- **X / Twitter Share Integration**: Click the Twitter icon on any update card to launch a custom modal composer. Pre-fills standard hashtags (`#BigQuery #GoogleCloud`) with template selections (Casual Announcement, Quick Info, Tech Hype) and direct sharing via Twitter Web Intents.
- **Character Count Validator**: Monitors X's 280-character post limit dynamically inside the custom composer text-editor.
- **Fluid Micro-Animations & Responsive Design**: Custom keyframe animations, scale transitions, hover border glows, skeleton loaders, and mobile-friendly layouts.

---

## 🛠️ Tech Stack

- **Backend**: Python 3, Flask
- **XML Parsing**: `xml.etree.ElementTree`, `BeautifulSoup` (BS4)
- **Frontend**: Plain Vanilla HTML5, Vanilla CSS3 (with custom space-theme dark styles), Vanilla ES6 JavaScript (No bloated framework dependencies)
- **Icons**: FontAwesome 6

---

## 🚀 Setup & Installation

### 1. Prerequisites
Ensure you have Python 3 and `pip` installed:
```bash
python3 --version
```

### 2. Install Dependencies
Install Flask and BeautifulSoup:
```bash
pip install -r requirements.txt
```

### 3. Run the Server
Launch the Flask development server:
```bash
python3 app.py
```
By default, the application will run at **`http://localhost:5000`**.

---

## 📂 Project Structure

```
bq-releases-notes/
├── app.py                  # Flask application entry point & feed parser
├── requirements.txt        # Backend dependencies
├── README.md               # Documentation
├── templates/
│   └── index.html          # Main HTML5 viewport skeleton & Modal layout
└── static/
    ├── css/
    │   └── style.css       # Design System tokens, animations & responsive UI
    └── js/
        └── main.js         # AJAX loaders, stats engine, live filters & Share Intent Orchestration
```
