#!/usr/bin/env python3
"""Generate a JSON index of every public HTML page in Pages/ for GitHub Pages."""
import json
import re
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PAGES = ROOT / "Pages"
OUTPUT = PAGES / "index.json"
SKIP = {"index.html"}

class Metadata(HTMLParser):
    def __init__(self):
        super().__init__()
        self.title = ""
        self.description = ""
        self.in_title = False
    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "title":
            self.in_title = True
        elif tag == "meta" and attrs.get("name", "").lower() == "description":
            self.description = attrs.get("content", "").strip()
    def handle_endtag(self, tag):
        if tag == "title":
            self.in_title = False
    def handle_data(self, data):
        if self.in_title:
            self.title += data

def slugify(value):
    return re.sub(r"[^a-z0-9]+", "-", value.lower()).strip("-")

def main():
    pages = []
    for path in sorted(PAGES.glob("*.html")):
        if path.name.lower() in SKIP or path.name.startswith("_"):
            continue
        parser = Metadata()
        parser.feed(path.read_text(encoding="utf-8"))
        title = " ".join(parser.title.split()) or path.stem.replace("-", " ").title()
        pages.append({"slug": slugify(path.stem), "title": title,
                      "description": " ".join(parser.description.split()),
                      "path": f"Pages/{path.name}"})
    OUTPUT.write_text(json.dumps(pages, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Generated {OUTPUT.relative_to(ROOT)} with {len(pages)} pages")

if __name__ == "__main__":
    main()
