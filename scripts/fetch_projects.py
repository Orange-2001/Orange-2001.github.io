#!/usr/bin/env python3
"""Refresh _data/repos.json from the GitHub API.

Reads repository settings from _data/projects.yml, asks the GitHub API for the
public repositories of `github_user`, drops forks / archived / excluded repos,
pins `featured` repos to the top, applies `overrides`, and writes the produced
list to _data/repos.json for Jekyll to render at build time.

Running this in CI (see .github/workflows/update-projects.yml) keeps the
project cards independent of the visitor's browser: no CORS, no rate limit,
no JavaScript required.
"""

from __future__ import annotations

import json
import os
import sys
import urllib.error
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parent.parent
CONFIG_PATH = ROOT / "_data" / "projects.yml"
OUTPUT_PATH = ROOT / "_data" / "repos.json"
API_ROOT = "https://api.github.com"


def load_config() -> dict:
    if not CONFIG_PATH.exists():
        return {}
    with CONFIG_PATH.open(encoding="utf-8") as handle:
        return yaml.safe_load(handle) or {}


def github_get(url: str) -> object:
    request = urllib.request.Request(url, headers={
        "Accept": "application/vnd.github+json",
        "User-Agent": "academic-homepage-project-sync",
        "X-GitHub-Api-Version": "2022-11-28",
    })
    token = os.environ.get("GITHUB_TOKEN")
    if token:
        request.add_header("Authorization", f"Bearer {token}")

    with urllib.request.urlopen(request, timeout=30) as response:
        return json.loads(response.read().decode("utf-8"))


def fetch_repos(user: str) -> list[dict]:
    repos: list[dict] = []
    page = 1
    while page <= 3:  # up to 300 repositories
        batch = github_get(
            f"{API_ROOT}/users/{user}/repos?per_page=100&page={page}&sort=pushed"
        )
        if not isinstance(batch, list) or not batch:
            break
        repos.extend(batch)
        if len(batch) < 100:
            break
        page += 1
    return repos


def relative_date(iso_date: str | None) -> str:
    if not iso_date:
        return ""
    try:
        then = datetime.fromisoformat(iso_date.replace("Z", "+00:00"))
    except ValueError:
        return ""
    days = (datetime.now(timezone.utc) - then).days
    if days < 1:
        return "today"
    if days < 30:
        return f"{days} day{'s' if days != 1 else ''} ago"
    months = days // 30
    if months < 12:
        return f"{months} month{'s' if months != 1 else ''} ago"
    years = months // 12
    return f"{years} year{'s' if years != 1 else ''} ago"


def build_entries(repos: list[dict], config: dict) -> list[dict]:
    excluded = {str(name).lower() for name in (config.get("exclude") or [])}
    featured = [str(name) for name in (config.get("featured") or [])]
    overrides = config.get("overrides") or {}

    visible = [
        repo for repo in repos
        if not repo.get("fork")
        and not repo.get("archived")
        and not repo.get("disabled")
        and str(repo.get("name", "")).lower() not in excluded
    ]

    def rank(repo: dict) -> tuple[int, int, str]:
        name = str(repo.get("name", ""))
        position = featured.index(name) if name in featured else len(featured)
        return (position, -(repo.get("stargazers_count") or 0), str(repo.get("pushed_at") or ""))

    entries = []
    for repo in sorted(visible, key=rank):
        name = str(repo.get("name", ""))
        override = overrides.get(name) or {}
        topics = repo.get("topics") or []
        entries.append({
            "name": override.get("name") or name,
            "repo": name,
            "description": override.get("description") or repo.get("description") or "",
            "language": repo.get("language") or "",
            "stars": repo.get("stargazers_count") or 0,
            "forks": repo.get("forks_count") or 0,
            "topics": topics[:4],
            "updated": relative_date(repo.get("pushed_at")),
            "url": repo.get("html_url") or f"https://github.com/{config.get('github_user')}/{name}",
            "homepage": repo.get("homepage") or "",
        })
    return entries


def main() -> int:
    config = load_config()
    user = config.get("github_user")
    if not user:
        print("No github_user configured in _data/projects.yml", file=sys.stderr)
        return 1

    try:
        repos = fetch_repos(user)
    except urllib.error.HTTPError as error:
        print(f"GitHub API error: {error.code} {error.reason}", file=sys.stderr)
        return 1

    entries = build_entries(repos, config)
    payload = {
        "generated_at": datetime.now(timezone.utc).strftime("%Y-%m-%d"),
        "github_user": user,
        "projects": entries,
    }

    serialized = json.dumps(payload, indent=2, ensure_ascii=False) + "\n"
    if OUTPUT_PATH.exists() and OUTPUT_PATH.read_text(encoding="utf-8") == serialized:
        print(f"{OUTPUT_PATH.name} already up to date ({len(entries)} repositories)")
        return 0

    OUTPUT_PATH.write_text(serialized, encoding="utf-8")
    print(f"Wrote {len(entries)} repositories to {OUTPUT_PATH}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
