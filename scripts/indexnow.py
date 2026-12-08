#!/usr/bin/env python
"""Notify IndexNow (Bing, Yandex, Seznam, Naver) that the site changed.

IndexNow is a push protocol: instead of waiting for a crawler to come back,
the site tells the search engine "these URLs changed, crawl them now".

Usage:
    python scripts/indexnow.py            # submit the default URL list
    python scripts/indexnow.py / /publications.html
    python scripts/indexnow.py --dry-run  # print the payload, send nothing

The key must be published as https://<host>/<key>.txt containing exactly the
key. Changing the key means renaming that file, editing INDEXNOW_KEY below and
pushing again.
"""

import json
import sys
import urllib.request

HOST = "peichengliu2001.github.io"
BASE = f"https://{HOST}"
INDEXNOW_KEY = "b685876a39a94e35b0ce38c8ca692d7b"
DEFAULT_PATHS = ["/", "/publications.html", "/projects.html"]
ENDPOINT = "https://api.indexnow.org/indexnow"


def build_payload(paths):
    return {
        "host": HOST,
        "key": INDEXNOW_KEY,
        "keyLocation": f"{BASE}/{INDEXNOW_KEY}.txt",
        "urlList": [p if p.startswith("http") else BASE + p for p in paths],
    }


def main(argv):
    dry_run = "--dry-run" in argv
    paths = [a for a in argv if not a.startswith("-")] or DEFAULT_PATHS
    payload = build_payload(paths)

    print(json.dumps(payload, indent=2, ensure_ascii=False))
    if dry_run:
        print("\n[dry run] nothing sent")
        return 0

    request = urllib.request.Request(
        ENDPOINT,
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json; charset=utf-8"},
        method="POST",
    )
    with urllib.request.urlopen(request, timeout=30) as response:
        print(f"\nIndexNow responded: HTTP {response.status}")
        body = response.read().decode("utf-8", "replace").strip()
        if body:
            print(body)
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
