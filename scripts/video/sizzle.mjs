// Renders the 20-second sizzle reel's shots: every frame drawn by the app's own export path, at the
// reel's size, into dist-video/sizzle/<shot>/<frame>.jpg. Nothing is screen-recorded but the Studio
// Forge timeline, which is screenshots of the app with the playhead moved a frame at a time.
// scripts/video/sizzle-encode.mjs cuts them together with the titles and the music.
//   npm run build:web
//   ONLY=ketchup,honey   some shots (several runs side by side are quicker than one)
//   EVERY=10             a draft: one frame in 10
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "esbuild";
import { chromium } from "playwright";
import { OUT, ROOT, openStage, settle } from "./lib.mjs";
import { ALIENS, ANIMATE, buildLook, COATS, FLUIDS, CRYSTAL, FPS, H, HOOK, LAYERS, LOOKS, palette, PICKS, stirPoint, W } from "./sizzle-looks.mjs";

const only = process.env.ONLY?.split(",");
const every = Number(process.env.EVERY ?? 1);
const DIR = join(OUT, process.env.TO ?? "sizzle");
const must = (ok, what) => {
  if (!ok) throw new Error(what);
};
const save = (shot, i, url) => writeFileSync(join(DIR, shot, `${i}.jpg`), Buffer.from(url.split(",")[1], "base64"));

/** [frames, the look's clock at its first frame] of the shots that are one moving look. */
const PLAIN = { title: [30, 0.4], cells: [15, 0.5], lava: [15, 0.3], glass: [15, 0.3], dive: [45, 0], end: [90, 7.2] };
const render = (page, look, t) => page.evaluate(([l, w, h, t]) => window.__lumenTest.renderLook(l, w, h, t), [look, W, H, t]);

async function plain(page, shot) {
  const [frames, from] = PLAIN[shot], look = await buildLook(page, LOOKS[shot]);
  for (let i = 0; i < frames; i += every) save(shot, i, await render(page, look, from + i / FPS));
}

/** The opening: each forge is handed the look the one before it made. */
async function hook(page) {
  const star = await buildLook(page, HOOK.star), carve = await buildLook(page, HOOK.carve), orbs = await buildLook(page, HOOK.orbs);
  const ease = (u) => 1 - (1 - Math.min(1, u)) ** 3;
  const twisted = (u) => ({ ...star, params: { ...star.params, twist: HOOK.twist * u } });
  const carved = (u) => ({ ...carve, params: { ...carve.params, picture: JSON.stringify(twisted(1)), bump: carve.params.bump * u, grain: carve.params.grain * u } });
  const blank = await page.evaluate(() => ["layers", "animate"].map((id) => window.__lumenTest.defaultLook(id)));
  const stacked = (u) => ({ ...blank[0], params: { ...blank[0].params, l1: JSON.stringify(carved(1)), l1Name: "Carved star", l2: JSON.stringify(orbs), l2Name: "Orbs", ...HOOK.glass, l2Strength: HOOK.glass.l2Strength * u } });
  const moving = { ...blank[1], params: { ...blank[1].params, look: JSON.stringify(stacked(1)), loop: HOOK.move.loop, loopMode: 0, moves: JSON.stringify(HOOK.move.moves) } };
  // The orbs drift on one clock across the last cut: their loop is 8 s, so 7.5 s is half a second before 0.
  const steps = { twist: (i) => [twisted(ease(i / 26)), 0], carve: (i) => [carved(ease((i + 3) / 11)), 0], stack: (i) => [stacked(ease((i + 3) / 9)), 7.5 + i / FPS], move: (i) => [moving, i / FPS] };
  for (const [name, frames] of Object.entries(HOOK.frames))
    for (let i = 0; i < frames; i += every) save("hook", `${name}-${i}`, await render(page, ...steps[name](i)));
}

/** Layer Forge: its two layers for a second, then half a second of each job, on one clock. */
async function layers(page) {
  const [base, orbs] = [await buildLook(page, LAYERS.base), await buildLook(page, LAYERS.orbs)];
  for (let i = 0; i < 30; i += every) {
    save("layers", `base-${i}`, await render(page, base, 0.6 + i / FPS));
    save("layers", `orbs-${i}`, await render(page, orbs, 0.6 + i / FPS));
  }
  for (const [n, [name, job]] of Object.entries(LAYERS.jobs).entries()) {
    const look = await page.evaluate(([a, b, job, gradient]) => {
      const l = window.__lumenTest.defaultLook("layers");
      const on = Object.fromEntries(Object.entries(job).map(([k, v]) => [`l2${k}`, v]));
      return { ...l, gradient, params: { ...l.params, l1: JSON.stringify(a), l2: JSON.stringify(b), ...on } };
    }, [base, orbs, job, palette(LAYERS.colors)]);
    for (let i = 0; i < 15; i += every) save("layers", `${name}-${i}`, await render(page, look, 1.6 + n / 2 + i / FPS));
  }
}

/** An Alien Forge look in a skin, set by pressing the skin's button in the app. */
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
const turned = (g, key, by) => ({ ...g, params: { ...g.params, [key]: (g.params[key] + by + 360) % 360 } });

/** The opening, and the other surfaces: the light goes round while the surface drifts. */
async function aliens(page, shot) {
  const list = shot === "crystal" ? [["", CRYSTAL]] : ALIENS.map((a, i) => [`${i}-`, a]);
  for (const [prefix, spec] of list) {
    const look = await alienLook(page, spec), { frames } = spec;
    for (let i = 0; i < frames; i += every) save(shot, `${prefix}${i}`, await render(page, turned(look, "lightAz", (spec.sweep * i) / frames), i / FPS));
  }
}

/** One picture as paint, chrome and foil: the Material job, with the light going round. */
async function coats(page) {
  const star = await buildLook(page, HOOK.star), carve = await buildLook(page, HOOK.carve);
  const plain = { ...star, params: { ...star.params, twist: HOOK.twist } };
  const bump = { ...carve, params: { ...carve.params, picture: JSON.stringify(plain), picColors: 0 }, gradient: { stops: [{ pos: 0, color: [0, 0, 0] }, { pos: 1, color: [1, 1, 1] }] } };
  const stack = await page.evaluate(([a, b]) => {
    const l = window.__lumenTest.defaultLook("layers");
    return { ...l, params: { ...l.params, l1: JSON.stringify(a), l1Name: "Star", l2: JSON.stringify(b), l2Name: "Carved star", l2Mode: 0, l2Opacity: 0, l2Job: 5 } };
  }, [plain, bump]);
  for (const [name, dials] of Object.entries(COATS))
    for (let i = 0; i < 15; i += every) save("coats", `${name}-${i}`, await render(page, dials ? turned({ ...stack, params: { ...stack.params, ...dials } }, "l2LightFrom", i * 4 - 28) : plain, 0));
}

/** Animation Forge: each dial's motion added at its moment; and the dials' values in every frame,
 *  from the app's own dialAt, for the sliders the edit draws. */
async function animate(page) {
  const { outputFiles } = await build({ stdin: { contents: `export { dialAt } from "./src/engine/motion";`, resolveDir: ROOT }, bundle: true, write: false, format: "esm", platform: "node", logLevel: "error" });
  const { dialAt } = await import("data:text/javascript;base64," + Buffer.from(outputFiles[0].contents).toString("base64"));
  const look = await alienLook(page, ANIMATE), info = await page.evaluate((id) => window.__lumenTest.effectInfo(id).dials, ANIMATE.effect);
  const values = [];
  for (let i = 0; i < ANIMATE.frames; i++) {
    const t = i / FPS, on = ANIMATE.moves.filter((m) => t >= m.at - 1e-6);
    values.push(ANIMATE.moves.map((m) => {
      const def = info.find((d) => d.key === m.key), v = on.includes(m) ? dialAt(def, look.params[m.key], m, ANIMATE.loop, { t, loop: ANIMATE.loop, mode: 0 }, 0) : look.params[m.key];
      return { label: def.label, v, u: (v - def.min) / (def.max - def.min), on: on.includes(m), at: m.at, whole: (def.step ?? 0) >= 1 };
    }));
    if (i % every) continue;
    const moves = JSON.stringify(Object.fromEntries(on.map(({ key, at, ...m }) => [key, m])));
    const g = await page.evaluate(([look, loop, moves]) => {
      const l = window.__lumenTest.defaultLook("animate");
      return { ...l, params: { ...l.params, look: JSON.stringify(look), loop, loopMode: 0, moves } };
    }, [look, ANIMATE.loop, moves]);
    save("animate", i, await render(page, g, t));
  }
  // A dial that joins must not jump: its first value is the one it had.
  for (const [k, m] of ANIMATE.moves.entries()) must(Math.abs(values[Math.round(m.at * FPS)][k].v - look.params[m.key]) < 1e-6, `${m.key} jumps when it starts to move`);
  writeFileSync(join(DIR, "animate", "dials.json"), JSON.stringify(values));
}

/** A fluid, its simulation stepped two ticks for each frame instead of following the clock. */
async function fluid(page, shot) {
  const f = FLUIDS[shot];
  const pts = Array.from({ length: f.pre + f.frames * 2 }, (_, k) => stirPoint(shot, k)).map(([x, y]) => [x, 1 - y]);
  const look = await buildLook(page, ["fluid", f.dials, f.palette]);
  await page.evaluate((l) => window.__lumenTest.open(l), look);
  await settle(page);
  await page.evaluate(([l, pts, radius, pre]) => {
    const T = window.__lumenTest, host = T.liveHost();
    // The host's own clock stops here: only pump() below runs ticks, and an export takes the flow as it is.
    cancelAnimationFrame(host.raf);
    host.schedule = () => {};
    host.settled = async () => {};
    const stir = T.stir.encodeStir({ strokes: [{ gap: 0, radius, pts }] });
    host.setTarget(stir, T.fluid.materialOf(l.params), 4 / 5);
    const ran = host.pump(pre);
    if (ran !== pre) throw new Error(`the fluid ran ${ran} ticks, not ${pre}`);
    window.__look = { ...l, params: { ...l.params, stir } };
  }, [look, pts, f.radius, f.pre]);
  for (let i = 0; i < f.frames; i++) {
    const url = await page.evaluate(async ([w, h, draw]) => {
      const T = window.__lumenTest;
      const url = draw ? await T.renderLook(window.__look, w, h, 0) : null;
      if (T.liveHost().pump(2) !== 2) throw new Error("the fluid stopped");
      return url;
    }, [W, H, i % every === 0]);
    if (url) save(shot, i, url);
  }
}

/** The ring: the app's own mutations, adopted by clicking them. Each frame is one sheet: the twelve
 *  tiles at 250 px (4 x 3), then the center look and the next pick at 500 px. Three parts, to render
 *  side by side: ring0 (the first ring), ring1 (the second) and ring2 (the second pick, full size). */
async function ring(page, shot) {
  const start = await buildLook(page, LOOKS.ring);
  await page.evaluate((l) => window.__lumenTest.open(l), start);
  await settle(page);
  await page.evaluate(() => window.__lumenTest.clock.pause());
  const rings = [await page.evaluate(() => window.__lumenTest.ring())];
  await page.getByRole("button", { name: `Mutation ${PICKS[0] + 1}`, exact: true }).click();
  await settle(page);
  rings.push(await page.evaluate(() => window.__lumenTest.ring()));
  must(rings[0].length === 12 && rings[1].length === 12, "the rings don't hold 12");
  await page.waitForTimeout(600);
  const main = await page.evaluate(() => JSON.parse(localStorage.getItem("lumen.session")).genomes.gradient);
  must(JSON.stringify(main.params) === JSON.stringify(rings[0][PICKS[0]].params), "the app didn't adopt the mutation that was clicked");
  const centers = [start, rings[0][PICKS[0]]], next = [rings[0][PICKS[0]], rings[1][PICKS[1]]];
  // The first ring is on screen until 2 s into the scene, the second from 1.5 s.
  for (const [r, a, b] of [[0, 0, 62], [1, 44, 90]].filter(([r]) => shot === `ring${r}`)) {
    for (let i = a; i < b; i += every) {
      const url = await page.evaluate(async ([ring, center, next, t]) => {
        const c = document.createElement("canvas");
        [c.width, c.height] = [1000, 1250];
        const g = c.getContext("2d");
        const put = async (look, size, x, y) => {
          const bmp = new Image();
          bmp.src = await window.__lumenTest.renderLook(look, size, size, t);
          await bmp.decode();
          g.drawImage(bmp, x, y);
        };
        for (const [k, look] of ring.entries()) await put(look, 250, (k % 4) * 250, Math.floor(k / 4) * 250);
        await put(center, 500, 0, 750);
        await put(next, 500, 500, 750);
        return c.toDataURL("image/jpeg", 0.92);
      }, [rings[r], centers[r], next[r], i / FPS]);
      save(shot, i, url);
    }
  }
  if (shot === "ring2") for (let i = 74; i < 90; i += every) save(shot, i, await render(page, next[1], i / FPS));
}

/** Studio Forge: the picture of a timeline, and its real timeline on screen with the playhead there. */
async function studio() {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
  try {
    const page = await (await browser.newContext({ viewport: { width: 1180, height: 900 }, deviceScaleFactor: 2 })).newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(pathToFileURL(join(ROOT, "dist-web", "index.html")).href + "#test");
    await page.waitForFunction(() => window.__lumenTest?.ring().length > 0 && window.__lumenTest.draws() > 0);
    const looks = {};
    for (const k of ["ring", "julia", "orbs", "cells", "swirl", "title"]) looks[k] = await buildLook(page, LOOKS[k]);
    const look = await page.evaluate((looks) => {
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
    await page.evaluate((l) => window.__lumenTest.open(l), look);
    await page.waitForSelector(".studio-timeline .clip");
    await page.waitForTimeout(500);
    await page.evaluate(() => window.__lumenTest.clock.pause());
    const n = await page.locator(".studio-timeline .clip").count();
    must(n === 14, `the timeline shows ${n} clips, not 14`);
    // Zoomed in until the 8 seconds about fill the timeline.
    for (let k = 0; k < 12; k++) {
      const [end, lanes] = await page.evaluate(() => [".studio-end", ".studio-scroll"].map((s) => document.querySelector(s).getBoundingClientRect().right));
      if (end > lanes * 0.86) break;
      await page.locator(".studio-zoom button").last().click();
      await page.waitForTimeout(60);
    }
    await page.mouse.move(600, 10);
    for (let i = 0; i < 60; i += every) {
      // Two seconds on screen cross 4.6 s of the timeline.
      const t = 0.6 + (i / FPS) * 2.3;
      save("studio", `top-${i}`, await page.evaluate(([l, t]) => window.__lumenTest.renderLook(l, 1080, 720, t), [look, t]));
      await page.evaluate((t) => new Promise((ok) => (window.__lumenTest.clock.seek(t), requestAnimationFrame(() => requestAnimationFrame(ok)))), t);
      writeFileSync(join(DIR, "studio", `ui-${i}.jpg`), await page.locator(".studio-timeline").screenshot({ type: "jpeg", quality: 92 }));
    }
    must(!errors.length, `studio: page errors: ${errors.join(" | ")}`);
  } finally {
    await browser.close();
  }
}

const shots = [...Object.keys(FLUIDS), ...Object.keys(PLAIN), "crystal", "coats", "aliens", "hook", "ring0", "ring1", "ring2", "layers", "animate", "studio"].filter((s) => !only || only.includes(s));
for (const s of shots) {
  rmSync(join(DIR, s), { recursive: true, force: true });
  mkdirSync(join(DIR, s), { recursive: true });
}
// A page for each fluid (it takes over the simulation); the rest share one.
let stage = null;
const t0 = Date.now();
for (const s of shots) {
  const t = Date.now();
  if (s === "studio") await studio();
  else {
    stage ??= await openStage({ kind: "desktop", seed: Number(process.env.SEED ?? 7) });
    try {
      if (FLUIDS[s]) await fluid(stage.page, s);
      else if (s.startsWith("ring")) await ring(stage.page, s);
      else if (s === "hook") await hook(stage.page);
      else if (s === "crystal" || s === "aliens") await aliens(stage.page, s);
      else if (s === "coats") await coats(stage.page);
      else if (s === "layers") await layers(stage.page);
      else if (s === "animate") await animate(stage.page);
      else await plain(stage.page, s);
      must(!stage.errors.length, `${s}: page errors: ${stage.errors.join(" | ")}`);
    } catch (e) {
      await stage.browser.close();
      throw e;
    }
    if (FLUIDS[s] || s.startsWith("ring")) {
      await stage.browser.close();
      stage = null;
    }
  }
  console.log(`      ${s}  ${((Date.now() - t) / 1000).toFixed(1)} s`);
}
await stage?.browser.close();
console.log(`      ${shots.length} shots in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
