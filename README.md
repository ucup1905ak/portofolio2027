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

A static portfolio (22 pages) served from GitHub Pages. `build.py` turns one Markdown file (`content.md`) and `posts/*.md` into JSON (`data/content.json`, `data/posts.json`) plus one thin HTML shell per route; `js/app.js` renders each page in the browser from that JSON. No backend, no framework, no database.

- **Home** — hero with portrait, Now strip, featured work
- **About** — intro, summary, specializations, skills, beyond academics
- **Projects** — 9 project cards + 9 detail pages (six Experience Documentation blocks)
- **Experience** — professional and leadership timelines
- **Academia** — awards, horizontal academic timeline, story, certifications + 5 detail pages
- **Creative** — 8 subsection cards with media placeholders
- **Blog** — static posts: `posts/<slug>.md` → `blog/<slug>.html`

## Commands

| Command | What it does |
|---|---|
| `python build.py` | Parse `content.md` and `posts/*.md` -> `data/*.json`, and rewrite the HTML shells |
| `python -m http.server 8791` | Preview locally at http://127.0.0.1:8791 (the fetch of `data/*.json` needs http, not `file://`) |

## Styles

- `css/style.css` is the entry point: it only `@import`s the modules — the dependency map (what each file needs, and the cascade order) is at the top of that file.
- Every rule uses the variables in `css/tokens.css` (`--ink`, `--line`, `--s-6`, `--r-3`, `--t-fast`, …).
- JS-side styling lives in `js/motion.js`: it sets state only — `.reveal` → `.is-in` on scroll (IntersectionObserver), `.is-hover` + `--mx/--my` on pointer move, `--scroll` on `:root` for the reading progress line under the nav. The transitions are in `css/animations.css`; with `prefers-reduced-motion` the reveal is skipped.

## Working on content

- Page copy, project detail blocks, experience entries and academia details live in **`content.md`**.
- Blog posts: add `posts/<slug>.md` with `title`, `date`, `summary` front matter, then run `python build.py`.
- Lines containing `[add` are dropped by the build — put a real fact there or delete the line.
- Generated files (`data/*.json`, the `*.html` shells) are committed; edit `content.md`, not the HTML or JSON.

## Layout

```
portofolio2027/
+-- build.py          content.md + posts/*.md -> data/*.json + HTML shells
+-- content.md        all site copy (source of truth)
+-- posts/            blog posts (Markdown)
+-- data/             content.json, posts.json (generated)
+-- css/style.css     entry: @imports the modules below (dependency map on top)
+-- css/tokens.css    CSS variables (colour, type, space, radii, motion)
+-- css/base.css      reset, typography, focus
+-- css/layout.css    wrap, section, page-head, prose grid
+-- css/components.css  nav, buttons, cards, doc blocks, timeline, blog, footer
+-- css/pages.css     home hero, Now strip
+-- css/animations.css  scroll reveal, hover spotlight, reading progress
+-- js/app.js         client renderer: page from data-page + JSON
+-- js/motion.js      scroll/hover animation + JS-set CSS state
+-- js/nav.js         mobile menu toggle
+-- assets/           portrait, favicon, OG image, CV PDF
+-- *.html            HTML shells (one per route)
+-- docs/PLANNING.md  open items
```

## Docs

- [docs/PLANNING.md](docs/PLANNING.md) — what is done, what is open
- [docs/ASSETS.md](docs/ASSETS.md) — icons + media slots: what the site needs, what is pulled, what is still missing
- [CHANGELOG.md](CHANGELOG.md) — versions
- Parent project docs: `../PRD.md`, `../SITEMAP.md`, `../WIREFRAME.md` (design reference superseded by this build)
