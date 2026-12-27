// A manual chapter's Markdown to HTML: markdown-it plus the manual's extensions.
//
//   ![caption](shot:<id>)       a screenshot or clip from shots.json, as a <figure>; a shot with
//                               markers must be followed by an ordered list with one item each
//   :::tip / :::note / :::careful / :::desktop / :::phone ... :::
//                               a box (Markdown inside); :::desktop then :::phone make one pair,
//                               side by side, or one above the other when either holds a figure
//   [[term]]  [[term|shown]]    a link to the term's entry in the glossary; in a table row, write
//                               [[term\|shown]], since a bare "|" ends the cell
//   {badge:windows|browser|phone|tablet}
//   [text](<id>.md#anchor)      a link to another chapter's page
//
// renderChapter() never throws on bad input: it reports problems in `errors`, and manual-build.mjs
// fails the build on any of them.
import MarkdownIt from "markdown-it";

export const BADGES = { windows: "Windows app", browser: "Browser", phone: "Phone", tablet: "Tablet" };
const BOXES = { tip: "Tip", note: "Note", careful: "Careful" };
const DEVICES = { desktop: "Desktop", phone: "Phone" };

export const escapeHtml = (s) =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** A heading's or term's anchor: lowercase, runs of anything but a-z and 0-9 to "-", trimmed. */
export const slug = (text) =>
  String(text)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "section";

const base = (file) => String(file).split(/[\\/]/).pop();

/** Where a shot's files go in the site: images in img/, a clip and its poster in clips/. */
export const shotPaths = (info) => {
  const dir = info.kind === "clip" ? "clips" : "img";
  return {
    src: `${dir}/${base(info.file)}`,
    poster: info.poster ? `${dir}/${base(info.poster)}` : null,
  };
};

// ---------- inline rules ----------

function termRule(state, silent) {
  const { src, pos } = state;
  if (src.charCodeAt(pos) !== 0x5b || src.charCodeAt(pos + 1) !== 0x5b) return false;
  const end = src.indexOf("]]", pos + 2);
  if (end < 0) return false;
  const inner = src.slice(pos + 2, end);
  if (!inner.trim() || /[\n[\]]/.test(inner)) return false;
  if (!silent) {
    const bar = inner.indexOf("|");
    const term = (bar < 0 ? inner : inner.slice(0, bar)).trim();
    const shown = (bar < 0 ? inner : inner.slice(bar + 1)).trim();
    const open = state.push("link_open", "a", 1);
    open.attrs = [["href", `glossary.html#${slug(term)}`], ["class", "term"]];
    state.push("text", "", 0).content = shown;
    state.push("link_close", "a", -1);
    state.env.manual?.terms.push(term);
  }
  state.pos = end + 2;
  return true;
}

function badgeRule(state, silent) {
  if (state.src.charCodeAt(state.pos) !== 0x7b) return false;
  const m = /^\{badge:([^}\s]*)\}/.exec(state.src.slice(state.pos, state.pos + 40));
  if (!m) return false;
  if (!silent) {
    const kind = m[1];
    const t = state.push("badge", "span", 0);
    t.meta = { kind };
    t.content = BADGES[kind] ?? "";
    if (!BADGES[kind]) state.env.manual?.errors.push(`unknown badge ${m[0]}`);
  }
  state.pos += m[0].length;
  return true;
}

// ---------- core rule: headings, links, shots ----------

/** The text a reader sees in inline tokens (badges and raw HTML tags left out). */
function plainText(tokens) {
  let s = "";
  for (const t of tokens ?? []) {
    if (t.type === "text" || t.type === "code_inline") s += t.content;
    else if (t.type === "image") s += plainText(t.children);
    else if (t.type === "softbreak" || t.type === "hardbreak") s += " ";
  }
  return s;
}

const isShot = (t) => t.type === "image" && /^shot:/.test(t.attrGet("src") ?? "");
const shotId = (t) => {
  const raw = t.attrGet("src").slice(5);
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
};
const isBlank = (t) => t.type === "softbreak" || t.type === "hardbreak" || (t.type === "text" && !t.content.trim());

function eachInline(tokens, fn) {
  for (const t of tokens ?? []) {
    fn(t);
    if (t.children) eachInline(t.children, fn);
  }
}

function manualCore(state) {
  const m = state.env.manual;
  if (!m) return;
  const tokens = state.tokens;

  // Headings get a placeholder id; renderChapter numbers them in document order at the end,
  // after the boxes (rendered separately) are back in place.
  for (let i = 0; i < tokens.length; i++) {
    if (tokens[i].type !== "heading_open") continue;
    const key = m.headingInfo.length;
    m.headingInfo.push({ level: Number(tokens[i].tag.slice(1)), text: plainText(tokens[i + 1].children).trim() });
    tokens[i].attrSet("id", `@@H${key}@@`);
  }

  // A "[[" left in the text is a glossary link that didn't parse. In a table row that's a bare
  // [[term|shown]]: the row splits into cells at its "|", and each cell gets half the link.
  let inTable = 0;
  for (const t of tokens) {
    if (t.type === "table_open") inTable++;
    else if (t.type === "table_close") inTable--;
    else if (t.type !== "inline") continue;
    const text = (t.children ?? []).filter((c) => c.type === "text").map((c) => c.content).join("");
    if (!text.includes("[[")) continue;
    const where = t.content.trim();
    m.errors.push(
      inTable
        ? `a glossary link in a table row is split at its "|": write [[term\\|shown]] (in "${where}")`
        : `"[[" that isn't a glossary link (in "${where}")`,
    );
  }

  // Links: chapter .md links become pages; external links open in a new tab.
  for (const t of tokens) {
    if (t.type !== "inline") continue;
    eachInline(t.children, (c) => {
      if (c.type !== "link_open") return;
      const href = c.attrGet("href") ?? "";
      const md = /^(?:\.\/)?([A-Za-z0-9_-]+)\.md(?:#(.*))?$/.exec(href);
      const decode = (s) => {
        try {
          return decodeURIComponent(s);
        } catch {
          return s;
        }
      };
      if (md) {
        c.attrSet("href", `${md[1]}.html${md[2] != null ? `#${md[2]}` : ""}`);
        m.links.push({ page: md[1], anchor: md[2] != null ? decode(md[2]) : null, from: m.id });
      } else if (href.startsWith("#")) {
        m.links.push({ page: m.id, anchor: decode(href.slice(1)), from: m.id });
      } else if (/^https?:/i.test(href)) {
        c.attrSet("target", "_blank");
        c.attrSet("rel", "noopener");
      }
    });
  }

  // A paragraph holding shots is split so each shot is a block <figure> of its own.
  const out = [];
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    const para = t.type === "inline" && tokens[i - 1]?.type === "paragraph_open" && tokens[i + 1]?.type === "paragraph_close";
    if (!para || !t.children.some(isShot)) {
      out.push(t);
      continue;
    }
    const open = out.pop();
    const close = tokens[i + 1];
    let run = [];
    const flush = () => {
      while (run.length && isBlank(run[0])) run.shift();
      while (run.length && isBlank(run[run.length - 1])) run.pop();
      if (run[0]?.type === "text") run[0].content = run[0].content.trimStart();
      if (run.at(-1)?.type === "text") run.at(-1).content = run.at(-1).content.trimEnd();
      if (run.length) {
        const o = new state.Token("paragraph_open", "p", 1);
        Object.assign(o, { block: true, hidden: open.hidden, level: open.level, map: open.map });
        const inl = new state.Token("inline", "", 0);
        Object.assign(inl, { children: run, content: "", level: t.level, map: t.map });
        const c = new state.Token("paragraph_close", "p", -1);
        Object.assign(c, { block: true, hidden: close.hidden, level: close.level });
        out.push(o, inl, c);
      }
      run = [];
    };
    for (const c of t.children) {
      if (!isShot(c)) {
        run.push(c);
        continue;
      }
      flush();
      const fig = new state.Token("shot", "figure", 0);
      Object.assign(fig, { block: true, level: open.level, meta: { id: shotId(c), image: c } });
      out.push(fig);
    }
    flush();
    i++; // the paragraph_close
  }
  state.tokens = out;

  // A shot with n markers must be followed by an ordered list of n items.
  for (let k = 0; k < out.length; k++) {
    if (out[k].type !== "shot") continue;
    const id = out[k].meta.id;
    m.shots.push(id);
    const info = m.shotInfo[id];
    if (!info) {
      m.errors.push(`missing shot ${id}`);
      continue;
    }
    const n = info.markers ?? 0;
    if (n <= 0) continue;
    const list = out[k + 1];
    let items = 0;
    if (list?.type === "ordered_list_open") {
      list.attrJoin("class", "markers");
      for (let j = k + 2; j < out.length; j++) {
        const x = out[j];
        if (x.type === "ordered_list_close" && x.level === list.level) break;
        if (x.type === "list_item_open" && x.level === list.level + 1) items++;
      }
    }
    if (items !== n) m.errors.push(`shot ${id} has ${n} markers but the list after it has ${items} items`);
  }
}

// ---------- the renderer ----------

// The typographer gives curly quotes. Its other replacements are off: they would turn the app's
// tooltips' "(R)" into "®" (and "(C)" into "©"), and the chapters quote the app exactly.
const md = new MarkdownIt({ html: true, linkify: false, typographer: true }).disable("replacements");
md.inline.ruler.before("link", "manual_term", termRule);
md.inline.ruler.before("link", "manual_badge", badgeRule);
md.core.ruler.push("manual", manualCore);

md.renderer.rules.badge = (tokens, idx) => {
  const { kind } = tokens[idx].meta;
  return `<span class="badge ${escapeHtml(kind)}">${escapeHtml(tokens[idx].content || kind)}</span>`;
};
md.renderer.rules.table_open = () => '<div class="table-wrap">\n<table>\n';
md.renderer.rules.table_close = () => "</table>\n</div>\n";

const defaultImage = md.renderer.rules.image;
md.renderer.rules.image = (tokens, idx, options, env, self) => {
  const t = tokens[idx];
  if (isShot(t)) {
    env.manual?.errors.push(`shot ${shotId(t)} must stand in a paragraph of its own`);
    return "";
  }
  return defaultImage(tokens, idx, options, env, self);
};

md.renderer.rules.shot = (tokens, idx, options, env, self) => {
  const { id, image } = tokens[idx].meta;
  const info = env.manual?.shotInfo[id];
  const caption = self.renderInline(image.children ?? [], options, env).trim();
  const alt = escapeHtml(plainText(image.children).trim());
  if (!info) {
    return `<figure class="shot missing" data-shot="${escapeHtml(id)}"><span class="missing-shot">missing shot ${escapeHtml(id)}</span>${caption ? `<figcaption>${caption}</figcaption>` : ""}</figure>\n`;
  }
  const { src, poster } = shotPaths(info);
  const size = `width="${Number(info.w) || 0}" height="${Number(info.h) || 0}"`;
  const phone = info.device === "phone";
  const clip = info.kind === "clip";
  let media;
  if (clip) {
    media =
      `<video muted loop playsinline preload="none"${poster ? ` poster="${escapeHtml(poster)}"` : ""} ${size} src="${escapeHtml(src)}">` +
      `<a href="${escapeHtml(src)}">Watch the clip</a></video>` +
      (poster ? `<img class="print-poster" src="${escapeHtml(poster)}" alt="${alt}" ${size}>` : "");
  } else {
    media = `<img src="${escapeHtml(src)}" alt="${alt}" ${size} loading="lazy">`;
  }
  if (phone) media = `<span class="frame">${media}</span>`;
  const note = clip ? '<span class="print-only"> (plays in the online manual)</span>' : "";
  // A phone on its side (wider than tall) is drawn in a sideways phone.
  const landscape = phone && Number(info.w) > Number(info.h);
  const cls = ["shot", phone && "phone", landscape && "landscape", clip && "clip"].filter(Boolean).join(" ");
  // The print stylesheet caps a figure's height; its width ratio lets it shrink the width to match
  // (a phone shot is sized by its drawn phone instead).
  const ar = !phone && Number(info.w) > 0 && Number(info.h) > 0 ? ` style="--ar:${(Number(info.w) / Number(info.h)).toFixed(4)}"` : "";
  const lf = idx > 0 && tokens[idx - 1].hidden ? "\n" : "";
  return `${lf}<figure class="${cls}" data-shot="${escapeHtml(id)}"${ar}>${media}${caption || note ? `<figcaption>${caption}${note}</figcaption>` : ""}</figure>\n`;
};

// ---------- boxes: a pre-pass over lines ----------

const OPEN = /^(\s*):::([A-Za-z][\w-]*)\s*$/;
const CLOSE = /^\s*:::\s*$/;
const FENCE = /^\s*(`{3,}|~{3,})/;

/** Reads the block opened at lines[i]; returns its name, indent, inside and the closing line. */
function readBlock(lines, i, errors) {
  const [, indent, name] = OPEN.exec(lines[i]);
  let depth = 1;
  let fence = null;
  let j = i + 1;
  for (; j < lines.length; j++) {
    const f = FENCE.exec(lines[j]);
    if (fence) {
      if (f && f[1][0] === fence[0] && f[1].length >= fence.length) fence = null;
      continue;
    }
    if (f) fence = f[1];
    else if (OPEN.test(lines[j])) depth++;
    else if (CLOSE.test(lines[j]) && --depth === 0) break;
  }
  if (j >= lines.length) errors.push(`unclosed block :::${name}`);
  const dedent = (l) => (l.startsWith(indent) ? l.slice(indent.length) : l.trimStart());
  return { name, indent, inside: lines.slice(i + 1, j).map(dedent).join("\n"), end: j };
}

function renderBox(block, env) {
  const inner = renderMarkdown(block.inside, env);
  const { name } = block;
  if (BOXES[name]) return `<div class="box ${name}" role="note">\n<p class="box-title">${BOXES[name]}</p>\n${inner}</div>\n`;
  if (DEVICES[name]) return `<div class="device ${name}">\n<p class="device-title">${DEVICES[name]}</p>\n${inner}</div>\n`;
  env.manual.errors.push(`unknown block :::${name}`);
  return `<div class="box">\n${inner}</div>\n`;
}

function renderMarkdown(src, env) {
  const m = env.manual;
  const lines = src.split("\n");
  const out = [];
  const blocks = [];
  let fence = null;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const f = FENCE.exec(line);
    if (fence) {
      if (f && f[1][0] === fence[0] && f[1].length >= fence.length) fence = null;
      out.push(line);
      continue;
    }
    if (f) {
      fence = f[1];
      out.push(line);
      continue;
    }
    if (OPEN.test(line)) {
      const block = readBlock(lines, i, m.errors);
      let html = renderBox(block, env);
      i = block.end;
      if (block.name === "desktop") {
        let j = i + 1;
        while (j < lines.length && !lines[j].trim()) j++;
        if (j < lines.length && OPEN.exec(lines[j])?.[2] === "phone") {
          const phone = readBlock(lines, j, m.errors);
          const second = renderBox(phone, env);
          // A figure needs the full width to be read (a window shot's markers shrink to ~13 px in
          // the Desktop column), so a pair with one stacks: Desktop above Phone.
          const stacked = /<figure\b/.test(html + second);
          html = `<div class="pair${stacked ? " stacked" : ""}">\n${html}${second}</div>\n`;
          i = phone.end;
        }
      }
      out.push(`${block.indent}<!--mdblock:${blocks.length}-->`);
      blocks.push(html);
      continue;
    }
    if (CLOSE.test(line)) {
      m.errors.push("a ::: closes no block");
      out.push("");
      continue;
    }
    out.push(line);
  }
  return md.render(out.join("\n"), env).replace(/<!--mdblock:(\d+)-->\n?/g, (_, n) => blocks[Number(n)]);
}

/**
 * Renders one chapter. `shots` maps a shot id to its ShotInfo
 * ({ file, kind: "image" | "clip", w, h, markers, poster?, device? }).
 */
export function renderChapter(id, src, shots) {
  const m = { id, shotInfo: shots ?? {}, errors: [], terms: [], links: [], shots: [], headingInfo: [] };
  const raw = renderMarkdown(String(src).replace(/\r\n?/g, "\n"), { manual: m });
  const used = new Set();
  const headings = [];
  const html = raw.replace(/ id="@@H(\d+)@@"/g, (_, k) => {
    const { level, text } = m.headingInfo[Number(k)];
    const first = slug(text);
    let s = first;
    for (let n = 2; used.has(s); n++) s = `${first}-${n}`;
    used.add(s);
    headings.push({ level, text, slug: s });
    return ` id="${s}"`;
  });
  const title = headings.find((h) => h.level === 1)?.text;
  if (!title) m.errors.push("no # title");
  return {
    title: title ?? id,
    html,
    headings,
    links: m.links,
    terms: [...new Set(m.terms)],
    errors: m.errors,
    shots: [...new Set(m.shots)],
  };
}
