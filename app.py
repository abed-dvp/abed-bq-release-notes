import re
import requests
import feedparser
from flask import Flask, jsonify, render_template

app = Flask(__name__)

FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"

def parse_release_notes():
    try:
        # Fetch the feed XML using requests to have better control over headers and timeouts
        headers = {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
        }
        response = requests.get(FEED_URL, headers=headers, timeout=15)
        response.raise_for_status()
        
        # Parse with feedparser
        feed = feedparser.parse(response.content)
        
        updates = []
        
        for entry in feed.entries:
            date_str = entry.get("title", "Unknown Date")
            link = entry.get("link", "https://cloud.google.com/bigquery/docs/release-notes")
            entry_id = entry.get("id", "")
            
            # Content is typically in entry.content[0].value or entry.summary
            content_html = ""
            content_list = entry.get("content", [])
            if content_list:
                content_html = content_list[0].get("value", "")
            else:
                content_html = entry.get("summary", "")
                
            # If empty content, skip
            if not content_html:
                continue
                
            # Split the content by <h3> tags
            # The pattern (?i)<h3[^>]*>(.*?)</h3> splits by <h3> and captures the text inside (e.g. Feature, Issue, Deprecation)
            parts = re.split(r'(?i)<h3[^>]*>(.*?)</h3>', content_html)
            
            if len(parts) < 3:
                # If there are no <h3> tags, treat the whole content as a single update
                updates.append({
                    "id": entry_id,
                    "date": date_str,
                    "link": link,
                    "type": "General",
                    "content": content_html.strip()
                })
            else:
                # parts[0] is the text before the first <h3> (usually empty or whitespace)
                # parts[1] is the first header (type)
                # parts[2] is the content under the first header
                for i in range(1, len(parts), 2):
                    update_type = parts[i].strip()
                    update_content = parts[i+1].strip() if i+1 < len(parts) else ""
                    
                    # Create a unique ID for this specific update item
                    sub_id = f"{entry_id}#{update_type}#{i}"
                    
                    updates.append({
                        "id": sub_id,
                        "date": date_str,
                        "link": link,
                        "type": update_type,
                        "content": update_content
                    })
                    
        return {
            "success": True,
            "title": feed.feed.get("title", "BigQuery Release Notes"),
            "subtitle": feed.feed.get("subtitle", "Latest updates from Google BigQuery"),
            "updates": updates
        }
    except Exception as e:
        return {
            "success": False,
            "error": str(e),
            "updates": []
        }

@app.route("/")
def index():
    return render_template("index.html")

@app.route("/api/notes")
def get_notes():
    result = parse_release_notes()
    if result["success"]:
        return jsonify(result)
    else:
        return jsonify(result), 500

if __name__ == "__main__":
    app.run(debug=True, port=5000)
