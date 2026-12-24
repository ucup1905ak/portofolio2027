#!/usr/bin/env python3
"""Build the portfolio: content.md + posts/*.md -> data JSON + HTML shells.

The pages are rendered client-side by js/app.js from data/content.json and
data/posts.json; this script parses the Markdown sources and writes one HTML
shell per route (head, nav, footer, <main data-page>).

Usage: python build.py
"""
from __future__ import annotations
import html
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
CONTENT = ROOT / "content.md"
POSTS = ROOT / "posts"
DATA = ROOT / "data"

SITE_URL = "https://farelino.cloud"
NAV = [
    ("index.html", "Home"),
    ("about.html", "About"),
    ("projects.html", "Projects"),
    ("experience.html", "Experience"),
    ("academia.html", "Academia"),
    ("creative.html", "Creative"),
    ("blog.html", "Blog"),
]
PROJECT_ORDER = ["neko", "cordis", "health", "money", "todo", "wordle", "topic", "magernomore", "pawhaven"]
ACADEMIA_ORDER = ["smak", "uajy", "nxzu", "weex-pos", "pnc"]


# ---------------------------------------------------------------- content parse

def parse_content(text: str) -> dict:
    data: dict = {}
    h2 = h3 = h4 = None
    for raw in text.splitlines():
        line = raw.rstrip()
        if line.startswith("## "):
            h2, h3, h4 = line[3:].strip(), None, None
            data.setdefault(h2, {})
            continue
        if line.startswith("### "):
            h3, h4 = line[4:].strip(), None
            continue
        if line.startswith("#### "):
            h4 = line[5:].strip()
            continue
        if not line.startswith("- ") or h2 is None:
            continue
        body = line[2:].strip()
        if "[add" in body:
            continue
        field, _, value = body.partition(":")
        if not _:
            field, value = None, body
        value = value.strip()
        sec = data[h2]
        if h3 is None:
            sec.setdefault(field, []).append(value)
            continue
        entry = sec.setdefault(h3, {"meta": {}, "blocks": {}, "items": []})
        if h4 is None:
            entry["items"].append([field, value])
            if field is not None:
                entry["meta"].setdefault(field, []).append(value)
        else:
            entry["blocks"].setdefault(h4, []).append([field, value])
    return data


def first(mapping: dict, key: str, default: str = "") -> str:
    vals = mapping.get(key) if mapping else None
    return vals[0] if vals else default


def plain(text: str) -> str:
    return html.escape(text)


# ---------------------------------------------------------------- page shell

def shell(*, page_id: str, path: str, title: str, description: str, active: str) -> str:
    p = "../" * path.count("/")
    nav_links = "".join(
        f'<a href="{p}{href}"' + (' aria-current="page"' if href == active else '') + f'>{label}</a>'
        for href, label in NAV
    )
    return f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{plain(title)}</title>
<meta name="description" content="{plain(description)}">
<link rel="icon" href="{p}assets/favicon.svg" type="image/svg+xml">
<meta property="og:type" content="website">
<meta property="og:title" content="{plain(title)}">
<meta property="og:description" content="{plain(description)}">
<meta property="og:image" content="{SITE_URL}/assets/og.png">
<link rel="stylesheet" href="{p}css/style.css">
</head>
<body>
<header class="nav">
  <div class="wrap nav__inner">
    <a class="nav__brand" href="{p}index.html">Farelino Alexander Kim</a>
    <button class="nav__toggle" type="button" aria-expanded="false" aria-controls="nav-links">menu</button>
    <nav id="nav-links" class="nav__links" aria-label="Main">{nav_links}</nav>
  </div>
</header>
<main id="app" data-page="{page_id}" data-root="{p}">
<noscript><p class="note">This site renders with JavaScript — please enable it.</p></noscript>
</main>
<footer class="footer">
  <div class="wrap footer__inner">
    <div class="footer__links">
      <a href="mailto:alexanderkimf@gmail.com">Email</a>
      <a href="https://linkedin.com/in/farelinoalexander">LinkedIn</a>
      <a href="https://github.com/ucup1905ak">GitHub</a>
      <a href="{p}assets/Farelino_Alexander_Kim_CV.pdf">CV (PDF)</a>
    </div>
    <p class="footer__line">Farelino Alexander Kim · Nanjing · 2026</p>
  </div>
</footer>
<script type="module" src="{p}js/app.js"></script>
<script type="module" src="{p}js/nav.js"></script>
</body>
</html>
"""


# ---------------------------------------------------------------- posts

def load_posts() -> list[dict]:
    posts = []
    for f in sorted(POSTS.glob("*.md"), reverse=True):
        raw = f.read_text(encoding="utf-8")
        m = re.match(r"---\n(.*?)\n---\n(.*)", raw, re.S)
        if not m:
            print(f"skip {f.name}: no front matter", file=sys.stderr)
            continue
        meta = {}
        for line in m.group(1).splitlines():
            k, _, v = line.partition(":")
            meta[k.strip()] = v.strip()
        posts.append({"slug": f.stem, "body": m.group(2), **meta})
    posts.sort(key=lambda p: p.get("date", ""), reverse=True)
    return posts


# ---------------------------------------------------------------- main

def main() -> int:
    data = parse_content(CONTENT.read_text(encoding="utf-8"))
    global_ = data["GLOBAL"]
    copy = data["PAGE COPY"]
    projects = data["PROJECTS"]
    acad = data["ACADEMIA DETAIL"]

    written = []

    def emit(path: str, text: str):
        dest = ROOT / path
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_text(text, encoding="utf-8", newline="\n")
        written.append(path)

    payload = dict(data)
    payload["ORDER"] = {"projects": PROJECT_ORDER, "academia": ACADEMIA_ORDER}
    DATA.mkdir(exist_ok=True)
    (DATA / "content.json").write_text(json.dumps(payload, ensure_ascii=False, indent=1) + "\n", encoding="utf-8", newline="\n")
    posts = load_posts()
    (DATA / "posts.json").write_text(json.dumps(posts, ensure_ascii=False, indent=1) + "\n", encoding="utf-8", newline="\n")

    emit("index.html", shell(
        page_id="home", path="index.html",
        title="Farelino Alexander Kim — Software Engineering & AI systems",
        description=first(global_, "Tagline"), active="index.html"))
    emit("about.html", shell(
        page_id="about", path="about.html",
        title="About — Farelino Alexander Kim",
        description=first(copy["about"]["meta"], "Career direction"), active="about.html"))
    emit("projects.html", shell(
        page_id="projects", path="projects.html",
        title="Projects — Farelino Alexander Kim",
        description="Nine software projects: an autonomous AI agent, self-hosted tools and coursework.",
        active="projects.html"))
    for slug in PROJECT_ORDER:
        if "project/" + slug not in projects:
            print(f"missing project/{slug}", file=sys.stderr)
            return 1
        meta = projects["project/" + slug]["meta"]
        emit("projects/" + slug + ".html", shell(
            page_id="project:" + slug, path="projects/" + slug,
            title=first(meta, "title") + " — Farelino Alexander Kim",
            description=first(meta, "summary"), active="projects.html"))
    emit("experience.html", shell(
        page_id="experience", path="experience.html",
        title="Experience — Farelino Alexander Kim",
        description="Professional roles and leadership: teaching assistant, church production director, HIMAFORKA president.",
        active="experience.html"))
    emit("academia.html", shell(
        page_id="academia", path="academia.html",
        title="Academia — Farelino Alexander Kim",
        description="Awards, academic record and certifications from Tasikmalaya to Nanjing.",
        active="academia.html"))
    for slug in ACADEMIA_ORDER:
        if "academia/" + slug not in acad:
            print(f"missing academia/{slug}", file=sys.stderr)
            return 1
        meta = acad["academia/" + slug]["meta"]
        emit("academia/" + slug + ".html", shell(
            page_id="academia:" + slug, path="academia/" + slug,
            title=first(meta, "title") + " — Farelino Alexander Kim",
            description=first(meta, "one-liner"), active="academia.html"))
    emit("creative.html", shell(
        page_id="creative", path="creative.html",
        title="Creative & Multimedia — Farelino Alexander Kim",
        description="Live production, audio, video, photography, graphic design and multimedia infrastructure.",
        active="creative.html"))
    emit("blog.html", shell(
        page_id="blog", path="blog.html",
        title="Blog — Farelino Alexander Kim",
        description="Notes on building software, systems and the things between.",
        active="blog.html"))
    for p in posts:
        emit("blog/" + p["slug"] + ".html", shell(
            page_id="post:" + p["slug"], path="blog/" + p["slug"],
            title=p.get("title", p["slug"]) + " — Farelino Alexander Kim",
            description=p.get("summary", ""), active="blog.html"))

    print(f"built {len(written)} pages + data/content.json + data/posts.json")
    return 0


if __name__ == "__main__":
    sys.exit(main())
