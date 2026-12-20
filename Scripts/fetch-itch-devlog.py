#!/usr/bin/env python3
"""Fetch the public SSIAVC itch.io devlog RSS and safely refresh the JSON cache."""
import html
import json
import re
import time
import urllib.error
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timezone
from email.utils import parsedate_to_datetime
from pathlib import Path

RSS_URL = "https://tenstudiosbc.itch.io/ssia-vanguard-chronicles/devlog.rss"
OUTPUT = Path(__file__).resolve().parents[1] / "News" / "devlog.json"
MAX_ITEMS = 30
MAX_EXCERPT = 420
MAX_ATTEMPTS = 3
REQUEST_TIMEOUT = 30


def clean_text(value):
    value = re.sub(r"<[^>]*>", " ", value or "")
    value = html.unescape(value)
    return re.sub(r"\s+", " ", value).strip()


def fetch_feed():
    request = urllib.request.Request(
        RSS_URL,
        headers={
            "User-Agent": "SSIAVC-Devlog-Sync/1.1 (+https://github.com/tenstudiosbc/ssiavanguardchronicles)",
            "Accept": "application/rss+xml, application/xml, text/xml, */*",
        },
    )
    last_error = None
    for attempt in range(1, MAX_ATTEMPTS + 1):
        try:
            with urllib.request.urlopen(request, timeout=REQUEST_TIMEOUT) as response:
                payload = response.read()
            if not payload.strip():
                raise RuntimeError("The RSS endpoint returned an empty response")
            return payload
        except (urllib.error.URLError, TimeoutError, OSError, RuntimeError) as error:
            last_error = error
            if attempt < MAX_ATTEMPTS:
                delay = 2 ** attempt
                print(f"RSS request attempt {attempt} failed: {error}. Retrying in {delay}s...")
                time.sleep(delay)
    raise RuntimeError(f"Unable to fetch itch.io RSS after {MAX_ATTEMPTS} attempts: {last_error}")


def main():
    payload = fetch_feed()
    try:
        root = ET.fromstring(payload)
    except ET.ParseError as error:
        raise RuntimeError(f"itch.io returned invalid RSS/XML: {error}") from error

    channel = root.find("channel")
    if channel is None:
        raise RuntimeError("RSS channel element was not found; keeping the existing cache")

    nodes = channel.findall("item")
    items = []
    for node in nodes[:MAX_ITEMS]:
        title = clean_text(node.findtext("title"))
        link = (node.findtext("link") or "").strip()
        if not title or not link.startswith("https://"):
            continue

        guid = clean_text(node.findtext("guid")) or link
        excerpt = clean_text(node.findtext("description"))
        if len(excerpt) > MAX_EXCERPT:
            excerpt = excerpt[:MAX_EXCERPT].rsplit(" ", 1)[0] + "…"

        raw_date = (node.findtext("pubDate") or "").strip()
        date = raw_date
        if raw_date:
            try:
                date = parsedate_to_datetime(raw_date).isoformat()
            except (TypeError, ValueError, OverflowError):
                pass

        items.append({
            "id": guid,
            "title": title,
            "link": link,
            "date": date,
            "excerpt": excerpt,
        })

    # An unexpectedly empty feed should not erase a previously populated cache.
    if nodes and not items:
        raise RuntimeError("RSS contained items, but none passed validation; keeping the existing cache")
    if not nodes:
        raise RuntimeError("RSS contained no devlog items; keeping the existing cache")

    data = {
        "source": RSS_URL,
        "updatedAt": datetime.now(timezone.utc).isoformat(),
        "items": items,
    }
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    temporary = OUTPUT.with_suffix(OUTPUT.suffix + ".tmp")
    temporary.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    temporary.replace(OUTPUT)
    print(f"Successfully cached {len(items)} itch.io devlog entries to {OUTPUT}")


if __name__ == "__main__":
    main()
