// Builds the user manual's web pages from the Markdown chapters.
//
//   node scripts/manual-build.mjs [--src manual] [--out dist-manual]
//
// Reads <src>/contents.json, <src>/chapters/<id>.md, <src>/shots/shots.json and
// <src>/windows-shots/shots.json (either may be absent), and writes index.html (the cover), a page
// per chapter, print.html (the whole book, for manual-pdf.mjs), search-index.js, the stylesheets and
// script from manual/site/, and the shots the chapters use (img/, clips/). Any broken reference
// fails the build, and so does a site over 120 MB. Nothing is written when there are errors.
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { escapeHtml, renderChapter, shotPaths, slug } from "./manual/markdown.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SITE = join(ROOT, "manual", "site");
const LIMIT_MB = 120;

const args = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = args.indexOf(name);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
};
const SRC = resolve(opt("--src", "manual"));
const OUT = resolve(opt("--out", "dist-manual"));

const errors = [];
const readJson = (path, name) => {
  try {
    return JSON.parse(readFileSync(path, "utf8"));
  } catch (e) {
    errors.push(`${name}: ${e.code === "ENOENT" ? "missing" : e.message}`);
    return null;
  }
};

const VERSION = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8")).version;
const now = new Date();
const DATE = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, "0")).join("-");

// ---------- contents ----------
const contents = readJson(join(SRC, "contents.json"), "contents.json") ?? { parts: [] };
const chapters = []; // { id, n, part, partNo }
const ids = new Set();
if (!Array.isArray(contents.parts)) errors.push('contents.json: "parts" must be a list');
(Array.isArray(contents.parts) ? contents.parts : []).forEach((part, p) => {
  if (typeof part?.title !== "string" || !Array.isArray(part?.chapters)) {
    errors.push(`contents.json: part ${p + 1} needs a "title" and a "chapters" list`);
    return;
  }
  for (const id of part.chapters) {
    if (typeof id !== "string" || !/^[A-Za-z0-9_-]+$/.test(id)) errors.push(`contents.json: bad chapter id ${JSON.stringify(id)}`);
    else if (ids.has(id)) errors.push(`contents.json: chapter ${id} is listed twice`);
    else {
      ids.add(id);
      chapters.push({ id, n: chapters.length + 1, part: part.title, partNo: p + 1 });
    }
  }
});

// ---------- shots ----------
const shots = {};
const shotHome = {};
for (const dir of ["shots", "windows-shots"]) {
  const file = join(SRC, dir, "shots.json");
  if (!existsSync(file)) continue;
  for (const [id, info] of Object.entries(readJson(file, `${dir}/shots.json`) ?? {})) {
    if (shots[id]) errors.push(`shot ${id} is in both shots/ and windows-shots/`);
    if (!info || !["image", "clip"].includes(info.kind) || typeof info.file !== "string") {
      errors.push(`${dir}/shots.json: shot ${id} needs a "file" and a "kind" of "image" or "clip"`);
      continue;
    }
    shots[id] = info;
    shotHome[id] = join(SRC, dir);
  }
}

// ---------- chapters ----------
const chapterDir = join(SRC, "chapters");
for (const f of existsSync(chapterDir) ? readdirSync(chapterDir) : []) {
  if (f.endsWith(".md") && !ids.has(f.slice(0, -3))) errors.push(`chapters/${f} is not in contents.json`);
}
for (const ch of chapters) {
  const file = join(chapterDir, `${ch.id}.md`);
  if (!existsSync(file)) {
    errors.push(`chapters/${ch.id}.md is missing (it's in contents.json)`);
    Object.assign(ch, { title: ch.id, html: "", headings: [], links: [], terms: [], shots: [] });
    continue;
  }
  const r = renderChapter(ch.id, readFileSync(file, "utf8"), shots);
  Object.assign(ch, r);
  for (const e of r.errors) errors.push(`chapters/${ch.id}.md: ${e}`);
}

// Links, anchors and glossary terms.
const byId = new Map(chapters.map((c) => [c.id, c]));
const glossary = byId.get("glossary");
const termSlugs = new Set((glossary?.headings ?? []).filter((h) => h.level === 3).map((h) => h.slug));
for (const ch of chapters) {
  for (const l of ch.links) {
    const target = byId.get(l.page);
    if (!target) errors.push(`chapters/${l.from}.md: link to ${l.page}.md, which isn't in contents.json`);
    else if (l.anchor != null && !target.headings.some((h) => h.slug === l.anchor)) {
      errors.push(`chapters/${l.from}.md: link to ${l.page}.md#${l.anchor}, which has no such heading`);
    }
  }
  for (const t of ch.terms) {
    if (!termSlugs.has(slug(t))) errors.push(`chapters/${ch.id}.md: [[${t}]] has no ### heading in glossary.md`);
  }
}

// The shots the chapters use, and where they go.
const copies = new Map(); // site path -> source file
for (const ch of chapters) {
  for (const id of ch.shots) {
    const info = shots[id];
    if (!info) continue; // reported by renderChapter
    const paths = shotPaths(info);
    for (const [from, to] of [[info.file, paths.src], [info.poster, paths.poster]]) {
      if (!from) continue;
      const source = join(shotHome[id], from);
      if (!existsSync(source)) errors.push(`shot ${id}: ${relative(SRC, source).replace(/\\/g, "/")} doesn't exist`);
      else if (copies.has(to) && copies.get(to) !== source) errors.push(`shot ${id}: another shot's file is also called ${to}`);
      else copies.set(to, source);
    }
  }
}

if (errors.length) {
  console.error(`The manual has ${errors.length} error${errors.length === 1 ? "" : "s"}:`);
  for (const e of errors) console.error(`  ${e}`);
  process.exit(1);
}

// ---------- pages ----------
const template = readFileSync(join(SITE, "page.html"), "utf8").replace(/\r\n/g, "\n");
const fill = (vars) =>
  template.replace(/\{\{(\w+)\}\}/g, (_, k) => {
    if (!(k in vars)) throw new Error(`page.html: no value for {{${k}}}`);
    return vars[k];
  });
const page = ({ title, bodyClass = "", nav = "", content }) =>
  fill({ title: escapeHtml(title), bodyClass, nav, content, version: escapeHtml(VERSION), date: DATE });

const parts = [];
for (const ch of chapters) {
  if (!parts.length || parts.at(-1).no !== ch.partNo) parts.push({ no: ch.partNo, title: ch.part, chapters: [] });
  parts.at(-1).chapters.push(ch);
}
const partName = (p) => `Part ${p.no} · ${escapeHtml(p.title)}`;

function sidebar(current) {
  const cover = `<a class="nav-cover" href="index.html"${current ? "" : ' aria-current="page"'}>Cover and contents</a>`;
  const list = parts.map(
    (p) =>
      `<div class="nav-part"><p class="nav-part-title">${partName(p)}</p>\n<ol>\n` +
      p.chapters
        .map(
          (c) =>
            `<li><a href="${c.id}.html"${c.id === current ? ' aria-current="page"' : ""}><span class="n">${c.n}</span><span class="t">${escapeHtml(c.title)}</span></a></li>`
        )
        .join("\n") +
      "\n</ol></div>"
  );
  return [cover, ...list].join("\n");
}

/** The chapter's HTML with its eyebrow before the title and "In this chapter" after it. */
function chapterBody(ch) {
  const eyebrow = `<p class="eyebrow">Chapter ${ch.n} · ${escapeHtml(ch.part)}</p>\n`;
  const h2 = ch.headings.filter((h) => h.level === 2);
  const local = h2.length
    ? `<nav class="in-chapter" aria-label="In this chapter"><p class="in-chapter-title">In this chapter</p>\n<ul>\n${h2
        .map((h) => `<li><a href="#${h.slug}">${escapeHtml(h.text)}</a></li>`)
        .join("\n")}\n</ul></nav>\n`
    : "";
  const at = ch.html.indexOf("<h1");
  const end = ch.html.indexOf("</h1>", at);
  if (at < 0 || end < 0) return eyebrow + local + ch.html;
  const cut = end + "</h1>".length;
  return ch.html.slice(0, at) + eyebrow + ch.html.slice(at, cut) + "\n" + local + ch.html.slice(cut).replace(/^\n/, "");
}

function prevNext(i) {
  const prev = i > 0 ? chapters[i - 1] : null;
  const next = chapters[i + 1] ?? null;
  const link = (cls, dir, href, text) =>
    `<a class="${cls}" href="${href}" rel="${cls}"><span class="dir">${dir}</span><span class="t">${text}</span></a>`;
  return (
    '<nav class="prevnext" aria-label="Previous and next chapters">' +
    (prev ? link("prev", "Previous", `${prev.id}.html`, `${prev.n}. ${escapeHtml(prev.title)}`) : link("prev", "Previous", "index.html", "Cover and contents")) +
    (next ? link("next", "Next", `${next.id}.html`, `${next.n}. ${escapeHtml(next.title)}`) : "") +
    "</nav>"
  );
}

const coverHtml = (book) =>
  `<div class="cover">
<div class="cover-mark" aria-hidden="true"></div>
<h1 id="lumen-forge-manual">Lumen Forge manual</h1>
<p class="cover-for">for Lumen Forge ${escapeHtml(VERSION)}</p>
<p class="cover-date">Built ${DATE}</p>
${book ? "" : '<p class="cover-pdf"><a class="button" href="lumen-forge-manual.pdf">Download the manual as a PDF</a></p>\n'}</div>`;

const indexContent =
  coverHtml(false) +
  `\n<section class="contents" aria-labelledby="contents">\n<h2 id="contents">Contents</h2>\n<div class="contents-parts">\n` +
  parts
    .map(
      (p) =>
        `<div class="contents-part"><h3>${partName(p)}</h3>\n<ol>\n` +
        p.chapters.map((c) => `<li><a href="${c.id}.html"><span class="n">${c.n}</span><span class="t">${escapeHtml(c.title)}</span></a></li>`).join("\n") +
        "\n</ol></div>"
    )
    .join("\n") +
  "\n</div>\n</section>";

// print.html: every id gets its chapter's prefix, and links between pages become links inside it.
function bookChapter(ch) {
  const pre = (id) => `${ch.id}--${id}`;
  return chapterBody(ch)
    .replace(/ id="([^"]+)"/g, (_, id) => ` id="${pre(id)}"`)
    .replace(/ href="([^"]*)"/g, (m, href) => {
      if (href.startsWith("#")) return ` href="#${pre(href.slice(1))}"`;
      const l = /^([A-Za-z0-9_-]+)\.html(?:#(.*))?$/.exec(href);
      if (l && byId.has(l[1])) return ` href="#${l[2] ? `${l[1]}--${l[2]}` : l[1]}"`;
      return m;
    })
    .replace(/ loading="lazy"/g, "");
}
const bookContent =
  `<div class="front">\n<section class="front-cover">\n${coverHtml(true)}\n</section>\n` +
  `<section class="book-contents">\n<h2 id="contents">Contents</h2>\n<ol class="toc">\n` +
  parts
    .map(
      (p) =>
        `<li class="toc-part"><span class="part-title">${partName(p)}</span>\n<ol>\n` +
        p.chapters
          .map(
            (c) =>
              `<li class="toc-chapter"><a href="#${c.id}"><span class="n">${c.n}</span><span class="t">${escapeHtml(c.title)}</span></a><span class="pg" data-for="${c.id}"></span></li>`
          )
          .join("\n") +
        "\n</ol></li>"
    )
    .join("\n") +
  `\n</ol>\n</section>\n</div>\n` +
  chapters.map((c) => `<section class="chapter" id="${c.id}">\n${bookChapter(c)}</section>`).join("\n");

// ---------- the search index: one entry per # intro, ## and ### section ----------
const decode = (s) =>
  s
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&#x27;/g, "'")
    .replace(/&amp;/g, "&");
const plain = (html) =>
  decode(
    html
      .replace(/<span class="print-only">[\s\S]*?<\/span>/g, "")
      .replace(/<video[\s\S]*?<\/video>/g, "")
      .replace(/<\/?(?:p|li|h\d|td|th|tr|div|figure|figcaption|ol|ul|table|pre|blockquote|br|nav)\b[^>]*>/g, " ")
      .replace(/<[^>]+>/g, "")
  )
    .replace(/\s+/g, " ")
    .trim();
const searchIndex = [];
for (const ch of chapters) {
  const marks = [...ch.html.matchAll(/<h([1-3]) id="([^"]+)">([\s\S]*?)<\/h\1>/g)];
  marks.forEach((m, k) => {
    const from = m.index + m[0].length;
    const to = k + 1 < marks.length ? marks[k + 1].index : ch.html.length;
    const h = ch.headings.find((x) => x.slug === m[2]);
    searchIndex.push({ page: ch.id, title: ch.title, heading: h?.text ?? plain(m[3]), slug: m[2], text: plain(ch.html.slice(from, to)) });
  });
}

// ---------- write ----------
if (existsSync(OUT) && readdirSync(OUT).length && !existsSync(join(OUT, "search-index.js"))) {
  console.error(`Not writing into ${OUT}: it isn't empty and doesn't hold an earlier manual build.`);
  process.exit(1);
}
mkdirSync(OUT, { recursive: true });
// The PDF goes too: it was printed from the last build's pages, so it's stale now (npm run
// manual:pdf prints it again). Left in place, it also counted toward the size limit below.
for (const f of readdirSync(OUT)) {
  if (f.endsWith(".html") || ["img", "clips", "search-index.js", "manual.css", "print.css", "manual.js", "lumen-forge-manual.pdf"].includes(f)) {
    rmSync(join(OUT, f), { recursive: true, force: true });
  }
}

const written = [];
const write = (name, text) => {
  writeFileSync(join(OUT, name), text);
  written.push(name);
};
write("index.html", page({ title: "Lumen Forge manual", nav: sidebar(null), content: `<article class="cover-page">\n${indexContent}\n</article>` }));
chapters.forEach((ch, i) =>
  write(
    `${ch.id}.html`,
    page({
      title: `${ch.n}. ${ch.title} · Lumen Forge manual`,
      nav: sidebar(ch.id),
      content: `<article class="chapter-page">\n${chapterBody(ch)}</article>\n${prevNext(i)}`,
    })
  )
);
write("print.html", page({ title: "Lumen Forge manual", bodyClass: "book", content: bookContent }));
write("search-index.js", `window.MANUAL_INDEX = ${JSON.stringify(searchIndex)};\n`);
for (const f of ["manual.css", "print.css", "manual.js"]) {
  copyFileSync(join(SITE, f), join(OUT, f));
  written.push(f);
}
for (const [to, from] of copies) {
  mkdirSync(dirname(join(OUT, to)), { recursive: true });
  copyFileSync(from, join(OUT, to));
}

const sizeOf = (p) => (statSync(p).isDirectory() ? readdirSync(p).reduce((n, f) => n + sizeOf(join(p, f)), 0) : statSync(p).size);
const total = sizeOf(OUT);
const mb = (n) => `${(n / 1024 / 1024).toFixed(1)} MB`;
console.log(`Wrote ${OUT}`);
console.log(`  pages: ${written.filter((f) => f.endsWith(".html")).join(", ")}`);
console.log(`  also: ${written.filter((f) => !f.endsWith(".html")).join(", ")}, and ${copies.size} shot file${copies.size === 1 ? "" : "s"} in img/ and clips/`);
console.log(`  total size: ${mb(total)} (limit ${LIMIT_MB} MB)`);
if (total > LIMIT_MB * 1024 * 1024) {
  console.error(`The site is ${mb(total)}, over the ${LIMIT_MB} MB limit.`);
  process.exit(1);
}
