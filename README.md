<div align="center">

<h1>portofolio2027</h1>

![HTML](https://img.shields.io/badge/HTML-plain-e34f26?style=flat-square)
![CSS](https://img.shields.io/badge/CSS-hand--written-1572b6?style=flat-square)
![JS](https://img.shields.io/badge/JS-plain%20classic%20scripts-f7df1e?style=flat-square)

*Static personal portfolio for Farelino Alexander Kim — plain HTML, CSS and JS, no build step.*

</div>

---

## What it is

A static portfolio (23 pages) served from GitHub Pages. Every route is a small HTML shell (head, nav, footer, `<main data-page="…">`) plus the data files in `data/`; `js/app.js` renders the page body in the browser from `data/content.js` and `data/posts.js`. No backend, no framework, no database, no build tool.

- **Home** — hero with portrait, Now strip, featured work
- **About** — intro, summary, specializations, skills, beyond academics
- **Projects** — 10 project cards + 10 detail pages (Experience Documentation blocks)
- **Experience** — professional and leadership timelines
- **Academia** — awards, horizontal academic timeline, story, certifications + 5 detail pages
- **Creative** — 8 subsection rows, each listing its Google Drive asset links (`links` in `data/content.js`)
- **Blog** — static posts listed in `data/posts.js` (`blog/<slug>.html` shells)

## Commands

| Command | What it does |
|---|---|
| open `index.html` | Works straight from disk (`file://`) — no server, no build step |

Deploying is just pushing to `main` — GitHub Pages serves the files as they are.

## Styles

- `css/style.css` is the entry point: it only `@import`s the modules — the dependency map (what each file needs, and the cascade order) is at the top of that file.
- Every rule uses the variables in `css/tokens.css` (`--bg`, `--ink`, `--line`, `--s-6`, `--r-3`, `--t-fast`, …); a palette change is a change in that file alone.
- The layout is mobile-first: single column by default, then `min-width` media queries widen grids and split the hero. Phones (`max-width: 560px`) get a tighter gutter (`--gutter: 20px`), less section padding, smaller headings, stacked pager/footer and taller tap targets; the nav collapses to a `menu` button under 820px (`js/nav.js`).
- JS-side styling lives in `js/motion.js`: it sets state only — `.reveal` → `.is-in` on scroll (IntersectionObserver), `.is-hover` + `--mx/--my` on pointer move, `--scroll` on `:root` for the reading progress line under the nav. The transitions are in `css/animations.css`; with `prefers-reduced-motion` the reveal is skipped.

## Editing the content

- The live data is **`data/content.js`** (page copy, project/academia detail blocks, experience, creative) and **`data/posts.js`** (blog posts) — plain scripts that assign `window.SITE_CONTENT` / `window.SITE_POSTS`, loaded by `js/app.js`. `.js` rather than `.json` so the site runs from `file://`, where `fetch()` and ES modules are blocked.
- `content.md` and `posts/*.md` are the same copy in readable Markdown, kept as the reference draft; the site does not read them.
- `data/icons.js` maps icon name → SVG source (`window.SITE_ICONS`, copied from `assets/icons/*.svg`).
- A project detail page shows a real screenshot when the entry's `image` is set to a file in `assets/media/` (for example `project-iwik.png`); without it the page shows the dashed placeholder.

## Layout

```
portofolio2027/
+-- content.md        readable copy of the site copy (reference; the site reads data/content.js)
+-- posts/            blog posts in Markdown (reference; the site reads data/posts.js)
+-- data/             content.js, posts.js, icons.js (what the site actually loads)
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
+-- assets/           portrait, favicon, OG image, CV PDF, icons/, media/
+-- *.html            HTML shells (one per route)
+-- docs/PLANNING.md  open items
```

## Docs

- [docs/PLANNING.md](docs/PLANNING.md) — what is done, what is open
- [docs/ASSETS.md](docs/ASSETS.md) — icons + media slots: what the site needs, what is pulled, what is still missing
- [CHANGELOG.md](CHANGELOG.md) — versions
- Parent project docs: `../PRD.md`, `../SITEMAP.md`, `../WIREFRAME.md` (design reference superseded by this build)
