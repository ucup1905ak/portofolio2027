// js/app.js — client-side renderer for every page of the site.
//
// HOW A PAGE LOADS
//   1. The HTML shell (<main id="app" data-page="…" data-root="…">) is static.
//   2. This script reads data-page and data-root, then loads the data files
//      in data/: data/content.js + data/posts.js + data/icons.js, which assign
//      window.SITE_CONTENT / SITE_POSTS / SITE_ICONS. They are plain scripts,
//      not JSON, so the site also runs straight from disk (file:// blocks
//      fetch() and ES modules).
//      js/motion.js is loaded the same way as a classic script (initMotion).
//   3. One build*() function per page type turns that data into an HTML string.
//   4. The string is put into <main>, then initMotion() (js/motion.js) wires
//      up scroll reveal + hover effects.
//
// PAGE TYPES (the data-page values, set on each HTML shell's <main>):
//   "home"            -> buildHome()            (index.html)
//   "about"           -> buildAbout()           (about.html)
//   "projects"        -> buildProjects()        (projects.html)
//   "project:<slug>"  -> buildProjectDetail()   (projects/<slug>.html)
//   "experience"      -> buildExperience()      (experience.html)
//   "academia"        -> buildAcademia()        (academia.html)
//   "academia:<slug>" -> buildAcademiaDetail()  (academia/<slug>.html)
//   "creative"        -> buildCreative()        (creative.html)
//   "blog"            -> buildBlogIndex()       (blog.html)
//   "post:<slug>"     -> buildBlogPost()        (blog/<slug>.html)
//
// DATA SHAPE (from data/content.json):
//   D["GLOBAL"]          {field: [value]}                    site-wide copy
//   D["PAGE COPY"]       {page: entry}                       copy for home/about/creative/story
//   D["PROJECTS"]        {"project/<slug>": entry}
//   D["ACADEMIA DETAIL"] {"academia/<slug>": entry}
//   D["ACADEMIA PAGE"]   {"recognition": entry, "certifications": entry}
//   D["EXPERIENCE"]      {"experience/<slug>": entry}
//   D["CREATIVE"]        {"creative/<nn-name>": entry}
//   D["ORDER"]           {"projects": [...], "academia": [...]}  display order
//   entry = { meta: {field: [value]}, blocks: {name: [[field, value]]}, items: [[field, value]] }
//   creative entries also carry links: [[label, kind, url, embed]]
//   (Google Drive assets; embed = "" | "image" | "video")
//   posts (data/posts.json) = [{slug, title, date, summary, body}]

// --- element + the two data attributes the shell provides -------------------
const app = document.getElementById("app");      // the <main id="app"> to fill
const ROOT = app.dataset.root || "";              // "" at the root, "../" one folder down
const PAGE = app.dataset.page || "";              // which page builder to run (see table above)

// ICONS = data/icons.json: {name: "<svg …>"} — copied from assets/icons/*.svg.
// Filled by boot() before any builder runs.
let ICONS = {};

// icon(name, cls="") — inline one SVG icon. Wrapped in <span class="icon">
// (css: 1em square, currentColor, so it inherits the text colour/size).
// Unknown name -> "" (nothing is rendered).
function icon(name, cls = "") {
  const svg = ICONS[name];
  return svg ? `<span class="icon${cls ? " " + cls : ""}" aria-hidden="true">${svg}</span>` : "";
}

// Icon maps (which icon belongs to which page item). Names must exist in
// assets/icons/. See docs/ASSETS.md for the full icon list.
const PROJECT_ICONS = {
  neko: "cat", iwik: "store", cordis: "brain", health: "heart-pulse", money: "wallet",
  todo: "list-checks", wordle: "puzzle", topic: "messages-square",
  magernomore: "kanban", pawhaven: "paw-print",
};
const ACADEMIA_ICONS = {
  smak: "graduation-cap", uajy: "graduation-cap", nxzu: "graduation-cap",
  "weex-pos": "award", pnc: "trophy",
};
const CREATIVE_ICONS = {
  "01": "radio-tower", "02": "audio-lines", "03": "video", "04": "camera",
  "05": "pen-tool", "06": "palette", "07": "church", "08": "server",
};

// --- tiny helpers ------------------------------------------------------------

// esc(s) — escape text for HTML elements: & < > become entities, null -> "".
const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
// plain(s) — esc() plus " -> &quot;. Use it for text placed inside attributes
// (href="…", alt="…"). Use esc()/inline() for text between tags.
const plain = (s) => esc(s).replace(/"/g, "&quot;");

// inline(text) — the tiny Markdown subset content.md uses, safe for HTML:
//   **bold** -> <strong>, `code` -> <code>, [label](https://…) -> <a>,
//   and bare https://… URLs become links. Everything is escaped first.
function inline(text) {
  let t = esc(text);
  t = t.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
  t = t.replace(/`(.+?)`/g, "<code>$1</code>");
  t = t.replace(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g, '<a href="$2">$1</a>');
  t = t.replace(/(?<!href=")(https?:\/\/[^\s<)]+)/g, '<a href="$1">$1</a>');
  return t;
}

// first(mapping, key, default="") — the first value of a meta field.
// meta is {field: [values]} (every repeated line appends to the list), so the
// renderer always reads meta fields through this. Missing -> default.
const first = (m, k, d = "") => (m && m[k] && m[k].length ? m[k][0] : d);

// chip(text, cls="") — one pill: <span class="chip [cls]">text</span>.
// cls "chip--status" is the outlined (ink) flavour.
function chip(text, cls = "") {
  return `<span class="chip${cls ? " " + cls : ""}">${plain(text)}</span>`;
}

// chipsFor(meta) — the chip row for a project/academia card:
//   status (if any) as a chip--status, then the "stack" string split on commas
//   into plain chips. Example stack in content.md: "Python, SQLite FTS5, MCP".
// Returns "" when there is nothing to show.
function chipsFor(meta) {
  let out = "";
  const status = first(meta, "status");
  if (status) out += chip(status, "chip--status");
  const stack = first(meta, "stack");
  if (stack) out += stack.split(",").map((s) => s.trim()).filter(Boolean).map((s) => chip(s)).join("");
  return out ? `<div class="chips">${out}</div>` : "";
}

// docBlocks(blocks, skip=["Outcome"]) — renders the #### blocks of a detail
// page as <section class="doc-section"> lists. blocks is {name: [[field,value]]}.
// Rows whose field is in `skip` are dropped (Outcome is shown in the callout
// above the list, not repeated here). A null field prints without the .field
// label. Returns "" when everything was skipped.
function docBlocks(blocks, skip = ["Outcome"]) {
  let out = "";
  for (const [name, rows] of Object.entries(blocks || {})) {
    const shown = rows.filter(([f]) => !skip.includes(f));
    if (!shown.length) continue;
    const items = shown
      .map(([f, v]) => `<li>${f ? `<span class="field">${plain(f)}</span>` : ""}${inline(v)}</li>`)
      .join("");
    out += `<section class="doc-section"><h3>${plain(name)}</h3><ul class="doc-list">${items}</ul></section>\n`;
  }
  return out;
}

// outcomeOf(entry) — the one-line "Outcome" summary of a detail page:
// the "Outcome" row inside blocks["Results & Achievements"], else meta.outcome,
// else "". (buildProjectDetail() falls back further to the first result row.)
function outcomeOf(entry) {
  for (const [f, v] of entry.blocks["Results & Achievements"] || []) {
    if (f === "Outcome") return v;
  }
  return first(entry.meta, "outcome");
}

// pager(labels, items, idx, folder) — previous / next links for a detail page.
//   labels : {slug: title} for link text
//   items  : the ORDER array (["neko", …]) — its index gives prev/next
//   idx    : index of the current slug in items
//   folder : "projects" or "academia"
// ROOT prefixes the href so it works from a one-level-deep page (../projects/…).
function pager(labels, items, idx, folder) {
  let links = "";
  if (idx > 0) {
    const prev = items[idx - 1];
    links += `<a class="pager__prev" href="${ROOT}${folder}/${prev}.html">← ${plain(labels[prev] || prev)}</a>`;
  }
  if (idx < items.length - 1) {
    const next = items[idx + 1];
    links += `<a class="pager__next" href="${ROOT}${folder}/${next}.html">${plain(labels[next] || next)} →</a>`;
  }
  return links ? `<nav class="pager" aria-label="Previous and next">${links}</nav>` : "";
}

// ---------------------------------------------------------------- pages

// buildHome(D) — index.html: hero (portrait, tagline, three buttons), the
// "Now" strip (three items from D["PAGE COPY"].home.meta, keys "Now strip 1..3")
// and three featured cards: two projects + the weex-pos award, hard-coded here.
function buildHome(D) {
  const G = D["GLOBAL"];
  const copy = D["PAGE COPY"];
  const projects = D["PROJECTS"];
  const acad = D["ACADEMIA DETAIL"];
  const c = copy.home.meta;
  let now = "";
  for (const i of [1, 2, 3]) {
    now +=
      '<div class="now__item">' +
      `<div class="eyebrow">${plain(first(c, `Now strip ${i} label`))}</div>` +
      `<div class="now__title">${plain(first(c, `Now strip ${i} title`))}</div>` +
      `<div class="now__detail">${plain(first(c, `Now strip ${i} detail`))}</div>` +
      "</div>";
  }
  const cards = [
    ["projects/neko.html", projects["project/neko"], "", "cat"],
    ["projects/health.html", projects["project/health"], "", "heart-pulse"],
    ["academia/weex-pos.html", acad["academia/weex-pos"], first(acad["academia/weex-pos"].meta, "badge"), "award"],
  ];
  let featured = "";
  for (const [href, entry, badge, iconName] of cards) {
    const meta = entry.meta;
    const title = first(meta, "title");
    const summary = first(meta, "summary") || first(meta, "one-liner");
    const top = first(meta, "status")
      ? chipsFor(meta)
      : badge ? `<div class="chips">${chip(badge, "chip--status")}</div>` : "";
    featured +=
      `<a class="card" href="${href}">${top}` +
      icon(iconName, "card__icon") +
      `<h3 class="card__title">${plain(title)}</h3>` +
      `<p class="card__summary">${plain(summary)}</p>` +
      '<span class="card__more">View →</span></a>';
  }
  return `
<section class="hero">
  <div class="wrap hero__grid">
    <div class="hero__head">
      <div class="eyebrow">Software Engineering · ${plain(first(G, "Location"))}</div>
      <h1 class="hero__name">Farelino<br>Alexander Kim</h1>
      <div class="hero__cn">金卫天</div>
    </div>
    <div class="hero__photo">
      <img src="${ROOT}assets/portrait.jpg" alt="Portrait of Farelino Alexander Kim" width="1100" height="1467">
    </div>
    <div class="hero__body">
      <p class="hero__role">Informatics student · Software developer</p>
      <p class="hero__tagline">${plain(first(G, "Tagline"))}</p>
      <p class="hero__intro">${plain(first(G, "Intro"))}</p>
      <div class="buttons">
        <a class="btn btn--primary" href="${ROOT}projects.html">${icon("layers")}Projects</a>
        <a class="btn" href="${ROOT}academia.html">${icon("graduation-cap")}Academia</a>
        <a class="btn" href="mailto:${plain(first(G, "Email"))}">${icon("mail")}Email</a>
      </div>
    </div>
  </div>
</section>

<section class="section">
  <div class="wrap">
    <div class="eyebrow">Now</div>
    <div class="now">${now}</div>
  </div>
</section>

<section class="section section--top-rule">
  <div class="wrap">
    <div class="section__head">
      <div class="eyebrow">Featured work</div>
      <a class="link-more" href="${ROOT}projects.html">All projects →</a>
    </div>
    <div class="cards">${featured}</div>
  </div>
</section>
`;
}

// buildAbout(D) — about.html: intro + summary, specialization list,
// skills (lists.skills.meta.label[i] paired with .body[i]), and
// "beyond academics" (lists.beyond.items) + the philosophy quote.
// Each row in ABOUT LISTS is [field, value]; field is the label line.
function buildAbout(D) {
  const copy = D["PAGE COPY"];
  const lists = D["ABOUT LISTS"];
  const c = copy.about.meta;
  const specs = ((lists.specializations || {}).items || []).map(([, v]) => `<li>${inline(v)}</li>`).join("");
  const skills = lists.skills || {};
  const labels = (skills.meta && skills.meta.label) || [];
  const bodies = (skills.meta && skills.meta.body) || [];
  const skillsHtml = labels
    .map((l, i) =>
      '<div class="skill">' +
      `<div class="skill__label">${inline(l)}</div>` +
      `<div class="skill__body">${inline(bodies[i] || "")}</div>` +
      "</div>")
    .join("");
  const beyondHtml = ((lists.beyond || {}).items || [])
    .map(([f, v]) => `<div class="skill"><div class="skill__label">${inline(f ?? "")}</div><div class="skill__body">${inline(v)}</div></div>`)
    .join("");
  return `
<section class="page-head">
  <div class="wrap">
    <div class="eyebrow">About</div>
    <h1>Farelino Alexander Kim <span class="cn">金卫天</span></h1>
    <p class="lead">${plain(first(c, "Intro"))}</p>
  </div>
</section>

<section class="section">
  <div class="wrap prose-grid">
    <div class="eyebrow">Summary</div>
    <div>
      <p>${plain(first(c, "Summary"))}</p>
      <p class="muted">${plain(first(c, "Career direction"))}</p>
    </div>
  </div>
</section>

<section class="section">
  <div class="wrap prose-grid">
    <div class="eyebrow">Specialization</div>
    <ol class="numbered">${specs}</ol>
  </div>
</section>

<section class="section">
  <div class="wrap prose-grid">
    <div class="eyebrow">Skills &amp; Competencies</div>
    <div class="skills">${skillsHtml}</div>
  </div>
</section>

<section class="section">
  <div class="wrap prose-grid">
    <div class="eyebrow">Beyond academics</div>
    <div>
      <div class="skills">${beyondHtml}</div>
      <blockquote class="quote">${plain(first(c, "Philosophy"))}</blockquote>
    </div>
  </div>
</section>
`;
}

// buildProjects(D) — projects.html: one card per slug in D["ORDER"].projects,
// in that order. Card = chips (status/stack) + title + summary + "Read more".
// Detail pages exist at projects/<slug>.html for the same slugs.
function buildProjects(D) {
  const projects = D["PROJECTS"];
  const order = D["ORDER"].projects;
  let cards = "";
  for (const slug of order) {
    const meta = projects["project/" + slug].meta;
    cards +=
      `<a class="card" href="projects/${slug}.html">${chipsFor(meta)}` +
      icon(PROJECT_ICONS[slug], "card__icon") +
      `<h3 class="card__title">${plain(first(meta, "title"))}</h3>` +
      `<p class="card__summary">${plain(first(meta, "summary"))}</p>` +
      '<span class="card__more">Read more →</span></a>';
  }
  return `
<section class="page-head">
  <div class="wrap">
    <div class="eyebrow">${icon("layers")}Projects</div>
    <h1>Things I build and ship</h1>
    <p class="lead">Ten projects, from a running autonomous agent to coursework. Each opens with what it does, how it was built and what came out of it.</p>
  </div>
</section>

<section class="section">
  <div class="wrap">
    <div class="cards cards--2">${cards}</div>
    <p class="note">Private repositories are available as a demo on request.</p>
  </div>
</section>
`;
}

// buildProjectDetail(D, slug) — projects/<slug>.html: back link, chips, title,
// summary, optional "Visit live site" button (meta.link), the Outcome callout,
// a media placeholder, then all doc blocks and the pager.
// slug is the part after "project:" in data-page.
function buildProjectDetail(D, slug) {
  const projects = D["PROJECTS"];
  const order = D["ORDER"].projects;
  const idx = order.indexOf(slug);
  const entry = projects["project/" + slug];
  const meta = entry.meta;
  const blocks = entry.blocks;
  const link = first(meta, "link");
  // A GitHub link gets a "source" label; a deployed app gets "live site".
  const linkLabel = link.includes("github.com") ? "View source on GitHub" : "Visit live site";
  const linkHtml = link ? `<a class="btn" href="${plain(link)}">${linkLabel} ↗</a>` : "";
  let outcome = outcomeOf(entry);
  if (!outcome) {
    for (const [, v] of blocks["Results & Achievements"] || []) {
      outcome = v;
      break;
    }
  }
  // A real screenshot when the entry has `image:` (file in assets/media/),
  // otherwise the dashed placeholder box.
  const img = first(meta, "image");
  const mediaHtml = img
    ? `<figure class="media"><img src="${ROOT}assets/media/${plain(img)}" alt="${plain(first(meta, "title"))} screenshot" loading="lazy"></figure>`
    : `<div class="media-slot"><span>screenshot — to be added</span></div>`;
  const labels = {};
  for (const s of order) labels[s] = first(projects["project/" + s].meta, "title");
  return `
<section class="page-head page-head--detail">
  <div class="wrap">
    <a class="back" href="${ROOT}projects.html">← Projects</a>
    ${chipsFor(meta)}
    <div class="detail-icon">${icon(PROJECT_ICONS[slug], "icon--lg")}</div>
    <h1>${plain(first(meta, "title"))}</h1>
    <p class="lead">${plain(first(meta, "summary"))}</p>
    ${linkHtml}
    ${outcome ? `<div class="outcome"><div class="eyebrow">Outcome</div><p>${inline(outcome)}</p></div>` : ""}
    ${mediaHtml}
  </div>
</section>

<section class="section section--detail">
  <div class="wrap doc">
    ${docBlocks(blocks)}
    ${pager(labels, order, idx, "projects")}
  </div>
</section>
`;
}

// buildExperience(D) — experience.html: every D["EXPERIENCE"] entry becomes a
// .timeline__item (dates, role, org + place, optional Details bullets) inside
// one of two groups chosen by meta.group: "Professional" or "Leadership".
function buildExperience(D) {
  const exp = D["EXPERIENCE"];
  const groups = { Professional: "", Leadership: "" };
  for (const entry of Object.values(exp)) {
    const meta = entry.meta;
    const group = first(meta, "group") || "Professional";
    const details = (entry.blocks && entry.blocks.Details) || [];
    const bullets = details.map(([, v]) => `<li>${inline(v)}</li>`).join("");
    const ul = bullets ? `<ul class="bullets">${bullets}</ul>` : "";
    if (!(group in groups)) groups[group] = "";
    groups[group] +=
      '<article class="timeline__item">' +
      `<div class="timeline__date">${plain(first(meta, "dates"))}</div>` +
      '<div class="timeline__body">' +
      `<h3>${plain(first(meta, "role"))}</h3>` +
      `<div class="timeline__org">${plain(first(meta, "org"))} · ${plain(first(meta, "place"))}</div>` +
      `${ul}</div></article>`;
  }
  let sections = "";
  const groupIcons = { Professional: "briefcase", Leadership: "users" };
  for (const name of ["Professional", "Leadership"]) {
    sections += `<section class="section"><div class="wrap"><div class="eyebrow">${icon(groupIcons[name])}${name}</div><div class="timeline">${groups[name]}</div></div></section>`;
  }
  return `
<section class="page-head">
  <div class="wrap">
    <div class="eyebrow">Experience</div>
    <h1>Work and leadership</h1>
    <p class="lead">Teaching, production, and leading a 46-member student association. Newest first.</p>
  </div>
</section>
${sections}
`;
}

// buildAcademia(D) — academia.html: the two awarded entries (weex-pos, pnc)
// as cards, the "recognition" and "certifications" lists from ACADEMIA PAGE,
// the three school nodes (smak, uajy, nxzu) in a horizontal scroller, and the
// story paragraphs from PAGE COPY["academia story"].meta.Body.
function buildAcademia(D) {
  const acad = D["ACADEMIA DETAIL"];
  const pageSec = D["ACADEMIA PAGE"];
  const copy = D["PAGE COPY"];
  let awards = "";
  for (const slug of ["weex-pos", "pnc"]) {
    const meta = acad["academia/" + slug].meta;
    awards +=
      `<a class="card card--award" href="academia/${slug}.html">` +
      `<div class="chips">${chip(first(meta, "badge"), "chip--status")}</div>` +
      icon(ACADEMIA_ICONS[slug], "card__icon") +
      `<h3 class="card__title">${plain(first(meta, "title"))}</h3>` +
      `<p class="card__summary">${plain(first(meta, "one-liner"))}</p>` +
      `<span class="card__more">${plain(first(meta, "dates"))} · Read more →</span></a>`;
  }
  const plainItems = (section) => {
    // Same order as the old Python builder: plain lines first, then "field: value" lines.
    const items = (section || {}).items || [];
    return items.filter(([f]) => f === null).map(([, v]) => v)
      .concat(items.filter(([f]) => f !== null).map(([f, v]) => `${f}: ${v}`));
  };
  const recognition = plainItems(pageSec.recognition).map((v) => `<li>${inline(v)}</li>`).join("");
  const certs = plainItems(pageSec.certifications).map((v) => `<li>${inline(v)}</li>`).join("");
  let nodes = "";
  for (const slug of ["smak", "uajy", "nxzu"]) {
    const meta = acad["academia/" + slug].meta;
    nodes +=
      `<a class="tcard" href="academia/${slug}.html">` +
      icon(ACADEMIA_ICONS[slug], "card__icon") +
      `<div class="tcard__date">${plain(first(meta, "dates"))}</div>` +
      `<div class="tcard__inst">${plain(first(meta, "title"))}</div>` +
      `<div class="tcard__qual">${plain(first(meta, "one-liner"))}</div>` +
      `<p class="tcard__out">${plain(first(meta, "outcome"))}</p>` +
      '<span class="card__more">Read more →</span></a>';
  }
  const story = (copy["academia story"] || {}).meta || {};
  const storyParas = (story.Body || []).map((p) => `<p>${inline(p)}</p>`).join("");
  return `
<section class="page-head">
  <div class="wrap">
    <div class="eyebrow">${icon("graduation-cap")}Academia</div>
    <h1>Awards, schools and certificates</h1>
    <p class="lead">Competition results, the academic record from Tasikmalaya to Nanjing, and the courses behind it.</p>
  </div>
</section>

<section class="section">
  <div class="wrap">
    <div class="eyebrow">Awards</div>
    <div class="cards cards--2">${awards}</div>
    <h3 class="subhead">Recognition &amp; activities</h3>
    <ul class="bullets bullets--plain">${recognition}</ul>
  </div>
</section>

<section class="section">
  <div class="wrap">
    <div class="eyebrow">Academic record</div>
    <div class="hscroll" tabindex="0" aria-label="Academic timeline, scroll horizontally">${nodes}</div>
  </div>
</section>

<section class="section">
  <div class="wrap prose-grid">
    <div class="eyebrow">${plain(first(story, "Title") || "Story")}</div>
    <div>${storyParas}</div>
  </div>
</section>

<section class="section">
  <div class="wrap">
    <div class="eyebrow">Certifications &amp; courses</div>
    <ul class="bullets bullets--plain">${certs}</ul>
  </div>
</section>
`;
}

// buildAcademiaDetail(D, slug) — academia/<slug>.html: back link, dates + badge
// chips, title, one-liner, outcome callout, image placeholder, doc blocks, pager.
function buildAcademiaDetail(D, slug) {
  const acad = D["ACADEMIA DETAIL"];
  const order = D["ORDER"].academia;
  const idx = order.indexOf(slug);
  const entry = acad["academia/" + slug];
  const meta = entry.meta;
  const outcome = outcomeOf(entry);
  const badge = first(meta, "badge");
  const labels = {};
  for (const s of order) labels[s] = first(acad["academia/" + s].meta, "title");
  return `
<section class="page-head page-head--detail">
  <div class="wrap">
    <a class="back" href="${ROOT}academia.html">← Academia</a>
    <div class="chips"><span class="chip chip--status">${plain(first(meta, "dates"))}</span>${badge ? chip(badge, "chip--status") : ""}</div>
    <div class="detail-icon">${icon(ACADEMIA_ICONS[slug], "icon--lg")}</div>
    <h1>${plain(first(meta, "title"))}</h1>
    <p class="lead">${plain(first(meta, "one-liner"))}</p>
    ${outcome ? `<div class="outcome"><div class="eyebrow">Outcome</div><p>${inline(outcome)}</p></div>` : ""}
    <div class="media-slot"><span>image — to be added</span></div>
  </div>
</section>

<section class="section section--detail">
  <div class="wrap doc">
    ${docBlocks(entry.blocks)}
    ${pager(labels, order, idx, "academia")}
  </div>
</section>
`;
}

// driveId(url) — the file id inside a drive.google.com/file/d/<id>/… link.
const driveId = (url) => (String(url).match(/\/file\/d\/([A-Za-z0-9_-]+)/) || [])[1];

// creativeMedia(links) — embedded thumbnails for one creative section.
// embed (4th link field): "image" = Drive thumbnail inside a link to the file,
// "video" = same thumbnail as a poster card that opens the video on Drive
// (Drive's /preview iframe renders blank, so videos link out instead).
// Embedded items are skipped by creativeLinks(). "" when none.
function creativeMedia(links) {
  const items = [];
  for (const [label, , url, embed] of links || []) {
    const id = embed && driveId(url);
    if (!id) continue;
    const href = plain(url);
    const cap = esc(label);
    const src = `https://drive.google.com/thumbnail?id=${id}&sz=w1200`;
    items.push(
      `<figure class="creative__media-item">` +
      `<a href="${href}" target="_blank" rel="noopener"><img src="${src}" alt="${cap}" loading="lazy">` +
      (embed === "video" ? `<span class="creative__play" aria-hidden="true">▶</span>` : "") + `</a>` +
      `<figcaption>${cap}${embed === "video" ? " · watch on Drive" : ""}</figcaption></figure>`
    );
  }
  return items.length ? `<div class="creative__media">${items.join("")}</div>` : "";
}

// creativeLinks(links) — [[label, kind, url, embed]] -> <ul class="creative__links">
// of external Google Drive links. Links with an embed flag are left out (they
// render as media instead). "" when nothing is left.
function creativeLinks(links) {
  const rest = (links || []).filter((l) => !l[3]);
  if (!rest.length) return "";
  const rows = rest.map(
    ([label, kind, url]) =>
      `<li><a href="${plain(url)}" target="_blank" rel="noopener">${esc(label)}` +
      `${kind ? ` <span class="creative__kind">${esc(kind)}</span>` : ""}</a></li>`
  );
  return `<ul class="creative__links">${rows.join("")}</ul>`;
}

// buildCreative(D) — creative.html: one .creative row per D["CREATIVE"] entry,
// sorted by key (so 01-…, 02-… stay in order). The number shown is the "01"
// prefix of the key (split on "/" then on "-"). Each row lists its Drive assets.
function buildCreative(D) {
  const copy = D["PAGE COPY"];
  const creative = D["CREATIVE"];
  let blocks = "";
  for (const key of Object.keys(creative).sort()) {
    const entry = creative[key];
    const meta = entry.meta;
    const num = key.split("/").pop().split("-")[0];
    blocks +=
      '<article class="creative">' +
      `<div class="creative__num">${icon(CREATIVE_ICONS[num])}${plain(num)}</div>` +
      '<div class="creative__body">' +
      `<h3>${plain(first(meta, "title"))}</h3>` +
      `<p>${plain(first(meta, "description"))}</p>` +
      creativeMedia(entry.links) +
      creativeLinks(entry.links) +
      "</div></article>";
  }
  return `
<section class="page-head">
  <div class="wrap">
    <div class="eyebrow">Creative &amp; Multimedia</div>
    <h1>Production, sound, image</h1>
    <p class="lead">${plain(first((copy.creative || {}).meta || {}, "Intro"))}</p>
    <p class="note">Image thumbnails and video posters load inline; click any item to open it in Google Drive.</p>
  </div>
</section>

<section class="section">
  <div class="wrap">${blocks}</div>
</section>
`;
}

// ---------------------------------------------------------------- blog

// mdBody(text) — the minimal Markdown renderer for blog post bodies:
//   "## X"  -> <h2>, "- X" -> <li> inside one <ul class="bullets">,
//   any other non-empty line -> paragraph text (blank line closes things).
// Same inline() rules as everywhere else. It is not a full Markdown parser.
function mdBody(text) {
  const out = [];
  let para = [];
  let inList = false;
  const flushPara = () => {
    if (para.length) {
      out.push(`<p>${inline(para.join(" "))}</p>`);
      para = [];
    }
  };
  const closeList = () => {
    if (inList) {
      out.push("</ul>");
      inList = false;
    }
  };
  for (const line of text.trim().split(/\r?\n/)) {
    const s = line.trim();
    if (!s) {
      flushPara();
      closeList();
      continue;
    }
    if (s.startsWith("## ")) {
      flushPara();
      closeList();
      out.push(`<h2>${inline(s.slice(3))}</h2>`);
    } else if (s.startsWith("- ")) {
      flushPara();
      if (!inList) {
        out.push('<ul class="bullets">');
        inList = true;
      }
      out.push(`<li>${inline(s.slice(2))}</li>`);
    } else {
      para.push(s);
    }
  }
  flushPara();
  closeList();
  return out.join("\n");
}

// buildBlogIndex(posts) — blog.html: one .post-row per post (date, title,
// summary), newest first (the data is sorted newest first). No posts -> a note.
function buildBlogIndex(posts) {
  let items;
  if (posts.length) {
    items = posts
      .map(
        (p) =>
          `<a class="post-row" href="blog/${p.slug}.html">` +
          `<span class="post-row__date">${plain(p.date || "")}</span>` +
          '<span class="post-row__main">' +
          `<span class="post-row__title">${plain(p.title || p.slug)}</span>` +
          `<span class="post-row__summary">${plain(p.summary || "")}</span>` +
          "</span></a>")
      .join("");
  } else {
    items = '<p class="note">No posts yet.</p>';
  }
  return `
<section class="page-head">
  <div class="wrap">
    <div class="eyebrow">${icon("notebook-pen")}Blog</div>
    <h1>Notes</h1>
    <p class="lead">Short writing on building software, systems and the things between.</p>
  </div>
</section>

<section class="section">
  <div class="wrap posts">${items}</div>
</section>
`;
}

// buildBlogPost(posts, slug) — blog/<slug>.html: find the post by slug, render
// date, title and mdBody(post.body). Missing slug -> a "Post not found." note.
function buildBlogPost(posts, slug) {
  const post = posts.find((p) => p.slug === slug);
  if (!post) return `<p class="note">Post not found.</p>`;
  return `
<article class="post">
  <div class="wrap wrap--narrow">
    <a class="back" href="${ROOT}blog.html">← Blog</a>
    <div class="post__date">${plain(post.date || "")}</div>
    <h1>${plain(post.title || post.slug)}</h1>
    <div class="post__body">${mdBody(post.body || "")}</div>
  </div>
</article>
`;
}

// ---------------------------------------------------------------- boot

// boot() — the entry point. Fetch both JSON files in parallel, pick a builder
// by PAGE (data-page) and insert its HTML into <main>; then start the motion
// layer (js/motion.js). On any error the message is shown instead of a blank page.
//
// The slice() offsets drop the "<prefix>:" part of data-page:
//   "project:neko".slice(8)  -> "neko"
//   "academia:uajy".slice(9) -> "uajy"
//   "post:hello".slice(5)    -> "hello"
// loadScript(src) — append a classic <script> and resolve when it has run.
function loadScript(src) {
  return new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = src;
    s.onload = resolve;
    s.onerror = () => reject(new Error("Failed to load " + src));
    document.head.appendChild(s);
  });
}

async function boot() {
  // D = data/content.js, posts = data/posts.js, icons = data/icons.js.
  try {
    await Promise.all([
      loadScript(ROOT + "js/motion.js"),
      loadScript(ROOT + "data/content.js"),
      loadScript(ROOT + "data/posts.js"),
      loadScript(ROOT + "data/icons.js"),
    ]);
    const D = window.SITE_CONTENT;
    const posts = window.SITE_POSTS;
    ICONS = window.SITE_ICONS || {};
    let html = "";
    if (PAGE === "home") html = buildHome(D);
    else if (PAGE === "about") html = buildAbout(D);
    else if (PAGE === "projects") html = buildProjects(D);
    else if (PAGE.startsWith("project:")) html = buildProjectDetail(D, PAGE.slice(8));
    else if (PAGE === "experience") html = buildExperience(D);
    else if (PAGE === "academia") html = buildAcademia(D);
    else if (PAGE.startsWith("academia:")) html = buildAcademiaDetail(D, PAGE.slice(9));
    else if (PAGE === "creative") html = buildCreative(D);
    else if (PAGE === "blog") html = buildBlogIndex(posts);
    else if (PAGE.startsWith("post:")) html = buildBlogPost(posts, PAGE.slice(5));
    app.innerHTML = html;
    initMotion();
  } catch (err) {
    app.innerHTML = `<p class="note">Failed to load content: ${plain(err.message)}</p>`;
  }
}

boot();
