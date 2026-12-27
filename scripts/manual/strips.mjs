// The manual's dial strips (docs/manual.md, "Dial strips"): for each dial of each forge, the
// forge's starting look drawn at five values from low to high (or once per option), the value
// under each picture. `ONLY=strips npm run manual:shots` makes them, as manual/shots/strip-*.jpg.
//
// The pure parts (values, labels, which dials get a strip, the setup for a dial that only matters
// in some case) come first so Vitest covers them; the job at the end needs the browser.
import { mkdirSync, rmSync, existsSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { launch } from "./capture.mjs";

/** The picture size, in CSS px, and the strip's layout (the canvas is composed at 1x). */
const PIC = 300, GAP = 8, LABEL = 30;

const COLORS = [[0.07, 0.07, 0.1], [0.55, 0.12, 0.08], [0.92, 0.9, 0.85]];
const clean = (x) => Math.round(x * 1e6) / 1e6;

/** The values a dial's strip draws: 5 evenly over a range's slider (a sqrt curve evenly in the
 *  root), each on the dial's step; every option of a choice; three colors for a color. */
export function stripValues(d) {
  if (d.kind === "choice") return d.options.map((_, i) => i);
  if (d.kind === "color") return COLORS.map((c) => [...c]);
  const out = [];
  for (let i = 0; i < 5; i++) {
    const u = i / 4;
    let v = d.min + (d.max - d.min) * (d.curve === "sqrt" ? u * u : u);
    if (d.step) v = Math.min(d.max, Math.max(d.min, Math.round((v - d.min) / d.step) * d.step + d.min));
    out.push(clean(v));
  }
  return out;
}

const hex = (c) => "#" + c.map((x) => Math.round(Math.min(1, Math.max(0, x)) * 255).toString(16).padStart(2, "0")).join("");

/** The label under a value: the panel's number format (ParamPanel's fmt), an option's name, or a hex. */
export function stripLabel(d, v) {
  if (d.kind === "choice") return d.options[v];
  if (d.kind === "color") return hex(v);
  if (d.step && d.step >= 1) return String(Math.round(v));
  const span = d.max - d.min;
  return v.toFixed(span > 20 ? 1 : span > 2 ? 2 : 3);
}

const set = (look, params) => ({ ...look, params: { ...look.params, ...params } });
const picture = (params = {}) => (look, lookOf) => set(look, { picture: JSON.stringify(lookOf("gradient")), ...params });

/** Layer 2 lending only its relief, as the Material job (docs/alien.md). */
const COATED = { l2Job: 5, l2Opacity: 0, l2Mode: 0, l2Strength: 0.5 };

/** For a dial that only matters in some case: the starting look put into that case, keyed
 *  "<effect>.<key>". `lookOf(id)` is a forge's default look (the pictures are made from it). */
export const STRIP_SETUP = {
  "gradient.freq": (l) => set(l, { shape: 5 }),
  "spheroids.spin": (l) => set(l, { layout: 2 }),
  "spheroids.refract": (l) => set(l, { glass: 0.8 }),
  "spheroids.bgColor": (l) => set(l, { bgMode: 1 }),
  "fractals.jr": (l) => set(l, { julia: 1 }),
  "fractals.ji": (l) => set(l, { julia: 1 }),
  "textures.picMode": picture(),
  "textures.distort": picture(),
  "textures.picColors": picture({ picMode: 1 }),
  "textures.grain": picture({ picMode: 1 }),
  "textures.blend": picture({ picMode: 2 }),
  "textures.amount": picture({ picMode: 2 }),
  "fractals.iter": (l) => set(l, { cx: -0.7453, cy: 0.1127, zoom: 9 }),
  "fractals.inside": (l) => set(l, { phase: 0.5 }),
  "streaks.blocks": (l) => set(l, { density: 0.1, bgLevel: 1 }),
  "layers.l2Edges": (l) => set(l, { l2Job: 0, l2Mode: 0, l2Opacity: 1, l2Scale: 0.4 }),
  "layers.bg": (l) => set(l, { l1Scale: 0.4, l1Edges: 2, l2Job: 0, l2Mode: 0, l2Opacity: 1, l2Scale: 0.4, l2Edges: 2 }),
  "layers.l2Strength": (l) => set(l, { l2Job: 1 }),
  "layers.l2Style": (l) => set(l, { l2Job: 1 }),
  "layers.l2Shows": (l) => set(l, { l2Job: 2 }),
  "layers.l2LightFrom": (l) => set(l, { l2Job: 3 }),
  "layers.l2Shift": (l) => set(l, { l2Job: 4 }),
  "layers.l2From": (l) => set(l, { ...COATED }),
  "layers.l2Peaks": (l) => set(l, { ...COATED }),
  "layers.l2LightHeight": (l) => set(l, { ...COATED }),
  "layers.l2Gloss": (l) => set(l, { ...COATED }),
  "layers.l2Metal": (l) => set(l, { ...COATED, l2Mirror: 0.8 }),
  "layers.l2Mirror": (l) => set(l, { ...COATED, l2Metal: 0.5 }),
  "layers.l2Reflects": (l) => set(l, { ...COATED, l2Metal: 1, l2Mirror: 0.9, l2Gloss: 0.8 }),
  "layers.l2Film": (l) => set(l, { ...COATED }),
  "layers.l2Keep": (l) => set(l, { ...COATED, l2Metal: 1, l2Mirror: 0.8 }),
  "alien.glowColor": (l) => set(l, { glow: 0.8 }),
  "alien.metal": (l) => set(l, { mirror: 0.8 }),
};

/** The case a strip is drawn in, for the chapter's caption, same keys as STRIP_SETUP. */
export const STRIP_CASES = {
  "gradient.freq": "with Shape on Wave",
  "spheroids.spin": "with Layout on Orbit",
  "spheroids.refract": "with Glass at 0.8",
  "spheroids.bgColor": "with Background on Solid",
  "fractals.jr": "with Julia mode on",
  "fractals.ji": "with Julia mode on",
  "textures.picMode": "with a picture (a Gradient Lab look) sent in",
  "textures.distort": "with a picture sent in, in Warp mode",
  "textures.picColors": "with a picture sent in, in Relief mode",
  "textures.grain": "with a picture sent in, in Relief mode",
  "textures.blend": "with a picture sent in, in Blend mode",
  "textures.amount": "with a picture sent in, in Blend mode",
  "fractals.iter": "zoomed into the edge of the set (Center -0.745, 0.113, Zoom 9)",
  "fractals.inside": "with Color phase at 0.5",
  "streaks.blocks": "with Density 0.1 and Backdrop 1",
  "layers.l2Edges": "with layer 2 at Scale 0.4, Normal, no Job",
  "layers.bg": "with layers 1 and 2 at Scale 0.4 and Edges on Clear",
  "layers.l2Strength": "with layer 2's Job on Bend",
  "layers.l2Style": "with layer 2's Job on Bend",
  "layers.l2Shows": "with layer 2's Job on Mask",
  "layers.l2LightFrom": "with layer 2's Job on Light",
  "layers.l2Shift": "with layer 2's Job on Recolor",
  "layers.l2From": "with layer 2's Job on Material",
  "layers.l2Peaks": "with layer 2's Job on Material",
  "layers.l2LightHeight": "with layer 2's Job on Material",
  "layers.l2Gloss": "with layer 2's Job on Material",
  "layers.l2Metal": "with layer 2's Job on Material",
  "layers.l2Mirror": "with layer 2's Job on Material",
  "layers.l2Reflects": "with layer 2's Job on Material",
  "layers.l2Film": "with layer 2's Job on Material",
  "layers.l2Keep": "with layer 2's Job on Material",
  "alien.glowColor": "with Pit glow at 0.8",
  "alien.metal": "with Reflection at 0.8",
};

/** Strips whose change is small at the starting look, with a note a chapter can quote. Based on
 *  looking at the strips at full size (a setup for Density drift was tried; it stayed faint). */
export const STRIP_SUBTLE = {
  "streaks.clump": "a small change: some columns thin out or fill in across the picture",
  "streaks.halo": "a small change: look at the dark band round each streak",
  "streaks.haloDark": "a small change: look at how dark the band round each streak is",
  "streaks.ragged": "a small change: look at how evenly wide each streak is",
  "streaks.wobble": "a small change: look at how straight the streaks run",
  "streaks.scan": "a small change: look for the fine screen lines",
  "streaks.pixel": "a small change: look at how blocky the streak edges are",
  "spheroids.shadow": "a small change: look under the orbs",
  "spheroids.refract": "a small change: look through the glassy orbs",
  "spheroids.spec": "a small change at the low end: look at the bright spot on each orb",
  "spheroids.rim": "a small change: look at the edge glow of each orb",
  "textures.distort": "a small change: look at the edges of the picture's shapes",
};

/** Fluid Lab's material dials: the material clips show them. */
export const NO_STRIP = new Set(["fluid.thickness", "fluid.response", "fluid.memory", "fluid.yield", "fluid.spring"]);

/** The forges that get strips (Animation Forge's dials are all motion). */
export const STRIP_FORGES = ["gradient", "spheroids", "textures", "fractals", "streaks", "fluid", "layers", "alien"];

/** Whether dial d of an effect gets no strip: nav, motion, the Loop dials, Fluid Lab's materials,
 *  Layer Forge's slots but the second, and its slot-state params. */
export function noStrip(effectId, d) {
  if (d.kind === "text" || d.nav || d.motion || d.group === "motion" || d.key === "loop" || d.key === "loopMode") return true;
  if (NO_STRIP.has(`${effectId}.${d.key}`)) return true;
  if (effectId === "layers") {
    const m = /^l(\d)(.*)$/.exec(d.key);
    if (m && (m[1] !== "2" || m[2] === "Show" || m[2] === "Drift")) return true;
  }
  return false;
}

/** A strip's id: strip-<effect>-<key>; Layer Forge's is strip-layers-<suffix> (Mode, Strength). */
export function stripId(effectId, d) {
  const m = effectId === "layers" ? /^l2(.+)$/.exec(d.key) : null;
  return `strip-${effectId}-${m ? m[1] : d.key}`;
}

// ---------- the job ----------

/** Draws the pictures into one canvas with a label under each; returns the JPEG and how much
 *  adjacent pictures differ (mean absolute difference of 32 px copies, 0..255). Runs in the page. */
async function compose({ looks, labels, size, gap, labelH, perRow }) {
  const imgs = [];
  for (const look of looks) {
    const url = await window.__lumenTest.renderLook(look, size, size, 0, "image/png");
    const img = new Image();
    img.src = url;
    await img.decode();
    imgs.push(img);
  }
  const rows = Math.ceil(looks.length / perRow), rowH = size + labelH + gap;
  const W = perRow * size + (perRow + 1) * gap, H = rows * rowH + gap;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d");
  g.fillStyle = "#14141a";
  g.fillRect(0, 0, W, H);
  g.font = "600 17px system-ui, 'Segoe UI', sans-serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  const small = imgs.map((img) => {
    const s = document.createElement("canvas");
    s.width = s.height = 32;
    const sg = s.getContext("2d");
    sg.drawImage(img, 0, 0, 32, 32);
    return sg.getImageData(0, 0, 32, 32).data;
  });
  imgs.forEach((img, i) => {
    const x = gap + (i % perRow) * (size + gap), y = gap + Math.floor(i / perRow) * rowH;
    g.drawImage(img, x, y, size, size);
    g.fillStyle = "#f2efe8";
    g.fillText(labels[i], x + size / 2, y + size + labelH / 2 + 2);
  });
  const diffs = [];
  for (let i = 1; i < small.length; i++) {
    let sum = 0;
    for (let p = 0; p < small[i].length; p += 4) {
      sum += (Math.abs(small[i][p] - small[i - 1][p]) + Math.abs(small[i][p + 1] - small[i - 1][p + 1]) + Math.abs(small[i][p + 2] - small[i - 1][p + 2])) / 3;
    }
    diffs.push(sum / 1024);
  }
  return { url: c.toDataURL("image/jpeg", 0.92), w: W, h: H, diffs };
}

/** The most a strip's JPEG may weigh: the largest are under 300 KB, so more means something went
 *  wrong (and the site has a 120 MB budget). */
export const MAX_STRIP_BYTES = 1_000_000;

/** Why a strip's file can't be kept (empty, or over MAX_STRIP_BYTES), or null. */
export function stripFileProblem(file, bytes) {
  if (!bytes.length) return `${file} came out empty`;
  if (bytes.length > MAX_STRIP_BYTES) return `${file} is ${bytes.length} bytes, over ${MAX_STRIP_BYTES}`;
  return null;
}

/** How many pictures a strip puts in a row: all of them up to 5, else balanced rows of at most 4
 *  (6 -> 3+3, 7 -> 4+3, 8 -> 4+4), so each picture stays big on the site. */
export function perRow(n) {
  return n <= 5 ? n : Math.ceil(n / Math.ceil(n / 4));
}

/** The job for manual-shots.mjs: every strip, one browser. Returns { [id]: ShotInfo }. */
export default async function strips({ outDir }) {
  mkdirSync(outDir, { recursive: true });
  const s = await launch({ device: "desktop", seed: 1 });
  const made = {};
  try {
    const check = (what) => {
      if (s.errors.length) throw new Error(`${what}: page errors: ${s.errors.join(" | ")}`);
    };
    check("strips, on opening");
    const defaults = {};
    for (const id of STRIP_FORGES) defaults[id] = JSON.parse(JSON.stringify(await s.page.evaluate((i) => window.__lumenTest.defaultLook(i), id)));
    const lookOf = (id) => defaults[id];
    for (const effectId of STRIP_FORGES) {
      const info = await s.page.evaluate((i) => window.__lumenTest.effectInfo(i), effectId);
      for (const d of info.dials.filter((d) => !noStrip(effectId, d))) {
        const id = stripId(effectId, d);
        const name = `${effectId}.${d.key}`;
        let base = defaults[effectId];
        if (STRIP_SETUP[name]) base = STRIP_SETUP[name](base, lookOf);
        const shown = await s.page.evaluate(([l, k]) => window.__lumenTest.shows(l, k), [base, d.key]);
        if (!shown) throw new Error(`strip ${id}: ${name} is still hidden after its setup (add a STRIP_SETUP case)`);
        const values = stripValues(d);
        const looks = values.map((v) => set(base, { [d.key]: v }));
        const labels = values.map((v) => stripLabel(d, v));
        const r = await s.page.evaluate(compose, { looks, labels, size: PIC, gap: GAP, labelH: LABEL, perRow: perRow(values.length) });
        check(`strip ${id}`);
        const file = `${id}.jpg`;
        // Checked before writing, so a failed or oversized strip never replaces a good one that
        // shots.json still lists.
        const bytes = Buffer.from(r.url.split(",")[1] ?? "", "base64");
        const problem = stripFileProblem(file, bytes);
        if (problem) throw new Error(`strip ${id}: ${problem}`);
        writeFileSync(join(outDir, file), bytes);
        const stale = join(outDir, `${id}.png`);
        if (existsSync(stale)) rmSync(stale);
        made[id] = { file, kind: "image", w: r.w, h: r.h, markers: 0, device: "desktop" };
        const least = Math.min(...r.diffs);
        const note = least < 1.5 ? `   NOTE little change: steps ${r.diffs.map((x) => x.toFixed(2)).join(" ")}` : "";
        console.log(`      ${id}  ${r.w}x${r.h}  min diff ${least.toFixed(2)}${note}`);
      }
    }
  } finally {
    await s.browser.close();
  }
  return made;
}
