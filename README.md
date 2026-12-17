<div align="center">

<h1>portofolio2027</h1>

![HTML](https://img.shields.io/badge/HTML-plain-e34f26?style=flat-square)
![CSS](https://img.shields.io/badge/CSS-hand--written-1572b6?style=flat-square)
![JS](https://img.shields.io/badge/JS-ES%20modules-f7df1e?style=flat-square)
![Python](https://img.shields.io/badge/build-Python%203-3776ab?style=flat-square)

*Static personal portfolio for Farelino Alexander Kim — plain HTML, CSS and JS.*

</div>

---

## What it is

A static portfolio (21 pages) built by a single Python script from one Markdown content file. No backend, no framework, no database. The site runs from any static host and opens directly from disk.

- **Home** — hero with portrait, Now strip, featured work
- **About** — intro, summary, specializations, skills, beyond academics
- **Projects** — 8 project cards + 8 detail pages (six Experience Documentation blocks)
- **Experience** — professional and leadership timelines
- **Academia** — awards, horizontal academic timeline, story, certifications + 5 detail pages
- **Creative** — 8 subsection cards with media placeholders
- **Blog** — static posts: `posts/<slug>.md` → `blog/<slug>.html`

## Commands

| Command | What it does |
|---|---|
| `python build.py` | Regenerate every HTML page from `content.md` and `posts/*.md` |
| `python -m http.server 8791` | Preview locally at http://127.0.0.1:8791 (needed for the ES module nav script) |

## Working on content

- Page copy, project detail blocks, experience entries and academia details live in **`content.md`**.
- Blog posts: add `posts/<slug>.md` with `title`, `date`, `summary` front matter, then run `python build.py`.
- Lines containing `[add` are dropped by the build — put a real fact there or delete the line.
- Generated pages (`*.html`, `projects/`, `academia/`, `blog/`) are committed; edit `content.md`, not the HTML.

## Layout

```
portofolio2027/
+-- build.py          content.md + posts/*.md -> HTML
+-- content.md        all site copy (source of truth)
+-- posts/            blog posts (Markdown)
+-- css/style.css     the whole stylesheet
+-- js/nav.js         mobile menu toggle
+-- assets/           portrait, favicon, OG image, CV PDF
+-- *.html            generated pages
+-- docs/PLANNING.md  open items
```

## Docs

- [docs/PLANNING.md](docs/PLANNING.md) — what is done, what is open
- [CHANGELOG.md](CHANGELOG.md) — versions
- Parent project docs: `../PRD.md`, `../SITEMAP.md`, `../WIREFRAME.md` (design reference superseded by this build)
