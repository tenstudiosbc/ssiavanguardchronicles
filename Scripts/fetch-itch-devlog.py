#!/usr/bin/env python3
"""Fetch the public SSIAVC itch.io devlog RSS and write a safe JSON cache."""
import html
import json
import re
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path
from email.utils import parsedate_to_datetime

RSS_URL = "https://tenstudiosbc.itch.io/ssia-vanguard-chronicles/devlog.rss"
OUTPUT = Path(__file__).resolve().parents[1] / "News" / "devlog.json"
MAX_ITEMS = 30
MAX_EXCERPT = 420

def clean_text(value):
    value = re.sub(r"<[^>]*>", " ", value or "")
    value = html.unescape(value)
    return re.sub(r"\s+", " ", value).strip()

def main():
    request = urllib.request.Request(RSS_URL, headers={"User-Agent": "SSIAVC-Devlog-Sync/1.0"})
    with urllib.request.urlopen(request, timeout=30) as response:
        payload = response.read()
    root = ET.fromstring(payload)
    channel = root.find("channel")
    if channel is None:
        raise RuntimeError("RSS channel element was not found")

    items = []
    for node in channel.findall("item")[:MAX_ITEMS]:
        title = clean_text(node.findtext("title"))
        link = (node.findtext("link") or "").strip()
        guid = clean_text(node.findtext("guid")) or link or title
        description = node.findtext("description") or ""
        excerpt = clean_text(description)
        if len(excerpt) > MAX_EXCERPT:
            excerpt = excerpt[:MAX_EXCERPT].rsplit(" ", 1)[0] + "…"
        raw_date = (node.findtext("pubDate") or "").strip()
        date = ""
        if raw_date:
            try:
                date = parsedate_to_datetime(raw_date).isoformat()
            except (TypeError, ValueError, OverflowError):
                date = raw_date
        if title and link.startswith("https://"):
            items.append({"id": guid, "title": title, "link": link, "date": date, "excerpt": excerpt})

    data = {"source": RSS_URL, "updatedAt": __import__("datetime").datetime.now(__import__("datetime").timezone.utc).isoformat(), "items": items}
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {len(items)} itch.io devlog entries to {OUTPUT}")

if __name__ == "__main__":
    main()
