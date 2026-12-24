// Client-side renderer: reads data/content.json + data/posts.json (written by
// build.py from content.md and posts/*.md) and renders the page named by
// <main id="app" data-page="..."> into it.

import { initMotion } from "./motion.js";

const app = document.getElementById("app");
const ROOT = app.dataset.root || "";
const PAGE = app.dataset.page || "";

const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const plain = (s) => esc(s).replace(/"/g, "&quot;");

function inline(text) {
  let t = esc(text);
  t = t.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
  t = t.replace(/`(.+?)`/g, "<code>$1</code>");
  t = t.replace(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g, '<a href="$2">$1</a>');
  t = t.replace(/(?<!href=")(https?:\/\/[^\s<)]+)/g, '<a href="$1">$1</a>');
  return t;
}

const first = (m, k, d = "") => (m && m[k] && m[k].length ? m[k][0] : d);

function chip(text, cls = "") {
  return `<span class="chip${cls ? " " + cls : ""}">${plain(text)}</span>`;
}

function chipsFor(meta) {
  let out = "";
  const status = first(meta, "status");
  if (status) out += chip(status, "chip--status");
  const stack = first(meta, "stack");
  if (stack) out += stack.split(",").map((s) => s.trim()).filter(Boolean).map((s) => chip(s)).join("");
  return out ? `<div class="chips">${out}</div>` : "";
}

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

function outcomeOf(entry) {
  for (const [f, v] of entry.blocks["Results & Achievements"] || []) {
    if (f === "Outcome") return v;
  }
  return first(entry.meta, "outcome");
}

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
    ["projects/neko.html", projects["project/neko"], ""],
    ["projects/health.html", projects["project/health"], ""],
    ["academia/weex-pos.html", acad["academia/weex-pos"], first(acad["academia/weex-pos"].meta, "badge")],
  ];
  let featured = "";
  for (const [href, entry, badge] of cards) {
    const meta = entry.meta;
    const title = first(meta, "title");
    const summary = first(meta, "summary") || first(meta, "one-liner");
    const top = first(meta, "status")
      ? chipsFor(meta)
      : badge ? `<div class="chips">${chip(badge, "chip--status")}</div>` : "";
    featured +=
      `<a class="card" href="${href}">${top}` +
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
        <a class="btn btn--primary" href="${ROOT}projects.html">Projects</a>
        <a class="btn" href="${ROOT}academia.html">Academia</a>
        <a class="btn" href="mailto:${plain(first(G, "Email"))}">Email</a>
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

function buildProjects(D) {
  const projects = D["PROJECTS"];
  const order = D["ORDER"].projects;
  let cards = "";
  for (const slug of order) {
    const meta = projects["project/" + slug].meta;
    cards +=
      `<a class="card" href="projects/${slug}.html">${chipsFor(meta)}` +
      `<h3 class="card__title">${plain(first(meta, "title"))}</h3>` +
      `<p class="card__summary">${plain(first(meta, "summary"))}</p>` +
      '<span class="card__more">Read more →</span></a>';
  }
  return `
<section class="page-head">
  <div class="wrap">
    <div class="eyebrow">Projects</div>
    <h1>Things I build and ship</h1>
    <p class="lead">Nine projects, from a running autonomous agent to coursework. Each opens with what it does, how it was built and what came out of it.</p>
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

function buildProjectDetail(D, slug) {
  const projects = D["PROJECTS"];
  const order = D["ORDER"].projects;
  const idx = order.indexOf(slug);
  const entry = projects["project/" + slug];
  const meta = entry.meta;
  const blocks = entry.blocks;
  const link = first(meta, "link");
  const linkHtml = link ? `<a class="btn" href="${plain(link)}">Visit live site ↗</a>` : "";
  let outcome = outcomeOf(entry);
  if (!outcome) {
    for (const [, v] of blocks["Results & Achievements"] || []) {
      outcome = v;
      break;
    }
  }
  const labels = {};
  for (const s of order) labels[s] = first(projects["project/" + s].meta, "title");
  return `
<section class="page-head page-head--detail">
  <div class="wrap">
    <a class="back" href="${ROOT}projects.html">← Projects</a>
    ${chipsFor(meta)}
    <h1>${plain(first(meta, "title"))}</h1>
    <p class="lead">${plain(first(meta, "summary"))}</p>
    ${linkHtml}
    ${outcome ? `<div class="outcome"><div class="eyebrow">Outcome</div><p>${inline(outcome)}</p></div>` : ""}
    <div class="media-slot"><span>screenshot — to be added</span></div>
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
  for (const name of ["Professional", "Leadership"]) {
    sections += `<section class="section"><div class="wrap"><div class="eyebrow">${name}</div><div class="timeline">${groups[name]}</div></div></section>`;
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
    <div class="eyebrow">Academia</div>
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

function buildCreative(D) {
  const copy = D["PAGE COPY"];
  const creative = D["CREATIVE"];
  let blocks = "";
  for (const key of Object.keys(creative).sort()) {
    const meta = creative[key].meta;
    const num = key.split("/").pop().split("-")[0];
    const slots = '<div class="media-slot media-slot--small"><span>media</span></div>'.repeat(3);
    blocks +=
      '<article class="creative">' +
      `<div class="creative__num">${plain(num)}</div>` +
      '<div class="creative__body">' +
      `<h3>${plain(first(meta, "title"))}</h3>` +
      `<p>${plain(first(meta, "description"))}</p>` +
      `<div class="media-strip">${slots}</div>` +
      "</div></article>";
  }
  return `
<section class="page-head">
  <div class="wrap">
    <div class="eyebrow">Creative &amp; Multimedia</div>
    <h1>Production, sound, image</h1>
    <p class="lead">${plain(first((copy.creative || {}).meta || {}, "Intro"))}</p>
  </div>
</section>

<section class="section">
  <div class="wrap">${blocks}</div>
</section>
`;
}

// ---------------------------------------------------------------- blog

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
    <div class="eyebrow">Blog</div>
    <h1>Notes</h1>
    <p class="lead">Short writing on building software, systems and the things between.</p>
  </div>
</section>

<section class="section">
  <div class="wrap posts">${items}</div>
</section>
`;
}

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

async function boot() {
  try {
    const [D, posts] = await Promise.all([
      fetch(ROOT + "data/content.json").then((r) => r.json()),
      fetch(ROOT + "data/posts.json").then((r) => r.json()),
    ]);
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
