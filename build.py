#!/usr/bin/env python3
"""Build the static portfolio from content.md and posts/*.md into plain HTML.

Usage: python build.py
"""
from __future__ import annotations
import html
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
CONTENT = ROOT / "content.md"
POSTS = ROOT / "posts"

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
PROJECT_ORDER = ["neko", "cordis", "health", "money", "todo", "wordle", "magernomore", "pawhaven"]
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
            entry["items"].append((field, value))
            if field is not None:
                entry["meta"].setdefault(field, []).append(value)
        else:
            entry["blocks"].setdefault(h4, []).append((field, value))
    return data


def first(mapping: dict, key: str, default: str = "") -> str:
    vals = mapping.get(key) if mapping else None
    return vals[0] if vals else default


# ---------------------------------------------------------------- inline render

def inline(text: str) -> str:
    t = html.escape(text, quote=False)
    t = re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", t)
    t = re.sub(r"`(.+?)`", r"<code>\1</code>", t)
    t = re.sub(r"\[([^\]]+)\]\((https?://[^)]+)\)", r'<a href="\2">\1</a>', t)
    t = re.sub(r'(?<!href=")(https?://[^\s<)]+)', r'<a href="\1">\1</a>', t)
    return t


def plain(text: str) -> str:
    return html.escape(text)


# ---------------------------------------------------------------- page shell

def page(*, path: str, title: str, description: str, body: str, active: str) -> str:
    depth = path.count("/")
    p = "../" * depth
    nav_links = "".join(
        f'<a href="{p}{href}"{" aria-current=\"page\"" if href == active else ""}>{label}</a>'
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
<main>
{body}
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
<script type="module" src="{p}js/nav.js"></script>
</body>
</html>
"""


def chip(text: str, cls: str = "") -> str:
    return f'<span class="chip{" " + cls if cls else ""}">{plain(text)}</span>'


def chips_for(meta: dict) -> str:
    out = ""
    status = first(meta, "status")
    if status:
        out += chip(status, "chip--status")
    stack = first(meta, "stack")
    if stack:
        out += "".join(chip(s.strip()) for s in stack.split(",") if s.strip())
    return f'<div class="chips">{out}</div>' if out else ""


# ---------------------------------------------------------------- partials

def doc_blocks(blocks: dict, skip_fields: tuple = ("Outcome",)) -> str:
    out = ""
    for name, rows in blocks.items():
        shown = [(f, v) for f, v in rows if f not in skip_fields]
        if not shown:
            continue
        items = "".join(
            f'<li>{f"<span class=\"field\">{plain(f)}</span>" if f else ""}{inline(v)}</li>'
            for f, v in shown
        )
        out += f'<section class="doc-section"><h3>{plain(name)}</h3><ul class="doc-list">{items}</ul></section>\n'
    return out


def outcome_of(entry: dict) -> str:
    for f, v in entry["blocks"].get("Results & Achievements", []):
        if f == "Outcome":
            return v
    return first(entry["meta"], "outcome")


def pager(labels: dict, items: list, idx: int, folder: str, p: str) -> str:
    links = ""
    if idx > 0:
        prev = items[idx - 1]
        links += f'<a class="pager__prev" href="{p}{folder}/{prev}.html">← {plain(labels.get(prev, prev))}</a>'
    if idx < len(items) - 1:
        nxt = items[idx + 1]
        links += f'<a class="pager__next" href="{p}{folder}/{nxt}.html">{plain(labels.get(nxt, nxt))} →</a>'
    return f'<nav class="pager" aria-label="Previous and next">{links}</nav>' if links else ""


# ---------------------------------------------------------------- pages

def build_home(global_: dict, copy: dict, projects: dict, acad: dict) -> str:
    c = copy["home"]["meta"]
    now = ""
    for i in (1, 2, 3):
        now += (
            '<div class="now__item">'
            f'<div class="eyebrow">{plain(first(c, f"Now strip {i} label"))}</div>'
            f'<div class="now__title">{plain(first(c, f"Now strip {i} title"))}</div>'
            f'<div class="now__detail">{plain(first(c, f"Now strip {i} detail"))}</div>'
            "</div>"
        )
    featured = ""
    cards = [
        ("projects/" + "neko.html", projects["project/neko"], "project/neko", ""),
        ("projects/" + "health.html", projects["project/health"], "project/health", ""),
        ("academia/" + "weex-pos.html", acad["academia/weex-pos"], "academia/weex-pos", first(acad["academia/weex-pos"]["meta"], "badge")),
    ]
    for href, entry, _, badge in cards:
        meta = entry["meta"]
        title = first(meta, "title")
        summary = first(meta, "summary") or first(meta, "one-liner")
        top = chips_for(meta) if first(meta, "status") else (f'<div class="chips">{chip(badge, "chip--status")}</div>' if badge else "")
        featured += (
            f'<a class="card" href="{href}">{top}'
            f'<h3 class="card__title">{plain(title)}</h3>'
            f'<p class="card__summary">{plain(summary)}</p>'
            f'<span class="card__more">View →</span></a>'
        )
    return f"""
<section class="hero">
  <div class="wrap hero__grid">
    <div class="hero__head">
      <div class="eyebrow">Software Engineering · {plain(first(global_, "Location"))}</div>
      <h1 class="hero__name">Farelino<br>Alexander Kim</h1>
      <div class="hero__cn">金卫天</div>
    </div>
    <div class="hero__photo">
      <img src="assets/portrait.jpg" alt="Portrait of Farelino Alexander Kim" width="1100" height="1467">
    </div>
    <div class="hero__body">
      <p class="hero__role">Informatics student · Software developer</p>
      <p class="hero__tagline">{plain(first(global_, "Tagline"))}</p>
      <p class="hero__intro">{plain(first(global_, "Intro"))}</p>
      <div class="buttons">
        <a class="btn btn--primary" href="projects.html">Projects</a>
        <a class="btn" href="academia.html">Academia</a>
        <a class="btn" href="mailto:{plain(first(global_, "Email"))}">Email</a>
      </div>
    </div>
  </div>
</section>

<section class="section">
  <div class="wrap">
    <div class="eyebrow">Now</div>
    <div class="now">{now}</div>
  </div>
</section>

<section class="section section--top-rule">
  <div class="wrap">
    <div class="section__head">
      <div class="eyebrow">Featured work</div>
      <a class="link-more" href="projects.html">All projects →</a>
    </div>
    <div class="cards">{featured}</div>
  </div>
</section>
"""


def build_about(global_: dict, copy: dict, lists: dict) -> str:
    c = copy["about"]["meta"]
    specs = [v for _, v in lists.get("specializations", {}).get("items", [])]
    spec_html = "".join(f"<li>{inline(s)}</li>" for s in specs)
    skills = lists.get("skills", {})
    labels = skills.get("meta", {}).get("label", [])
    bodies = skills.get("meta", {}).get("body", [])
    skills_html = "".join(
        '<div class="skill">'
        f'<div class="skill__label">{inline(l)}</div>'
        f'<div class="skill__body">{inline(b)}</div>'
        "</div>"
        for l, b in zip(labels, bodies)
    )
    beyond_html = "".join(
        f'<div class="skill"><div class="skill__label">{inline(f)}</div><div class="skill__body">{inline(v)}</div></div>'
        for f, v in lists.get("beyond", {}).get("items", [])
    )
    return f"""
<section class="page-head">
  <div class="wrap">
    <div class="eyebrow">About</div>
    <h1>Farelino Alexander Kim <span class="cn">金卫天</span></h1>
    <p class="lead">{plain(first(c, "Intro"))}</p>
  </div>
</section>

<section class="section">
  <div class="wrap prose-grid">
    <div class="eyebrow">Summary</div>
    <div>
      <p>{plain(first(c, "Summary"))}</p>
      <p class="muted">{plain(first(c, "Career direction"))}</p>
    </div>
  </div>
</section>

<section class="section">
  <div class="wrap prose-grid">
    <div class="eyebrow">Specialization</div>
    <ol class="numbered">{spec_html}</ol>
  </div>
</section>

<section class="section">
  <div class="wrap prose-grid">
    <div class="eyebrow">Skills &amp; Competencies</div>
    <div class="skills">{skills_html}</div>
  </div>
</section>

<section class="section">
  <div class="wrap prose-grid">
    <div class="eyebrow">Beyond academics</div>
    <div>
      <div class="skills">{beyond_html}</div>
      <blockquote class="quote">{plain(first(c, "Philosophy"))}</blockquote>
    </div>
  </div>
</section>
"""


def build_projects(global_: dict, projects: dict) -> str:
    cards = ""
    for slug in PROJECT_ORDER:
        entry = projects["project/" + slug]
        meta = entry["meta"]
        cards += (
            f'<a class="card" href="projects/{slug}.html">{chips_for(meta)}'
            f'<h3 class="card__title">{plain(first(meta, "title"))}</h3>'
            f'<p class="card__summary">{plain(first(meta, "summary"))}</p>'
            f'<span class="card__more">Read more →</span></a>'
        )
    return f"""
<section class="page-head">
  <div class="wrap">
    <div class="eyebrow">Projects</div>
    <h1>Things I build and ship</h1>
    <p class="lead">Eight projects, from a running autonomous agent to coursework. Each opens with what it does, how it was built and what came out of it.</p>
  </div>
</section>

<section class="section">
  <div class="wrap">
    <div class="cards cards--2">{cards}</div>
    <p class="note">Private repositories are available as a demo on request.</p>
  </div>
</section>
"""


def build_project_detail(slug: str, idx: int, projects: dict) -> str:
    entry = projects["project/" + slug]
    meta = entry["meta"]
    link = first(meta, "link")
    link_html = f'<a class="btn" href="{plain(link)}">Visit live site ↗</a>' if link else ""
    outcome = outcome_of(entry)
    blocks = entry["blocks"]
    if not outcome:
        # fall back: first measurable outcome
        for f, v in blocks.get("Results & Achievements", []):
            outcome = v
            break
    body = f"""
<section class="page-head page-head--detail">
  <div class="wrap">
    <a class="back" href="../projects.html">← Projects</a>
    {chips_for(meta)}
    <h1>{plain(first(meta, "title"))}</h1>
    <p class="lead">{plain(first(meta, "summary"))}</p>
    {link_html}
    {f'<div class="outcome"><div class="eyebrow">Outcome</div><p>{inline(outcome)}</p></div>' if outcome else ''}
    <div class="media-slot"><span>screenshot — to be added</span></div>
  </div>
</section>

<section class="section section--detail">
  <div class="wrap doc">
    {doc_blocks(blocks)}
    {pager({s: first(projects["project/" + s]["meta"], "title") for s in PROJECT_ORDER}, PROJECT_ORDER, idx, "projects", "../")}
  </div>
</section>
"""
    return page(
        path="projects/" + slug,
        title=first(meta, "title") + " — Farelino Alexander Kim",
        description=first(meta, "summary"),
        body=body,
        active="projects.html",
    )


def build_experience(experience: dict) -> str:
    groups = {"Professional": "", "Leadership": ""}
    for key, entry in experience.items():
        meta = entry["meta"]
        group = first(meta, "group") or "Professional"
        details = entry.get("blocks", {}).get("Details", [])
        bullets = "".join(f"<li>{inline(v)}</li>" for _, v in details)
        ul = f'<ul class="bullets">{bullets}</ul>' if bullets else ""
        groups.setdefault(group, "")
        groups[group] += (
            '<article class="timeline__item">'
            f'<div class="timeline__date">{plain(first(meta, "dates"))}</div>'
            '<div class="timeline__body">'
            f'<h3>{plain(first(meta, "role"))}</h3>'
            f'<div class="timeline__org">{plain(first(meta, "org"))} · {plain(first(meta, "place"))}</div>'
            f"{ul}</div></article>"
        )
    sections = ""
    for name in ("Professional", "Leadership"):
        sections += f'<section class="section"><div class="wrap"><div class="eyebrow">{name}</div><div class="timeline">{groups[name]}</div></div></section>'
    return f"""
<section class="page-head">
  <div class="wrap">
    <div class="eyebrow">Experience</div>
    <h1>Work and leadership</h1>
    <p class="lead">Teaching, production, and leading a 46-member student association. Newest first.</p>
  </div>
</section>
{sections}
"""


def build_academia(acad: dict, page_sec: dict, copy: dict) -> str:
    awards = ""
    for slug in ("weex-pos", "pnc"):
        entry = acad["academia/" + slug]
        meta = entry["meta"]
        awards += (
            f'<a class="card card--award" href="academia/{slug}.html">'
            f'<div class="chips">{chip(first(meta, "badge"), "chip--status")}</div>'
            f'<h3 class="card__title">{plain(first(meta, "title"))}</h3>'
            f'<p class="card__summary">{plain(first(meta, "one-liner"))}</p>'
            f'<span class="card__more">{plain(first(meta, "dates"))} · Read more →</span></a>'
        )
    def plain_items(section: dict) -> list[str]:
        # A line like "Title — text" splits on the first colon-less rule; keep the full line.
        return [v for f, v in section.get("items", []) if f is None] + [
            f"{k}: {v}" for k, v in section.get("items", []) if k is not None
        ]

    recognition = "".join(f"<li>{inline(v)}</li>" for v in plain_items(page_sec.get("recognition", {})))
    certs = "".join(f"<li>{inline(v)}</li>" for v in plain_items(page_sec.get("certifications", {})))

    nodes = ""
    for slug in ("smak", "uajy", "nxzu"):
        entry = acad["academia/" + slug]
        meta = entry["meta"]
        nodes += (
            '<a class="tcard" href="academia/' + slug + '.html">'
            f'<div class="tcard__date">{plain(first(meta, "dates"))}</div>'
            f'<div class="tcard__inst">{plain(first(meta, "title"))}</div>'
            f'<div class="tcard__qual">{plain(first(meta, "one-liner"))}</div>'
            f'<p class="tcard__out">{plain(first(meta, "outcome"))}</p>'
            '<span class="card__more">Read more →</span></a>'
        )
    story = copy.get("academia story", {}).get("meta", {})
    story_paras = "".join(f"<p>{inline(p)}</p>" for p in story.get("Body", []))
    return f"""
<section class="page-head">
  <div class="wrap">
    <div class="eyebrow">Academia</div>
    <h1>Awards, schools and certificates</h1>
    <p class="lead">Competition results, the academic record from Tasikmalaya to Nanjing, and the courses behind it.</p>
  </div>
</section>

<section class="section">
  <div class="wrap">
    <div class="eyebrow">Awards</div>
    <div class="cards cards--2">{awards}</div>
    <h3 class="subhead">Recognition &amp; activities</h3>
    <ul class="bullets bullets--plain">{recognition}</ul>
  </div>
</section>

<section class="section">
  <div class="wrap">
    <div class="eyebrow">Academic record</div>
    <div class="hscroll" tabindex="0" aria-label="Academic timeline, scroll horizontally">{nodes}</div>
  </div>
</section>

<section class="section">
  <div class="wrap prose-grid">
    <div class="eyebrow">{plain(first(story, "Title") or "Story")}</div>
    <div>{story_paras}</div>
  </div>
</section>

<section class="section">
  <div class="wrap">
    <div class="eyebrow">Certifications &amp; courses</div>
    <ul class="bullets bullets--plain">{certs}</ul>
  </div>
</section>
"""


def build_academia_detail(slug: str, idx: int, acad: dict) -> str:
    entry = acad["academia/" + slug]
    meta = entry["meta"]
    outcome = outcome_of(entry)
    badge = first(meta, "badge")
    return page(
        path="academia/" + slug,
        title=first(meta, "title") + " — Farelino Alexander Kim",
        description=first(meta, "one-liner"),
        active="academia.html",
        body=f"""
<section class="page-head page-head--detail">
  <div class="wrap">
    <a class="back" href="../academia.html">← Academia</a>
    <div class="chips"><span class="chip chip--status">{plain(first(meta, "dates"))}</span>{chip(badge, "chip--status") if badge else ''}</div>
    <h1>{plain(first(meta, "title"))}</h1>
    <p class="lead">{plain(first(meta, "one-liner"))}</p>
    {f'<div class="outcome"><div class="eyebrow">Outcome</div><p>{inline(outcome)}</p></div>' if outcome else ''}
    <div class="media-slot"><span>image — to be added</span></div>
  </div>
</section>

<section class="section section--detail">
  <div class="wrap doc">
    {doc_blocks(entry["blocks"])}
    {pager({s: first(acad["academia/" + s]["meta"], "title") for s in ACADEMIA_ORDER}, ACADEMIA_ORDER, idx, "academia", "../")}
  </div>
</section>
""",
    )


def build_creative(copy: dict, creative: dict) -> str:
    blocks = ""
    for key in sorted(creative):
        entry = creative[key]
        meta = entry["meta"]
        num = key.split("/")[-1].split("-")[0]
        slots = "".join('<div class="media-slot media-slot--small"><span>media</span></div>' for _ in range(3))
        blocks += (
            '<article class="creative">'
            f'<div class="creative__num">{plain(num)}</div>'
            '<div class="creative__body">'
            f'<h3>{plain(first(meta, "title"))}</h3>'
            f'<p>{plain(first(meta, "description"))}</p>'
            f'<div class="media-strip">{slots}</div>'
            "</div></article>"
        )
    return f"""
<section class="page-head">
  <div class="wrap">
    <div class="eyebrow">Creative &amp; Multimedia</div>
    <h1>Production, sound, image</h1>
    <p class="lead">{plain(first(copy.get("creative", {}).get("meta", {}), "Intro"))}</p>
  </div>
</section>

<section class="section">
  <div class="wrap">{blocks}</div>
</section>
"""


# ---------------------------------------------------------------- blog

def md_body(text: str) -> str:
    out = []
    para: list[str] = []
    in_list = False

    def flush_para():
        nonlocal para
        if para:
            out.append(f"<p>{inline(' '.join(para))}</p>")
            para = []

    for line in text.strip().splitlines():
        s = line.strip()
        if not s:
            flush_para()
            if in_list:
                out.append("</ul>")
                in_list = False
            continue
        if s.startswith("## "):
            flush_para()
            if in_list:
                out.append("</ul>")
                in_list = False
            out.append(f"<h2>{inline(s[3:])}</h2>")
        elif s.startswith("- "):
            flush_para()
            if not in_list:
                out.append('<ul class="bullets">')
                in_list = True
            out.append(f"<li>{inline(s[2:])}</li>")
        else:
            para.append(s)
    flush_para()
    if in_list:
        out.append("</ul>")
    return "\n".join(out)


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


def build_blog_index(posts: list[dict]) -> str:
    if posts:
        items = "".join(
            '<a class="post-row" href="blog/' + p["slug"] + '.html">'
            f'<span class="post-row__date">{plain(p.get("date", ""))}</span>'
            '<span class="post-row__main">'
            f'<span class="post-row__title">{plain(p.get("title", p["slug"]))}</span>'
            f'<span class="post-row__summary">{plain(p.get("summary", ""))}</span>'
            "</span></a>"
            for p in posts
        )
    else:
        items = '<p class="note">No posts yet.</p>'
    return f"""
<section class="page-head">
  <div class="wrap">
    <div class="eyebrow">Blog</div>
    <h1>Notes</h1>
    <p class="lead">Short writing on building software, systems and the things between.</p>
  </div>
</section>

<section class="section">
  <div class="wrap posts">{items}</div>
</section>
"""


def build_blog_post(post: dict) -> str:
    return page(
        path="blog/" + post["slug"],
        title=post.get("title", post["slug"]) + " — Farelino Alexander Kim",
        description=post.get("summary", ""),
        active="blog.html",
        body=f"""
<article class="post">
  <div class="wrap wrap--narrow">
    <a class="back" href="../blog.html">← Blog</a>
    <div class="post__date">{plain(post.get("date", ""))}</div>
    <h1>{plain(post.get("title", post["slug"]))}</h1>
    <div class="post__body">{md_body(post["body"])}</div>
  </div>
</article>
""",
    )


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

    emit(
        "index.html",
        page(
            path="index.html",
            title="Farelino Alexander Kim — Software Engineering & AI systems",
            description=first(global_, "Tagline"),
            body=build_home(global_, copy, projects, acad),
            active="index.html",
        ),
    )
    emit(
        "about.html",
        page(
            path="about.html",
            title="About — Farelino Alexander Kim",
            description=first(copy["about"], "Career direction"),
            body=build_about(global_, copy, data["ABOUT LISTS"]),
            active="about.html",
        ),
    )
    emit(
        "projects.html",
        page(
            path="projects.html",
            title="Projects — Farelino Alexander Kim",
            description="Eight software projects: an autonomous AI agent, self-hosted tools and coursework.",
            body=build_projects(global_, projects),
            active="projects.html",
        ),
    )
    for i, slug in enumerate(PROJECT_ORDER):
        if "project/" + slug not in projects:
            print(f"missing project/{slug}", file=sys.stderr)
            return 1
        emit("projects/" + slug + ".html", build_project_detail(slug, i, projects))
    emit(
        "experience.html",
        page(
            path="experience.html",
            title="Experience — Farelino Alexander Kim",
            description="Professional roles and leadership: teaching assistant, church production director, HIMAFORKA president.",
            body=build_experience(data["EXPERIENCE"]),
            active="experience.html",
        ),
    )
    emit(
        "academia.html",
        page(
            path="academia.html",
            title="Academia — Farelino Alexander Kim",
            description="Awards, academic record and certifications from Tasikmalaya to Nanjing.",
            body=build_academia(acad, data["ACADEMIA PAGE"], copy),
            active="academia.html",
        ),
    )
    for i, slug in enumerate(ACADEMIA_ORDER):
        if "academia/" + slug not in acad:
            print(f"missing academia/{slug}", file=sys.stderr)
            return 1
        emit("academia/" + slug + ".html", build_academia_detail(slug, i, acad))
    emit(
        "creative.html",
        page(
            path="creative.html",
            title="Creative & Multimedia — Farelino Alexander Kim",
            description="Live production, audio, video, photography, graphic design and multimedia infrastructure.",
            body=build_creative(copy, data["CREATIVE"]),
            active="creative.html",
        ),
    )

    posts = load_posts()
    emit(
        "blog.html",
        page(
            path="blog.html",
            title="Blog — Farelino Alexander Kim",
            description="Notes on building software, systems and the things between.",
            body=build_blog_index(posts),
            active="blog.html",
        ),
    )
    for p in posts:
        emit("blog/" + p["slug"] + ".html", build_blog_post(p))

    print(f"built {len(written)} pages")
    return 0


if __name__ == "__main__":
    sys.exit(main())
