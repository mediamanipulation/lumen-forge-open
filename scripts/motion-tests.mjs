// Browser tests for Motion (docs/animation.md), against the self-contained build, through the
// #test hook.
//
//   npm run build:web && npm run test:motion
//
// Optional env: CHROME_PATH (on Windows, Edge), ONLY=texture,play,... to run some sections.
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const URL = pathToFileURL(resolve("dist-web/index.html")).href + "#test";
const SHOTS = resolve("shots");
mkdirSync(SHOTS, { recursive: true });
const ONLY = (process.env.ONLY || "").split(",").filter(Boolean);
const want = (s) => !ONLY.length || ONLY.includes(s);
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
const failures = [];
const check = (ok, msg) => {
  console.log(`${ok ? "ok  " : "FAIL"}  ${msg}`);
  if (!ok) failures.push(msg);
};
const noErrors = (p, where) => check(p.errs.length === 0, `no console errors (${where})${p.errs.length ? ": " + p.errs.join(" | ") : ""}`);

/** init is a function to run before the app, or [function, argument]. */
async function watch(ctx, init) {
  if (init) await ctx.addInitScript(...(Array.isArray(init) ? init : [init]));
  const page = await ctx.newPage();
  const errs = [], warns = [];
  page.on("pageerror", (e) => errs.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errs.push(m.text());
    if (m.type() === "warning") warns.push(m.text());
  });
  return { page, errs, warns };
}

/** A fresh desktop context and page. */
async function desktop({ init = null } = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
  const p = await watch(ctx, init);
  await p.page.goto(URL);
  await p.page.waitForSelector(".mutant canvas");
  await p.page.waitForTimeout(800);
  return { ctx, ...p };
}

const session = (page) => page.evaluate(() => JSON.parse(localStorage.getItem("lumen.session")));

/** Opens effect with patch over its current params, by rewriting the session and reloading. */
async function setParams(page, effect, patch) {
  await page.waitForFunction(() => !!localStorage.getItem("lumen.session"));
  await page.evaluate(
    ([effect, patch]) => {
      const s = JSON.parse(localStorage.getItem("lumen.session"));
      s.effectId = effect;
      s.genomes[effect] = { ...s.genomes[effect], params: { ...s.genomes[effect].params, ...patch } };
      localStorage.setItem("lumen.session", JSON.stringify(s));
    },
    [effect, patch],
  );
  await page.reload();
  await page.waitForSelector(".mutant canvas");
  await settle(page);
}

const draws = (page) => page.evaluate(() => window.__lumenTest.draws());
/** Waits until the renderer has made no draws for 300 ms (at most 8 s). */
async function settle(page) {
  let last = -1;
  for (let i = 0; i < 80; i++) {
    const d = await draws(page);
    if (d === last) return;
    last = d;
    await page.waitForTimeout(300);
  }
}
/** The clock set to t (paused), once the views have redrawn. */
async function at(page, t) {
  await page.evaluate((t) => window.__lumenTest.clock.seek(t), t);
  await settle(page);
}
/** Keeps the main view's pixels under name, in the page. */
const snap = (page, name) =>
  page.evaluate((name) => {
    const c = document.querySelector(".center canvas");
    (window.__snaps ??= {})[name] = c.getContext("2d").getImageData(0, 0, c.width, c.height).data.slice();
  }, name);
/** Mean absolute channel difference of two snaps, 0–255 (alpha left out). */
const diff = (page, a, b) =>
  page.evaluate(
    ([a, b]) => {
      const x = window.__snaps[a], y = window.__snaps[b];
      if (!x || !y || x.length !== y.length) return 255;
      let s = 0, n = 0;
      for (let i = 0; i < x.length; i += 4) {
        s += Math.abs(x[i] - y[i]) + Math.abs(x[i + 1] - y[i + 1]) + Math.abs(x[i + 2] - y[i + 2]);
        n += 3;
      }
      return s / n;
    },
    [a, b],
  );
/** A hash of every pixel of the main view, to compare across reloads. */
const pixelHash = (page) =>
  page.evaluate(() => {
    const c = document.querySelector(".center canvas");
    const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
    let h = 2166136261;
    for (let i = 0; i < d.length; i++) h = Math.imul(h ^ d[i], 16777619);
    return `${c.width}x${c.height}:${h >>> 0}`;
  });
/** How many pixels of two snaps differ by more than thr in some channel. */
const diffCount = (page, a, b, thr) =>
  page.evaluate(
    ([a, b, thr]) => {
      const x = window.__snaps[a], y = window.__snaps[b];
      if (!x || !y || x.length !== y.length) return -1;
      let n = 0;
      for (let i = 0; i < x.length; i += 4) if (Math.max(Math.abs(x[i] - y[i]), Math.abs(x[i + 1] - y[i + 1]), Math.abs(x[i + 2] - y[i + 2])) > thr) n++;
      return n;
    },
    [a, b, thr],
  );
/** The main view's center pixel. */
const centerPixel = (page) =>
  page.evaluate(() => {
    const c = document.querySelector(".center canvas");
    return [...c.getContext("2d").getImageData(c.width >> 1, c.height >> 1, 1, 1).data];
  });
/** Sets a slider in the panel the way a person dragging it would (React sees an input event). */
const setSlider = (page, key, value) =>
  page.evaluate(
    ([key, value]) => {
      const el = document.getElementById(`p-${key}`);
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(el, String(value));
      el.dispatchEvent(new Event("input", { bubbles: true }));
    },
    [key, value],
  );
const playButton = (page) => page.locator("button.play");
const playLabel = (page) => playButton(page).getAttribute("aria-label");
const motionLabels = (page) => page.$$eval(".motion-section .param-head label", (ls) => ls.map((l) => l.textContent));

/** Frame 0, seamlessness and movement for one motion, on effect's look with patch. A loop is
 *  seamless when the step across its end is no bigger than a step of the same length mid-loop,
 *  and the moving shader a hair past 0 draws what the plain one draws at 0. */
async function loopChecks(page, effect, patch, still, name, { L = 8, hairCheck = true, shot = null } = {}) {
  const e = L / 200;
  await setParams(page, effect, { ...still, ...patch });
  for (const [snapName, t] of [["zero", 0], ["hair", L * 1e-6], ["early", e], ["late", L - e], ["mid", L / 2], ["mid2", L / 2 + e]]) {
    await at(page, t);
    await snap(page, snapName);
    // A screenshot mid-loop, as the motion looks under way.
    if (shot && snapName === "mid") await page.screenshot({ path: resolve(SHOTS, shot) });
  }
  const mid = await diff(page, "mid", "zero");
  const step = await diff(page, "mid2", "mid");
  const early = await diff(page, "early", "zero");
  const late = await diff(page, "late", "zero");
  const hair = await diff(page, "hair", "zero");
  await at(page, 0);
  const zero = await pixelHash(page);
  // A reload clears the page's snaps, so the look without the motion is compared by hash.
  await setParams(page, effect, still);
  check((await pixelHash(page)) === zero, `${name}: frame 0 is identical to the look without it`);
  if (hairCheck) check(hair < 0.5, `${name}: just past 0 the moving shader draws frame 0 (${hair.toFixed(2)})`);
  check(early <= 2 * step + 0.5 && late <= 2 * step + 0.5, `${name}: the loop is seamless (into it ${early.toFixed(2)}, out of it ${late.toFixed(2)}, a step mid-loop ${step.toFixed(2)})`);
  check(mid > 4, `${name}: mid-loop it moves (${mid.toFixed(2)})`);
}

// ---------- Texture Forge's motions ----------
if (want("texture")) {
  const p = await desktop();
  const { page } = p;
  await loopChecks(page, "textures", { mEvolve: 1 }, { mEvolve: 0, mColor: 0 }, "Evolve", { shot: "motion-evolve.png" });
  await loopChecks(page, "textures", { mColor: 1 }, { mEvolve: 0, mColor: 0, wrap: 1 }, "Color flow");

  // Dive zooms the exact view into its center: at each moment it draws the look zoomed that deep.
  const plain = { mEvolve: 0, mColor: 0, mDive: 0, view: "0;64;0;0", loop: 8, loopMode: 0 };
  const hashOf = async (patch, t = 0) => {
    await setParams(page, "textures", { ...plain, ...patch });
    await at(page, t);
    return pixelHash(page);
  };
  const still = await hashOf({});
  check((await motionLabels(page)).includes("Dive"), "the Motion section has Dive");
  check((await hashOf({ mDive: 1 })) === still, "Dive: frame 0 is identical to the look without it");
  const half = await hashOf({ mDive: 1 }, 4);
  await page.screenshot({ path: resolve(SHOTS, "motion-dive.png") });
  check(half !== still && half === (await hashOf({ view: "0.5;64;0;0" })), "Dive: half a loop in, it draws the look half a doubling deeper, into its center");
  check((await hashOf({ mDive: 1 }, 40)) === still, "Dive in Loop mode starts again at each loop's end");
  check((await hashOf({ mDive: 1, loopMode: 1 }, 40)) === (await hashOf({ view: "5;64;0;0", loopMode: 1 })), "Dive running free keeps going: five loops in, it's five doublings deep");
  check((await hashOf({ mDive: -1 }, 4)) === (await hashOf({ view: "-0.5;64;0;0" })), "Dive turned the other way climbs out");

  // Five doublings deep, a drag moves the texture as far as the pointer moves.
  await setParams(page, "textures", { ...plain, mDive: 1, loopMode: 1, bump: 0 });
  await at(page, 40);
  await snap(page, "before");
  const box = await page.locator(".center").boundingBox();
  const [cx, cy] = [box.x + box.width / 2, box.y + box.height / 2];
  await page.mouse.move(cx, cy);
  await page.mouse.down();
  await page.mouse.move(cx + 40, cy, { steps: 4 });
  await page.mouse.up();
  await settle(page);
  await snap(page, "after");
  const [moved, unmoved] = await page.evaluate(() => {
    const c = document.querySelector(".center canvas");
    const d = Math.round((40 * c.height) / c.getBoundingClientRect().height);
    const a = window.__snaps.before, b = window.__snaps.after;
    const meanDiff = (shift) => {
      let s = 0, n = 0;
      for (let y = 0; y < c.height; y += 2)
        for (let x = d; x < c.width; x += 2) {
          const i = (y * c.width + x) * 4, j = (y * c.width + x - shift) * 4;
          s += Math.abs(b[i] - a[j]) + Math.abs(b[i + 1] - a[j + 1]) + Math.abs(b[i + 2] - a[j + 2]);
          n += 3;
        }
      return s / n;
    };
    return [meanDiff(d), meanDiff(0)];
  });
  check(moved < 0.25 * unmoved, `mid-dive, a drag moves the texture with the pointer (${moved.toFixed(2)} off the pointer's move, ${unmoved.toFixed(2)} unmoved)`);
  await setParams(page, "textures", { wrap: 0 });
  check(!(await motionLabels(page)).includes("Color flow"), "Color flow is hidden with Clamp edges");
  await setParams(page, "textures", { wrap: 1 });
  check((await motionLabels(page)).includes("Color flow"), "Color flow shows with Repeat edges");
  await page.screenshot({ path: resolve(SHOTS, "motion-texture-panel.png") });
  noErrors(p, "texture");
  await p.ctx.close();

  // A MOTION shader that won't compile draws the plain look, warning once, never magenta.
  const f = await desktop({
    init: () => {
      const orig = WebGL2RenderingContext.prototype.shaderSource;
      WebGL2RenderingContext.prototype.shaderSource = function (sh, src) {
        return orig.call(this, sh, src.includes("#define MOTION") ? src + "\n this is not glsl" : src);
      };
    },
  });
  await setParams(f.page, "textures", { mEvolve: 1 });
  await at(f.page, 4);
  const px = await centerPixel(f.page);
  check(!(px[0] === 255 && px[1] === 0 && px[2] === 255), `a MOTION shader that fails draws the plain look, not magenta (${px})`);
  await at(f.page, 2);
  await at(f.page, 5);
  const warned = f.warns.filter((w) => /moving shader/.test(w)).length;
  check(warned === 1, `it warns once (${warned})`);
  await f.ctx.close();
}

// ---------- Play, Pause and the time bar ----------
if (want("play")) {
  const p = await desktop();
  const { page } = p;
  await setParams(page, "textures", { mEvolve: 0, mColor: 0 });
  check((await page.locator(".timebar").count()) === 0, "no time bar for a look that doesn't move");
  check((await playLabel(page)) === "Play (P)", `the Play button says "Play (P)"`);
  await playButton(page).click();
  check((await playLabel(page)) === "Pause (P)", `playing, it says "Pause (P)"`);
  const toast = await page.locator(".desk-toast").textContent({ timeout: 2000 }).catch(() => "");
  check(toast.includes("Nothing moves yet: turn up a Motion dial, or right-click and Animate"), `Play on a still look explains (${toast})`);
  await page.keyboard.press("p");
  check((await playLabel(page)) === "Play (P)", "P pauses");

  await setParams(page, "textures", { mEvolve: 1 });
  check((await page.locator(".timebar").count()) === 1, "a moving look has a time bar");
  await page.keyboard.press("p");
  await page.waitForTimeout(600);
  const playing = await page.evaluate(() => window.__lumenTest.clock.playing());
  check(playing, "P plays");
  const d0 = await draws(page);
  await page.waitForTimeout(500);
  check((await draws(page)) > d0 + 10, "playing, the views redraw");

  // Dragging the time bar pauses and sets the clock.
  const bar = await page.locator(".timebar").boundingBox();
  await page.mouse.move(bar.x + bar.width * 0.75, bar.y + bar.height / 2);
  await page.mouse.down();
  await page.mouse.up();
  const t = await page.evaluate(() => window.__lumenTest.clock.time());
  check(!(await page.evaluate(() => window.__lumenTest.clock.playing())) && Math.abs(t - 6) < 0.3, `the time bar pauses and sets the clock (${t.toFixed(2)})`);
  const label = await page.locator(".timebar").textContent();
  check(/^\d+\.\d \/ 8 s$/.test(label.trim()), `the time bar reads "t / 8 s" (${label})`);
  await settle(page);
  const d1 = await draws(page);
  await page.waitForTimeout(1000);
  check((await draws(page)) === d1, "paused, nothing redraws");

  // Switching to a look that doesn't move keeps the clock, and stops drawing. (Its ring grows
  // while paused, so no tile moves either: one grown while playing could vary their motion.)
  await page.keyboard.press("1");
  await page.waitForTimeout(2500);
  await page.keyboard.press("p");
  await page.waitForTimeout(300);
  const t0 = await page.evaluate(() => window.__lumenTest.clock.time());
  const d2 = await draws(page);
  await page.waitForTimeout(1000);
  check((await draws(page)) === d2, "playing on a look that doesn't move, nothing redraws");
  check((await page.locator(".timebar").count()) === 0, "and it has no time bar");
  await page.keyboard.press("3");
  await page.waitForTimeout(300);
  const d3 = await draws(page);
  await page.waitForTimeout(500);
  check((await draws(page)) > d3 + 10, "back on the moving look, it draws again");
  const t1 = await page.evaluate(() => window.__lumenTest.clock.time());
  check(t1 > t0 + 1, `the clock kept running (${t0.toFixed(2)} → ${t1.toFixed(2)})`);

  // Loop length at its extremes while playing.
  await setSlider(page, "loop", 0);
  await page.waitForTimeout(400);
  await setSlider(page, "loop", 1);
  await page.waitForTimeout(400);
  const loop = (await session(page)).genomes.textures.params.loop;
  check(loop === 300, `the Loop length slider reaches 300 s (${loop})`);
  const d4 = await draws(page);
  await page.waitForTimeout(500);
  check((await draws(page)) > d4, "at 2 s and 300 s loops it keeps drawing");
  await page.screenshot({ path: resolve(SHOTS, "motion-play.png") });

  // Shedding on a heavy moving look halves its main view; a still look afterwards is drawn whole.
  await setParams(page, "textures", { mEvolve: 1 });
  const width = () => page.evaluate(() => document.querySelector(".center canvas").width);
  const full = await width();
  await page.keyboard.press("p");
  await page.evaluate(() => window.__lumenTest.clock.shed());
  await page.waitForTimeout(500);
  const half = await width();
  await page.keyboard.press("1");
  await page.waitForTimeout(1500);
  const still = await width();
  check(half < full && still === full, `a still look isn't left at half size by shedding on a moving one (${full} → ${half} while shedding → ${still} on Gradient Lab)`);
  await page.keyboard.press("p");
  noErrors(p, "play");
  await p.ctx.close();
}

// ---------- Every other forge's motions ----------
if (want("forges")) {
  const p = await desktop();
  const { page } = p;
  const off = { gradient: { mFlow: 0, mEvolve: 0 }, fractals: { mColor: 0, mOrbit: 0 }, spheroids: { mFloat: 0, mLight: 0 }, streaks: { mFall: 0, mFlicker: 0 } };
  const cases = [
    ["gradient", { mFlow: 1 }, { wrap: 1 }, "Flow"],
    ["gradient", { mEvolve: 1 }, { distort: 0.6 }, "Gradient Lab's Evolve"],
    ["fractals", { mColor: 1 }, { wrap: 1 }, "Fractal Forge's Color flow"],
    // A Julia set changes by whole regions for the slightest move of its point near the Mandelbrot
    // set's edge (the default point is there), so Orbit is checked at a calmer point, and without
    // the hair-past-0 check: Color flow above checks that same moving shader, Orbit at 0, against
    // frame 0.
    ["fractals", { mOrbit: 1 }, { julia: 1, jr: -0.4, ji: 0.6 }, "Orbit", { hairCheck: false }],
    ["spheroids", { mFloat: 1 }, {}, "Float"],
    ["spheroids", { mLight: 1 }, {}, "Light circles"],
    ["streaks", { mFall: 1 }, {}, "Fall"],
    ["streaks", { mFlicker: 1 }, {}, "Flicker"],
  ];
  for (const [effect, patch, setup, name, opts] of cases) {
    await loopChecks(page, effect, patch, { ...off[effect], ...setup }, name, { ...opts, shot: `motion-${name.toLowerCase().replace(/[^a-z]+/g, "-")}.png` });
  }
  // Wide lines overlap, where two columns tie: the moving shader must break ties as the plain one.
  for (const motion of ["mFall", "mFlicker"]) {
    await setParams(page, "streaks", { ...off.streaks, width: 2.5, halo: 0.6, [motion]: 1 });
    await at(page, 0);
    await snap(page, "zero");
    await at(page, 8e-6);
    await snap(page, "hair");
    const n = await diffCount(page, "hair", "zero", 2);
    check(n === 0, `Signal Rain's ${motion === "mFall" ? "Fall" : "Flicker"} with wide lines: just past 0 the moving shader draws frame 0 pixel for pixel (${n} pixels differ)`);
  }
  noErrors(p, "forges");
  await p.ctx.close();
}

// ---------- Animation Forge ----------
const forge = (page, name) => page.locator("nav.effects button", { hasText: name }).click();
const animateGenome = async (page) => (await session(page)).genomes.animate;
const movesOf = async (page) => JSON.parse((await animateGenome(page)).params.moves);
const lookOf = async (page) => JSON.parse((await animateGenome(page)).params.look);

if (want("animate")) {
  const p = await desktop();
  const { page } = p;
  // From the right-click menu.
  await setParams(page, "textures", { mEvolve: 0, mColor: 0, warp: 0.9 });
  await page.locator(".center").click({ button: "right" });
  await page.getByRole("menuitem", { name: "Animate" }).click();
  // Playing keeps the page busy, so the session (written 400 ms after a change) can take a while.
  await page.waitForFunction(() => JSON.parse(localStorage.getItem("lumen.session")).effectId === "animate", null, { timeout: 8000 }).catch(() => {});
  let s = await session(page);
  check(s.effectId === "animate", `Animate switches to Animation Forge (${s.effectId})`);
  check(await page.evaluate(() => window.__lumenTest.clock.playing()), "and plays");
  let look = JSON.parse(s.genomes.animate.params.look);
  check(look.effect === "textures" && look.params.warp === 0.9 && look.seed === s.genomes.textures.seed, `its look is Texture Forge's (${look.effect} ${look.params.warp} ${look.seed} ${s.genomes.textures.seed})`);
  await page.locator(".center").click({ button: "right" });
  check((await page.getByRole("menuitem", { name: "Animate" }).count()) === 0, "Animation Forge's own right-click menu has no Animate");
  await page.keyboard.press("Escape");

  // A dial set moving, then undone.
  await page.locator('select[aria-label="Shape of Contrast"]').selectOption({ label: "Sway" });
  await page.waitForTimeout(700);
  check((await movesOf(page)).contrast?.shape === 1, "a dial's Shape sets it moving");
  await page.locator(".animate-section h3").click();
  await page.keyboard.press("Control+z");
  await page.waitForTimeout(700);
  check(!(await movesOf(page)).contrast, "undo sets it still again");

  // The look's dials edit in place.
  await setSlider(page, "warp", 1.2);
  await page.waitForTimeout(700);
  check((await lookOf(page)).params.warp === 1.2, "the look's Warp edits in place");
  // The look's own motions are listed with it, Dive among them.
  const ownMotions = await page.$$eval("[id^='p-m']", (els) => els.map((e) => e.id.slice(2)));
  check(["mEvolve", "mDive"].every((k) => ownMotions.includes(k)), `the look's own motions are listed, Dive among them (${ownMotions})`);
  if (ownMotions.includes("mDive")) {
    await setSlider(page, "mDive", 1);
    await page.waitForTimeout(700);
    check((await lookOf(page)).params.mDive === 1, "the look's Dive edits in place");
    await setSlider(page, "mDive", 0);
    await page.waitForTimeout(700);
  }
  await page.screenshot({ path: resolve(SHOTS, "motion-animate-panel.png") });

  // The ring changes only the motion.
  look = await lookOf(page);
  const still = (l) => JSON.stringify({ ...Object.fromEntries(Object.entries(l.params).filter(([k]) => !/^m[A-Z]/.test(k))), gradient: l.gradient, seed: l.seed });
  let kept = true, moved = false;
  const before = JSON.stringify(await movesOf(page));
  for (let i = 0; i < 5; i++) {
    await page.keyboard.press(" ");
    await page.waitForTimeout(700);
    await page.locator(".mutant .adopt").nth(6 + i).click();
    await page.waitForTimeout(700);
    kept &&= still(await lookOf(page)) === still(look);
    moved ||= JSON.stringify(await movesOf(page)) !== before;
  }
  check(kept, "adopting ring tiles never changes the look's dials");
  check(moved, "and they change how it moves");

  // From a Library card: a Gradient Lab look, then an Animation Forge look as it is.
  await forge(page, "Gradient Lab");
  await page.waitForTimeout(700);
  await page.keyboard.press("s");
  await page.waitForTimeout(800);
  await page.locator(".lib-open").click();
  await page.waitForTimeout(700);
  await page.locator(".look").first().hover();
  await page.locator(".look").first().locator(".look-more").click();
  await page.getByRole("menuitem", { name: "Animate" }).click();
  await page.waitForTimeout(800);
  s = await session(page);
  check(s.effectId === "animate" && (await lookOf(page)).effect === "gradient", "a saved look's Animate puts it in Animation Forge");
  await page.keyboard.press("s");
  await page.waitForTimeout(800);
  await forge(page, "Texture Forge");
  await page.waitForTimeout(500);
  await page.locator(".lib-open").click().catch(() => {});
  await page.waitForTimeout(700);
  await page.locator(".look").first().hover();
  await page.locator(".look").first().locator(".look-more").click();
  await page.getByRole("menuitem", { name: "Animate" }).click();
  await page.waitForTimeout(800);
  s = await session(page);
  check(s.effectId === "animate" && (await lookOf(page)).effect === "gradient", "Animate on an Animation Forge look opens it, not wrapped again");
  noErrors(p, "animate");
  await p.ctx.close();

  // Moves that name a dial the look lacks, or that can't be read, are left out.
  const q = await desktop();
  await setParams(q.page, "animate", { moves: JSON.stringify({ nope: { shape: 1, amount: 0.5, speed: 1, offset: 0 }, warp: { shape: 1, amount: 0.5, speed: 1, offset: 0 } }) });
  await at(q.page, 2);
  let px = await centerPixel(q.page);
  check(!(px[0] === 255 && px[1] === 0 && px[2] === 255) && px[3] === 255, `moves for a dial the look lacks are ignored (${px})`);
  await setParams(q.page, "animate", { moves: "{oops" });
  await at(q.page, 2);
  px = await centerPixel(q.page);
  check(!(px[0] === 255 && px[1] === 0 && px[2] === 255) && px[3] === 255, `moves that can't be read are ignored (${px})`);
  noErrors(q, "bad moves");
  await q.ctx.close();
}

// ---------- The ring while playing ----------
if (want("ring")) {
  const p = await desktop();
  const { page } = p;
  await setParams(page, "textures", { mEvolve: 1, mColor: 0 });
  const ringOf = () => page.evaluate(() => window.__lumenTest.ring().map((g) => [g.params.mEvolve, g.params.mColor]));
  await page.keyboard.press(" ");
  await page.waitForTimeout(800);
  let r = await ringOf();
  check(r.length === 12 && r.every(([e, c]) => e === 1 && c === 0), `a ring grown while paused keeps the center's motion on every tile (${JSON.stringify(r)})`);
  await page.keyboard.press("p");
  await page.waitForTimeout(1000);
  const d0 = await draws(page);
  await page.waitForTimeout(1000);
  const perSec = (await draws(page)) - d0;
  check(perSec >= 12 * 20, `playing, the ring's tiles play too (${perSec} draws in a second)`);
  let varied = false;
  for (let i = 0; i < 3 && !varied; i++) {
    await page.keyboard.press(" ");
    await page.waitForTimeout(1200);
    r = await ringOf();
    varied = r.some(([e, c]) => e !== 1 || c !== 0);
  }
  check(varied, `a ring grown while playing varies the motion (${JSON.stringify(r)})`);
  await page.keyboard.press("p");
  noErrors(p, "ring");
  await p.ctx.close();
}

// ---------- Moving pictures and layers ----------
if (want("nested")) {
  const p = await desktop();
  const { page } = p;
  const makes = () => page.evaluate(() => window.__lumenTest.pictureMakes());
  // A Layer Forge stack whose second layer is Animation Forge's example.
  const s = await session(page);
  await setParams(page, "layers", { l2: JSON.stringify(s.genomes.animate) });
  await at(page, 1);
  await snap(page, "one");
  await at(page, 3);
  await snap(page, "three");
  const d = await diff(page, "one", "three");
  check(d > 2, `a layer that is an Animation Forge look moves (${d.toFixed(2)})`);
  await page.keyboard.press("p");
  await page.waitForTimeout(200);
  const m1 = await makes();
  await page.waitForTimeout(2000);
  const m2 = await makes();
  check(m2 === m1, `playing, its picture is redrawn in place, not made anew (${m1} → ${m2})`);
  await page.keyboard.press("p");

  // Six moving layers the ring may change: 12 tiles' worth of distinct pictures, playing.
  const evolving = { ...s.genomes.textures, params: { ...s.genomes.textures.params, mEvolve: 1, picture: "" } };
  const six = { ...s.genomes.layers.params };
  for (let k = 1; k <= 6; k++) {
    for (const [key, v] of Object.entries(s.genomes.layers.params)) if (/^l2[A-Z]/.test(key)) six[`l${k}${key.slice(2)}`] = v;
    six[`l${k}`] = JSON.stringify({ ...evolving, seed: evolving.seed + k });
    six[`l${k}Name`] = `Texture ${k}`;
    six[`l${k}Drift`] = 1;
  }
  await setParams(page, "layers", six);
  await page.keyboard.press("p");
  await page.keyboard.press(" ");
  await page.waitForTimeout(2500);
  const s1 = await makes();
  await page.waitForTimeout(2000);
  const s2 = await makes();
  check(s2 === s1, `six drifting moving layers, playing, redraw their pictures in place (${s1} → ${s2} made)`);
  await page.keyboard.press("p");

  // A Texture Forge picture of a Texture Forge look that evolves.
  const tex = (await session(page)).genomes.textures;
  await setParams(page, "textures", { mEvolve: 0, picture: JSON.stringify({ ...tex, params: { ...tex.params, mEvolve: 1, picture: "" } }), picMode: 0 });
  await at(page, 1);
  await snap(page, "one");
  await at(page, 3);
  await snap(page, "three");
  const e = await diff(page, "one", "three");
  check(e > 2, `a picture whose look evolves moves (${e.toFixed(2)})`);
  noErrors(p, "nested");
  await p.ctx.close();
}

// ---------- Exports while playing ----------
if (want("export")) {
  const p = await desktop();
  const { page } = p;
  const tex = (await session(page)).genomes.textures;
  await setParams(page, "textures", { mEvolve: 1, picture: JSON.stringify({ ...tex, params: { ...tex.params, mEvolve: 2, picture: "" } }), picMode: 0 });
  await page.keyboard.press("p");
  await page.waitForTimeout(700);
  // Exported while the views go on playing between its tiles...
  const live = await page.evaluate(() => window.__lumenTest.exportNow(2048, "live"));
  await page.keyboard.press("p");
  await page.waitForTimeout(300);
  // ...drawn again paused at the same moment, and a frame later.
  await page.evaluate((t) => window.__lumenTest.renderAt(t, 2048, "still"), live.t);
  await page.evaluate((t) => window.__lumenTest.renderAt(t + 1 / 60, 2048, "later"), live.t);
  const same = await page.evaluate(() => window.__lumenTest.keptDiff("live", "still"));
  const later = await page.evaluate(() => window.__lumenTest.keptDiff("later", "still"));
  // Copying a tile out of WebGL can round a channel by a level or two now and then; a different
  // moment changes far more.
  check(same.max <= 2 && same.n < 2048 * 2048 * 0.005, `an export while playing is one moment, every tile and picture (${same.n} pixels off, by at most ${same.max}, at ${live.t.toFixed(3)} s)`);
  check(later.n > 2048 * 2048 * 0.05 && later.max > 2, `and a frame later would show (${later.n} pixels, up to ${later.max})`);
  check(live.seam <= Math.max(3, 2 * live.inner), `no seam between its tiles (${live.seam.toFixed(2)} at the tile edge, ${live.inner.toFixed(2)} elsewhere)`);
  // The Export button while playing.
  await page.keyboard.press("p");
  await page.waitForTimeout(400);
  await page.getByRole("button", { name: "Export", exact: true }).click();
  await page.getByRole("button", { name: "1K" }).click();
  const download = page.waitForEvent("download", { timeout: 60000 }).catch(() => null);
  await page.getByRole("button", { name: "Render PNG" }).click();
  const file = await download;
  check(!!file, "the Export button saves a PNG while playing");
  const mainAt = await page.evaluate(() => window.__lumenTest.lastExport());
  check(mainAt > 0, `the main image exports at the clock's time (${mainAt})`);
  await page.keyboard.press("Escape");

  // A saved look exports at its frame 0, as its card and the export's preview show it.
  await at(page, 3.2);
  await page.keyboard.press("s");
  await page.waitForTimeout(800);
  await page.locator(".lib-open").click();
  await page.waitForTimeout(700);
  await page.locator(".look").first().hover();
  await page.locator(".look").first().locator(".look-more").click();
  await page.getByRole("menuitem", { name: "Export PNG…" }).click();
  await page.waitForTimeout(500);
  await page.getByRole("button", { name: "1K" }).click();
  const saved = page.waitForEvent("download", { timeout: 60000 }).catch(() => null);
  await page.getByRole("button", { name: "Render PNG" }).click();
  await saved;
  const savedAt = await page.evaluate(() => window.__lumenTest.lastExport());
  check(savedAt === 0, `a saved look exports at its frame 0, not the clock's ${(await page.evaluate(() => window.__lumenTest.clock.time())).toFixed(1)} s (${savedAt})`);
  noErrors(p, "export");
  await p.ctx.close();
}

// ---------- Phones ----------
if (want("phone")) {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 780 }, screen: { width: 360, height: 780 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  const p = await watch(ctx);
  const { page } = p;
  const ready = async () => {
    await page.waitForSelector(".phone-layout .ptile canvas", { timeout: 15000 }).catch(() => {});
    await page.waitForTimeout(1200);
  };
  await page.goto(URL);
  await ready();
  // Texture Forge, evolving.
  await page.waitForFunction(() => !!localStorage.getItem("lumen.session"));
  await page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem("lumen.session"));
    s.effectId = "textures";
    s.genomes.textures = { ...s.genomes.textures, params: { ...s.genomes.textures.params, mEvolve: 1 } };
    localStorage.setItem("lumen.session", JSON.stringify(s));
  });
  await page.reload();
  await ready();
  const bar = await page.$$eval(".bar button", (bs) => bs.map((b) => b.className.split(" ")[0]));
  check(JSON.stringify(bar) === JSON.stringify(["undo", "save", "lib", "play", "mutate", "share", "more"]), `▶ sits in the bottom bar between Library and Mutate (${bar})`);
  const rects = await page.$$eval(".bar button", (bs) => bs.map((b) => { const r = b.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.right), Math.round(r.width), Math.round(r.height)]; }));
  const fits = rects.every(([, right, w, h]) => right <= 360 && w >= h - 1);
  check(fits, `at 360 px the bar's buttons all fit, none squeezed (${JSON.stringify(rects)})`);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(300);
  const wide = await page.$$eval(".bar button", (bs) => bs.map((b) => { const r = b.getBoundingClientRect(); return [Math.round(r.right), Math.round(r.width), Math.round(r.height)]; }));
  const label = await page.locator(".bar .mutate").evaluate((b) => getComputedStyle(b).fontSize);
  check(wide.every(([right, w, h]) => right <= 390 && w >= h - 1) && label !== "0px", `at 390 px they fit too, and Mutate keeps its label (${JSON.stringify(wide)}, ${label})`);
  await page.setViewportSize({ width: 360, height: 780 });
  await page.waitForTimeout(300);
  check((await page.locator(".timebar").count()) === 1, "a moving look has a time bar");
  await page.locator(".bar .play").tap();
  await page.waitForTimeout(300);
  check((await page.locator(".bar .play").getAttribute("aria-label")) === "Pause", "▶ plays");
  await page.waitForTimeout(1000);
  const d0 = await draws(page);
  await page.waitForTimeout(1000);
  const perSec = (await draws(page)) - d0;
  check(perSec > 4 * 15, `playing, the tiles play too (${perSec} draws a second)`);
  // Only the page of four on screen: 4 tiles at 30 and the main view at 60 is about 180.
  check(perSec < 260, `only the tiles on screen play (${perSec} draws a second)`);
  await page.screenshot({ path: resolve(SHOTS, "motion-phone.png") });
  await page.locator(".bar .play").tap();

  // The More sheet: Motion, and Animate.
  await page.locator(".bar .more").tap();
  await page.waitForTimeout(500);
  const labels = await page.$$eval(".sheet .motion-section .param-head label", (ls) => ls.map((l) => l.textContent));
  check(["Loop length", "Mode", "Evolve", "Color flow"].every((l) => labels.includes(l)), `the More sheet has Motion (${labels})`);
  // With the sheet open the tiles are hidden: only the main view plays.
  await page.locator(".bar .play").evaluate((b) => b.click());
  await page.waitForTimeout(1000);
  const s0 = await draws(page);
  await page.waitForTimeout(1000);
  const sheetPerSec = (await draws(page)) - s0;
  check(sheetPerSec < 100, `with the More sheet open, the hidden tiles don't play (${sheetPerSec} draws a second)`);
  await page.locator(".bar .play").evaluate((b) => b.click());
  await page.screenshot({ path: resolve(SHOTS, "motion-phone-more.png") });
  await page.locator(".sheet .motion-section button", { hasText: "Animate" }).tap();
  await page.waitForFunction(() => JSON.parse(localStorage.getItem("lumen.session")).effectId === "animate", null, { timeout: 8000 }).catch(() => {});
  check((await session(page)).effectId === "animate" && (await page.evaluate(() => window.__lumenTest.clock.playing())), "Animate in the More sheet switches to Animation Forge, playing");
  await page.locator(".sheet-backdrop").click({ position: { x: 10, y: 10 } });
  await page.waitForTimeout(400);
  await page.locator(".bar .play").tap();
  await page.waitForTimeout(300);

  // Play on a look that doesn't move.
  await page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem("lumen.session"));
    s.effectId = "gradient";
    localStorage.setItem("lumen.session", JSON.stringify(s));
  });
  await page.reload();
  await ready();
  await page.locator(".bar .play").tap();
  const toast = await page.locator(".toast").textContent({ timeout: 3000 }).catch(() => "");
  check(toast.includes("Nothing moves yet: turn up a Motion dial, or Animate from More"), `Play on a still look explains (${toast})`);
  noErrors(p, "phone");
  await ctx.close();
}

// ---------- The build before Motion (BASE_WEB, e.g. 0.2.0) ----------
const BASE = process.env.BASE_WEB ? pathToFileURL(resolve(process.env.BASE_WEB)).href : null;
if (BASE && want("oldbuild")) {
  // One context, so both builds share the session and the Library (file:// is one origin).
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const here = await watch(ctx);
  await here.page.goto(URL);
  await here.page.waitForSelector(".mutant canvas");
  await here.page.waitForTimeout(800);
  // An Animation Forge look in the Library.
  await here.page.keyboard.press("8");
  await here.page.waitForTimeout(800);
  await here.page.keyboard.press("p");
  await here.page.keyboard.press("s");
  await here.page.waitForTimeout(1200);
  const saved = await here.page.evaluate(() => new Promise((ok) => {
    const r = indexedDB.open("lumen");
    r.onsuccess = () => {
      const q = r.result.transaction("looks").objectStore("looks").getAll();
      q.onsuccess = () => ok(q.result.map((l) => l.genome.effect));
    };
    r.onerror = () => ok([]);
  }));
  check(saved.includes("animate"), `an Animation Forge look is saved (${saved})`);
  await here.page.close();

  const old = await watch(ctx);
  const ready = async () => {
    await old.page.waitForSelector(".mutant canvas");
    await old.page.waitForTimeout(1200);
  };
  await old.page.goto(BASE);
  await ready();
  const tex = (await session(old.page)).genomes.textures;
  const showTextures = (params) =>
    old.page.evaluate((params) => {
      const s = JSON.parse(localStorage.getItem("lumen.session"));
      s.effectId = "textures";
      s.genomes.textures = { ...s.genomes.textures, params };
      localStorage.setItem("lumen.session", JSON.stringify(s));
    }, params);
  await showTextures({ ...tex.params, mEvolve: 1, loop: 4 });
  await old.page.reload();
  await ready();
  const moving = await pixelHash(old.page);
  await showTextures(tex.params);
  await old.page.reload();
  await ready();
  check((await pixelHash(old.page)) === moving, "0.2.0 shows a moving look as its frame 0");
  await old.page.locator(".lib-open").click();
  await old.page.waitForTimeout(800);
  const cards = await old.page.locator(".look").count();
  check(cards === saved.length - saved.filter((e) => e === "animate").length, `0.2.0's Library hides Animation Forge looks (${cards} cards of ${saved.length} looks)`);
  noErrors(old, "0.2.0 with Motion's looks");
  await ctx.close();
}

// ---------- Speed, reported (no threshold) ----------
if (want("perf")) {
  const p = await desktop();
  const { page } = p;
  /** Frames the page shows a second, and draws a second, over 3 s of playing. */
  const measure = async () => {
    await page.keyboard.press("p");
    await page.waitForTimeout(1000);
    const d0 = await draws(page);
    const frames = await page.evaluate(() => new Promise((ok) => {
      let n = 0;
      const t0 = performance.now();
      const tick = () => (performance.now() - t0 < 3000 ? (n++, requestAnimationFrame(tick)) : ok(n / 3));
      requestAnimationFrame(tick);
    }));
    const d = ((await draws(page)) - d0) / 4;
    await page.keyboard.press("p");
    return `${frames.toFixed(0)} frames a second, ${d.toFixed(0)} draws a second`;
  };
  await setParams(page, "textures", { mEvolve: 1 });
  check(true, `perf: Texture Forge Evolve with its ring: ${await measure()}`);
  // Near the deepest zoom, every view works out exact octave offsets on 4,000-bit numbers each frame.
  await setParams(page, "textures", { mEvolve: 0, mDive: 1, view: "4000;4080;0;0" });
  check(true, `perf: diving 4,000 doublings deep with its ring: ${await measure()}`);
  await setParams(page, "textures", { mDive: 0, view: "0;64;0;0" });
  // Six layers, each an evolving Texture Forge look.
  const s = await session(page);
  const tex = { ...s.genomes.textures, params: { ...s.genomes.textures.params, mEvolve: 1, picture: "" } };
  const stack = { ...s.genomes.layers.params };
  for (let k = 1; k <= 6; k++) {
    for (const [key, v] of Object.entries(s.genomes.layers.params)) if (key.startsWith("l2") && /^l2[A-Z]/.test(key)) stack[`l${k}${key.slice(2)}`] = v;
    stack[`l${k}`] = JSON.stringify({ ...tex, seed: tex.seed + k });
    stack[`l${k}Name`] = `Texture ${k}`;
  }
  stack.l1Mode = 0;
  stack.l1Opacity = 1;
  stack.l1Job = 0;
  await setParams(page, "layers", stack);
  check(true, `perf: six evolving layers with the ring: ${await measure()}`);
  noErrors(p, "perf");
  await p.ctx.close();
}

await browser.close();
if (failures.length) {
  console.log(`\n${failures.length} failed`);
  process.exit(1);
}
console.log("\nall passed");
