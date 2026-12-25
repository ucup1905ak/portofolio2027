# Changelog

Keep a Changelog format, SemVer.

## [1.9.0] - 2026-12-25

### Changed
- Pages are now fully pre-baked static HTML: every route contains its complete `<main>` content (icons inlined, `ROOT` prefixes resolved). Client-side renderer `js/app.js` and the `data/content.js` / `posts.js` / `icons.js` data files are deleted; `js/motion.js` and `js/nav.js` are the only scripts left and run on the baked DOM (`motion.js` calls `initMotion()` itself). With JavaScript disabled all 24 pages still show their full text.

## [1.8.0] - 2026-12-25

### Changed
- Site now opens straight from disk (`file://`): `data/content.json` / `posts.json` / `icons.json` became classic scripts `data/content.js` / `posts.js` / `icons.js` assigning `window.SITE_CONTENT` / `SITE_POSTS` / `SITE_ICONS`; the HTML shells load `js/app.js` and `js/nav.js` as `defer` scripts instead of ES modules; `js/motion.js` is loaded by `boot()` as a classic script. `fetch()` and `type="module"` are blocked on `file://`, which is why only the header and footer rendered before. No build step added.

### Fixed
- New blog post got slug `this-is-farel` (was `This is Farel`, not a valid URL) and shell `blog/this-is-farel.html`.

## [1.7.1] - 2026-12-24

### Added
- Inline media on the Creative page: 12 public image/logo thumbnails (`drive.google.com/thumbnail?id=…&sz=w1200`, loaded and verified in Chromium) and 5 video poster cards (thumbnail + play overlay, link opens the file on Drive). Data: 4th link field `embed` = `image` | `video`; `creativeMedia()` in js/app.js.

### Known limits
- Videos could not be embedded as players: Drive `/preview` iframes render blank here and `uc?export=view` is ORB-blocked in browsers, so videos are poster cards that link out.
- Audio (2 mp3) is not embedded for the same reason — `uc?export=view` will not play in an `<audio>` tag; left as links.
- 6 files (5 photography JPGs + 1 HIMAFORKA logo) are not link-shared — thumbnail/uc return a Google sign-in page — so they stay as plain links and visitors will hit sign-in; owners need `Anyone with link (Viewer)`.
- Banner Prototype Tanggal-01 has no Drive thumbnail and its `uc` view is ORB-blocked — left as a link.

## [1.7.0] - 2026-12-24

### Added
- Creative page lists real Google Drive assets: 78 links across 6 sections (02 audio, 03 video, 04 photography, 05 graphic design, 06 visual identities, 08 infrastructure), from `docs/creative_multimedia_portfolio_links.md`; URL query strings (`?usp=`, `ouid`) stripped. Data field: `links: [[label, kind, url]]` on `CREATIVE` entries (`creativeLinks()` in js/app.js). Sections 01 and 07 have no Drive files yet.
- `content.md` CREATIVE entries carry matching `- link: label | kind | url` lines.

### Changed
- Creative rows drop the placeholder `media-strip`; `.creative` / `.creative__body` use `minmax(0, 1fr)` + `min-width: 0` so long link labels no longer overflow on phones (fixes the pre-existing 560px media-strip overflow).

## [1.6.0] - 2026-12-24

### Added
- Mobile layout pass: phone gutter + section rhythm (`--gutter: 20px`, `--s-9: 40px`), smaller hero/page headings, hero photo fixed (`height: auto` so the `height="1467"` attribute no longer makes it 1467px tall; 4:5 on phones), phone padding for page-head / cards / doc blocks, stacked pager and footer, taller tap targets, no hover lift on touch screens, dropdown shadow + scroll, menu closes on outside tap / Escape / link tap, `viewport-fit=cover` + safe-area padding in `.wrap`.
- Detail pages render a real screenshot when the entry has `image:` (`.media` figure); Warung+ (IWIK) now shows `assets/media/project-iwik.png`.

### Removed
- `build.py` — the HTML shells and `data/*.json` are committed static files now; the site has no build step. `content.md` / `posts/*.md` stay as the readable reference copy.

## [1.5.0] - 2026-12-24

### Added
- Project entry #10: Warung+ (IWIK) — the I-WEEK #6 point-of-sale desktop app (Python/PyQt6/SQLite); `project-iwik.png` screenshot; new `store` icon; GitHub links now read "View source on GitHub ↗".

## [1.4.0] - 2026-12-24

### Changed
- New palette "Jinling Ink & Copper + Glass Metal" applied through `css/tokens.css`: canvas `#0F1115`, surface `#171A21`, text `#ECEAE4`, muted `#9AA0AC`, border `#262836`, accent `#C97A4B`, nav glass `rgba(100,112,130,0.28)` + `blur(12px)`.
- Accent wiring: primary button, `chip--status`, reading-progress line, quote rule, award-card rule, Now-strip rule, hero Chinese name, hover spotlight glow. Cards now sit on the `--wash` surface. `color-scheme: dark` on `<html>`.

## [1.3.0] - 2026-12-24

### Added
- Inline SVG icons wired through the site: footer links (mail, linkedin, github, instagram, CV), nav menu button, hero buttons, project cards + detail pages, academia award cards + school cards + detail, experience group eyebrows, creative section rows, page eyebrows.
- `data/icons.json` — build.py copies `assets/icons/*.svg` into it; `icon(name)` in js/app.js inlines one; `.icon` rules added to css/components.css; shell footer links get icons via build.py's `icon()` helper. New footer link: Instagram.

## [1.2.1] - 2026-12-24

### Changed
- Documentation pass, no behaviour change: every function and non-obvious variable in `build.py`, `js/app.js`, `js/motion.js` and `js/nav.js` carries a comment block; `css/tokens.css` documents each variable; `css/style.css` lists the class naming conventions and the JS-added classes.

## [1.2.0] - 2026-12-24

### Changed
- Stylesheet split into modules: `css/style.css` is an entry point that `@import`s `tokens.css`, `base.css`, `layout.css`, `components.css`, `pages.css`, `animations.css`; dependency map at the top of `style.css`.
- Colours, type sizes, spacing, radii and durations moved to CSS custom properties in `css/tokens.css` and used across the modules.

### Added
- `js/motion.js`: scroll reveal (IntersectionObserver), reading-progress line (`--scroll`), hover spotlight on cards (`.is-hover`, `--mx`/`--my`); transitions in `css/animations.css`, skipped under `prefers-reduced-motion`.

## [1.1.0] - 2026-12-24

### Changed
- Client-side rendering: `build.py` now writes `data/content.json` and `data/posts.json` from `content.md` and `posts/*.md`, and `js/app.js` renders each route from that JSON. The HTML files are thin shells (head, nav, footer, `<main data-page>`).
- Added the Topic Cards project (`topic.farelino.cloud`) — nine projects.

### Added
- `data/content.json`, `data/posts.json`, `js/app.js`.

## [1.0.0] - 2026-12-18

### Added
- Static portfolio generated by `build.py` from `content.md`: Home, About, Projects (+8 detail pages), Experience, Academia (+5 detail pages), Creative, Blog (+ post template).
- White background / dark ink theme; Helvetica with monospace labels; large portrait hero on the front page.
- Static blog: `posts/<slug>.md` rendered to `blog/<slug>.html` with an index page.
- Résumé PDF (`assets/Farelino_Alexander_Kim_CV.pdf`), favicon SVG, Open Graph image.
- Research-approved PRD additions: status chips on cards, one-line outcome at the top of each detail page, image placeholder slots, `prefers-reduced-motion` support.
