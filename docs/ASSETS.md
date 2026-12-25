# Assets inventory — what the site needs and what is already here

Two kinds of assets:

1. **Icons** — picture-based icons (SVG) instead of emoji. All in `assets/icons/`.
2. **Media slots** — the image placeholders the page builder renders
   (`media-slot` boxes in js/app.js): 10 project screenshots, 5 academia images.
   Where a slot has a real image, it is in `assets/media/`. Creative sections
   list live Google Drive links instead (see §2).

## 1. Icons — `assets/icons/` (34 files, all pulled)

Sources: brand marks from **Simple Icons** (CC0), except LinkedIn from
**Bootstrap Icons** (MIT, Simple Icons dropped the brand); UI/object icons from
**Lucide** (ISC). All are `viewBox="0 0 24 24"` except LinkedIn (16×16).

Every file uses `fill="currentColor"` or `stroke="currentColor"` — so inline
`<svg>` (or a CSS mask) picks up the text colour automatically. An `<img src>`
tag will NOT recolour it (an external SVG cannot see `currentColor`), so inline
the SVG when you want it to match text.

### Social / contact (footer links, hero buttons)

| file | for | source |
|---|---|---|
| `github.svg` | GitHub link (footer, `ucup1905ak`) | Simple Icons |
| `linkedin.svg` | LinkedIn link (footer) | Bootstrap Icons |
| `instagram.svg` | Instagram (`@farelino_alexander`) | Simple Icons |
| `mail.svg` | Email (`alexanderkimf@gmail.com`) | Lucide `mail` |
| `file-text.svg` | CV (PDF) link | Lucide `file-text` |
| `arrow-up-right.svg` | "Visit live site ↗" external-link marker | Lucide `arrow-up-right` |
| `external-link.svg` | alternate external-link icon | Lucide `external-link` |
| `globe.svg` | a website / "website" field | Lucide `globe` |
| `map-pin.svg` | location (Nanjing, China) | Lucide `map-pin` |

### Interface

| file | for | source |
|---|---|---|
| `menu.svg` | mobile nav button (`.nav__toggle`) | Lucide `menu` |

### Per project (9) — for the project cards / detail headers

| file | project | source |
|---|---|---|
| `cat.svg` | neko — Behavioural AGI Harness | Lucide `cat` |
| `brain.svg` | cordis — CORDIS / CORDIS Worm | Lucide `brain` |
| `heart-pulse.svg` | health — Health Tracker | Lucide `heart-pulse` |
| `wallet.svg` | money — Daily Expenses Notetaker | Lucide `wallet` |
| `list-checks.svg` | todo — Productivity App | Lucide `list-checks` |
| `puzzle.svg` | wordle — Wordle | Lucide `puzzle` |
| `messages-square.svg` | topic — Topic Cards | Lucide `messages-square` |
| `kanban.svg` | magernomore — MagerNoMore | Lucide `kanban` |
| `paw-print.svg` | pawhaven — PawHaven | Lucide `paw-print` |
| `store.svg` | iwik — Warung+ (IWIK) | Lucide `store` |

### Sections / pages

| file | for | source |
|---|---|---|
| `layers.svg` | Projects section | Lucide `layers` |
| `briefcase.svg` | Experience — Professional | Lucide `briefcase` |
| `users.svg` | Experience — Leadership | Lucide `users` |
| `graduation-cap.svg` | Academia — schools (smak, uajy, nxzu) | Lucide `graduation-cap` |
| `trophy.svg` | Academia — awards (PNC) | Lucide `trophy` |
| `award.svg` | Academia — awards (I-WEEK / weex-pos) | Lucide `award` |
| `notebook-pen.svg` | Blog | Lucide `notebook-pen` |
| `radio-tower.svg` | Creative 01 — Live production systems | Lucide `radio-tower` |
| `audio-lines.svg` | Creative 02 — Audio engineering | Lucide `audio-lines` |
| `video.svg` | Creative 03 — Video production | Lucide `video` |
| `camera.svg` | Creative 04 — Photography | Lucide `camera` |
| `pen-tool.svg` | Creative 05 — Graphic design | Lucide `pen-tool` |
| `palette.svg` | Creative 06 — Visual identities | Lucide `palette` |
| `church.svg` | Creative 07 — Church production | Lucide `church` |
| `server.svg` | Creative 08 — Multimedia infrastructure | Lucide `server` |

## 2. Media slots — `assets/media/`

Expected filename pattern (one per slug):
`project-<slug>.png` · `academia-<slug>.png` · `creative-<section>-1..3.png`

### Project screenshots (9) — 3 here, 6 missing

| slot file | status | source |
|---|---|---|
| `project-wordle.png` | **here** | live site screenshot (wordle.farelino.cloud, 1440×900, full page) |
| `project-topic.png` | **here** | live site screenshot (topic.farelino.cloud) |
| `project-cordis.png` | **here** | repo `ucup1905ak/cordis-worm` → `snapshot.png` |
| `project-iwik.png` | **here** | PyQt6 app itself, offscreen (`generateData.py` seed → `grab()` of the dashboard) |
| `project-health.png` | missing | live site needs GitHub sign-in (hq session) — capture while logged in |
| `project-money.png` | missing | site returns 404 (app parked) — capture from local app |
| `project-todo.png` | missing | site returns 502 (tunnel down) — capture from local app |
| `project-neko.png` | missing | dashboard is private — capture from local dashboard |
| `project-magernomore.png` | missing | desktop Java app — needs a screenshot |
| `project-pawhaven.png` | missing | coursework app — needs a screenshot |

### Academia images (5) — all missing

`academia-smak.png` (screenshot/photo/document of SMAK BPK PENABUR),
`academia-uajy.png` (Atma Jaya),
`academia-nxzu.png` (Nanjing Xiaozhuang University),
`academia-weex-pos.png` (I-WEEK #6 award/certificate),
`academia-pnc.png` (PNC award/certificate).

### Creative media — live Google Drive links

Creative sections no longer use image slots: each entry in the creative page HTML
`CREATIVE` carries `links: [[label, kind, url], …]`, rendered as a link list
(`creativeLinks()` in js/app.js). Source list:
`docs/creative_multimedia_portfolio_links.md` (URLs stripped of `?usp=`/`ouid`).
78 links wired: 02 audio (2), 03 video (14), 04 photography (22),
05 graphic design (17), 06 visual identities (16), 08 infrastructure (7).
Sections 01 (live production) and 07 (church) have no Drive files yet.

Inline embeds (4th link field `embed`): 12 image/logo thumbnails (`image`) + 5
video poster cards (`video`, thumbnail + play overlay linking to Drive).
Not embeddable: Drive `/preview` iframes render blank, `uc?export=view` is
ORB-blocked in browsers, so 2 audio files stay links; 6 files are not
link-shared (5 photos + 1 logo — sign-in page, need Viewer sharing); Banner
Prototype has no thumbnail.

Before publishing: several of those folders are `Anyone with link (Writer)` —
switch them to Viewer or copy exports into the read-only `Portofolio 2027`
folder (empty at import time).

## 3. Already in `assets/` (site-wide)

`portrait.jpg` (hero photo) · `og.png` (Open Graph image) · `favicon.svg` ·
`Farelino_Alexander_Kim_CV.pdf`.
