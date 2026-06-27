import os
import urllib.request
import xml.etree.ElementTree as ET
from flask import Flask, render_template, jsonify, request
from bs4 import BeautifulSoup
import re

app = Flask(__name__)

FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"

# In-memory cache
cache = {
    "data": None,
    "last_fetched": None
}

def clean_html_for_text(html_content):
    """Converts HTML content to clean plain text for Tweet drafts."""
    soup = BeautifulSoup(html_content, 'html.parser')
    
    # Clean up standard list tags to make bullet points
    for ul in soup.find_all('ul'):
        for li in ul.find_all('li'):
            li.insert_before('\n• ')
            li.unwrap()
        ul.unwrap()
        
    for p in soup.find_all('p'):
        p.insert_before('\n')
        p.unwrap()

    # Replace links with text + href if it's external, or just text
    for a in soup.find_all('a'):
        href = a.get('href', '')
        if href.startswith('/'):
            href = 'https://docs.cloud.google.com' + href
        a.replace_with(f"{a.get_text()} ({href})" if href else a.get_text())
    
    # Replace code blocks with backticks
    for code in soup.find_all('code'):
        code.replace_with(f"`{code.get_text()}`")
        
    text = soup.get_text()
    # Normalize multiple line breaks and whitespaces
    text = re.sub(r'\n+', '\n', text)
    text = re.sub(r' +', ' ', text)
    return text.strip()

def parse_feed():
    try:
        req = urllib.request.Request(
            FEED_URL, 
            headers={'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/115.0.0.0 Safari/537.36'}
        )
        with urllib.request.urlopen(req, timeout=15) as response:
            xml_data = response.read()
            
        root = ET.fromstring(xml_data)
        ns = {'atom': 'http://www.w3.org/2005/Atom'}
        
        entries = []
        for entry in root.findall('atom:entry', ns):
            title = entry.find('atom:title', ns)
            title_text = title.text.strip() if title is not None else "Unknown Date"
            
            updated = entry.find('atom:updated', ns)
            updated_text = updated.text.strip() if updated is not None else ""
            
            link_elem = entry.find("atom:link[@rel='alternate']", ns)
            link_href = link_elem.get('href', '') if link_elem is not None else ''
            
            content_elem = entry.find('atom:content', ns)
            content_html = content_elem.text if content_elem is not None else ""
            
            # Parse sections inside the content html
            soup = BeautifulSoup(content_html, 'html.parser')
            
            current_type = None
            current_paragraphs = []
            items = []
            
            def add_item(item_type, html_content):
                clean_text = clean_html_for_text(html_content)
                items.append({
                    'type': item_type,
                    'content_html': html_content,
                    'plain_text': clean_text
                })
            
            for element in soup.children:
                if element.name == 'h3':
                    if current_type or current_paragraphs:
                        type_name = current_type if current_type else 'Update'
                        add_item(type_name, ''.join(current_paragraphs).strip())
                        current_paragraphs = []
                    current_type = element.text.strip()
                elif element.name is not None:
                    # Clean up relative links
                    for a in element.find_all('a'):
                        if a.get('href', '').startswith('/'):
                            a['href'] = 'https://docs.cloud.google.com' + a['href']
                    current_paragraphs.append(str(element))
                    
            if current_type or current_paragraphs:
                type_name = current_type if current_type else 'Update'
                add_item(type_name, ''.join(current_paragraphs).strip())
                
            entries.append({
                'date': title_text,
                'updated': updated_text,
                'link': link_href,
                'items': items
            })
            
        return entries, None
    except Exception as e:
        return None, str(e)

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/releases')
def get_releases():
    force_refresh = request.args.get('refresh', 'false').lower() == 'true'
    
    if force_refresh or cache['data'] is None:
        data, error = parse_feed()
        if error:
            if cache['data'] is not None:
                return jsonify({
                    'releases': cache['data'],
                    'warning': f'Failed to refresh: {error}. Displaying cached version.',
                    'cached': True
                })
            return jsonify({'error': error}), 500
        cache['data'] = data
        
    return jsonify({
        'releases': cache['data'],
        'cached': cache['data'] is not None and not force_refresh
    })

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)
