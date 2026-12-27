// The README's pictures, into docs/readme/: every frame drawn by the app's own export path (the
// #test hook's renderLook) and encoded as WebP in the page, the loops put together as animated WebP
// (./webp.mjs). Loops are whole motion cycles, so each repeats without a seam; the script checks
// that, that no frame is flat, and the size budget.
//   npm run build:web
//   npm run readme:shots                 everything, one section after another
//   ONLY=hero,gallery,screens,under      some sections (several runs side by side are quicker)
//   ONLY=check                           only the checks of what's in docs/readme/
import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "esbuild";
import { chromium } from "playwright";
import { ROOT, settle } from "../video/lib.mjs";
import { ALIENS, CRYSTAL, FLUIDS, HOOK, LOOKS, buildLook } from "../video/sizzle-looks.mjs";
import { animatedWebp, webpSize } from "./webp.mjs";

const OUT = join(ROOT, "docs", "readme");
const APP = pathToFileURL(join(ROOT, "dist-web", "index.html")).href + "#test";
const EDGE = process.env.CHROME_PATH || "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const MB = 2 ** 20;
/** The most the pictures may weigh: all of them, and any one. */
const BUDGET = { total: 15 * MB, hero: 4 * MB, file: 2 * MB };
/** How much bigger than the biggest step between frames the jump from a loop's last frame back to
 *  its first may be (mean difference in brightness, 0–255). */
const SEAM_SLACK = { times: 1.6, plus: 0.6 };
const only = process.env.ONLY?.split(",");
const want = (s) => !only || only.includes(s);
const must = (ok, what) => {
  if (!ok) throw new Error(what);
};
mkdirSync(OUT, { recursive: true });
const write = (name, bytes) => {
  writeFileSync(join(OUT, name), bytes);
  console.log(`  ${name}: ${(bytes.length / 1024).toFixed(0)} KB`);
};

/** Replaces Math.random with mulberry32(seed) before the app runs, so the rings come out the same. */
function seedRandom(seed) {
  let a = seed >>> 0;
  Math.random = function random() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** In the page: frames drawn by renderLook into one canvas (several looks side by side), as WebP,
 *  with how varied each is (a flat frame means a look failed) and, for a loop, its seam. */
function installShot() {
  const canvas = document.createElement("canvas"), ctx = canvas.getContext("2d", { willReadFrequently: true });
  const load = (url) => new Promise((ok, no) => {
    const i = new Image();
    i.onload = () => ok(i);
    i.onerror = () => no(new Error("a frame didn't load"));
    i.src = url;
  });
  const sample = () => {
    const d = ctx.getImageData(0, 0, canvas.width, canvas.height).data, out = [];
    for (let k = 0; k < d.length; k += 4 * 97) out.push(0.2126 * d[k] + 0.7152 * d[k + 1] + 0.0722 * d[k + 2]);
    return out;
  };
  const spread = (s) => {
    const m = s.reduce((a, b) => a + b, 0) / s.length;
    return Math.sqrt(s.reduce((a, b) => a + (b - m) ** 2, 0) / s.length);
  };
  /** An 8K export's tiles over the picture: 1024-px squares of a cols × rows grid. */
  const tiles = (w, h, { cols, rows, label }) => {
    const step = w / cols;
    ctx.save();
    ctx.strokeStyle = "rgba(255,255,255,0.75)";
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 5]);
    for (let x = step; x < w - 1; x += step) (ctx.beginPath(), ctx.moveTo(x, 0), ctx.lineTo(x, h), ctx.stroke());
    for (let y = step; y < h - 1; y += step) (ctx.beginPath(), ctx.moveTo(0, y), ctx.lineTo(w, y), ctx.stroke());
    ctx.setLineDash([]);
    ctx.font = "600 15px system-ui, Segoe UI, sans-serif";
    ctx.textBaseline = "middle";
    let n = 0;
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++) {
        const x = c * step + 10, y = r * step + 16;
        if (y > h - 10) continue;
        ctx.fillStyle = "rgba(0,0,0,0.55)";
        ctx.fillRect(x - 4, y - 10, 28, 20);
        ctx.fillStyle = "#fff";
        ctx.fillText(String(++n), x, y);
      }
    const tw = ctx.measureText(label).width;
    ctx.font = "700 18px system-ui, Segoe UI, sans-serif";
    const lw = ctx.measureText(label).width + 28;
    ctx.fillStyle = "rgba(0,0,0,0.7)";
    ctx.fillRect(w - lw - 14, h - 50, lw, 36);
    ctx.fillStyle = "#ffbf3a";
    ctx.fillText(label, w - lw, h - 32);
    ctx.restore();
    return tw;
  };
  let prev = null;
  window.__shot = {
    async frame({ looks, w, h, t, q, gap = 0, role, overlay, over }) {
      canvas.width = looks.length * w + (looks.length - 1) * gap;
      canvas.height = h;
      ctx.fillStyle = "#0d1117";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      for (const [k, look] of looks.entries()) ctx.drawImage(await load(await window.__lumenTest.renderLook(look, w, h, t, "image/png")), k * (w + gap), 0);
      // A second moment drawn over the first, for a loop that fades its end into its start.
      if (over) {
        ctx.globalAlpha = over.alpha;
        for (const [k, look] of over.looks.entries()) ctx.drawImage(await load(await window.__lumenTest.renderLook(look, w, h, over.t, "image/png")), k * (w + gap), 0);
        ctx.globalAlpha = 1;
      }
      const s = sample();
      if (overlay) tiles(canvas.width, canvas.height, overlay);
      const step = role === "first" || !prev ? null : s.reduce((a, v, k) => a + Math.abs(v - prev[k]), 0) / s.length;
      prev = s;
      return { b64: role === "seam" ? null : canvas.toDataURL("image/webp", q).split(",")[1], spread: spread(s), step };
    },
    async webp(png, q) {
      const i = await load("data:image/png;base64," + png);
      [canvas.width, canvas.height] = [i.width, i.height];
      ctx.drawImage(i, 0, 0);
      return canvas.toDataURL("image/webp", q).split(",")[1];
    },
    async decode(b64) {
      const d = new ImageDecoder({ data: Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)), type: "image/webp" });
      await d.tracks.ready;
      const t = d.tracks.selectedTrack, { image } = await d.decode({ frameIndex: t.frameCount - 1 });
      return { frames: t.frameCount, animated: t.animated, width: image.displayWidth, height: image.displayHeight };
    },
  };
}

async function openApp(browser, { phone = false } = {}) {
  const context = await browser.newContext(
    phone
      ? { viewport: { width: 390, height: 844 }, screen: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }
      : { viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1.25 },
  );
  await context.addInitScript(seedRandom, 7);
  const page = await context.newPage(), errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await page.goto(APP);
  await page.waitForFunction(() => window.__lumenTest?.ring().length > 0 && window.__lumenTest.draws() > 0, null, { timeout: 20000 });
  await settle(page);
  await page.evaluate(installShot);
  return { page, errors };
}

/** An Alien Forge look in a skin, set by pressing the skin's button (as the reel does). */
async function alienLook(page, { skin, dials, seed }) {
  await page.locator(".topbar .effects button", { hasText: "Alien" }).click();
  await page.locator(".inspector .materials button", { hasText: skin }).click();
  await page.waitForTimeout(550); // the app saves its session 400 ms after a change
  return page.evaluate(([dials, seed]) => {
    const g = JSON.parse(localStorage.getItem("lumen.session")).genomes.alien;
    for (const k of Object.keys(dials)) if (!(k in g.params)) throw new Error(`alien has no dial ${k}`);
    return { ...g, params: { ...g.params, ...dials }, ...(seed ? { seed } : {}) };
  }, [dials, seed]);
}
const withParams = (g, params) => ({ ...g, params: { ...g.params, ...params } });
const turned = (g, key, by) => withParams(g, { [key]: (((g.params[key] + by) % 360) + 360) % 360 });

async function still(page, name, spec) {
  const r = await page.evaluate((s) => window.__shot.frame(s), { t: 0, q: 0.86, ...spec });
  must(r.spread > 4, `${name} looks flat (spread ${r.spread.toFixed(1)})`);
  write(name, Buffer.from(r.b64, "base64"));
}

/** A loop of `frames` frames at fps; at(i) gives frame i's looks and clock time, and at(frames)
 *  must carry on smoothly into frame 0 unless seamless is false. For something that never comes
 *  back to its start (a zoom), `fade` frames at the start dissolve from at(frames + i) into at(i),
 *  so the end runs on into the start. */
async function loop(page, name, { frames, fps, at, seamless = true, fade = 0, ...spec }) {
  const frameAt = (i) => ({ ...at(i), ...(i < fade ? { over: { ...at(frames + i), alpha: 1 - i / fade } } : {}) });
  const out = [];
  let most = 0;
  for (let i = 0; i < frames; i++) {
    const r = await page.evaluate((s) => window.__shot.frame(s), { q: 0.7, ...spec, ...frameAt(i), role: i === 0 ? "first" : undefined });
    must(r.spread > 4, `${name}: frame ${i} looks flat (spread ${r.spread.toFixed(1)})`);
    if (r.step !== null) most = Math.max(most, r.step);
    out.push(Buffer.from(r.b64, "base64"));
  }
  must(most > 0.05, `${name} doesn't move`);
  const { step: jump } = await page.evaluate((s) => window.__shot.frame(s), { q: 0.7, ...spec, ...(fade ? frameAt(0) : at(frames)), role: "seam" });
  console.log(`  ${name}: ${frames} frames at ${fps} a second; biggest step ${most.toFixed(2)}, the jump back to the start ${jump.toFixed(2)}`);
  if (seamless) must(jump <= most * SEAM_SLACK.times + SEAM_SLACK.plus, `${name} jumps where it loops (${jump.toFixed(2)}, against steps of at most ${most.toFixed(2)})`);
  write(name, animatedWebp(out, { delayMs: 1000 / fps }));
}

/** The opening loop: Pat's crystal, drifting through one cycle while the light goes round once. */
async function hero(page) {
  const crystal = withParams(await alienLook(page, CRYSTAL), { loop: 4 });
  const n = 60;
  await loop(page, "hero.webp", { w: 960, h: 480, fps: 15, frames: n, q: 0.76, at: (i) => ({ looks: [turned(crystal, "lightAz", (360 * i) / n)], t: (4 * i) / n }) });
  return crystal;
}

/** The forges' starting looks with every motion dial at 1: one cycle a loop. */
const moving = (page, id, loopLen) =>
  page.evaluate(([id, loopLen]) => {
    const T = window.__lumenTest, l = T.defaultLook(id);
    const keys = Object.keys(l.params).filter((k) => /^m[A-Z]/.test(k) && typeof l.params[k] === "number");
    if (!keys.length) throw new Error(`${id} has no motion dials`);
    return { ...l, params: { ...l.params, ...Object.fromEntries(keys.map((k) => [k, 1])), loop: loopLen, loopMode: 0 } };
  }, [id, loopLen]);

/** The opening of the reel's pictures, again: one picture carried through four forges. */
async function nestedLooks(page) {
  const star = await buildLook(page, HOOK.star), carve = await buildLook(page, HOOK.carve), orbs = await buildLook(page, HOOK.orbs);
  const twisted = withParams(star, { twist: HOOK.twist });
  const carved = withParams(carve, { picture: JSON.stringify(twisted) });
  const [layers, animate] = await page.evaluate(() => ["layers", "animate"].map((id) => window.__lumenTest.defaultLook(id)));
  const stacked = withParams(layers, { l1: JSON.stringify(carved), l1Name: "Carved star", l2: JSON.stringify(orbs), l2Name: "Orbs", ...HOOK.glass, loop: 4, loopMode: 0 });
  const turning = withParams(animate, { look: JSON.stringify(stacked), loop: HOOK.move.loop, loopMode: 0, moves: JSON.stringify(HOOK.move.moves) });
  return { star, twisted, carved, stacked, turning };
}

/** Studio Forge's timeline from the reel: 14 clips on five tracks, 8 seconds. */
async function studioLook(page) {
  const looks = {};
  for (const k of ["ring", "julia", "orbs", "cells", "swirl", "title"]) looks[k] = await buildLook(page, LOOKS[k]);
  return page.evaluate((looks) => {
    const l = window.__lumenTest.defaultLook("studio");
    const tl = JSON.parse(l.params.timeline), like = tl.clips[0];
    const cut = { kind: 0, dur: 0, dir: 0 };
    let n = 0;
    const clip = (track, start, dur, key, name, tin, over = {}) => ({ ...like, id: `c${++n}`, track, start, dur, look: JSON.stringify(looks[key]), name, offset: 0, tin: tin ? { kind: tin, dur: 0.4, dir: 0 } : cut, tout: cut, ...over });
    tl.clips = [
      clip(0, 0, 1.5, "ring", "Star", 0), clip(0, 1.5, 1.5, "julia", "Ember Julia", 4), clip(0, 3, 1.5, "orbs", "Orbs", 6), clip(0, 4.5, 1.5, "cells", "Gold leaf", 7), clip(0, 6, 2, "title", "Neon Julia", 1),
      clip(1, 0.75, 1.5, "cells", "Gold light", 1, { mode: 2, opacity: 0.4 }), clip(1, 3.5, 1.75, "ring", "Star over", 1, { mode: 2, opacity: 0.4 }), clip(1, 6, 1.5, "swirl", "Swirl", 1, { mode: 4, opacity: 0.6 }),
      clip(2, 2.25, 1.5, "swirl", "Swirl tint", 1, { mode: 4, opacity: 0.5 }), clip(2, 5, 2, "julia", "Sparks", 1, { mode: 2, opacity: 0.4 }),
      clip(3, 0.25, 1.75, "julia", "Glow", 1, { mode: 2, opacity: 0.2 }), clip(3, 4, 2.5, "title", "Neon glow", 1, { mode: 2, opacity: 0.2 }),
      clip(4, 1.25, 2.5, "cells", "Grain", 1, { mode: 4, opacity: 0.25 }), clip(4, 5.75, 1.75, "ring", "Star tint", 1, { mode: 4, opacity: 0.2 }),
    ];
    return { ...l, params: { ...l.params, timeline: JSON.stringify(tl), loop: 8 } };
  }, looks);
}

/** The ten forges, one small loop each (Fluid Lab a still: its fluid is stirred by hand). */
async function gallery(page) {
  const W = 400, H = 250, FPS = 10;
  const pick = process.env.GALLERY?.split(",");
  const n = await nestedLooks(page);
  const tiles = {
    gradient: async () => buildLook(page, ["gradient", { shape: 2, twist: 6, repeats: 3, distort: 0.4, mFlow: 1, mEvolve: 1, loop: 4 }, "aurora"]),
    spheroids: async () => buildLook(page, ["spheroids", { count: 34, size: 1.3, colorMode: 2, layout: 3, mFloat: 1, mLight: 1, loop: 4, spec: 1.4 }, "neon"]),
    textures: async () => buildLook(page, ["textures", { style: 4, scale: 4, bump: 1.6, warp: 0.5, mEvolve: 1, mColor: 1, loop: 4 }, "gold"]),
    fractals: async () => buildLook(page, ["fractals", { julia: 1, jr: -0.4, ji: 0.6, cx: 0, cy: 0, mOrbit: 1, mColor: 1, loop: 4, zoom: -0.2, cycles: 2 }, "neon"]),
    streaks: async () => moving(page, "streaks", 4),
    fluid: null,
    layers: async () => n.stacked,
    // A Julia set morphing: its two dials sway a quarter cycle apart, so c goes round a small circle.
    animate: async () => {
      const julia = await buildLook(page, ["fractals", { julia: 1, cx: 0, cy: 0, mOrbit: 0, mColor: 1, zoom: 0.55 }, "ember"]);
      const sway = (offset) => ({ shape: 1, amount: 0.05, speed: 1, offset });
      return withParams(await page.evaluate(() => window.__lumenTest.defaultLook("animate")), { look: JSON.stringify(julia), loop: 4, loopMode: 0, moves: JSON.stringify({ jr: sway(0), ji: sway(0.25) }) });
    },
    studio: async () => studioLook(page),
    alien: async () => withParams(await alienLook(page, ALIENS[2]), { loop: 4 }),
  };
  for (const [id, make] of Object.entries(tiles)) {
    if (pick && !pick.includes(id)) continue;
    const name = `forge-${id}.webp`;
    if (!make) {
      const f = FLUIDS.slime;
      await still(page, name, { looks: [await buildLook(page, ["fluid", f.dials, f.palette])], w: W, h: H, q: 0.8 });
      continue;
    }
    const look = await make();
    const len = Number(look.params.loop), fps = id === "studio" ? 10 : FPS, frames = Math.round(len * fps);
    const light = id === "alien" ? (i) => turned(look, "lightAz", (360 * i) / frames) : () => look;
    await loop(page, name, { w: W, h: H, fps, frames, seamless: id !== "studio", at: (i) => ({ looks: [light(i)], t: (len * i) / frames }) });
  }
}

/** The app itself: the desktop with an Alien Forge look ringed by its mutations, the phone, and
 *  Studio Forge's timeline. Screenshots, made WebP in the page. */
async function screens(browser) {
  const shot = async (page, name, png, q = 0.86) => write(name, Buffer.from(await page.evaluate(([b, q]) => window.__shot.webp(b, q), [png.toString("base64"), q]), "base64"));
  {
    const { page, errors } = await openApp(browser);
    const crystal = await alienLook(page, CRYSTAL);
    await page.evaluate((l) => window.__lumenTest.open(l), crystal);
    await page.mouse.move(1590, 990);
    await settle(page);
    await page.waitForTimeout(400);
    await shot(page, "app-desktop.webp", await page.screenshot({ type: "png" }));
    const studio = await studioLook(page);
    await page.evaluate((l) => window.__lumenTest.open(l), studio);
    await page.waitForSelector(".studio-timeline .clip");
    await page.evaluate(() => window.__lumenTest.clock.pause());
    for (let k = 0; k < 12; k++) {
      const [end, lanes] = await page.evaluate(() => [".studio-end", ".studio-scroll"].map((s) => document.querySelector(s).getBoundingClientRect().right));
      if (end > lanes * 0.86) break;
      await page.locator(".studio-zoom button").last().click();
      await page.waitForTimeout(60);
    }
    await page.evaluate((t) => new Promise((ok) => (window.__lumenTest.clock.seek(t), requestAnimationFrame(() => requestAnimationFrame(ok)))), 3.15);
    await page.mouse.move(1590, 990);
    await settle(page);
    await shot(page, "app-studio.webp", await page.screenshot({ type: "png" }));
    must(!errors.length, `desktop: page errors: ${errors.join(" | ")}`);
  }
  {
    const { page, errors } = await openApp(browser, { phone: true });
    must(await page.locator(".phone").count() > 0 || (await page.evaluate(() => !document.querySelector(".topbar .effects"))), "the phone page isn't in the phone layout");
    const desk = await openApp(browser);
    const crystal = await alienLook(desk.page, CRYSTAL);
    await page.evaluate((l) => window.__lumenTest.open(l), crystal);
    await settle(page);
    await page.waitForTimeout(400);
    await shot(page, "app-phone.webp", await page.screenshot({ type: "png" }));
    must(!errors.length, `phone: page errors: ${errors.join(" | ")}`);
  }
}

/** Under the hood: the endless zoom, one picture as six materials, a picture carried through four
 *  forges, and an 8K export's tiles. */
async function under(page, crystal) {
  // Runs free, so the zoom goes on past the loop's length (in Loop mode the clock wraps there) and
  // the fade has somewhere to come from.
  const dive = await buildLook(page, ["textures", { style: 3, mDive: 1, mEvolve: 1, loop: 3, loopMode: 1, bump: 1.2 }, "lagoon"]);
  await loop(page, "dive.webp", { w: 512, h: 288, fps: 12, frames: 36, fade: 8, at: (i) => ({ looks: [dive], t: (3 * i) / 36 }) });

  const { outputFiles } = await build({ stdin: { contents: `export { QUICK_MATERIALS, withQuickMaterial } from "./src/effects/quickMaterials";`, resolveDir: ROOT }, bundle: true, write: false, format: "esm", platform: "node", logLevel: "error" });
  const { QUICK_MATERIALS, withQuickMaterial } = await import("data:text/javascript;base64," + Buffer.from(outputFiles[0].contents).toString("base64"));
  const n = await nestedLooks(page);
  const bump = withParams(n.carved, { picColors: 0 });
  const base = await page.evaluate(([a, b]) => {
    const l = window.__lumenTest.defaultLook("layers");
    return { ...l, params: { ...l.params, l1: JSON.stringify(a), l1Name: "Star", l2: JSON.stringify(b), l2Name: "Carved star", l2Mode: 0, l2Opacity: 0 } };
  }, [n.twisted, { ...bump, gradient: { stops: [{ pos: 0, color: [0, 0, 0] }, { pos: 1, color: [1, 1, 1] }] } }]);
  const coats = Object.keys(QUICK_MATERIALS).map((k) => withQuickMaterial(base, 2, k));
  const frames = 24;
  await loop(page, "materials.webp", { w: 180, h: 180, gap: 6, fps: 8, frames, at: (i) => ({ looks: coats.map((c) => turned(c, "l2LightFrom", (360 * i) / frames)), t: 0 }) });
  console.log(`  materials, left to right: ${Object.values(QUICK_MATERIALS).map((m) => m.label).join(", ")}`);

  await still(page, "nested-1.webp", { looks: [n.twisted], w: 300, h: 300 });
  await still(page, "nested-2.webp", { looks: [n.carved], w: 300, h: 300 });
  await still(page, "nested-3.webp", { looks: [n.stacked], w: 300, h: 300 });
  await loop(page, "nested-4.webp", { w: 300, h: 300, fps: 10, frames: 30, at: (i) => ({ looks: [n.turning], t: (3 * i) / 30 }) });

  // 8192 × 4608 (8K at 16:9) is 8 tiles across and 4.5 down: drawn here at 1280 × 720, 160 px a tile.
  await still(page, "tiles.webp", { looks: [crystal], w: 1280, h: 720, q: 0.84, overlay: { cols: 8, rows: 5, label: "8192 × 4608: 40 tiles of 1024 px" } });
}

/** What's in docs/readme/: each animated file decodes to its frames in Edge, and the budget holds. */
async function check(page) {
  let total = 0;
  for (const name of readdirSync(OUT).sort()) {
    const bytes = readFileSync(join(OUT, name)), size = statSync(join(OUT, name)).size;
    total += size;
    must(size <= (name === "hero.webp" ? BUDGET.hero : BUDGET.file), `${name} is ${(size / MB).toFixed(2)} MB, over its budget`);
    const d = await page.evaluate((b) => window.__shot.decode(b), bytes.toString("base64"));
    const { width, height } = webpSize(bytes);
    must(d.width === width && d.height === height, `${name} decodes at ${d.width}×${d.height}, not ${width}×${height}`);
    console.log(`  ${name}: ${width}×${height}, ${d.animated ? `${d.frames} frames` : "still"}, ${(size / 1024).toFixed(0)} KB`);
  }
  console.log(`  all: ${(total / MB).toFixed(2)} MB (budget ${BUDGET.total / MB} MB)`);
  must(total <= BUDGET.total, "the pictures are over their budget");
}

const browser = await chromium.launch({ executablePath: EDGE });
try {
  const t0 = Date.now();
  let crystal = null;
  const desk = async () => (desk.app ??= await openApp(browser));
  if (want("hero")) (console.log("hero"), (crystal = await hero((await desk()).page)));
  if (want("gallery")) (console.log("gallery"), await gallery((await desk()).page));
  if (want("screens")) (console.log("screens"), await screens(browser));
  if (want("under")) {
    console.log("under the hood");
    const { page } = await desk();
    await under(page, crystal ?? (await alienLook(page, CRYSTAL)));
  }
  if (desk.app) must(!desk.app.errors.length, `page errors: ${desk.app.errors.join(" | ")}`);
  if (want("check")) (console.log("check"), await check((await desk()).page));
  console.log(`done in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
} finally {
  await browser.close();
}
