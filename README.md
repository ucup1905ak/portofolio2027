<div align="center">

<h1>portofolio2027</h1>

![HTML](https://img.shields.io/badge/HTML-plain-e34f26?style=flat-square)
![CSS](https://img.shields.io/badge/CSS-hand--written-1572b6?style=flat-square)
![JS](https://img.shields.io/badge/JS-plain%20classic%20scripts-f7df1e?style=flat-square)

*Static personal portfolio for Farelino Alexander Kim — plain HTML, CSS and JS, no build step.*

</div>

---

## What it is

A static portfolio (23 pages) served from GitHub Pages. Every route is a complete static HTML file: nav, page content, footer all baked in. `js/motion.js` (scroll reveal, hover glow, reading bar) and `js/nav.js` (mobile menu) are the only scripts, and the pages read fine with JavaScript off. No backend, no framework, no database, no client-side rendering, no build tool.

- **Home** — hero with portrait, Now strip, featured work
- **About** — intro, summary, specializations, skills, beyond academics
- **Projects** — 10 project cards + 10 detail pages (Experience Documentation blocks)
- **Experience** — professional and leadership timelines
- **Academia** — awards, horizontal academic timeline, story, certifications + 5 detail pages
- **Creative** — 8 subsection rows, each listing its Google Drive asset links
- **Blog** — static posts in `blog.html` + one HTML file per post under `blog/`

## Commands

| Command | What it does |
|---|---|
| open `index.html` | Works straight from disk (`file://`) — no server, no build step, no JS rendering |

Deploying is just pushing to `main` — GitHub Pages serves the files as they are.

## Styles

- `css/style.css` is the entry point: it only `@import`s the modules — the dependency map (what each file needs, and the cascade order) is at the top of that file.
- Every rule uses the variables in `css/tokens.css` (`--bg`, `--ink`, `--line`, `--s-6`, `--r-3`, `--t-fast`, …); a palette change is a change in that file alone.
- The layout is mobile-first: single column by default, then `min-width` media queries widen grids and split the hero. Phones (`max-width: 560px`) get a tighter gutter (`--gutter: 20px`), less section padding, smaller headings, stacked pager/footer and taller tap targets; the nav collapses to a `menu` button under 820px (`js/nav.js`).
- The only JS: `js/nav.js` (mobile menu) and `js/motion.js`; JS-side styling lives in `js/motion.js`: it sets state only — `.reveal` → `.is-in` on scroll (IntersectionObserver), `.is-hover` + `--mx/--my` on pointer move, `--scroll` on `:root` for the reading progress line under the nav. The transitions are in `css/animations.css`; with `prefers-reduced-motion` the reveal is skipped.

## Editing the content

- The **HTML files are the live content** — edit the text directly in the `.html` file for that page. `content.md` and `posts/*.md` are the same copy in readable Markdown, kept as the reference draft; the site does not read them.
- `content.md` and `posts/*.md` are the same copy in readable Markdown, kept as the reference draft; the site does not read them.
- Icons are inline `<svg>` in the HTML; sources live in `assets/icons/`.
- A project detail page shows a real screenshot when the entry's `image` is set to a file in `assets/media/` (for example `project-iwik.png`); without it the page shows the dashed placeholder.

## Layout

```
portofolio2027/
+-- content.md        readable copy of the site copy (reference only)
+-- posts/            blog posts in Markdown (reference only)
+-- css/style.css     entry: @imports the modules below (dependency map on top)
+-- css/tokens.css    CSS variables (colour, type, space, radii, motion)
+-- css/base.css      reset, typography, focus
+-- css/layout.css    wrap, section, page-head, prose grid
+-- css/components.css  nav, buttons, cards, doc blocks, timeline, blog, footer
+-- css/pages.css     home hero, Now strip
+-- css/animations.css  scroll reveal, hover spotlight, reading progress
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
