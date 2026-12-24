#!/usr/bin/env python3
"""build.py — parse content.md + posts/*.md and write the JSON the site reads.

PIPELINE (run `python build.py` from the repo root):

    content.md  --parse_content()-->  data/content.json   --+
    posts/*.md  --load_posts()---->  data/posts.json      --+--> js/app.js renders
    (this script also writes one HTML shell per route)        each page in the browser

WHY TWO STEPS: pages are rendered client-side (js/app.js), so all content sits
in two JSON files; this Python script only parses Markdown and writes the
shells (head + nav + footer + a <main data-page="..."> for the renderer).

READ IN THIS ORDER if you re-type the site by hand:
  1. Constants below  — route orders + the site URL.
  2. parse_content()  — Markdown -> dict parser (the heart of this file).
  3. shell()          — the HTML skeleton shared by all 22 routes.
  4. main()           — writes data/*.json and calls shell() for each route.

Usage: python build.py
"""
from __future__ import annotations

# --- imports ----------------------------------------------------------------
import html                 # plain(): escape &, <, > (and " with quote=True)
import json                 # json.dumps(): write data/content.json + data/posts.json
import re                   # load_posts(): read the "---" front matter
import sys                  # sys.exit(main()): exit code reaches the shell
from pathlib import Path    # cross-platform paths

# --- paths (all relative to this file, so the script runs from anywhere) -----
ROOT = Path(__file__).resolve().parent   # repo root = the folder holding build.py
CONTENT = ROOT / "content.md"            # single Markdown file: ALL page copy
POSTS = ROOT / "posts"                   # folder of blog posts: posts/<slug>.md
DATA = ROOT / "data"                     # output folder: content.json, posts.json, icons.json
ICONS = ROOT / "assets" / "icons"        # source folder: one SVG per icon (see docs/ASSETS.md)

# --- constants --------------------------------------------------------------
SITE_URL = "https://farelino.cloud"      # absolute base for the og:image meta tag

# Top navigation, in display order. Each item is (target file, visible label).
# shell() turns each pair into <a href="{p}{href}">{label}</a>, where p is ""
# at the site root and "../" one level down (projects/, academia/, blog/).
# The item whose href equals the page's `active` value gets aria-current="page".
NAV = [
    ("index.html", "Home"),
    ("about.html", "About"),
    ("projects.html", "Projects"),
    ("experience.html", "Experience"),
    ("academia.html", "Academia"),
    ("creative.html", "Creative"),
    ("blog.html", "Blog"),
]

# Display order of the project detail pages (projects/<slug>.html).
# Also drives the previous/next pager and the card order on projects.html.
# Every slug MUST have a "### project/<slug>" section in content.md
# (main() exits with an error otherwise).
PROJECT_ORDER = ["neko", "iwik", "cordis", "health", "money", "todo", "wordle", "topic", "magernomore", "pawhaven"]

# Display order of the academia detail pages (academia/<slug>.html). Same rules.
ACADEMIA_ORDER = ["smak", "uajy", "nxzu", "weex-pos", "pnc"]


# ===========================================================================
# CONTENT PARSER
# ===========================================================================
#
# Markdown grammar (content.md):
#
#   ## SECTION        ->  data["SECTION"]
#   ### entry-key     ->  data[SECTION][entry-key]
#   #### Block name   ->  entry["blocks"]["Block name"]
#   - field: value    ->  split on the FIRST ":"; a line with no ":" is a plain line
#                         (field = None)
#
# The dict it builds (this is exactly what data/content.json holds):
#
#   "GLOBAL"          -> {field: [value, ...]}      e.g. Tagline, Intro, Email, Location
#   "PAGE COPY"       -> {"home"|"about"|"academia story"|"creative": entry}
#   "PROJECTS"        -> {"project/<slug>": entry}
#   "ACADEMIA DETAIL" -> {"academia/<slug>": entry}
#   "ACADEMIA PAGE"   -> {"recognition": entry, "certifications": entry}
#   "EXPERIENCE"      -> {"experience/<slug>": entry}
#   "CREATIVE"        -> {"creative/<nn-name>": entry}
#   "ORDER"           -> {"projects": [...], "academia": [...]}     (added in main())
#
# An "entry" always has the same three slots:
#   meta   : {field: [value]}   every field under ### (first value = what the
#                               renderer reads via first(meta, "title"))
#   blocks : {Block name: [[field, value], ...]}   everything under #### Block name
#   items  : [[field, value], ...]                 every direct ### line, in order
#
# HOW IT WALKS: one pass, line by line, tracking the last heading seen
# (h2 = current section, h3 = current entry, h4 = current block). Heading lines
# only update that state; "- " lines are stored under it.

def parse_content(text: str) -> dict:
    """Parse content.md text into the nested dict described above.

    Args:
        text: the whole content.md file as a string.
    Returns:
        dict keyed by the "## " section names (see the map above).
    """
    data: dict = {}
    h2 = h3 = h4 = None            # current heading state (None = none yet)

    for raw in text.splitlines():  # one line at a time
        line = raw.rstrip()        # ignore trailing whitespace

        # "## X" starts a new section and resets the sub-headings.
        if line.startswith("## "):
            h2, h3, h4 = line[3:].strip(), None, None
            data.setdefault(h2, {})
            continue

        # "### X" starts an entry inside the section and resets the block.
        if line.startswith("### "):
            h3, h4 = line[4:].strip(), None
            continue

        # "#### X" starts a block inside the entry.
        if line.startswith("#### "):
            h4 = line[5:].strip()
            continue

        # Only "- " lines carry data, and only after a section heading.
        if not line.startswith("- ") or h2 is None:
            continue

        body = line[2:].strip()    # drop the "- " marker

        # Any line containing "[add" is a placeholder note -> skipped entirely.
        if "[add" in body:
            continue

        # Split on the FIRST colon: "- field: value" -> field, value.
        # No colon -> a plain line, so field stays None.
        field, _, value = body.partition(":")
        if not _:
            field, value = None, body
        value = value.strip()
        sec = data[h2]

        # Section without any ### yet: its lines are plain fields.
        if h3 is None:
            sec.setdefault(field, []).append(value)
            continue

        # Entry-level line: create the entry on first sight.
        entry = sec.setdefault(h3, {"meta": {}, "blocks": {}, "items": []})
        if h4 is None:
            # Direct ### line: goes into items (always) and meta (when it has a field).
            entry["items"].append([field, value])
            if field is not None:
                entry["meta"].setdefault(field, []).append(value)
        else:
            # #### block line: appended under its block name.
            entry["blocks"].setdefault(h4, []).append([field, value])

    return data


def first(mapping: dict, key: str, default: str = "") -> str:
    """First value of a meta field (meta is {field: [values]}), else `default`."""
    vals = mapping.get(key) if mapping else None
    return vals[0] if vals else default


def plain(text: str) -> str:
    """HTML-escape text for use inside elements and attributes (quotes included)."""
    return html.escape(text)


def icon_svg(name: str) -> str:
    """Return the inline SVG source of assets/icons/<name>.svg ("" if missing).

    Used in two places: the static shell (footer links, nav menu button) and —
    via data/icons.json — the client renderer (js/app.js). The <title> element
    some brand icons carry is stripped so no hover tooltip appears; <span
    class="icon"> in the HTML supplies the accessible hiding (aria-hidden).
    """
    f = ICONS / (name + ".svg")
    if not f.exists():
        return ""
    return re.sub(r"<title>.*?</title>", "", f.read_text(encoding="utf-8"))


def icon(name: str) -> str:
    """<span class="icon"> wrapper around icon_svg() — same markup js/app.js's
    icon() produces, so css/components.css sizes it to 1em / currentColor."""
    svg = icon_svg(name)
    return f'<span class="icon" aria-hidden="true">{svg}</span>' if svg else ""


# ===========================================================================
# PAGE SHELL — the HTML every route shares
# ===========================================================================
#
# Each route gets ONE shell file. It contains only what the client renderer
# cannot: <head> meta (computed here so link previews work), the <header> nav,
# the <footer>, and an empty <main id="app" data-page="…" data-root="…">
# that js/app.js fills with HTML after fetching data/content.json.
#
# Attributes the renderer depends on:
#   id="app"          -> js/app.js does document.getElementById("app")
#   data-page="…"     -> which page to render:
#                        home | about | projects | project:<slug> | experience |
#                        academia | academia:<slug> | creative | blog | post:<slug>
#   data-root="…"     -> "" at the root, "../" one level down; prefix for every
#                        fetch/asset/link the renderer emits.
#   aria-current="page" (on the active nav link) -> CSS underlines it.

def shell(*, page_id: str, path: str, title: str, description: str, active: str) -> str:
    """Build one HTML shell.

    All arguments are keyword-only so call sites read as a labelled block:
        page_id     : value for <main data-page="..."> (drives js/app.js)
        path        : route file path, e.g. "projects/neko.html" (only used to
                      compute how deep the page is)
        title       : <title> + og:title (plain text, escaped here)
        description : <meta name="description"> + og:description
        active      : NAV href that gets aria-current="page" for this route
    """
    # p = relative prefix back to the site root: "" for a root page, "../"
    # for one folder deep (path.count("/") = number of slashes in the path).
    p = "../" * path.count("/")

    # The nav links, one <a> per NAV entry. aria-current marks the active page.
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
    <!-- nav__toggle: shown under 820px by CSS; js/nav.js flips nav__links.is-open -->
    <button class="nav__toggle" type="button" aria-expanded="false" aria-controls="nav-links">{icon("menu")}menu</button>
    <nav id="nav-links" class="nav__links" aria-label="Main">{nav_links}</nav>
  </div>
</header>
<main id="app" data-page="{page_id}" data-root="{p}">
<noscript><p class="note">This site renders with JavaScript — please enable it.</p></noscript>
</main>
<footer class="footer">
  <div class="wrap footer__inner">
    <div class="footer__links">
      <a href="mailto:alexanderkimf@gmail.com">{icon("mail")}Email</a>
      <a href="https://linkedin.com/in/farelinoalexander">{icon("linkedin")}LinkedIn</a>
      <a href="https://github.com/ucup1905ak">{icon("github")}GitHub</a>
      <a href="https://www.instagram.com/farelino_alexander/">{icon("instagram")}Instagram</a>
      <a href="{p}assets/Farelino_Alexander_Kim_CV.pdf">{icon("file-text")}CV (PDF)</a>
    </div>
    <p class="footer__line">Farelino Alexander Kim · Nanjing · 2026</p>
  </div>
</footer>
<script type="module" src="{p}js/app.js"></script>
<script type="module" src="{p}js/nav.js"></script>
</body>
</html>
"""


# ===========================================================================
# BLOG POSTS
# ===========================================================================
#
# posts/<slug>.md is a small Markdown file with a front matter block:
#
#   ---
#   title: First entry
#   date: 2026-12-18
#   summary: one line for the list row
#   ---
#   body text ...   (## heading, - list items, paragraphs; rendered by js/app.js)

def load_posts() -> list[dict]:
    """Read every posts/*.md file into a list of dicts.

    Returns a list sorted newest first by `date`. Each item:
        slug    : the filename without ".md" -> blog/<slug>.html
        title   : from the front matter
        date    : from the front matter (YYYY-MM-DD, sortable as a string)
        summary : from the front matter
        body    : the Markdown body, rendered in the browser by mdBody() in app.js
    Files without a leading "---" front matter are skipped with a message.
    """
    posts = []
    for f in sorted(POSTS.glob("*.md"), reverse=True):
        raw = f.read_text(encoding="utf-8")
        # m.group(1) = front matter lines, m.group(2) = the body (regex.S = . across lines)
        m = re.match(r"---\n(.*?)\n---\n(.*)", raw, re.S)
        if not m:
            print(f"skip {f.name}: no front matter", file=sys.stderr)
            continue
        meta = {}
        for line in m.group(1).splitlines():
            k, _, v = line.partition(":")     # "key: value" on each line
            meta[k.strip()] = v.strip()
        posts.append({"slug": f.stem, "body": m.group(2), **meta})
    posts.sort(key=lambda p: p.get("date", ""), reverse=True)
    return posts


# ===========================================================================
# MAIN — write the JSON, then one shell per route
# ===========================================================================

def main() -> int:
    """Write data/content.json + data/posts.json and every HTML shell.

    Returns 0 on success, 1 if content.md is missing a project/academia entry
    that the order lists name.
    """
    data = parse_content(CONTENT.read_text(encoding="utf-8"))

    # Shortcuts for the four sections main() needs for the shell titles/descriptions.
    global_ = data["GLOBAL"]
    copy = data["PAGE COPY"]
    projects = data["PROJECTS"]
    acad = data["ACADEMIA DETAIL"]

    written = []                      # route files written, for the summary line

    def emit(path: str, text: str):
        """Write one text file under ROOT/path (creating folders as needed)."""
        dest = ROOT / path
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_text(text, encoding="utf-8", newline="\n")
        written.append(path)

    # --- 1. the data the browser reads -------------------------------------
    payload = dict(data)
    payload["ORDER"] = {"projects": PROJECT_ORDER, "academia": ACADEMIA_ORDER}
    DATA.mkdir(exist_ok=True)
    (DATA / "content.json").write_text(
        json.dumps(payload, ensure_ascii=False, indent=1) + "\n", encoding="utf-8", newline="\n"
    )
    posts = load_posts()
    (DATA / "posts.json").write_text(
        json.dumps(posts, ensure_ascii=False, indent=1) + "\n", encoding="utf-8", newline="\n"
    )

    # --- 1b. the icon SVGs the client renderer inlines (assets/icons/*.svg) ---
    icons = {f.stem: icon_svg(f.stem) for f in sorted(ICONS.glob("*.svg"))}
    (DATA / "icons.json").write_text(
        json.dumps(icons, ensure_ascii=False) + "\n", encoding="utf-8", newline="\n"
    )

    # --- 2. the 22 HTML shells ----------------------------------------------
    # Root pages ------------------------------------------------------------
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
        description="Ten software projects: an autonomous AI agent, a point-of-sale desktop app, self-hosted tools and coursework.",
        active="projects.html"))

    # Project detail pages (projects/<slug>.html) --------------------------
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

    # Academia detail pages (academia/<slug>.html) -------------------------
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

    # Blog post shells (blog/<slug>.html) ----------------------------------
    for p in posts:
        emit("blog/" + p["slug"] + ".html", shell(
            page_id="post:" + p["slug"], path="blog/" + p["slug"],
            title=p.get("title", p["slug"]) + " — Farelino Alexander Kim",
            description=p.get("summary", ""), active="blog.html"))

    print(f"built {len(written)} pages + data/content.json + data/posts.json")
    return 0


if __name__ == "__main__":
    sys.exit(main())
