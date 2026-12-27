// Browser tests for Alien Forge and Layer Forge's Material job (docs/alien.md), against the
// self-contained build, through the #test hook.
//
//   npm run build:web && npm run test:alien
//
// Optional env: CHROME_PATH (on Windows, Edge), ONLY=surfaces,export,panel,material,moving,stable,phone
// to run some sections. stable needs BASE_WEB=<an older dist-web/index.html>: looks from before must
// draw as that build draws them, pixel for pixel.
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const at = (file) => pathToFileURL(resolve(file)).href + "#test";
const URL = at("dist-web/index.html");
mkdirSync(resolve("shots"), { recursive: true });
const ONLY = (process.env.ONLY || "").split(",").filter(Boolean);
const want = (s) => !ONLY.length || ONLY.includes(s);
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
const failures = [];
const check = (ok, msg) => {
  console.log(`${ok ? "ok  " : "FAIL"}  ${msg}`);
  if (!ok) failures.push(msg);
};

/** Helpers for the page: pixels of a look, and how two renders differ. */
function kit() {
  const T = () => window.__lumenTest;
  window.__kit = {
    async px(look, w = 256, h = w, t = 0) {
      const im = new Image();
      im.src = await T().renderLook(look, w, h, t, "image/png");
      await im.decode();
      const c = document.createElement("canvas");
      [c.width, c.height] = [w, h];
      const g = c.getContext("2d");
      g.drawImage(im, 0, 0);
      return g.getImageData(0, 0, w, h).data;
    },
    /** Mean and largest channel difference. */
    diff(a, b) {
      let sum = 0, max = 0;
      for (let i = 0; i < a.length; i++) {
        const d = Math.abs(a[i] - b[i]);
        sum += d;
        if (d > max) max = d;
      }
      return { mean: sum / a.length, max };
    },
    /** How varied a picture is: the spread of its brightness. */
    spread(a) {
      let n = 0, s = 0, q = 0;
      for (let i = 0; i < a.length; i += 4) {
        const l = 0.3 * a[i] + 0.59 * a[i + 1] + 0.11 * a[i + 2];
        n++;
        s += l;
        q += l * l;
      }
      return Math.sqrt(q / n - (s / n) ** 2);
    },
    alien: (patch = {}) => ({ ...T().defaultLook("alien"), params: { ...T().defaultLook("alien").params, ...patch } }),
    /** Layer 2 doing the Material job over the Gradient Lab look. */
    coated(patch = {}, top = T().defaultLook("textures"), under = T().defaultLook("gradient")) {
      const l = T().defaultLook("layers");
      return { ...l, params: { ...l.params, l1: JSON.stringify(under), l2: JSON.stringify(top), l2Mode: 0, l2Opacity: 0, l2Job: 5, l2Strength: 0.5, ...patch } };
    },
  };
}

async function open({ url = URL, viewport = { width: 1440, height: 900 }, init, ...opts } = {}) {
  const ctx = await browser.newContext({ viewport, ...opts });
  if (init) await ctx.addInitScript(init);
  await ctx.addInitScript(kit);
  const page = await ctx.newPage(), errs = [];
  page.on("pageerror", (e) => errs.push(e.message));
  page.on("console", (m) => (m.type() === "error" || /Couldn't (compile|draw|make)/.test(m.text())) && errs.push(m.text()));
  await page.goto(url);
  await page.waitForFunction(() => window.__lumenTest?.draws() > 0, null, { timeout: 20000 });
  await page.waitForTimeout(500);
  return { ctx, page, errs };
}
const noErrors = (p, where) => check(!p.errs.length, `no errors (${where})${p.errs.length ? ": " + p.errs.join(" | ").slice(0, 400) : ""}`);
const session = async (page) => {
  await page.waitForTimeout(600);
  return page.evaluate(() => JSON.parse(localStorage.getItem("lumen.session")));
};
const tab = (page, name) => page.locator(".topbar .effects button", { hasText: name });

async function surfaces() {
  const p = await open();
  const r = await p.page.evaluate(async () => {
    const K = window.__kit, out = [], all = [];
    for (let s = 0; s < 8; s++) {
      const base = { surface: s, peaks: 0, zoom: 0.25 };
      const a = await K.px(K.alien(base)), end = await K.px(K.alien({ ...base, mDrift: 1, loop: 4 }), 256, 256, 4), mid = await K.px(K.alien({ ...base, mDrift: 1, loop: 4 }), 256, 256, 1.3);
      const strange = await K.px(K.alien({ ...base, strange: 0.95 })), seed = await K.px({ ...K.alien(base), seed: 77.7 });
      out.push({ s, spread: K.spread(a), loop: K.diff(a, end).max, drifts: K.diff(a, mid).mean, strange: K.diff(a, strange).mean, seed: K.diff(a, seed).mean });
      all.push(a);
    }
    let least = 1e9;
    for (let i = 0; i < 8; i++) for (let j = 0; j < i; j++) least = Math.min(least, K.diff(all[i], all[j]).mean);
    return { out, least };
  });
  for (const x of r.out) check(x.spread > 12 && x.loop === 0 && x.drifts > 1 && x.strange > 2 && x.seed > 1, `surface ${x.s}: drawn (spread ${x.spread.toFixed(0)}), a loop ends where it began (${x.loop}), Drift (${x.drifts.toFixed(1)}), Strangeness (${x.strange.toFixed(1)}) and the seed (${x.seed.toFixed(1)}) change it`);
  check(r.least > 8, `no two surfaces look alike (least difference ${r.least.toFixed(1)})`);
  const d = await p.page.evaluate(async () => {
    const K = window.__kit, base = { gloss: 0.5, mirror: 0.5, metal: 0.5, film: 0.2, soft: 0.2, glow: 0.4 }, a = await K.px(K.alien(base)), out = {};
    const turn = { zoom: 1.2, rot: 40, x: 0.4, y: 0.4, peaks: 0, depth: 0.9, gloss: 0.95, mirror: 1, metal: 1, film: 1, soft: 1, glow: 1, glowColor: [1, 0, 0], colorBy: 1, lightAz: 20, lightEl: 30 };
    for (const [k, v] of Object.entries(turn)) out[k] = K.diff(a, await K.px(K.alien({ ...base, [k]: v }))).mean;
    return out;
  });
  const dead = Object.entries(d).filter(([, v]) => v < 0.4);
  check(!dead.length, `every dial changes the picture${dead.length ? ": not " + dead.map(([k, v]) => `${k} (${v.toFixed(2)})`).join(", ") : ` (least ${Math.min(...Object.values(d)).toFixed(1)})`}`);
  noErrors(p, "surfaces");
  await p.ctx.close();
}

async function exports_() {
  const p = await open();
  const r = await p.page.evaluate(async () => {
    const K = window.__kit, T = window.__lumenTest, out = {};
    for (const [name, look] of [["alien", K.alien({ surface: 4 })], ["bubble lace in chrome", K.alien({ surface: 7, metal: 1, mirror: 0.9, gloss: 0.8 })], ["material", K.coated({ l2Metal: 0.5, l2Mirror: 0.6 })]]) {
      T.open(look);
      await new Promise((ok) => setTimeout(ok, 300));
      const seam = await T.renderAt(0, 2048);
      // The export, shrunk, against a small draw: the same picture, only sharper.
      const small = await K.px(look, 512), big = await K.px(look, 2048), shrunk = new Uint8ClampedArray(small.length);
      for (let y = 0; y < 512; y++) for (let x = 0; x < 512; x++) for (let c = 0; c < 4; c++) {
        let s = 0;
        for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) s += big[((y * 4 + j) * 2048 + x * 4 + i) * 4 + c];
        shrunk[(y * 512 + x) * 4 + c] = s / 16;
      }
      out[name] = { ...seam, same: K.diff(small, shrunk).mean };
    }
    const wide = K.alien({ surface: 2 }), a = await K.px(wide, 480, 270), b = await K.px(wide, 270, 270);
    let mid = 0;
    for (let y = 0; y < 270; y++) for (let x = 0; x < 270; x++) mid += Math.abs(a[(y * 480 + x + 105) * 4] - b[(y * 270 + x) * 4]);
    // What a stretched one would score: the whole wide picture squeezed into the square.
    let squeezed = 0;
    for (let y = 0; y < 270; y++) for (let x = 0; x < 270; x++) squeezed += Math.abs(a[(y * 480 + Math.floor((x * 480) / 270)) * 4] - b[(y * 270 + x) * 4]);
    return { out, wide: mid / 270 ** 2, squeezed: squeezed / 270 ** 2, left: T.pictures().filter(([w]) => w > 1024).length };
  });
  for (const [name, x] of Object.entries(r.out)) {
    check(x.seam < x.inner * 1.6 + 0.6, `${name}: no seam where a 2048 px export's tiles meet (${x.seam.toFixed(2)} there, ${x.inner.toFixed(2)} elsewhere)`);
    check(x.same < 6, `${name}: the export is the same picture as on screen (mean difference ${x.same.toFixed(1)})`);
  }
  check(r.wide < r.squeezed / 4, `a wide picture shows the square one with more at its sides, not stretched (${r.wide.toFixed(1)}; stretched would be ${r.squeezed.toFixed(1)})`);
  check(r.left === 0, "an export leaves no big pictures behind");
  noErrors(p, "export");
  await p.ctx.close();
}

async function panel() {
  const p = await open(), { page } = p;
  const names = await page.$$eval(".topbar .effects button", (b) => b.map((x) => x.textContent));
  check(names.length === 10 && names[9] === "Alien Forge", `ten tabs, the last Alien Forge (${names.length}: ${names[9]})`);
  check(await page.evaluate(() => { const e = document.querySelector(".effects"); return e.scrollWidth <= e.clientWidth; }), "the ten tabs fit at 1,440 px without scrolling");
  await page.keyboard.press("0");
  await page.waitForTimeout(900);
  check((await page.textContent(".topbar .effects button.on")) === "Alien Forge", "0 opens the tenth forge");
  check((await page.locator(".surface-grid button").count()) === 8 && (await page.getAttribute(".surface-grid button:nth-child(3)", "aria-checked")) === "true", "eight surfaces, Impossible crystal chosen");
  await page.click(".surface-grid button:nth-child(8)");
  check((await session(page)).genomes.alien.params.surface === 7, "a surface's picture chooses it");
  const skin = (n) => page.locator(".inspector .materials button", { hasText: n });
  const before = (await session(page)).genomes.alien;
  await skin("Gold").click();
  let g = (await session(page)).genomes.alien;
  check(g.params.metal === 1 && g.gradient.stops.length === 2 && (await skin("Gold").getAttribute("aria-pressed")) === "true", "a skin sets its dials and colors");
  await page.keyboard.press("Control+z");
  g = (await session(page)).genomes.alien;
  check(JSON.stringify(g) === JSON.stringify(before), "one undo takes the whole skin back");
  await page.locator(".inspector section", { has: page.locator("h3:text-is('Gradient')") }).locator("button[aria-pressed]").last().click();
  await skin("Chrome").click();
  g = (await session(page)).genomes.alien;
  check(g.params.metal === 1 && JSON.stringify(g.gradient) === JSON.stringify(before.gradient), "with the gradient locked a skin leaves the colors");
  const box = await page.locator(".center").boundingBox(), [cx, cy] = [box.x + box.width / 2, box.y + box.height / 2];
  await page.mouse.move(cx, cy);
  await page.mouse.down();
  await page.mouse.move(cx + 60, cy - 90, { steps: 5 });
  await page.mouse.up();
  const lit = (await session(page)).genomes.alien.params;
  check(lit.lightAz !== g.params.lightAz && lit.lightEl !== g.params.lightEl, "a drag moves the light");
  await page.mouse.wheel(0, -300);
  const zoomed = (await session(page)).genomes.alien.params;
  check(zoomed.zoom > lit.zoom, "the wheel zooms in");
  const many = await page.evaluate(async () => {
    const skins = new Set();
    for (let i = 0; i < 12; i++) {
      [...document.querySelectorAll(".mut-actions button")].find((b) => b.textContent.includes("Randomize")).click();
      await new Promise((ok) => setTimeout(ok, 80));
      skins.add(document.querySelector(".inspector .materials button.on").textContent);
    }
    return skins.size;
  });
  check(many >= 3, `Randomize picks among the skins (${many} in 12)`);
  await page.waitForTimeout(800);
  await page.screenshot({ path: "shots/alien-panel.png" });
  noErrors(p, "panel");
  await p.ctx.close();
}

async function material() {
  const p = await open(), { page } = p;
  const r = await page.evaluate(async () => {
    const K = window.__kit, T = window.__lumenTest, out = {};
    const under = await K.px(T.defaultLook("gradient")), orbs = { ...T.defaultLook("spheroids"), params: { ...T.defaultLook("spheroids").params, bgMode: 2 } };
    const base = { l2Gloss: 0.5, l2Mirror: 0.5, l2Metal: 0.5, l2Film: 0.2, l2Keep: 0.7 }, a = await K.px(K.coated(base, orbs));
    out.shows = K.diff(under, a).mean;
    const turn = { l2Strength: 0.9, l2Peaks: 1, l2LightFrom: 300, l2LightHeight: 25, l2Gloss: 0.95, l2Metal: 1, l2Mirror: 1, l2Film: 1, l2Keep: 0, l2Reflects: 1, l2Scale: 0.5, l2Rotate: 60, l2X: 0.2, l2From: 1 };
    out.dials = {};
    for (const [k, v] of Object.entries(turn)) out.dials[k] = K.diff(a, await K.px(K.coated({ ...base, [k]: v }, orbs))).mean;
    const ch = [];
    for (let c = 0; c < 6; c++) ch.push(await K.px(K.coated({ ...base, l2From: c }, { ...orbs, gradient: T.defaultLook("gradient").gradient })));
    out.channels = 1e9;
    for (let i = 0; i < 6; i++) for (let j = 0; j < i; j++) out.channels = Math.min(out.channels, K.diff(ch[i], ch[j]).mean);
    // A third layer: as a reflection map at Opacity 0, and as a mask.
    const three = (patch) => { const l = K.coated({ ...base, l2Mirror: 1, l2Metal: 1 }, orbs); return { ...l, params: { ...l.params, l3: JSON.stringify(T.defaultLook("textures")), l3Mode: 0, l3Opacity: 0, l3Job: 0, ...patch } }; };
    out.above = K.diff(await K.px(three({})), await K.px(three({ l2Reflects: 2 }))).mean;
    const masked = await K.px(three({ l3: JSON.stringify(orbs), l3Job: 2, l3Strength: 1 }));
    let held = 0, n = 0;
    const mask = await K.px(orbs);
    for (let i = 0; i < mask.length; i += 4) if (mask[i] + mask[i + 1] + mask[i + 2] < 3) { n++; held += Math.abs(masked[i] - under[i]); }
    out.held = held / Math.max(1, n);
    out.hidden = K.diff(await K.px(K.coated({ l2: "" })), await K.px(K.coated({ ...base, l2Show: 0 }, orbs))).max;
    // The light stays put while the layer turns: a ridge lit from the right stays lit from the right.
    out.alien = K.diff(under, await K.px(K.coated(base, K.alien()))).mean;
    return out;
  });
  check(r.shows > 5, `a layer coats what's below it at Opacity 0 (${r.shows.toFixed(1)})`);
  const dead = Object.entries(r.dials).filter(([, v]) => v < 0.4);
  check(!dead.length, `every dial of the job does something${dead.length ? ": not " + dead.map(([k, v]) => `${k} (${v.toFixed(2)})`).join(", ") : ` (least ${Math.min(...Object.values(r.dials)).toFixed(1)})`}`);
  check(r.channels > 0.3, `the six channels give six surfaces (least difference ${r.channels.toFixed(1)})`);
  check(r.above > 1, `Reflects: Layer above mirrors a layer at Opacity 0 (${r.above.toFixed(1)})`);
  check(r.held < 1.5, `a Mask above holds the material to part of the picture (${r.held.toFixed(2)} where it's dark)`);
  check(r.hidden === 0, "a hidden layer coats nothing");
  check(r.alien > 5, "an Alien Forge look works as the bump map");
  // A GPU without float render targets draws the relief in 8 bits: rougher, but the same picture.
  const plain = await open({ init: () => {
    const get = WebGL2RenderingContext.prototype.getExtension;
    WebGL2RenderingContext.prototype.getExtension = function (name) { return /color_buffer/.test(name) ? null : get.call(this, name); };
  } });
  const draw = () => Promise.all([window.__kit.px(window.__kit.alien({ surface: 2 })), window.__kit.px(window.__kit.coated({ l2Metal: 0.5 }))]).then((a) => a.map((x) => [...x]));
  const [fine, coarse] = [await page.evaluate(draw), await plain.page.evaluate(draw)];
  const off = fine.map((a, i) => a.reduce((n, v, j) => n + Math.abs(v - coarse[i][j]), 0) / a.length);
  check(off.every((v) => v < 8) && off[0] > 0, `without float targets both still draw, in 8 bits (mean difference ${off.map((v) => v.toFixed(1)).join(", ")})`);
  noErrors(plain, "without float targets");
  await plain.ctx.close();
  await tab(page, "Layer").click();
  await page.waitForTimeout(700);
  await page.selectOption(".layer-settings select[id='p-l2Job']", "5");
  check((await page.locator(".quick-materials button").count()) === 6, "the Material job shows six quick materials");
  for (const name of ["Oil paint", "Emboss", "Chrome", "Foil", "Wet stone", "Oil slick"]) {
    await page.locator(".quick-materials button", { hasText: name }).click();
    if ((await page.locator(".quick-materials button", { hasText: name }).getAttribute("aria-pressed")) !== "true") check(false, `${name} shows as chosen`);
  }
  const q = (await session(page)).genomes.layers.params;
  check(q.l2Job === 5 && q.l2Film === 1, "a quick material sets the job's dials");
  await page.waitForTimeout(600);
  await page.screenshot({ path: "shots/alien-material.png" });
  noErrors(p, "material");
  await p.ctx.close();
}

async function moving() {
  const p = await open(), { page } = p;
  const r = await page.evaluate(async () => {
    const K = window.__kit, T = window.__lumenTest, wait = (ms) => new Promise((ok) => setTimeout(ok, ms)), frames = async (ms) => { let n = 0; const t = performance.now(); while (performance.now() - t < ms) { await new Promise(requestAnimationFrame); n++; } return (n * 1000) / ms; };
    const out = {};
    T.open(K.alien({ surface: 0, mDrift: 1 }));
    await wait(800);
    T.clock.play();
    await wait(500);
    out.drift = await frames(1500);
    T.clock.pause();
    // Animation Forge turning Strangeness: a new relief every frame, none of them kept for long.
    const a = T.defaultLook("animate");
    T.open({ ...a, params: { ...a.params, look: JSON.stringify(K.alien({ surface: 3 })), moves: JSON.stringify({ strange: { shape: 1, amount: 0.5, speed: 1, offset: 0 } }) } });
    await wait(800);
    T.clock.play();
    await wait(500);
    const made = T.pictureMakes();
    out.strange = await frames(2000);
    out.made = T.pictureMakes() - made;
    out.bytes = T.pictures().reduce((n, [w, h]) => n + (w * h * 32) / 3, 0) / 2 ** 20;
    T.clock.pause();
    const v = await (async () => { T.open(K.alien({ surface: 4, mDrift: 1, loop: 2 })); await wait(500); return T.video({ format: "mp4", edge: 720, fps: 30, loops: 1 }, { w: 1, h: 1 }); })();
    out.video = [v.w, v.h, v.count];
    out.left = T.pictures().filter(([w]) => w > 1024).length;
    return out;
  });
  check(r.drift > 30, `Drift plays on Zircon, the slowest surface (${r.drift.toFixed(0)} frames a second)`);
  check(r.strange > 25, `Animation Forge can turn Strangeness (${r.strange.toFixed(0)} frames a second, ${r.made} reliefs made)`);
  check(r.bytes < 110, `its reliefs don't pile up in memory (${r.bytes.toFixed(0)} MB)`);
  check(r.video.join() === "720,720,60" && r.left === 0, `a drifting look exports as a video (${r.video.join(" x ")} frames)`);
  noErrors(p, "moving");
  await p.ctx.close();
}

async function stable() {
  if (!process.env.BASE_WEB) return void console.log("--    stable: set BASE_WEB to an older dist-web/index.html to check that looks from before draw the same");
  const draw = async (url) => {
    const p = await open({ url: at(url) });
    const r = await p.page.evaluate(async () => {
      const T = window.__lumenTest, out = {}, J = JSON.stringify, d = (id, patch = {}) => ({ ...T.defaultLook(id), params: { ...T.defaultLook(id).params, ...patch } });
      const looks = { animate: d("animate"), studio: d("studio") };
      for (const id of ["gradient", "spheroids", "textures", "fractals", "streaks", "layers"]) looks[id] = d(id);
      for (let job = 0; job < 5; job++) looks[`layers job ${job}`] = d("layers", { l2Job: job, l3: J(d("spheroids", { bgMode: 2 })), l3Mode: 2, l3Opacity: 0.5, l3Job: (job + 2) % 5, l3Rotate: 30, l3Scale: 0.7 });
      for (let mode = 0; mode < 3; mode++) looks[`textures picture ${mode}`] = d("textures", { picture: J(d("gradient")), picMode: mode });
      const moving = { gradient: { mFlow: 1 }, spheroids: { mFloat: 1 }, textures: { mEvolve: 1 }, fractals: { mColor: 1 }, streaks: { mFall: 1 } };
      for (const [id, m] of Object.entries(moving)) looks[`${id} moving`] = d(id, m);
      for (const [n, l] of Object.entries(looks)) out[n] = await T.renderLook(l, 384, 384, n.includes("moving") || n === "animate" || n === "studio" ? 1.7 : 0, "image/png");
      out["layers at 1536"] = await T.renderLook(looks.layers, 1536, 1536, 0, "image/png");
      return out;
    });
    await p.ctx.close();
    return r;
  };
  const [was, now] = await Promise.all([draw(process.env.BASE_WEB), draw("dist-web/index.html")]);
  const changed = Object.keys(was).filter((k) => was[k] !== now[k]);
  check(!changed.length, `${Object.keys(was).length} looks from before draw exactly as they did${changed.length ? ": not " + changed.join(", ") : ""}`);
}

async function phone() {
  const p = await open({ viewport: { width: 390, height: 844 }, screen: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }), { page } = p;
  await page.locator(".chips button", { hasText: "Alien" }).tap();
  await page.waitForTimeout(900);
  await page.getByRole("button", { name: /more/i }).first().tap();
  await page.waitForTimeout(700);
  await page.locator(".surface-grid button", { hasText: "Innards" }).tap();
  await page.locator(".more-sheet .materials button", { hasText: "Bone" }).tap();
  const g = (await session(page)).genomes.alien;
  check(g.params.surface === 4 && g.params.metal === 0 && g.params.gloss === 0.3, "the More sheet picks a surface and a skin");
  check(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "nothing spills sideways");
  await page.locator(".surface-grid").scrollIntoViewIfNeeded();
  await page.waitForTimeout(600);
  await page.screenshot({ path: "shots/alien-phone.png" });
  noErrors(p, "phone");
  await p.ctx.close();
}

const SECTIONS = { surfaces, export: exports_, panel, material, moving, stable, phone };
try {
  for (const [name, run] of Object.entries(SECTIONS)) {
    if (!want(name)) continue;
    console.log(`\n# ${name}`);
    await run();
  }
} finally {
  await browser.close();
}
console.log(failures.length ? `\n${failures.length} failed` : "\nall passed");
process.exit(failures.length ? 1 : 0);
