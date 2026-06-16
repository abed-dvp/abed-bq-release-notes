# BigQuery Release Notes Hub

A modern, glassmorphic dark-themed web dashboard to fetch, view, filter, and share Google BigQuery release notes and updates.

This project consists of a Python Flask backend that scrapes and parses Google Cloud's official BigQuery release notes RSS feed, exposing a clean JSON API, paired with a responsive, premium frontend dashboard built with Vanilla CSS and JS.

---

## 🌟 Key Features

*   **Real-time RSS Feed Parsing**: Fetches the official Google Cloud BigQuery RSS feed (`https://docs.cloud.google.com/feeds/bigquery-release-notes.xml`) and parses individual updates.
*   **Granular Update Classification**: Splits feed updates using regex parsing to separate multiple changes within a single feed entry into individual cards, categorizing them by type: `Feature`, `Issue`, `Deprecation`, or `Other`.
*   **Instant Search & Filters**: Allows immediate client-side filtering by update categories or full-text search across titles, content (HTML stripped), and dates.
*   **Tweet Composer Modal**: Includes an integrated, glassmorphic sharing overlay that prepares a ready-to-post tweet for X (formerly Twitter). It automatically truncates the update text to fit Twitter's 280-character limit, adds tags (`#BigQuery #GoogleCloud`), appends the original Google Cloud documentation link, and features a live character counter with warning indicators.
*   **Rich Design System**: Modern dark-mode aesthetics using Outfit typography, smooth animations, glassmorphic cards, background glow orbs, and custom toast notification elements.

---

## 📁 Project Structure

*   [app.py](file:///C:/Users/GOLD/agy-cli-projects/bq-release-notes/app.py): The Flask application containing feed fetching, parsing logic, and route handlers.
*   [templates/index.html](file:///C:/Users/GOLD/agy-cli-projects/bq-release-notes/templates/index.html): HTML structure for the responsive dashboard and the tweet composer modal.
*   [static/js/app.js](file:///C:/Users/GOLD/agy-cli-projects/bq-release-notes/static/js/app.js): Client-side application logic including state management, filtering, rendering, character limit enforcement, and UI toast handlers.
*   [static/css/style.css](file:///C:/Users/GOLD/agy-cli-projects/bq-release-notes/static/css/style.css): Vanilla CSS defining layout, variables, responsive breakpoints, glassmorphism, background glow effects, and custom scrollbar animations.
*   [requirements.txt](file:///C:/Users/GOLD/agy-cli-projects/bq-release-notes/requirements.txt): List of Python dependency packages required to run the server.
*   [.gitignore](file:///C:/Users/GOLD/agy-cli-projects/bq-release-notes/.gitignore): Specifies build, environment, and editor patterns to ignore in Git.

---

## 🛠️ Technology Stack

*   **Backend**: Python, Flask, Feedparser, Requests
*   **Frontend**: HTML5, Vanilla CSS3 (Custom Grid, Flexbox, Variable-driven themes), Vanilla JavaScript (ES6)
*   **Typography & Assets**: Outfit (Google Fonts), Custom SVG icons

---

## ⚙️ Setup & Installation

### Prerequisites

*   Python 3.8 or higher installed on your machine.

### Installation Steps

1.  **Clone or Navigate to the Workspace**
    Ensure you are in the project root directory:
    ```bash
    cd C:\Users\GOLD\agy-cli-projects\bq-release-notes
    ```

2.  **Create and Activate Virtual Environment**
    ```bash
    # Create the virtual environment
    python -m venv .venv

    # Activate the virtual environment
    # On Windows (PowerShell):
    .\.venv\Scripts\Activate.ps1
    # On Windows (CMD):
    .\.venv\Scripts\activate.bat
    # On Linux/macOS:
    source .venv/bin/activate
    ```

3.  **Install Dependencies**
    ```bash
    pip install -r requirements.txt
    ```

4.  **Run the Flask Application**
    ```bash
    python app.py
    ```
    The application will start locally on `http://127.0.0.1:5000/`.

---

## 🔌 API Endpoints

The Flask server hosts the following API routing schema:

### 1. Web UI Route
*   **Path**: `/`
*   **Method**: `GET`
*   **Function**: [index](file:///C:/Users/GOLD/agy-cli-projects/bq-release-notes/app.py#L86)
*   **Description**: Renders the core HTML dashboard page.

### 2. Release Notes API
*   **Path**: `/api/notes`
*   **Method**: `GET`
*   **Function**: [get_notes](file:///C:/Users/GOLD/agy-cli-projects/bq-release-notes/app.py#L90) (calling helper [parse_release_notes](file:///C:/Users/GOLD/agy-cli-projects/bq-release-notes/app.py#L10))
*   **Response Format**: JSON
*   **Example Response**:
    ```json
    {
      "success": true,
      "title": "BigQuery Release Notes",
      "subtitle": "Latest updates from Google BigQuery",
      "updates": [
        {
          "id": "https://cloud.google.com/bigquery/docs/release-notes#Feature#1",
          "date": "June 15, 2026",
          "link": "https://cloud.google.com/bigquery/docs/release-notes",
          "type": "Feature",
          "content": "<p>BigQuery now supports new advanced ML capabilities...</p>"
        }
      ]
    }
    ```

---

## 🎨 Frontend Architecture

The user interface has been built from scratch to deliver a premium feel, avoiding default browser elements and placeholders:

*   **State Management**: `app.js` holds a reactive state configuration `appState` for keeping track of active filter criteria, query search strings, and selected items.
*   **HTML Strip Search**: In `applyFiltersAndRender()`, HTML tags in the raw feed content are stripped on-the-fly via a memory DOM node before indexing, ensuring search matches only visible textual contents.
*   **Responsive Layout**: Uses CSS Grid for the card updates layout, scaling gracefully from mobile screens (1 column) up to high-DPI monitors.
*   **Toast Alert System**: A custom inline alert toaster `showToast()` handles successful updates, API call failures, and share actions without using invasive default browser alerts.
