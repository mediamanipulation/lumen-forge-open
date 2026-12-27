// Fluid Lab simulator, host and stirring checks in the browser build, through the #test hook
// (src/testHook.ts).
//
//   npm run build:web && npm run test:fluid
//
// CHROME_PATH picks the browser (e.g. Edge on Windows). Real GPU by default;
// FLUID_SOFTWARE=1 uses SwiftShader instead. CHROME_ARGS adds extra flags.
import { chromium } from "playwright";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const URL = pathToFileURL(resolve("dist-web/index.html")).href + "#test";
const software = process.env.FLUID_SOFTWARE === "1" ? ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] : [];
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || undefined,
  args: [...software, ...(process.env.CHROME_ARGS || "").split(" ").filter(Boolean)],
});

const failures = [];
const check = (ok, msg) => {
  console.log(`${ok ? "ok  " : "FAIL"}  ${msg}`);
  if (!ok) failures.push(msg);
};

const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const errs = [];
page.on("pageerror", (e) => errs.push(e.message));
page.on("console", (m) => m.type() === "error" && errs.push(m.text()));

// Shared helpers, defined in the page before the app loads.
await page.addInitScript(() => {
  const TICK = 1 / 60;
  window.__fluidTest = {
    /** The brush at tick k of a stroke, one point per tick; velocity is the step from the previous point. */
    input(pts, k, radius) {
      const [x, y] = pts[k];
      const [px, py] = pts[Math.max(0, k - 1)];
      return { x, y, vx: (x - px) / TICK, vy: (y - py) / TICK, radius };
    },
    /** Tick k of a stroke in material m. */
    tick(sim, m, pts, k, radius) {
      sim.step(m, this.input(pts, k, radius));
    },
    stroke(sim, m, pts, radius) {
      for (let k = 0; k < pts.length; k++) this.tick(sim, m, pts, k, radius);
    },
    idle(sim, m, ticks) {
      for (let k = 0; k < ticks; k++) sim.step(m, null);
    },
    /** Water at a thickness: a Newtonian material. */
    water(thickness) {
      return { ...window.__lumenTest.fluid.WATER, thickness };
    },
    /** Every field a step reads that tests can see, as raw floats. */
    fields(sim) {
      return { flow: sim.readFlow(), velocity: sim.readField("velocity"), lambda: sim.readField("lambda"), elastic: sim.readField("elastic") };
    },
    /** The largest absolute difference between two Float32Arrays; Infinity if their lengths differ. */
    maxDiff(a, b) {
      if (a.length !== b.length) return Infinity;
      let max = 0;
      for (let i = 0; i < a.length; i++) max = Math.max(max, Math.abs(a[i] - b[i]));
      return max;
    },
    /** x from 0.3 to 0.7 at y 0.5 over 120 ticks. */
    line() {
      return Array.from({ length: 120 }, (_, k) => [0.3 + (0.4 * k) / 119, 0.5]);
    },
    /** Largest and mean distance of each flow value from its cell-centre uv. */
    displacement(sim) {
      const f = sim.readFlow();
      let max = 0, sum = 0;
      for (let j = 0; j < sim.h; j++) {
        for (let i = 0; i < sim.w; i++) {
          const k = (j * sim.w + i) * 2;
          const dx = f[k] - (i + 0.5) / sim.w, dy = f[k + 1] - (j + 0.5) / sim.h;
          max = Math.max(max, Math.abs(dx), Math.abs(dy));
          sum += Math.hypot(dx, dy);
        }
      }
      return { max, mean: sum / (sim.w * sim.h) };
    },
    /** displacement() of a host's flow on a w x h grid. */
    hostDisplacement(host, w, h) {
      return this.displacement({ w, h, readFlow: () => host.readFlow() });
    },
    /** n points from (x0, y0) to (x1, y1). */
    path(n, x0, y0, x1, y1) {
      return Array.from({ length: n }, (_, k) => [x0 + ((x1 - x0) * k) / (n - 1), y0 + ((y1 - y0) * k) / (n - 1)]);
    },
    /** line()'s path, x from 0.3 to 0.7 at y 0.5, stroked at `speed` long edges per second (line()
     *  itself is about 0.2): a fast stroke covers the same path in fewer ticks. */
    atSpeed(speed) {
      return this.path(Math.round((0.4 / speed) * 60) + 1, 0.3, 0.5, 0.7, 0.5);
    },
    /** The largest speed in a sim, in long edges per second. */
    speed(sim) {
      const v = sim.readField("velocity");
      let max = 0;
      for (let i = 0; i < v.length; i += 2) max = Math.max(max, Math.hypot(v[i], v[i + 1]));
      return max;
    },
    /** A stroke (radius 0.06) in material m on a size x size sim (by default the main view's 512),
     *  then the 180-tick settle: the mean displacement at the stroke's end (end) and after the
     *  settle (final), the largest speed at those two moments (vEnd, vFinal), and the flow map's
     *  largest change over the settle's last 30 ticks (last30). With peak, also the largest mean
     *  displacement at the stroke's end or any settle tick (peak). */
    measure(m, pts, { size = 512, peak = false } = {}) {
      const sim = window.__lumenTest.fluid.create(size, size);
      this.stroke(sim, m, pts, 0.06);
      const end = this.displacement(sim).mean, vEnd = this.speed(sim);
      let top = end, before = null;
      for (let t = 1; t <= 180; t++) {
        sim.step(m, null);
        if (t === 150) before = sim.readFlow();
        if (peak) top = Math.max(top, this.displacement(sim).mean);
      }
      const out = { end, final: this.displacement(sim).mean, vEnd, vFinal: this.speed(sim), last30: this.maxDiff(before, sim.readFlow()) };
      if (peak) out.peak = top;
      out.finite = sim.readFlow().every(Number.isFinite);
      sim.dispose();
      return out;
    },
    /** Records a stroke on a host, one point per tick; returns endStroke()'s log. */
    record(host, pts, radius) {
      host.beginStroke(pts[0][0], pts[0][1], radius);
      for (const [x, y] of pts) {
        host.movePointer(x, y);
        host.pump(1);
      }
      return host.endStroke();
    },
    /** Pumps a host until no ticks are left; returns how many ran. */
    settle(host) {
      let n = 0;
      for (let k; (k = host.pump(1000)) > 0; ) n += k;
      return n;
    },
    /** Ticks in a log's whole timeline: each stroke's gap and points, then the settle. */
    timeline(s) {
      const { stir } = window.__lumenTest;
      return stir.decodeStir(s).strokes.reduce((n, k) => n + k.gap + k.pts.length, stir.SETTLE_TICKS);
    },
    /** How many values differ bit for bit between two Float32Arrays; -1 if their lengths differ. */
    diff(a, b) {
      if (a.length !== b.length) return -1;
      const ua = new Uint32Array(a.buffer), ub = new Uint32Array(b.buffer);
      let n = 0;
      for (let i = 0; i < ua.length; i++) if (ua[i] !== ub[i]) n++;
      return n;
    },
    /** The id of the latest pointer to go down, for synthetic pointer events. */
    pointerId: 0,
  };
  addEventListener("pointerdown", (e) => (window.__fluidTest.pointerId = e.pointerId), true);
});

await page.goto(URL);
await page.waitForFunction(() => window.__lumenTest, null, { timeout: 10000 }).catch(() => {});

/** Runs fn(arg) in the page; it returns { ok, detail }. */
const test = async (name, fn, arg) => {
  try {
    const r = await page.evaluate(fn, arg);
    check(r.ok, `${name}${r.detail ? ` (${r.detail})` : ""}`);
  } catch (e) {
    check(false, `${name}: ${String(e.message).split("\n")[0]}`);
  }
};

// ---------- the simulator (128 x 128) ----------
await test("reset gives the identity map", () => {
  const { fluid } = window.__lumenTest, T = window.__fluidTest;
  const sim = fluid.create(128, 128);
  const fresh = T.displacement(sim).max;
  T.stroke(sim, T.water(0), T.line(), 0.06);
  const stirred = T.displacement(sim).max;
  sim.reset();
  const after = T.displacement(sim).max;
  sim.dispose();
  return { ok: fresh <= 1e-6 && stirred > 1e-3 && after <= 1e-6, detail: `max error ${after.toExponential(1)} after a stroke and reset` };
});

await test("a still fluid stays still", () => {
  const { fluid } = window.__lumenTest, T = window.__fluidTest;
  const sim = fluid.create(128, 128);
  T.idle(sim, T.water(0), 300);
  const { max } = T.displacement(sim);
  sim.dispose();
  return { ok: max <= 1e-6, detail: `max error ${max.toExponential(1)} after 300 ticks` };
});

await test("replays are bit-identical", () => {
  const { fluid } = window.__lumenTest, T = window.__fluidTest;
  const a = fluid.create(128, 128), b = fluid.create(128, 128);
  const m = T.water(0.3), pts = T.line();
  // Interleaved, so any state shared between simulators would show up as a difference.
  for (let k = 0; k < pts.length; k++) {
    T.tick(a, m, pts, k, 0.06);
    T.tick(b, m, pts, k, 0.06);
  }
  const fa = new Uint32Array(a.readFlow().buffer), fb = new Uint32Array(b.readFlow().buffer);
  const moved = T.displacement(a).mean;
  let diff = fa.length === fb.length ? 0 : -1;
  for (let i = 0; i < fa.length && diff >= 0; i++) if (fa[i] !== fb[i]) diff++;
  a.dispose();
  b.dispose();
  return { ok: diff === 0 && moved > 1e-3, detail: `${diff} differing values, mean displacement ${moved.toFixed(4)}` };
});

await test("honey moves less than water", () => {
  const { fluid } = window.__lumenTest, T = window.__fluidTest;
  const run = (thickness) => {
    const sim = fluid.create(128, 128), m = T.water(thickness);
    T.stroke(sim, m, T.line(), 0.06);
    T.idle(sim, m, 180);
    const d = T.displacement(sim).mean;
    sim.dispose();
    return d;
  };
  const water = run(0), honey = run(0.85);
  return { ok: water > 1.5 * honey, detail: `water ${water.toFixed(4)}, honey ${honey.toFixed(4)}, ratio ${(water / honey).toFixed(2)}` };
});

// Thickness makes the fluid sluggish, not solid: Honey still flows, and so does the thickest.
await test("honey still moves", () => {
  const { fluid } = window.__lumenTest, T = window.__fluidTest;
  const run = (thickness) => {
    const sim = fluid.create(128, 128), m = T.water(thickness);
    T.stroke(sim, m, T.line(), 0.06);
    T.idle(sim, m, 180);
    const finite = sim.readFlow().every(Number.isFinite);
    const d = T.displacement(sim).mean;
    sim.dispose();
    return { d, finite };
  };
  const water = run(0), honey = run(0.85), thickest = run(1);
  return {
    ok: honey.d >= water.d / 8 && honey.finite && thickest.d > 1e-3 && thickest.finite,
    detail: `water ${water.d.toFixed(4)}, honey ${honey.d.toFixed(4)} (water/honey ${(water.d / honey.d).toFixed(2)}), thickness 1 ${thickest.d.toFixed(4)}`,
  };
});

await test("violent flicks stay finite and in range", () => {
  const { fluid } = window.__lumenTest, T = window.__fluidTest;
  const sim = fluid.create(128, 128);
  const pts = Array.from({ length: 60 }, (_, k) => [k % 2 ? 0.95 : 0.05, 0.5]);
  T.stroke(sim, T.water(0), pts, 0.2);
  const f = sim.readFlow();
  const bad = f.filter((v) => !Number.isFinite(v) || v < 0 || v > 1).length;
  const moved = T.displacement(sim).mean;
  sim.dispose();
  return { ok: bad === 0 && f.length === 128 * 128 * 2, detail: `${bad} bad values, mean displacement ${moved.toFixed(4)}` };
});

// ---------- materials in the simulator (128 x 128) ----------
// Phase 1's tick: force 1, diffusion 20, drag 1, divergence 1, pressure 30, gradient 1,
// advection of the flow map and the velocity 2.
const PHASE1_PASSES = 56;

// With the four new dials at 0, step() is phase 1's uniform-viscosity tick at ν = viscosity(thickness):
// the same passes, and the same bits as stepUniform(ν), the old path kept for this comparison
// (TypeScript-private, so only tests reach it). λ and e are never touched.
await test("Newtonian materials run phase 1's passes", (PHASE1_PASSES) => {
  const { fluid } = window.__lumenTest, T = window.__fluidTest;
  const a = fluid.create(128, 128), b = fluid.create(128, 128);
  const m = { ...fluid.WATER, thickness: 0.85 }, nu = fluid.viscosity(0.85), pts = T.line();
  const passes = new Set(), uniformPasses = new Set();
  for (let k = 0; k < pts.length; k++) {
    a.step(m, T.input(pts, k, 0.06));
    passes.add(a.passCount);
    b.stepUniform(nu, T.input(pts, k, 0.06));
    uniformPasses.add(b.passCount);
  }
  for (let k = 0; k < 60; k++) {
    a.step(m, null);
    b.stepUniform(nu, null);
  }
  const fa = T.fields(a), fb = T.fields(b);
  const d = T.diff(fa.flow, fb.flow), dv = T.diff(fa.velocity, fb.velocity);
  const untouched = fa.lambda.every((v) => v === 1) && fa.elastic.every((v) => v === 0);
  const moved = T.displacement(a).mean;
  // Values that sanitize to 0 are Newtonian too, with the same key.
  const odd = { thickness: 0.85, response: -0, memory: NaN, yield: undefined, spring: Infinity * 0 };
  a.step(odd, null);
  const oddPasses = a.passCount;
  const flags = [fluid.WATER, m].map(fluid.newtonian).concat(fluid.newtonian({ ...m, spring: 1e-9 }));
  const keys = fluid.materialKey(odd) === fluid.materialKey(m) && fluid.materialKey({ ...m, yield: 2 }) === fluid.materialKey({ ...m, yield: 1 }) &&
    fluid.materialKey({ ...m, yield: 0.5 }) !== fluid.materialKey(m);
  a.dispose();
  b.dispose();
  const one = (s) => s.size === 1 && s.has(PHASE1_PASSES);
  return {
    ok: one(passes) && one(uniformPasses) && oddPasses === PHASE1_PASSES && d === 0 && dv === 0 && untouched && moved > 1e-3 &&
      flags.join() === "true,true,false" && keys,
    detail: `${[...passes].join("/")} passes a tick (stepUniform ${[...uniformPasses].join("/")}, sanitized zeros ${oddPasses}); ` +
      `against stepUniform ${d} flow and ${dv} velocity values differ; λ and e ${untouched ? "untouched" : "changed"}; newtonian ${flags.join()}; ` +
      `keys ${keys ? "follow the sanitized values" : "wrong"}`,
  };
}, PHASE1_PASSES);

// A dial of 1e-7 does next to nothing but takes the non-Newtonian path, so this measures the switch
// of path alone: the two join without a jump. (How steeply each dial acts near 0 is tuned in Task 2.)
await test("the Newtonian switch is continuous", () => {
  const { fluid } = window.__lumenTest, T = window.__fluidTest;
  const run = (m) => {
    const sim = fluid.create(128, 128);
    T.stroke(sim, m, T.line(), 0.06);
    T.idle(sim, m, 180);
    const f = sim.readFlow();
    sim.dispose();
    return f;
  };
  const base = T.water(0.3), ref = run(base);
  const out = ["response", "memory", "yield", "spring"].map((dial) => [dial, T.maxDiff(ref, run({ ...base, [dial]: 1e-7 }))]);
  return {
    ok: out.every(([, d]) => d <= 1e-4),
    detail: `max flow difference at 1e-7 against 0: ${out.map(([k, d]) => `${k} ${d.toExponential(1)}`).join(", ")}`,
  };
});

await test("non-Newtonian replays are bit-identical", () => {
  const { fluid } = window.__lumenTest, T = window.__fluidTest;
  const m = { thickness: 0.5, response: 0.5, memory: 0.5, yield: 0.5, spring: 0.5 }, pts = T.line();
  const sim = fluid.create(128, 128);
  const run = () => {
    T.stroke(sim, m, pts, 0.06);
    T.idle(sim, m, 30);
    return T.fields(sim);
  };
  const first = run(), passes = sim.passCount;
  sim.reset();
  const fresh = T.fields(sim);
  const reset = fresh.lambda.every((v) => v === 1) && fresh.elastic.every((v) => v === 0) && fresh.velocity.every((v) => v === 0);
  const second = run();
  sim.dispose();
  const names = ["flow", "velocity", "lambda", "elastic"];
  const d = names.map((k) => T.diff(first[k], second[k]));
  const live = first.lambda.some((v) => v < 0.999) && first.elastic.some((v) => v !== 0) && first.velocity.some((v) => v !== 0);
  return {
    ok: d.every((n) => n === 0) && reset && live,
    detail: `${names.map((k, i) => `${k} ${d[i]}`).join(", ")} values differ; ${passes} passes a tick; ` +
      `reset ${reset ? "gives λ 1, e 0, still" : "leaves stale fields"}; λ and e ${live ? "moved" : "never moved"}`,
  };
});

await test("snapshots keep λ and e", () => {
  const { fluid } = window.__lumenTest, T = window.__fluidTest;
  const slime = { thickness: 0.5, response: -0.2, memory: 0.3, yield: 0, spring: 0.8 };
  const sim = fluid.create(128, 128);
  T.stroke(sim, slime, T.line(), 0.06);
  T.idle(sim, slime, 30);
  const at = T.fields(sim), snap = sim.snapshot();
  T.idle(sim, slime, 60);
  const first = T.fields(sim);
  sim.restore(snap);
  const back = T.fields(sim);
  T.idle(sim, slime, 60);
  const second = T.fields(sim);
  snap.dispose();
  sim.dispose();
  const names = ["flow", "velocity", "lambda", "elastic"];
  const d = names.map((k) => T.diff(first[k], second[k])), restored = names.map((k) => T.diff(at[k], back[k]));
  const ran = names.map((k) => T.diff(at[k], first[k]));
  return {
    ok: d.every((n) => n === 0) && restored.every((n) => n === 0) && ran.every((n) => n > 0),
    detail: `after restoring, ${names.map((k, i) => `${k} ${d[i]}`).join(", ")} values differ from the first run on ` +
      `(${restored.reduce((a, b) => a + b)} from the snapshot; running on changed ${ran.join("/")})`,
  };
});

// While Memory or Springiness is off, λ or e is held at rest (1 or 0) instead of left frozen, so
// a dial turned back on starts from rest, as after a reset: a material steps the same whatever
// came before. A sim stirred in material `on`, then idling in `off`, must hold λ and e at their
// reset values bit for bit, and then step `on` exactly like a sim with the same velocity, pressure
// and flow map but λ and e from a reset (built by restoring a snapshot whose λ and e come from a
// fresh sim; a snapshot's fields are velocity, pressure, flow map, λ, e). The first `off` tick
// clears with clearBufferfv, not a pass, so it still counts its usual passes.
await test("a dial turned off leaves its field at rest", () => {
  const { fluid } = window.__lumenTest, T = window.__fluidTest;
  const slime = { thickness: 0.5, response: -0.2, memory: 0.3, yield: 0, spring: 0.8 };
  const ketchup = { thickness: 0.55, response: -0.7, memory: 0.7, yield: 0.25, spring: 0 };
  const cases = [
    ["Slime → Water", slime, T.water(0.5), 56],
    ["Ketchup → Water", ketchup, T.water(0.55), 56],
    ["Slime → response only", slime, { ...T.water(0.5), response: -0.2 }, 57],
  ];
  const out = [];
  for (const [name, on, off, offPasses] of cases) {
    const a = fluid.create(128, 128), fresh = fluid.create(128, 128), b = fluid.create(128, 128);
    T.stroke(a, on, T.line(), 0.06);
    const live = a.readField("lambda").some((v) => v < 1) || a.readField("elastic").some((v) => v !== 0);
    a.step(off, null);
    const passes = a.passCount;
    T.idle(a, off, 29);
    const l = new Uint32Array(a.readField("lambda").buffer), e = new Uint32Array(a.readField("elastic").buffer);
    const rest = l.every((v) => v === 0x3f800000) && e.every((v) => v === 0);
    const snap = a.snapshot(), clean = fresh.snapshot();
    for (const i of [3, 4]) [snap.fields[i], clean.fields[i]] = [clean.fields[i], snap.fields[i]];
    b.restore(snap);
    const back = T.path(40, 0.6, 0.3, 0.4, 0.7);
    for (const sim of [a, b]) {
      T.stroke(sim, on, back, 0.06);
      T.idle(sim, on, 30);
    }
    const fa = T.fields(a), fb = T.fields(b);
    const d = ["flow", "velocity", "lambda", "elastic"].reduce((n, k) => n + T.diff(fa[k], fb[k]), 0);
    for (const s of [snap, clean, a, fresh, b]) s.dispose();
    out.push({ name, ok: live && rest && d === 0 && passes === offPasses, live, rest, d, passes });
  }
  return {
    ok: out.every((r) => r.ok),
    detail: out
      .map((r) => `${r.name}: λ and e ${r.live ? "stirred" : "never moved"}, then ${r.rest ? "at rest" : "stale"} ` +
        `(${r.passes} passes on the first tick); back on, ${r.d} values differ from a reset λ and e`)
      .join("; "),
  };
});

// Review Focus 1. Yield 1 all but jams the fluid, so the dials also go to their ends with Yield
// at 0, where the flicks move it hard.
await test("extreme dials stay finite", () => {
  const { fluid } = window.__lumenTest, T = window.__fluidTest;
  const pts = Array.from({ length: 60 }, (_, k) => [k % 2 ? 0.95 : 0.05, 0.5]);
  const out = [];
  for (const [thickness, y] of [[0, 1], [1, 1], [0, 0]]) {
    for (const response of [-1, 1]) {
      const m = { thickness, response, memory: 1, yield: y, spring: 1 };
      const sim = fluid.create(128, 128);
      T.stroke(sim, m, pts, 0.2);
      T.idle(sim, m, 60);
      const f = T.fields(sim);
      sim.dispose();
      const bad =
        f.flow.filter((v) => !Number.isFinite(v) || v < 0 || v > 1).length +
        f.lambda.filter((v) => !Number.isFinite(v) || v < 0 || v > 1).length +
        f.velocity.filter((v) => !Number.isFinite(v)).length +
        f.elastic.filter((v) => !Number.isFinite(v)).length;
      const vmax = f.velocity.reduce((a, v) => Math.max(a, Math.abs(v)), 0);
      const emax = f.elastic.reduce((a, v) => Math.max(a, Math.abs(v)), 0);
      const lmin = f.lambda.reduce((a, v) => Math.min(a, v), 1);
      out.push({ thickness, y, response, bad, vmax, emax, lmin });
    }
  }
  return {
    ok: out.every((r) => r.bad === 0),
    detail: out
      .map((r) => `t ${r.thickness} s ${r.response} y ${r.y}: ${r.bad} bad, |u| ≤ ${r.vmax.toFixed(2)}, |e| ≤ ${r.emax.toFixed(3)}, λ ≥ ${r.lmin.toFixed(2)}`)
      .join("; "),
  };
});

// Memory 0.7: T_r = 0.2 + 10·0.7 = 7.2 s, and with γ_b = 20 s⁻¹ a brush-scale stroke breaks the
// structure down only partly (docs/fluid-lab.md, Physics). Rest rebuilds it within 3·T_r.
await test("λ breaks down and rebuilds", () => {
  const { fluid } = window.__lumenTest, T = window.__fluidTest;
  const m = { ...fluid.WATER, thickness: 0.3, memory: 0.7 }, radius = 0.06;
  const rebuild = Math.round(3 * (0.2 + 10 * m.memory) / (1 / 60)); // 3·T_r in ticks
  // Six sweeps back and forth along y = 0.5, at 1.2 uv per second.
  const pts = Array.from({ length: 6 }, (_, i) => (i % 2 ? T.path(20, 0.7, 0.5, 0.3, 0.5) : T.path(20, 0.3, 0.5, 0.7, 0.5))).flat();
  const sim = fluid.create(128, 128);
  // λ's range over the grid, kept up to date, and its mean over the cells the brush swept:
  // within its radius of the segment.
  let lo = 1, hi = 0, bad = 0;
  const under = () => {
    const l = sim.readField("lambda");
    let sum = 0, n = 0;
    for (let j = 0; j < 128; j++) {
      for (let i = 0; i < 128; i++) {
        const v = l[j * 128 + i];
        if (!(v >= 0 && v <= 1)) bad++;
        lo = Math.min(lo, v);
        hi = Math.max(hi, v);
        const x = (i + 0.5) / 128, y = (j + 0.5) / 128;
        const dx = Math.max(0.3 - x, 0, x - 0.7), dy = y - 0.5;
        if (dx * dx + dy * dy <= radius * radius) {
          sum += v;
          n++;
        }
      }
    }
    return sum / n;
  };
  for (let k = 0; k < pts.length; k++) {
    T.tick(sim, m, pts, k, radius);
    if (k % 10 === 9) under();
  }
  const broken = under();
  const series = [];
  for (let t = 0; t < rebuild; t += 60) {
    T.idle(sim, m, Math.min(60, rebuild - t));
    series.push(under());
  }
  const rebuilt = series.at(-1);
  sim.dispose();
  return {
    ok: broken < 0.9 && rebuilt > 0.95 && bad === 0,
    detail: `mean λ under the brush ${broken.toFixed(3)} after the stroke, ${series[4].toFixed(3)} 5 s later, ${series[9].toFixed(3)} at 10 s, ` +
      `${rebuilt.toFixed(3)} at 3·T_r (${(rebuild / 60).toFixed(1)} s); λ within [${lo.toFixed(3)}, ${hi.toFixed(3)}] throughout, ${bad} values outside [0, 1]`,
  };
});

// ---------- tuned behaviour: Thickness and the six materials (docs/fluid-lab.md, Materials) ----------
// On a 512 x 512 sim, the main view's grid: material behaviour depends on the grid (docs/fluid-lab.md,
// Errors and limits), and what Pat sees and exports is the 512 view. Scripted strokes along line()'s
// path with radius 0.06, then the 180-tick settle; "displacement" is the flow map's mean after the
// settle. A fast and a slow stroke cover the same path, the fast one in fewer ticks.

// viscosity() must rise throughout, from Water at 1e-4 or below.
await test("Thickness works across its range", () => {
  const { fluid } = window.__lumenTest, T = window.__fluidTest;
  const ts = [0, 0.15, 0.3, 0.45, 0.6, 0.75, 0.85, 0.9, 1];
  const d = ts.map((t) => T.measure(T.water(t), T.line()).final);
  const rel = d.map((v) => v / d[0]), at = (t) => rel[ts.indexOf(t)];
  const falling = rel.every((r, i) => i === 0 || r < rel[i - 1]);
  const nu = Array.from({ length: 101 }, (_, i) => fluid.viscosity(i / 100));
  const rising = nu.every((v, i) => i === 0 || v > nu[i - 1]);
  return {
    ok: at(0.3) <= 0.85 && at(0.6) <= 0.6 && at(0.85) >= 0.2 && at(0.85) <= 0.4 && falling && rising && nu[0] <= 1e-4,
    detail: `displacement against Water's at 512: ${ts.map((t, i) => `${t} → ${rel[i].toFixed(3)}`).join(", ")}` +
      `${falling ? "" : " (not falling throughout)"}; viscosity ${rising ? "rises" : "doesn't rise throughout"} from ` +
      `${nu[0].toExponential(2)} to ${nu[100].toExponential(2)}`,
  };
});

// Each new dial at 0.05 is a small change from 0, so mutating it near 0 doesn't jump.
await test("dials respond gradually near 0", () => {
  const T = window.__fluidTest;
  const base = T.water(0.4), d0 = T.measure(base, T.line()).final;
  const dials = [["response", 0.05], ["response", -0.05], ["memory", 0.05], ["yield", 0.05], ["spring", 0.05]];
  const rel = dials.map(([k, v]) => T.measure({ ...base, [k]: v }, T.line()).final / d0);
  return {
    ok: rel.every((r) => Math.abs(r - 1) <= 0.15),
    detail: `at thickness 0.4, displacement against the Newtonian ${d0.toFixed(4)}: ` +
      dials.map(([k, v], i) => `${k} ${v} → ${rel[i].toFixed(3)}`).join(", "),
  };
});

await test("Ketchup thins when stirred fast", () => {
  const { fluid } = window.__lumenTest, T = window.__fluidTest;
  const ratio = (m) => T.measure(m, T.atSpeed(1.2)).final / T.measure(m, T.atSpeed(0.15)).final;
  const water = ratio(fluid.MATERIALS.water), ketchup = ratio(fluid.MATERIALS.ketchup);
  return {
    ok: ketchup >= 1.3 * water,
    detail: `fast (1.2/s) to slow (0.15/s) displacement: Water ${water.toFixed(3)}, Ketchup ${ketchup.toFixed(3)}, ${(ketchup / water).toFixed(2)}× Water's`,
  };
});

await test("Oobleck stiffens when stirred fast", () => {
  const { fluid } = window.__lumenTest, T = window.__fluidTest;
  const ratio = (m) => T.measure(m, T.atSpeed(1.2)).final / T.measure(m, T.atSpeed(0.15)).final;
  const water = ratio(fluid.MATERIALS.water), oobleck = ratio(fluid.MATERIALS.oobleck);
  return {
    ok: oobleck < 0.7 * water,
    detail: `fast (1.2/s) to slow (0.15/s) displacement: Water ${water.toFixed(3)}, Oobleck ${oobleck.toFixed(3)}, ${(oobleck / water).toFixed(2)}× Water's`,
  };
});

// A gentle stroke moves (almost) nothing; a strong one flows. The strong stroke lasts 16 ticks, and
// most of Water's displacement after it is the coast that a yield stress cuts short, so "flows" is
// more than 0.15 of Water's and at least 3x Toothpaste's own gentle ratio.
await test("Toothpaste needs a push", () => {
  const { fluid } = window.__lumenTest, T = window.__fluidTest;
  const { water, toothpaste } = fluid.MATERIALS;
  const rel = (pts) => T.measure(toothpaste, pts).final / T.measure(water, pts).final;
  const gentle = rel(T.atSpeed(0.1)), strong = rel(T.atSpeed(1.5));
  return {
    ok: gentle < 0.1 && strong > 0.15 && strong >= 3 * gentle,
    detail: `Toothpaste's displacement against Water's: ${gentle.toFixed(3)} after a gentle stroke (0.1/s), ${strong.toFixed(3)} ` +
      `after a strong one (1.5/s), ${(strong / gentle).toFixed(2)}x the gentle`,
  };
});

// Peak: the largest mean displacement from the stroke's end through the settle.
await test("Slime springs back", () => {
  const { fluid } = window.__lumenTest, T = window.__fluidTest;
  const run = (m) => T.measure(m, T.line(), { peak: true });
  const slime = run(fluid.MATERIALS.slime), water = run(fluid.MATERIALS.water);
  return {
    ok: slime.final < 0.85 * slime.peak && water.final > 0.95 * water.peak,
    detail: `after the settle, Slime keeps ${(slime.final / slime.peak).toFixed(3)} of its peak displacement ` +
      `(${slime.peak.toFixed(4)}; ${slime.end.toFixed(4)} at the stroke's end), Water ${(water.final / water.peak).toFixed(3)}`,
  };
});

// Review Focus 4: no endless creep. The largest speed 180 ticks after the stroke is under 1% of
// the largest at its end, and the flow map is still over the settle's last 30 ticks.
await test("jammed fluids come to rest", () => {
  const { fluid } = window.__lumenTest, T = window.__fluidTest;
  const out = ["oobleck", "toothpaste"].map((name) => ({ name, ...T.measure(fluid.MATERIALS[name], T.line()) }));
  return {
    ok: out.every((r) => r.vFinal < 0.01 * r.vEnd && r.last30 < 1e-4 && r.finite),
    detail: out
      .map((r) => `${r.name}: speed ${r.vEnd.toExponential(2)} at the stroke's end, ${r.vFinal.toExponential(2)} after the settle ` +
        `(${(r.vFinal / r.vEnd).toExponential(1)}); the flow map moved ${r.last30.toExponential(1)} over the last 30 ticks`)
      .join("; "),
  };
});

// ---------- the host (64 on the long edge) ----------
await test("a live stroke replays identically", () => {
  const { fluid } = window.__lumenTest, T = window.__fluidTest;
  const a = fluid.host(64), b = fluid.host(64);
  a.setTarget("", T.water(0.3), 1);
  const s = T.record(a, T.path(40, 0.3, 0.4, 0.7, 0.6), 0.06);
  T.settle(a);
  b.setTarget(s, T.water(0.3), 1);
  T.settle(b);
  const d = T.diff(a.readFlow(), b.readFlow());
  const moved = T.hostDisplacement(a, 64, 64).mean;
  const idle = !a.busy && !b.busy;
  a.dispose();
  b.dispose();
  return { ok: !!s && idle && d === 0 && moved > 1e-3, detail: `${d} differing values, mean displacement ${moved.toFixed(4)}` };
});

await test("undo restores the earlier picture exactly", () => {
  const { fluid } = window.__lumenTest, T = window.__fluidTest;
  const host = fluid.host(64);
  host.setTarget("", T.water(0.3), 1);
  T.settle(host);
  const s1 = T.record(host, T.path(40, 0.2, 0.3, 0.6, 0.5), 0.06);
  T.settle(host);
  const saved = host.readFlow();
  T.record(host, T.path(40, 0.7, 0.7, 0.4, 0.2), 0.08);
  T.settle(host);
  const stirred = T.diff(saved, host.readFlow());
  host.setTarget(s1, T.water(0.3), 1);
  const ticks = T.settle(host);
  const d = T.diff(saved, host.readFlow());
  const whole = T.timeline(s1);
  host.dispose();
  return {
    ok: stirred > 0 && d === 0 && ticks < whole,
    detail: `${d} differing values, ${ticks} of ${whole} ticks replayed`,
  };
});

await test("thickness changes re-simulate", () => {
  const { fluid } = window.__lumenTest, T = window.__fluidTest;
  const host = fluid.host(64);
  host.setTarget("", T.water(0.3), 1);
  T.settle(host);
  const s = T.record(host, T.path(40, 0.3, 0.4, 0.7, 0.6), 0.06);
  T.settle(host);
  const first = host.readFlow();
  const run = (thickness) => {
    host.setTarget(s, T.water(thickness), 1);
    T.settle(host);
    return host.readFlow();
  };
  const water = run(0), honey = run(0.85), back = run(0.3);
  const finite = water.every(Number.isFinite) && honey.every(Number.isFinite);
  const d = T.diff(water, honey), again = T.diff(first, back);
  host.dispose();
  return {
    ok: finite && d > 0 && again === 0,
    detail: `water and honey differ in ${d} values; back at 0.3, ${again} differ from the live run`,
  };
});

await test("a new Format re-simulates in its shape", () => {
  const { fluid } = window.__lumenTest, T = window.__fluidTest;
  const host = fluid.host(64);
  host.setTarget("", T.water(0.3), 1);
  const s = T.record(host, T.path(40, 0.3, 0.4, 0.7, 0.6), 0.06);
  T.settle(host);
  host.setTarget(s, T.water(0.3), 16 / 9);
  T.settle(host);
  const [w, h] = fluid.gridFor(16 / 9, 64);
  const f = host.readFlow();
  const bad = f.filter((v) => !Number.isFinite(v) || v < 0 || v > 1).length;
  const moved = T.hostDisplacement(host, w, h).mean;
  host.dispose();
  return {
    ok: f.length === w * h * 2 && bad === 0 && moved > 1e-3,
    detail: `${w} x ${h}, ${bad} bad values, mean displacement ${moved.toFixed(4)}`,
  };
});

await test("recording stops at the cap", () => {
  const { fluid, stir } = window.__lumenTest, T = window.__fluidTest;
  const max = stir.MAX_STROKE_TICKS;
  const pts = Array.from({ length: max - 10 }, (_, k) => [0.5 + 0.25 * Math.cos(k / 200), 0.5 + 0.25 * Math.sin(k / 200)]);
  const host = fluid.host(64);
  host.setTarget(stir.encodeStir({ strokes: [{ gap: 0, radius: 0.05, pts }] }), T.water(0.3), 1);
  T.settle(host);
  const s = T.record(host, T.path(30, 0.2, 0.2, 0.8, 0.8), 0.06);
  T.settle(host);
  const total = stir.decodeStir(s).strokes.reduce((n, k) => n + k.pts.length, 0);
  const full = host.full;
  const before = host.readFlow();
  const more = T.record(host, T.path(30, 0.8, 0.2, 0.2, 0.8), 0.06);
  const ran = T.settle(host);
  const d = T.diff(before, host.readFlow());
  host.dispose();
  return {
    ok: total === max && full && more === null && ran === 0 && d === 0,
    detail: `${total} points, full ${full}; then ${more === null ? "nothing recorded" : "more recorded"}, ${d} values changed`,
  };
});

await test("missing or corrupt stir means no stir", () => {
  const { fluid, stir } = window.__lumenTest, T = window.__fluidTest;
  const host = fluid.host(64);
  host.setTarget("", T.water(0.3), 1);
  T.settle(host);
  const empty = T.hostDisplacement(host, 64, 64).max;
  host.setTarget(stir.encodeStir({ strokes: [{ gap: 0, radius: 0.06, pts: T.path(40, 0.3, 0.4, 0.7, 0.6) }] }), T.water(0.3), 1);
  T.settle(host);
  const stirred = T.hostDisplacement(host, 64, 64).max;
  host.setTarget("s1:###", T.water(0.3), 1);
  T.settle(host);
  const corrupt = T.hostDisplacement(host, 64, 64).max;
  host.dispose();
  return {
    ok: empty <= 1e-6 && stirred > 1e-3 && corrupt <= 1e-6,
    detail: `max error ${empty.toExponential(1)} for "", ${corrupt.toExponential(1)} for "s1:###" after a stir`,
  };
});

// An export samples the flow tile by tile, a frame apart, so it holds the host still.
await test("a held host stays still", () => {
  const { fluid } = window.__lumenTest, T = window.__fluidTest;
  const host = fluid.host(64);
  host.setTarget("", T.water(0.3), 1);
  T.settle(host);
  T.record(host, T.path(40, 0.3, 0.4, 0.7, 0.6), 0.06); // not settled: ticks are due
  const before = host.readFlow();
  const release = host.hold();
  const ran = host.pump(1000);
  host.beginStroke(0.5, 0.5, 0.06);
  host.movePointer(0.6, 0.6);
  host.pump(10);
  const recorded = host.endStroke();
  host.setTarget("", T.water(0.3), 1); // waits for the release
  const d = T.diff(before, host.readFlow());
  release();
  T.settle(host);
  const still = T.hostDisplacement(host, 64, 64).max;
  const idle = !host.busy;
  host.dispose();
  return {
    ok: ran === 0 && recorded === null && d === 0 && still <= 1e-6 && idle,
    detail: `${ran} ticks and ${recorded === null ? "no stroke" : "a stroke"} while held, ${d} values changed; ` +
      `after the release the waiting target leaves max error ${still.toExponential(1)}`,
  };
});

// A replay runs as many ticks a frame as the GPU keeps up with: few at first, more while frames
// stay quick, half after a slow one, never more than 120. Driven through the host's frame
// callback (TypeScript-private) with made-up frame times.
await test("a replay's ticks per frame follow the frame time", () => {
  const { fluid, stir } = window.__lumenTest, T = window.__fluidTest;
  const host = fluid.host(64);
  const pts = Array.from({ length: 3000 }, (_, k) => [0.5 + 0.3 * Math.cos(k / 100), 0.5 + 0.3 * Math.sin(k / 100)]);
  host.setTarget(stir.encodeStir({ strokes: [{ gap: 0, radius: 0.05, pts }] }), T.water(0.3), 1);
  cancelAnimationFrame(host.raf);
  let t = 1000;
  const batch = (dt) => {
    const p = host.played;
    host.frame((t += dt));
    return host.played - p;
  };
  const first = batch(0);
  const quick = Array.from({ length: 16 }, () => batch(16.7));
  const slow = batch(50);
  const steady = batch(30);
  host.dispose();
  const grew = quick.every((n, i) => n >= (i ? quick[i - 1] : first));
  return {
    ok: first <= 8 && grew && quick.at(-1) === 120 && Math.max(...quick) === 120 && slow === 60 && steady === 60,
    detail: `${first} ticks in the first frame, then ${quick.join(", ")} in 16.7 ms frames, ${slow} after a 50 ms frame, ${steady} after a 30 ms one`,
  };
});

// Idle ticks on a fluid untouched since a reset change nothing, so the host skips them: the gap
// before a log's first stroke, and an empty log's settle. A replay and a live recording of the
// same stroke both skip, and end where stepping through every tick ends.
await test("idle ticks on a still fluid are skipped exactly", () => {
  const { fluid, stir } = window.__lumenTest, T = window.__fluidTest;
  const m = T.water(0.3), gap = stir.SETTLE_TICKS;
  const s = stir.encodeStir({ strokes: [{ gap, radius: 0.06, pts: T.path(40, 0.3, 0.4, 0.7, 0.6) }] });
  const { pts, radius } = stir.decodeStir(s).strokes[0];
  const sim = fluid.create(64, 64);
  T.idle(sim, m, gap);
  T.stroke(sim, m, pts, radius);
  T.idle(sim, m, stir.SETTLE_TICKS);
  const stepped = sim.readFlow();
  sim.dispose();
  /** Counts a host's steps on its simulation. */
  const count = (host) => {
    const c = { n: 0 }, sim = host.sim, step = sim.step.bind(sim);
    sim.step = (...a) => (c.n++, step(...a));
    return c;
  };
  const replay = fluid.host(64), steps = count(replay);
  replay.setTarget(s, T.water(0.3), 1);
  const ticks = T.settle(replay);
  const live = fluid.host(64), liveSteps = count(live);
  live.setTarget("", T.water(0.3), 1);
  const emptyTicks = T.settle(live), emptySteps = liveSteps.n;
  const log = T.record(live, pts, radius);
  T.settle(live);
  const d = T.diff(stepped, replay.readFlow()), dl = T.diff(stepped, live.readFlow());
  const whole = T.timeline(s);
  replay.dispose();
  live.dispose();
  return {
    ok: log === s && d === 0 && dl === 0 && ticks === whole && steps.n === whole - gap && emptyTicks === stir.SETTLE_TICKS && emptySteps === 0,
    detail: `against every tick stepped, the replay differs in ${d} values and the live recording in ${dl}` +
      `${log === s ? "" : " (it recorded another log)"}; the replay stepped ${steps.n} of its ${ticks} ticks, an empty log ${emptySteps} of ${emptyTicks}`,
  };
});

// ---------- the Fluid Lab effect in the app ----------
/** The main view once it has drawn: its size, a hash of its pixels, and its luminance
 *  spread (near zero means a blank or failed render). */
const centerImage = async () => {
  await page.waitForFunction(() => {
    const c = document.querySelector(".center canvas");
    return c && c.width > 0 && c.getContext("2d").getImageData(0, 0, 1, 1).data[3] === 255;
  }, null, { timeout: 10000 });
  await page.waitForTimeout(500);
  return page.evaluate(() => {
    const c = document.querySelector(".center canvas");
    const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
    let hash = 0, sum = 0, sq = 0;
    for (const v of d) hash = (hash * 31 + v) >>> 0;
    for (let i = 0; i < d.length; i += 4) {
      const l = 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
      sum += l;
      sq += l * l;
    }
    const m = sum / (d.length / 4);
    return { size: `${c.width}x${c.height}`, hash, spread: Math.sqrt(sq / (d.length / 4) - m * m) };
  });
};

/** A canvas's size and RGBA bytes. */
const pixels = async (sel = ".center canvas", p = page) => {
  const s = await p.evaluate((sel) => {
    const c = document.querySelector(sel);
    const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
    let bin = "";
    for (let i = 0; i < d.length; i += 0x8000) bin += String.fromCharCode(...d.subarray(i, i + 0x8000));
    return `${c.width}x${c.height}:${btoa(bin)}`;
  }, sel);
  const [size, data] = s.split(":");
  return { size, data: Buffer.from(data, "base64") };
};
/** Bytes that differ between two pixels() results; -1 if their sizes differ. */
const diffBytes = (a, b) => {
  if (a.size !== b.size) return -1;
  let n = 0;
  for (let i = 0; i < a.data.length; i++) if (a.data[i] !== b.data[i]) n++;
  return n;
};
/** Two pictures from different page loads. Within a page the simulation is normally bit-exact,
 *  but between loads the GPU can differ in the last bit, which a stir can grow into a few pixels
 *  a level or so apart (5–13 bytes of a 327² view seen). Close enough: at most 0.5% of the
 *  pixels differ, and none by more than 4/255 in any channel. */
const reloadMatch = (a, b) => {
  if (a.size !== b.size) return { ok: false, detail: `sizes ${a.size} and ${b.size}` };
  let px = 0, max = 0;
  for (let i = 0; i < a.data.length; i += 4) {
    let d = 0;
    for (let c = 0; c < 4; c++) d = Math.max(d, Math.abs(a.data[i + c] - b.data[i + c]));
    if (d) px++;
    max = Math.max(max, d);
  }
  const share = (100 * px) / (a.data.length / 4);
  return { ok: share <= 0.5 && max <= 4, detail: `${px} pixels (${share.toFixed(3)}%) differ, by up to ${max}/255` };
};

// Review Focus 5: an old session's Fluid Lab genome has no stir, and renders the same unstirred blobs.
try {
  await page.keyboard.press("6");
  await page.waitForTimeout(800); // the session is written 400 ms after a change
  const live = await page.evaluate(() => {
    const host = window.__lumenTest.liveHost();
    return host ? window.__fluidTest.hostDisplacement(host, 512, 512).max : null;
  });
  const empty = await centerImage(), emptyPx = await pixels();
  const session = await page.evaluate(() => JSON.parse(localStorage.getItem("lumen.session")));
  const fresh = session?.effectId === "fluid" && session.genomes?.fluid?.params?.stir === "";
  if (fresh) delete session.genomes.fluid.params.stir;
  await page.evaluate((s) => localStorage.setItem("lumen.session", JSON.stringify(s)), session);
  await page.reload();
  await centerImage();
  const same = reloadMatch(emptyPx, await pixels());
  check(
    fresh && live !== null && live <= 1e-6 && empty.spread > 8 && same.ok,
    `Fluid Lab renders blobs through the identity map (${empty.size}, spread ${empty.spread.toFixed(1)}; ` +
      `without a stir, after a reload ${same.detail}; live host ${live === null ? "missing" : `max error ${live.toExponential(1)}`})`,
  );
} catch (e) {
  check(false, `Fluid Lab renders blobs through the identity map: ${String(e.message).split("\n")[0]}`);
}

// ---------- stirring in the app ----------
const DESKTOP = { viewport: { width: 1440, height: 900 } };
const PHONE = { viewport: { width: 390, height: 844 }, screen: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true };
const session = (p = page) => p.evaluate(() => JSON.parse(localStorage.getItem("lumen.session") || "null"));
const fluidParams = async (p = page) => (await session(p))?.genomes?.fluid?.params ?? {};
const strokesIn = (stir) => page.evaluate((s) => window.__lumenTest.stir.decodeStir(s).strokes.length, stir);
const frames = (p, n) => p.evaluate((n) => new Promise((r) => { const f = () => (n-- > 0 ? requestAnimationFrame(f) : r()); f(); }), n);
/** Waits until the live host has a target and nothing left to play, and the main view has
 *  drawn it. (`plan` is TypeScript-private: null until the app first sets a target.) */
const idle = async (p = page) => {
  await frames(p, 3); // let a change reach the host first
  await p.waitForFunction(() => { const h = window.__lumenTest.liveHost(); return h && h.plan && !h.busy; }, null, { timeout: 60000 });
  await frames(p, 6);
};
/** Largest flow difference allowed between the live host and a fresh replay in the same page. */
const DRIFT = 1e-4;
/** The live host against the saved stir replayed, in the saved material (materialOf the saved
 *  params) and at `aspect`, in a fresh host pumped in the same page (the canonical result). The
 *  logical state must match exactly: the live plan is the saved log in the saved material (its
 *  materialKey), played to its end, with no target waiting and no stroke. The flows must agree
 *  within DRIFT: replays are normally bit-exact within a page, but in some runs of this whole
 *  suite the GPU gives a live flow up to 4e-6 off a fresh replay (3e30772 too; never with the
 *  page on its own). Past DRIFT, a second fresh replay shows whether two fresh replays agree.
 *  { ok, logical, n: floats that differ (-1 if the grids do), max: the largest difference, detail }. */
const canonCheck = (p, aspect) =>
  p.evaluate(
    ([aspect, DRIFT]) => {
      const { fluid, liveHost, stir: codec } = window.__lumenTest, live = liveHost();
      const params = JSON.parse(localStorage.getItem("lumen.session")).genomes.fluid.params;
      const stir = params.stir, material = fluid.materialOf(params);
      const plan = live.plan, strokes = codec.decodeStir(stir).strokes;
      const timeline = strokes.reduce((n, k) => n + k.gap + k.pts.length, codec.SETTLE_TICKS);
      const logical =
        !!plan && plan.key === fluid.materialKey(material) && live.played === timeline && !live.waiting && !live.stroke &&
        codec.encodeStir({ strokes: plan.strokes }) === codec.encodeStir({ strokes });
      const replay = () => {
        const host = fluid.host(512);
        host.setTarget(stir, material, aspect);
        while (host.pump(1000) > 0);
        const f = host.readFlow();
        host.dispose();
        return f;
      };
      const compare = (a, b) => {
        if (a.length !== b.length) return { n: -1, max: Infinity };
        let n = 0, max = 0;
        for (let i = 0; i < a.length; i++) {
          if (a[i] === b[i]) continue;
          n++;
          max = Math.max(max, Math.abs(a[i] - b[i]));
        }
        return { n, max };
      };
      const fresh = replay(), { n, max } = compare(live.readFlow(), fresh);
      const control = max > DRIFT ? compare(fresh, replay()) : null;
      return {
        ok: logical && max <= DRIFT,
        logical,
        n,
        max,
        detail:
          `the live plan ${logical ? "is the saved stir played to its end" : "differs from the saved stir"}; its flow differs from a fresh replay ` +
          `in ${n} floats, by up to ${max.toExponential(1)}${control ? `; two fresh replays differ in ${control.n} (up to ${control.max.toExponential(1)})` : ""}`,
      };
    },
    [aspect, DRIFT],
  );
/** A hash of each ring tile's pixels. */
const ringHashes = () =>
  page.evaluate(() =>
    [...document.querySelectorAll(".mutant canvas")].map((c) => {
      if (!c.width) return 0;
      let h = 0;
      for (const v of c.getContext("2d").getImageData(0, 0, c.width, c.height).data) h = (h * 31 + v) >>> 0;
      return h;
    }),
  );
const brushReadout = () =>
  page.evaluate(() => {
    const p = [...document.querySelectorAll(".param")].find((e) => e.querySelector("label")?.textContent === "Brush size");
    return parseFloat(p?.querySelector(".val")?.textContent ?? "NaN");
  });
/** n points from (u0, v0) to (u1, v1), as fractions of the main view from its top-left. */
const line = (n, u0, v0, u1, v1) => Array.from({ length: n }, (_, k) => [u0 + ((u1 - u0) * k) / (n - 1), v0 + ((v1 - v0) * k) / (n - 1)]);
/** Drags the mouse across the main view through `pts`, a step per frame; `mid` runs halfway. */
const drag = async (pts, mid, p = page) => {
  const b = await p.locator(".center").boundingBox();
  const at = ([u, v]) => [b.x + u * b.width, b.y + v * b.height];
  await p.mouse.move(...at(pts[0]));
  await p.mouse.down();
  for (let i = 1; i < pts.length; i++) {
    await p.mouse.move(...at(pts[i]));
    await p.waitForTimeout(16);
    if (mid && i === pts.length >> 1) await mid();
  }
  await p.mouse.up();
};
/** A page in a fresh desktop context that opens on Fluid Lab with `session`, once; `init`
 *  runs in the page before the app. */
const openFluid = async (session, options = {}, init = null) => {
  const ctx = await browser.newContext({ ...DESKTOP, ...options });
  await ctx.addInitScript((s) => localStorage.getItem("lumen.session") || localStorage.setItem("lumen.session", JSON.stringify(s)), session);
  if (init) await ctx.addInitScript(init);
  const p = await ctx.newPage();
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await p.goto(URL);
  await p.waitForFunction(() => window.__lumenTest);
  await p.waitForTimeout(800);
  await idle(p);
  return { ctx, page: p, errors };
};
const undoEnabled = () => page.locator('button[title^="Undo"]').isEnabled();
const SAVED = 600; // the session is written 400 ms after a change

let unstirred = null;
try {
  await idle();
  unstirred = await pixels();
  await drag(line(30, 0.3, 0.4, 0.7, 0.6));
  await idle();
  const stirred = await pixels();
  const { stir } = await fluidParams();
  const n = stir ? await strokesIn(stir) : 0;
  const d = diffBytes(unstirred, stirred), undo = await undoEnabled();
  check(d > 0 && n === 1 && undo, `dragging stirs (${d} bytes changed, ${n} stroke(s) saved, Undo ${undo ? "enabled" : "disabled"})`);
} catch (e) {
  check(false, `dragging stirs: ${String(e.message).split("\n")[0]}`);
}

try {
  const s0 = (await fluidParams()).stir;
  const before = await pixels();
  await drag(line(30, 0.7, 0.3, 0.35, 0.7));
  await idle();
  const stirred = diffBytes(before, await pixels());
  await page.keyboard.press("Control+z");
  await idle();
  const d = diffBytes(before, await pixels());
  await page.waitForTimeout(SAVED);
  const s1 = (await fluidParams()).stir;
  check(stirred > 0 && d === 0 && s1 === s0, `undo restores the pre-stroke picture exactly (the stroke changed ${stirred} bytes; after Ctrl+Z ${d} differ, stir ${s1 === s0 ? "restored" : "different"})`);
} catch (e) {
  check(false, `undo restores the pre-stroke picture exactly: ${String(e.message).split("\n")[0]}`);
}

/** Reloads with `s` as the saved session; returns the settled main view. */
const reloadWith = async (s) => {
  await page.evaluate((s) => localStorage.setItem("lumen.session", JSON.stringify(s)), s);
  await page.reload();
  await centerImage();
  await idle();
  return pixels();
};
try {
  const before = await pixels();
  const saved = await session();
  const { stir, thickness } = saved.genomes.fluid.params;
  const same = reloadMatch(before, await reloadWith(saved));
  check(!!stir && (await fluidParams()).stir === stir && same.ok, `a reload replays the stir (${same.detail})`);

  // The tolerance still tells a different stir apart: a touch thicker, or the last stroke 5 points shorter.
  const thicker = structuredClone(saved);
  thicker.genomes.fluid.params.thickness = thickness + 0.01;
  const t = reloadMatch(before, await reloadWith(thicker));
  const shorter = structuredClone(saved);
  shorter.genomes.fluid.params.stir = await page.evaluate((s) => {
    const { encodeStir, decodeStir } = window.__lumenTest.stir, k = decodeStir(s).strokes;
    k[k.length - 1].pts = k[k.length - 1].pts.slice(0, -5);
    return encodeStir({ strokes: k });
  }, stir);
  const sh = reloadMatch(before, await reloadWith(shorter));
  const back = reloadMatch(before, await reloadWith(saved));
  check(
    !t.ok && !sh.ok && back.ok,
    `a reload with a different stir doesn't pass (thickness +0.01: ${t.detail}; last stroke 5 points shorter: ${sh.detail}; the original again: ${back.detail})`,
  );
} catch (e) {
  check(false, `a reload replays the stir: ${String(e.message).split("\n")[0]}`);
}

// A target set during a stroke would wait for its end and then replay it away; the one set when
// the stroke is committed is the log the host already plays, so nothing jumps or re-simulates.
// Counted on the live host's internals (TypeScript-private, plain fields at run time).
const watchHost = () =>
  page.evaluate(() => {
    const host = window.__lumenTest.liveHost(), sim = host.sim;
    const log = (window.__hostLog = { steps: 0, jumps: 0, targets: 0, midStroke: 0 });
    const wrap = (obj, name, count) => {
      const f = obj[name].bind(obj);
      obj[name] = (...a) => (count(), f(...a));
    };
    wrap(sim, "step", () => log.steps++);
    wrap(sim, "restore", () => log.jumps++);
    wrap(sim, "reset", () => log.jumps++);
    wrap(host, "setTarget", () => (log.targets++, host.stroke && log.midStroke++));
  });
const hostLog = () => page.evaluate(() => window.__hostLog);

try {
  await watchHost();
  await drag(line(30, 0.25, 0.6, 0.6, 0.25));
  await idle();
  await page.waitForTimeout(SAVED);
  const { stir } = await fluidParams();
  const [pts, settle] = await page.evaluate((s) => {
    const { decodeStir, SETTLE_TICKS } = window.__lumenTest.stir, k = decodeStir(s).strokes;
    return [k[k.length - 1].pts.length, SETTLE_TICKS];
  }, stir);
  const log = await hostLog();
  check(
    log.steps === pts + settle && log.jumps === 0 && log.targets === 1 && log.midStroke === 0,
    `a stroke's end doesn't replay it (${log.steps} ticks for ${pts} points and the settle, ${log.jumps} restores or resets, ` +
      `${log.targets} setTarget call(s), ${log.midStroke} mid-stroke)`,
  );
} catch (e) {
  check(false, `a stroke's end doesn't replay it: ${String(e.message).split("\n")[0]}`);
}

try {
  await page.evaluate(() => Object.assign(window.__hostLog, { steps: 0, jumps: 0, targets: 0, midStroke: 0 }));
  const t0 = (await fluidParams()).thickness;
  await drag(line(30, 0.6, 0.75, 0.3, 0.3), async () => {
    await page.focus("#p-thickness");
    await page.keyboard.press("ArrowRight");
  });
  await idle();
  await page.waitForTimeout(SAVED);
  const { thickness } = await fluidParams();
  const log = await hostLog();
  const c = await canonCheck(page, 1);
  await page.evaluate(() => document.activeElement?.blur()); // number keys go to the slider otherwise
  check(
    thickness > t0 && log.midStroke === 0 && log.targets >= 1 && c.ok,
    `a change mid-stroke waits for the stroke to end (thickness ${t0} → ${thickness}; ${log.midStroke} of ${log.targets} setTarget call(s) mid-stroke; ${c.detail})`,
  );
} catch (e) {
  check(false, `a change mid-stroke waits for the stroke to end: ${String(e.message).split("\n")[0]}`);
}

// A stroke ends as the log it started from plus itself, so history waits while one is drawn:
// an undo then would come back at the stroke's end and lose the redo.
try {
  const s1 = (await fluidParams()).stir;
  await drag(line(30, 0.3, 0.65, 0.7, 0.55), () => page.keyboard.press("Control+z"));
  await idle();
  await page.waitForTimeout(SAVED);
  const s2 = (await fluidParams()).stir;
  const base = await page.evaluate((s) => {
    const { encodeStir, decodeStir } = window.__lumenTest.stir;
    return encodeStir({ strokes: decodeStir(s).strokes.slice(0, -1) });
  }, s2);
  await page.keyboard.press("Control+z");
  await idle();
  await page.waitForTimeout(SAVED);
  const s3 = (await fluidParams()).stir;
  check(
    s2 !== s1 && base === s1 && s3 === s1,
    `Ctrl+Z waits while a stroke is drawn (the stroke ${base === s1 ? "landed on the log it started from" : "landed on another log"}; ` +
      `a Ctrl+Z after it ${s3 === s1 ? "removes just that stroke" : "went further back"})`,
  );
} catch (e) {
  check(false, `Ctrl+Z waits while a stroke is drawn: ${String(e.message).split("\n")[0]}`);
}

// Review Focus 3: the host has no cancel, so a stroke whose pointer goes away must still end.
try {
  const n0 = await strokesIn((await fluidParams()).stir);
  const cancel = () =>
    page.evaluate(() => {
      const e = new PointerEvent("pointercancel", { pointerId: window.__fluidTest.pointerId, bubbles: true });
      document.querySelector(".center").dispatchEvent(e);
    });
  await drag(line(30, 0.2, 0.2, 0.8, 0.4), cancel);
  await idle();
  await page.waitForTimeout(SAVED);
  const n1 = await strokesIn((await fluidParams()).stir);
  const gradient = JSON.stringify((await session()).genomes.gradient);
  await drag(line(30, 0.8, 0.8, 0.2, 0.6), () => page.keyboard.press("1"));
  await page.waitForTimeout(SAVED);
  const s = await session();
  const untouched = s.effectId === "gradient" && JSON.stringify(s.genomes.gradient) === gradient;
  await page.keyboard.press("6");
  await idle();
  await page.waitForTimeout(SAVED);
  const n2 = await strokesIn((await fluidParams()).stir);
  check(
    n1 === n0 + 1 && untouched && n2 === n0 + 2,
    `a lost pointer still commits the stroke (strokes ${n0} → ${n1} after pointercancel, → ${n2} after key 1 mid-drag; ` +
      `Gradient Lab ${untouched ? "untouched" : "changed"})`,
  );
} catch (e) {
  check(false, `a lost pointer still commits the stroke: ${String(e.message).split("\n")[0]}`);
}

try {
  const clear = page.getByRole("button", { name: "Clear stir" });
  await clear.click({ timeout: 3000 });
  await idle();
  await page.waitForTimeout(SAVED);
  const { stir } = await fluidParams();
  const same = reloadMatch(unstirred, await pixels()); // captured before a reload
  const disabled = await clear.isDisabled();
  check(stir === "" && same.ok && disabled, `Clear stir starts over (stir ${JSON.stringify(stir)}; against the unstirred picture ${same.detail}; button ${disabled ? "disabled" : "enabled"})`);
} catch (e) {
  check(false, `Clear stir starts over: ${String(e.message).split("\n")[0]}`);
}

try {
  await idle();
  await page.waitForTimeout(800); // the ring has grown and drawn
  const brush = await brushReadout(), ring = await ringHashes();
  const b = await page.locator(".center").boundingBox();
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await page.mouse.wheel(0, -100);
  await page.waitForTimeout(800);
  const after = await brushReadout(), ringAfter = await ringHashes();
  const kept = ring.length === 12 && ring.every((h, i) => h !== 0 && h === ringAfter[i]);
  check(after > brush, `the wheel sets the brush (Brush size ${brush} → ${after})`);
  check(kept, `a brush change keeps the ring (${ring.filter((h, i) => h === ringAfter[i]).length} of ${ring.length} tiles unchanged)`);
} catch (e) {
  check(false, `the wheel sets the brush: ${String(e.message).split("\n")[0]}`);
}

// The ring grew before the brush changed; adopting a tile must not bring its old brush back.
try {
  const g0 = (await session()).genomes.fluid, readout = await brushReadout();
  await page.locator(".mutant").nth(3).locator(".adopt").click();
  await page.waitForTimeout(SAVED);
  const g1 = (await session()).genomes.fluid, after = await brushReadout();
  const picked = JSON.stringify(g1) !== JSON.stringify(g0);
  check(
    picked && g1.params.brush === g0.params.brush && after === readout,
    `a picked mutation keeps the brush (${picked ? "picked" : "nothing picked"}; Brush size ${readout} → ${after})`,
  );
  await idle();
} catch (e) {
  check(false, `a picked mutation keeps the brush: ${String(e.message).split("\n")[0]}`);
}

// A tile carries the stir from when the ring grew, and the ring regrows 220 ms after a stroke:
// a tile picked sooner must not take the stroke away.
try {
  await page.waitForTimeout(800); // the ring has grown
  const n0 = await strokesIn((await fluidParams()).stir);
  const ancestors = () => page.locator(".lineage .ancestor").count();
  const a0 = await ancestors();
  const tile = await page.locator(".mutant").nth(5).locator(".adopt").boundingBox();
  await page.evaluate(() => {
    const t = (window.__pickTimes = {});
    addEventListener("pointerup", () => (t.up ??= performance.now()), true);
    document.querySelectorAll(".mutant .adopt")[5].addEventListener("click", () => (t.pick = performance.now()), true);
  });
  await drag(line(30, 0.3, 0.3, 0.7, 0.65));
  await page.mouse.click(tile.x + tile.width / 2, tile.y + tile.height / 2);
  const t = await page.evaluate(() => window.__pickTimes);
  await idle();
  await page.waitForTimeout(SAVED);
  const n1 = await strokesIn((await fluidParams()).stir), a1 = await ancestors();
  const ms = Math.round(t.pick - t.up);
  check(
    a1 === a0 + 1 && ms < 200 && n1 === n0 + 1,
    `a pick right after a stroke keeps the stroke (picked ${ms} ms after the stroke ended; strokes ${n0} → ${n1})`,
  );
} catch (e) {
  check(false, `a pick right after a stroke keeps the stroke: ${String(e.message).split("\n")[0]}`);
}

try {
  await drag(line(30, 0.3, 0.7, 0.7, 0.3));
  await idle();
  await page.waitForTimeout(SAVED);
  const g0 = (await session()).genomes.fluid;
  await page.keyboard.press("r");
  await page.waitForTimeout(SAVED);
  const g1 = (await session()).genomes.fluid;
  const kept = !!g0.params.stir && g1.params.stir === g0.params.stir && g1.params.brush === g0.params.brush;
  const changed = JSON.stringify(g1) !== JSON.stringify(g0);
  check(kept && changed, `Randomize keeps the stir and the brush (${changed ? "new look" : "nothing changed"}, stir ${g1.params.stir === g0.params.stir ? "kept" : "lost"}, brush ${g0.params.brush} → ${g1.params.brush})`);
  await idle();
} catch (e) {
  check(false, `Randomize keeps the stir and the brush: ${String(e.message).split("\n")[0]}`);
}

// Review Focus 2: a log at the cap says so, and takes no more strokes.
try {
  const full = await page.evaluate(() => {
    const { stir } = window.__lumenTest;
    const pts = Array.from({ length: stir.MAX_STROKE_TICKS }, (_, k) => [0.5 + 0.3 * Math.cos(k / 300), 0.5 + 0.3 * Math.sin(k / 300)]);
    return stir.encodeStir({ strokes: [{ gap: 0, radius: 0.05, pts }] });
  });
  const s = await session();
  s.effectId = "fluid";
  s.genomes.fluid.params.stir = full;
  await page.evaluate((s) => localStorage.setItem("lumen.session", JSON.stringify(s)), s);
  await page.reload();
  await centerImage();
  await idle();
  await page.mouse.move(5, 5); // not hovering: the hint must show anyway
  await page.waitForTimeout(400);
  const hint = await page.locator(".center .nav-hint").evaluate((e) => ({ text: e.textContent, opacity: getComputedStyle(e).opacity }));
  await drag(line(30, 0.2, 0.5, 0.8, 0.5));
  await idle();
  await page.waitForTimeout(SAVED);
  const same = (await fluidParams()).stir === full;
  check(
    hint.text === "Stir log full · Clear stir to start over" && hint.opacity === "1" && same,
    `a full log says so (hint "${hint.text}" at opacity ${hint.opacity}; a drag ${same ? "leaves the stir alone" : "changed the stir"})`,
  );
} catch (e) {
  check(false, `a full log says so: ${String(e.message).split("\n")[0]}`);
}

try {
  const ctx = await browser.newContext(PHONE);
  const p = await ctx.newPage();
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await p.goto(URL);
  await p.waitForSelector(".phone-layout .ptile canvas", { timeout: 15000 });
  await p.locator(".chips button", { hasText: "Fluid" }).tap();
  await idle(p);
  const pageIndex = () => p.evaluate(() => [...document.querySelectorAll(".dots span")].findIndex((d) => d.classList.contains("on")));
  const page0 = await pageIndex();
  const cdp = await ctx.newCDPSession(p);
  const b = await p.locator(".phone-main").boundingBox();
  const at = (u, v) => ({ x: b.x + u * b.width, y: b.y + v * b.height });
  const touch = (type, points) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: points });
  await touch("touchStart", [{ ...at(0.2, 0.5), id: 1 }]);
  for (let i = 1; i <= 30; i++) {
    await touch("touchMove", [{ ...at(0.2 + (0.6 * i) / 30, 0.5 + 0.2 * Math.sin(i / 5)), id: 1 }]);
    await p.waitForTimeout(16);
  }
  await touch("touchEnd", []);
  await idle(p);
  await p.waitForTimeout(SAVED);
  const { stir, brush } = await fluidParams(p);
  const menu = await p.locator(".tile-menu").count();
  const page1 = await pageIndex();
  check(!!stir && page1 === page0 && menu === 0, `on a phone, a one-finger drag stirs (stir ${stir ? "saved" : "empty"}, pager page ${page0} → ${page1})`);

  // The hint says pinch changes the brush: two fingers down together pinch instead of stirring.
  const pair = (d) => [{ ...at(0.5 - d, 0.5), id: 1 }, { ...at(0.5 + d, 0.5), id: 2 }];
  await touch("touchStart", pair(0.1));
  for (let d = 0.12; d <= 0.3; d += 0.02) {
    await touch("touchMove", pair(d));
    await p.waitForTimeout(16);
  }
  await touch("touchEnd", []);
  await idle(p);
  await p.waitForTimeout(SAVED);
  const after = await fluidParams(p);
  check(after.brush > brush && after.stir === stir && errors.length === 0, `on a phone, a pinch sets the brush without stirring (brush ${brush} → ${after.brush}, stir ${after.stir === stir ? "unchanged" : "changed"}${errors.length ? `; errors: ${errors.join(" | ")}` : ""})`);
  await ctx.close();
} catch (e) {
  check(false, `on a phone, a one-finger drag stirs: ${String(e.message).split("\n")[0]}`);
}

// The fluid's grid follows the Format, not the window: a stir replays the same at any window
// size, and resizing never re-simulates.
try {
  const { ctx, page: p, errors } = await openFluid({ effectId: "fluid", aspect: 1 }, { viewport: { width: 1400, height: 900 } }); // 16:9
  await drag(line(40, 0.2, 0.3, 0.8, 0.7), null, p);
  await idle(p);
  await p.waitForTimeout(SAVED);
  const grid = () => p.evaluate(() => { const h = window.__lumenTest.liveHost(); return `${h.sim.w}x${h.sim.h}`; });
  const g1 = await grid(), c1 = await canonCheck(p, 16 / 9);
  const flow = async () =>
    Buffer.from(
      await p.evaluate(() => {
        const b = new Uint8Array(window.__lumenTest.liveHost().readFlow().buffer);
        let bin = "";
        for (let i = 0; i < b.length; i += 0x8000) bin += String.fromCharCode(...b.subarray(i, i + 0x8000));
        return btoa(bin);
      }),
      "base64",
    );
  const before = await flow();
  // Counted on the host's internals: ticks on its simulation, a new simulation, or busy in any frame.
  await p.evaluate(() => {
    const host = window.__lumenTest.liveHost(), sim = host.sim, w = (window.__resize = { ticks: 0, busy: false, sim });
    const step = sim.step.bind(sim);
    sim.step = (...a) => (w.ticks++, step(...a));
    const f = () => ((w.busy ||= host.busy), requestAnimationFrame(f));
    f();
  });
  await p.setViewportSize({ width: 1200, height: 900 });
  await p.waitForTimeout(1000);
  const r = await p.evaluate(() => { const w = window.__resize; return { ticks: w.ticks, busy: w.busy, same: window.__lumenTest.liveHost().sim === w.sim }; });
  const kept = before.equals(await flow());
  await p.reload();
  await p.waitForFunction(() => window.__lumenTest);
  await idle(p);
  const g2 = await grid(), c2 = await canonCheck(p, 16 / 9);
  const across = before.equals(await flow());
  await ctx.close();
  check(
    g1 === "512x288" && g2 === g1 && c1.ok && c2.ok && r.ticks === 0 && !r.busy && r.same && kept && errors.length === 0,
    `a stir replays the same at any window size (16:9 grid ${g1} at 1400×900 and ${g2} at 1200×900; resizing ran ${r.ticks} ticks` +
      `${r.busy ? ", busy" : ""}${r.same ? "" : ", new grid"}${kept ? "" : ", flow changed"}; before: ${c1.detail}; after a reload at 1200×900: ` +
      `${c2.detail}; across the reload the bits ${across ? "match" : "differ (GPU variation between page loads)"}` +
      `${errors.length ? `; errors: ${errors.join(" | ")}` : ""})`,
  );
} catch (e) {
  check(false, `a stir replays the same at any window size: ${String(e.message).split("\n")[0]}`);
}

// An export samples the live flow tile by tile, a frame apart, so it waits for the fluid to settle.
try {
  const { ctx, page: p, errors } = await openFluid({ effectId: "fluid" }, { acceptDownloads: true });
  const exportPng = async () => {
    const download = p.waitForEvent("download", { timeout: 60000 });
    await p.getByRole("button", { name: "Render PNG" }).click();
    return readFileSync(await (await download).path());
  };
  await drag(line(40, 0.2, 0.6, 0.8, 0.4), null, p);
  await p.getByRole("button", { name: "Export", exact: true }).click(); // right away, while the fluid settles
  await p.getByRole("button", { name: "2K" }).click();
  const early = await exportPng();
  await idle(p);
  const settled = await exportPng();
  check(
    early.length > 0 && early.equals(settled),
    `an export waits for the fluid to settle (a 2K export started right after a stroke ${early.equals(settled) ? "equals" : "differs from"} one after settling)`,
  );

  // A drag that begins while the tiles render records nothing. The host's hold is wrapped to
  // say when it's on. Exports yield by time (docs/video.md), so a 4K export of a light look can
  // finish within a frame or two: the wrapper keeps the hold 1.5 s past the export's end, so the
  // drag lands inside it.
  await p.waitForTimeout(SAVED);
  const stir = (await fluidParams(p)).stir;
  await p.evaluate(() => {
    const host = window.__lumenTest.liveHost(), hold = host.hold.bind(host);
    window.__held = false;
    host.hold = () => {
      window.__held = true;
      const release = hold();
      return () => setTimeout(() => ((window.__held = false), release()), 1500);
    };
  });
  await p.getByRole("button", { name: "4K" }).click();
  const download = p.waitForEvent("download", { timeout: 60000 });
  await p.getByRole("button", { name: "Render PNG" }).click();
  await p.waitForFunction(() => window.__held, null, { polling: "raf", timeout: 10000 });
  const b = await p.locator(".center").boundingBox();
  await p.mouse.move(b.x + b.width * 0.3, b.y + b.height * 0.5);
  await p.mouse.down();
  await p.mouse.move(b.x + b.width * 0.35, b.y + b.height * 0.5);
  await p.mouse.move(b.x + b.width * 0.4, b.y + b.height * 0.5);
  const heldAtStart = await p.evaluate(() => window.__held);
  for (let i = 1; i <= 20; i++) {
    await p.mouse.move(b.x + b.width * (0.4 + 0.02 * i), b.y + b.height * 0.5);
    await p.waitForTimeout(16);
  }
  await p.mouse.up();
  await download;
  await idle(p);
  await p.waitForTimeout(SAVED);
  const unchanged = (await fluidParams(p)).stir === stir;
  await ctx.close();
  check(
    heldAtStart && unchanged && errors.length === 0,
    `no stroke starts during an export (the drag began ${heldAtStart ? "while the host was held" : "after the hold (inconclusive)"}; ` +
      `stir ${unchanged ? "unchanged" : "changed"}${errors.length ? `; errors: ${errors.join(" | ")}` : ""})`,
  );
} catch (e) {
  check(false, `an export waits for the fluid to settle: ${String(e.message).split("\n")[0]}`);
}

// Ring tiles sample the live flow when they draw. Once it has settled, after a replay or a
// stroke, they must show it, not a frame from part way through.
/** Runs in the page before the app: counts the live flow's changes (the host's onChange) and
 *  stamps each canvas drawn into with the count, so a tile drawn before the last change shows. */
const stampDraws = () => {
  let api;
  window.__flowChanges = 0;
  Object.defineProperty(window, "__lumenTest", {
    configurable: true,
    get: () => api,
    set(v) {
      api = v;
      v.liveHost()?.onChange(() => window.__flowChanges++);
    },
  });
  const draw = CanvasRenderingContext2D.prototype.drawImage;
  CanvasRenderingContext2D.prototype.drawImage = function (...a) {
    this.canvas.__drawnAt = window.__flowChanges;
    return draw.apply(this, a);
  };
};
/** How many of the tiles `sel` were last drawn before the live flow last changed, once it's idle. */
const staleTiles = async (p, sel) => {
  await idle(p);
  await p.waitForTimeout(800); // a regrown ring draws over a few frames
  return p.evaluate((sel) => {
    const tiles = [...document.querySelectorAll(sel)];
    return { stale: tiles.filter((c) => c.__drawnAt !== window.__flowChanges).length, total: tiles.length };
  }, sel);
};
try {
  const s = await session();
  s.effectId = "fluid";
  s.aspect = 0;
  s.genomes.fluid.params.stir = await page.evaluate(() => {
    const pts = Array.from({ length: 600 }, (_, k) => [0.5 + 0.25 * Math.cos(k / 60), 0.5 + 0.25 * Math.sin(k / 60)]);
    return window.__lumenTest.stir.encodeStir({ strokes: [{ gap: 0, radius: 0.06, pts }] });
  });
  const desk = await openFluid(s, {}, stampDraws);
  const reload = await staleTiles(desk.page, ".mutant canvas");
  await desk.page.locator("select.aspect").selectOption("1"); // 16:9: a new grid, replayed
  const format = await staleTiles(desk.page, ".mutant canvas");
  await drag(line(40, 0.2, 0.3, 0.8, 0.7), null, desk.page);
  const stroke = await staleTiles(desk.page, ".mutant canvas");
  await desk.ctx.close();
  const phone = await openFluid(s, PHONE, stampDraws);
  const onPhone = await staleTiles(phone.page, ".ptile canvas");
  await phone.ctx.close();
  const errors = [...desk.errors, ...phone.errors];
  const all = [reload, format, stroke, onPhone];
  check(
    all.every((r) => r.total === 12 && r.stale === 0) && errors.length === 0,
    `ring tiles show the settled flow (tiles drawn before it settled: after a reload ${reload.stale} of ${reload.total}, ` +
      `a Format change ${format.stale} of ${format.total}, a stroke ${stroke.stale} of ${stroke.total}; on a phone after a reload ` +
      `${onPhone.stale} of ${onPhone.total}${errors.length ? `; errors: ${errors.join(" | ")}` : ""})`,
  );
} catch (e) {
  check(false, `ring tiles show the settled flow: ${String(e.message).split("\n")[0]}`);
}

// ---------- materials in the app ----------
const MATS = await page.evaluate(() => window.__lumenTest.fluid.MATERIALS);
const NEW_DIALS = ["response", "memory", "yield", "spring"];
/** The main page's session on Fluid Lab, Square, with no stir and the five dials of material m. */
const fluidSession = async (m) => {
  const s = await session();
  s.effectId = "fluid";
  s.aspect = 0;
  Object.assign(s.genomes.fluid.params, m, { stir: "" });
  return s;
};
/** Moves the panel's sliders as a user would, in this order: each gets an input event, and React
 *  renders and re-targets the host before the next, with no frame between them. */
const setDials = (p, dials) =>
  p.evaluate(async (dials) => {
    const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set;
    for (const [key, value] of dials) {
      const el = document.getElementById(`p-${key}`);
      set.call(el, String(value));
      el.dispatchEvent(new Event("input", { bubbles: true }));
      await new Promise((r) => setTimeout(r, 0));
    }
  }, dials);

try {
  const { ctx, page: p, errors } = await openFluid(await fluidSession(MATS.water));
  await drag(line(40, 0.2, 0.4, 0.8, 0.6), null, p);
  await idle(p);
  await p.waitForTimeout(SAVED);
  const water = await canonCheck(p, 1), stir = (await fluidParams(p)).stir;
  await p.evaluate(() => (window.__waterFlow = window.__lumenTest.liveHost().readFlow()));
  await setDials(p, [["response", 0.9]]);
  await idle(p);
  await p.waitForTimeout(SAVED);
  const params = await fluidParams(p);
  const r = await p.evaluate((params) => {
    const { fluid, liveHost } = window.__lumenTest, host = liveHost(), a = window.__waterFlow, b = host.readFlow();
    let max = 0;
    for (let i = 0; i < a.length; i++) max = Math.max(max, Math.abs(a[i] - b[i]));
    return { key: host.plan.key, want: fluid.materialKey(fluid.materialOf(params)), max: a.length === b.length ? max : Infinity };
  }, params);
  const c = await canonCheck(p, 1);
  await ctx.close();
  check(
    !!stir && params.stir === stir && params.response === 0.9 && r.key === r.want && r.max > 1e-3 && water.ok && c.ok && errors.length === 0,
    `a dial change re-simulates in that material (plan key ${r.key}, the params' ${r.want}; the flow moved up to ${r.max.toExponential(1)} ` +
      `from Water's; in Water: ${water.detail}; at Stir response ${params.response}: ${c.detail}${errors.length ? `; errors: ${errors.join(" | ")}` : ""})`,
  );
} catch (e) {
  check(false, `a dial change re-simulates in that material: ${String(e.message).split("\n")[0]}`);
}

// Review Focus 3: the host restores a snapshot only in the material it was taken in. Counted on the
// live host's internals: its simulation's restores and resets, and the steps since the last of them.
try {
  const { ctx, page: p, errors } = await openFluid(await fluidSession(MATS.slime));
  await drag(line(30, 0.2, 0.3, 0.7, 0.6), null, p);
  await idle(p);
  await drag(line(30, 0.8, 0.4, 0.3, 0.7), null, p);
  await idle(p);
  await p.waitForTimeout(SAVED);
  const live = await canonCheck(p, 1);
  await p.evaluate(() => {
    const host = window.__lumenTest.liveHost(), sim = host.sim;
    const c = (window.__snapLog = { restores: 0, resets: 0, sinceJump: 0 });
    const wrap = (obj, name, count) => {
      const f = obj[name].bind(obj);
      obj[name] = (...a) => (count(), f(...a));
    };
    wrap(sim, "restore", () => (c.restores++, (c.sinceJump = 0)));
    wrap(sim, "reset", () => (c.resets++, (c.sinceJump = 0)));
    wrap(sim, "step", () => c.sinceJump++);
  });
  /** The counts, the live plan's key and played ticks, the saved log's timeline and its ticks
   *  stepped by a replay from a still fluid (all but the first stroke's gap), and the snapshots. */
  const state = () =>
    p.evaluate(() => {
      const { liveHost, stir } = window.__lumenTest, host = liveHost();
      const strokes = stir.decodeStir(JSON.parse(localStorage.getItem("lumen.session")).genomes.fluid.params.stir).strokes;
      const timeline = strokes.reduce((n, k) => n + k.gap + k.pts.length, stir.SETTLE_TICKS);
      return {
        ...window.__snapLog, key: host.plan.key, played: host.played, timeline, full: timeline - strokes[0].gap,
        strokes: strokes.length, snaps: host.snaps.map((s) => `${s.key}@${s.tick}`),
      };
    });
  const [slime, oobleck] = await p.evaluate((ms) => ms.map((m) => window.__lumenTest.fluid.materialKey(m)), [MATS.slime, MATS.oobleck]);
  const dials = (m) => [...NEW_DIALS, "thickness"].map((k) => [k, m[k]]);
  const s0 = await state();
  // Thickness last each way: on the way to Oobleck the dials pass through materials with Slime's
  // thickness, and on the way back through ones with Oobleck's, so none is met twice.
  await setDials(p, dials(MATS.oobleck));
  await idle(p);
  await p.waitForTimeout(SAVED);
  const s1 = await state(), there = await canonCheck(p, 1);
  await setDials(p, dials(MATS.slime));
  await idle(p);
  await p.waitForTimeout(SAVED);
  const s2 = await state(), back = await canonCheck(p, 1);
  await ctx.close();
  const before = s0.key === slime && s0.strokes === 2 && s0.snaps.some((s) => s.startsWith(`${slime}@`));
  const inOobleck = s1.key === oobleck && s1.restores === 0 && s1.resets > 0 && s1.sinceJump === s1.full && s1.played === s1.timeline;
  const returned = s2.key === slime && s2.restores === 1 && s2.sinceJump > 0 && s2.sinceJump < s2.full && s2.played === s2.timeline;
  check(
    before && inOobleck && returned && live.ok && there.ok && back.ok && errors.length === 0,
    `snapshots never cross materials (snapshots after two strokes in Slime: ${s0.snaps.join(", ") || "none"}, where ${live.detail}; ` +
      `to Oobleck: ${s1.restores} restores, ${s1.resets} resets, then ${s1.sinceJump} of a full replay's ${s1.full} steps; ` +
      `back to Slime: ${s2.restores - s1.restores} restore(s), then ${s2.sinceJump} steps; in Oobleck ${there.detail}; back in Slime ${back.detail}` +
      `${errors.length ? `; errors: ${errors.join(" | ")}` : ""})`,
  );
} catch (e) {
  check(false, `snapshots never cross materials: ${String(e.message).split("\n")[0]}`);
}

// Review Focus 2: a session saved by phase 1 has a Fluid Lab genome with a thickness and a stir but
// none of the four new dials. It loads Newtonian: the dials at 0 in the panel and the session.
try {
  const s = await fluidSession({ thickness: 0.55 });
  for (const k of NEW_DIALS) delete s.genomes.fluid.params[k];
  s.genomes.fluid.params.stir = await page.evaluate(() => {
    const pts = Array.from({ length: 60 }, (_, k) => [0.3 + (0.4 * k) / 59, 0.5 + 0.15 * Math.sin(k / 8)]);
    return window.__lumenTest.stir.encodeStir({ strokes: [{ gap: 0, radius: 0.06, pts }] });
  });
  const { ctx, page: p, errors } = await openFluid(s);
  await p.waitForTimeout(SAVED);
  const panel = await p.evaluate((keys) =>
    keys.map((k) => {
      const el = document.getElementById(`p-${k}`);
      return el ? [parseFloat(el.value), parseFloat(el.closest(".param").querySelector(".val").textContent)] : null;
    }), NEW_DIALS);
  const saved = await fluidParams(p);
  const r = await p.evaluate(() => {
    const { fluid, liveHost } = window.__lumenTest, host = liveHost(), f = host.readFlow(), { w, h } = host.sim;
    let bad = 0, moved = 0;
    for (let j = 0; j < h; j++) {
      for (let i = 0; i < w; i++) {
        const k = (j * w + i) * 2, x = f[k], y = f[k + 1];
        if (!Number.isFinite(x) || !Number.isFinite(y) || x < 0 || x > 1 || y < 0 || y > 1) bad++;
        else moved = Math.max(moved, Math.abs(x - (i + 0.5) / w), Math.abs(y - (j + 0.5) / h));
      }
    }
    // A preset saved by phase 1 reaches the host the same way, without the session's defaults.
    const old = fluid.materialKey(fluid.materialOf({ thickness: 0.55, stir: "", response: NaN, memory: null, yield: "0.5" }));
    return { key: host.plan.key, want: fluid.materialKey({ ...fluid.WATER, thickness: 0.55 }), newtonian: fluid.newtonian(host.plan.material), bad, moved, old };
  });
  const c = await canonCheck(p, 1);
  await ctx.close();
  const zeros = panel.every((d) => d && d[0] === 0 && d[1] === 0) && NEW_DIALS.every((k) => saved[k] === 0);
  check(
    zeros && saved.thickness === 0.55 && r.key === r.want && r.old === r.want && r.newtonian && r.bad === 0 && r.moved > 1e-3 && c.ok && errors.length === 0,
    `old sessions load as Newtonian (panel ${JSON.stringify(panel)}, saved ${NEW_DIALS.map((k) => `${k} ${saved[k]}`).join(", ")}; ` +
      `plan key ${r.key}, ${r.newtonian ? "Newtonian" : "not Newtonian"}; missing or non-finite dials give ${r.old}; ` +
      `${r.bad} bad flow values, moved up to ${r.moved.toFixed(4)}; ${c.detail}${errors.length ? `; errors: ${errors.join(" | ")}` : ""})`,
  );
} catch (e) {
  check(false, `old sessions load as Newtonian: ${String(e.message).split("\n")[0]}`);
}

// A lost GL context freezes every effect's pictures. Fluid Lab must stop with them, not take the
// app down: a new grid can't be built on a lost context, and nothing may tick into it. Programs
// compile on first use, which a lost context can't do (the five other effects' behaviour since
// before Fluid Lab), so every effect is shown once first.
try {
  const { ctx, page: p, errors } = await openFluid({ effectId: "fluid", aspect: 0 });
  const tab = (name) => p.locator("nav.effects button", { hasText: name }).click({ timeout: 5000 });
  const names = await p.locator("nav.effects button").allTextContents();
  for (const name of names) {
    await tab(name);
    await p.waitForTimeout(600);
  }
  await tab("Fluid Lab");
  await idle(p);
  const lost = await p.evaluate(async () => {
    const { fluid, liveHost, stir } = window.__lumenTest, host = liveHost();
    const c = { steps: 0, threw: [] }, sim = host.sim, step = sim.step.bind(sim);
    sim.step = (...a) => (c.steps++, step(...a));
    host.gl.getExtension("WEBGL_lose_context").loseContext();
    // Before the webglcontextlost event arrives: a new grid, then a replay on the old one.
    const log = stir.encodeStir({ strokes: [{ gap: 0, radius: 0.06, pts: [[0.3, 0.5], [0.4, 0.5], [0.5, 0.5]] }] });
    for (const aspect of [16 / 9, 1]) {
      try {
        host.setTarget(log, { ...fluid.WATER, thickness: 0.3 }, aspect);
      } catch (e) {
        c.threw.push(String(e.message));
      }
    }
    await new Promise((r) => setTimeout(r, 500));
    return { ...c, busy: host.busy };
  });
  const shown = () =>
    p.evaluate(() => ({ root: document.getElementById("root").childElementCount, on: document.querySelector("nav.effects button.on")?.textContent ?? null }));
  await p.locator("select.aspect").selectOption("1"); // 16:9 on Fluid Lab
  await p.waitForTimeout(500);
  const format = await shown();
  let back = format, after = format;
  if (format.root > 0) {
    await tab("Gradient Lab");
    await p.locator("select.aspect").selectOption("5"); // 9:16, then back to Fluid Lab in it
    await tab("Fluid Lab");
    await p.waitForTimeout(500);
    back = await shown();
    await tab("Spheroid Forge");
    await p.waitForTimeout(300);
    after = await shown();
  }
  await ctx.close();
  const stopped = errors.filter((t) => t.startsWith("Fluid Lab stopped")).length;
  check(
    lost.threw.length === 0 && lost.steps === 0 && !lost.busy && format.root > 0 && back.on === "Fluid Lab" && after.on === "Spheroid Forge" &&
      stopped === 1 && errors.length === 1,
    `a lost GL context leaves the app working (${lost.threw.length ? `setTarget threw "${lost.threw[0]}"` : "setTarget didn't throw"}; ` +
      `${lost.steps} ticks after the loss${lost.busy ? ", still busy" : ""}; after a Format change #root has ${format.root} children; ` +
      `Fluid Lab in 9:16 shows tab ${back.on}, then ${after.on}; ${errors.length} console error(s)${errors.length ? `: ${errors.join(" | ")}` : ""})`,
  );
} catch (e) {
  check(false, `a lost GL context leaves the app working: ${String(e.message).split("\n")[0]}`);
}

// ---------- the material buttons ----------
const DIALS = ["thickness", ...NEW_DIALS];
const dialsOf = (params) => Object.fromEntries(DIALS.map((k) => [k, params[k]]));
const sameDials = (a, b) => DIALS.every((k) => Math.abs(a[k] - b[k]) < 1e-9);
const pressed = (p) => p.evaluate(() => [...document.querySelectorAll(".materials button[aria-pressed=true]")].map((b) => b.textContent));
const caption = (p) => p.evaluate(() => document.querySelector(".materials .caption")?.textContent ?? null);

try {
  const { ctx, page: p, errors } = await openFluid(await fluidSession(MATS.water));
  await p.getByRole("button", { name: "Ketchup", exact: true }).click();
  await idle(p);
  await p.waitForTimeout(SAVED);
  const set = dialsOf(await fluidParams(p)), on = await pressed(p), cap = await caption(p);
  await p.keyboard.press("Control+z");
  await idle(p);
  await p.waitForTimeout(SAVED);
  const back = dialsOf(await fluidParams(p)), after = await pressed(p);
  await ctx.close();
  check(
    sameDials(set, MATS.ketchup) && on.join() === "Ketchup" && !cap && sameDials(back, MATS.water) && after.join() === "Water" && errors.length === 0,
    `material buttons set the dials (Ketchup ${sameDials(set, MATS.ketchup) ? "sets all five" : "sets " + JSON.stringify(set)}; pressed ${on.join()}; caption "${cap ?? ""}"; one Undo ${sameDials(back, MATS.water) ? "restores Water" : "gives " + JSON.stringify(back)}; pressed ${after.join()})`,
  );
} catch (e) {
  check(false, `material buttons set the dials: ${String(e.message).split("\n")[0]}`);
}

try {
  const { ctx, page: p } = await openFluid(await fluidSession(MATS.ketchup));
  const before = { on: await pressed(p), cap: await caption(p) };
  await setDials(p, [["response", MATS.ketchup.response + 0.1]]);
  await p.waitForTimeout(100);
  const near = { on: await pressed(p), cap: await caption(p) };
  await setDials(p, [["response", MATS.ketchup.response]]);
  await p.waitForTimeout(100);
  const back = await caption(p);
  await ctx.close();
  check(
    before.on.join() === "Ketchup" && !before.cap && near.on.join() === "Ketchup" && near.cap === "Closest: Ketchup" && !back,
    `the panel names the closest material (exact: ${before.on.join()} "${before.cap ?? ""}"; nudged: ${near.on.join()} "${near.cap}"; moved back: "${back ?? ""}")`,
  );
} catch (e) {
  check(false, `the panel names the closest material: ${String(e.message).split("\n")[0]}`);
}

try {
  const { ctx, page: p } = await openFluid(await fluidSession(MATS.water));
  const lock = p.locator('.param:has(label:text-is("Thickness")) button.lock');
  await lock.click();
  const locked = (await lock.getAttribute("aria-pressed")) === "true";
  await p.getByRole("button", { name: "Honey", exact: true }).click();
  await idle(p);
  await p.waitForTimeout(SAVED);
  const params = await fluidParams(p);
  // Every tile of two fresh rings: pick it, read Thickness, undo.
  const seen = [], differs = [];
  for (let round = 0; round < 2; round++) {
    await p.getByRole("button", { name: /Mutate again/ }).click();
    await p.waitForTimeout(600);
    for (let i = 0; i < 12; i++) {
      await p.locator(".mutant").nth(i).click();
      await p.waitForTimeout(SAVED);
      const picked = await fluidParams(p);
      seen.push(picked.thickness);
      differs.push(NEW_DIALS.some((k) => picked[k] !== params[k]));
      await p.keyboard.press("Control+z");
      await p.waitForTimeout(100);
    }
  }
  await ctx.close();
  const moved = seen.filter((t) => t !== MATS.honey.thickness).length;
  check(
    locked && params.thickness === MATS.honey.thickness && sameDials(dialsOf(params), MATS.honey) && seen.length === 24 && moved === 0 && differs.some(Boolean),
    `buttons ignore locks, mutation doesn't (Thickness ${locked ? "locked" : "NOT locked"}, → ${params.thickness} after Honey; ${moved} of ${seen.length} tiles changed Thickness; ${differs.filter(Boolean).length} differ from the center in another dial)`,
  );
} catch (e) {
  check(false, `buttons ignore locks, mutation doesn't: ${String(e.message).split("\n")[0]}`);
}

try {
  const { ctx, page: p } = await openFluid(await fluidSession(MATS.water));
  const J = await p.evaluate(() => window.__lumenTest.fluid.RANDOM_JITTER);
  const SPAN = { thickness: 1, response: 2, memory: 1, yield: 1, spring: 1 };
  const near = (d, m) => DIALS.every((k) => Math.abs(d[k] - m[k]) <= J * SPAN[k] + 1e-9);
  const lockBtn = p.locator('.param:has(label:text-is("Thickness")) button.lock');
  let far = 0, moved = 0;
  const draws = [];
  for (let i = 0; i < 12; i++) {
    if (i === 6) await lockBtn.click(); // the last six presses keep Thickness
    const before = (await fluidParams(p)).thickness;
    await p.keyboard.press("r");
    await p.waitForTimeout(SAVED);
    const d = dialsOf(await fluidParams(p));
    draws.push(d);
    if (i >= 6 && d.thickness !== before) moved++;
    // Within the jitter of some material (a locked Thickness is held out of the comparison).
    const ok = Object.values(MATS).some((m) => near(i >= 6 ? { ...d, thickness: m.thickness } : d, m));
    if (!ok) far++;
  }
  await ctx.close();
  check(far === 0 && moved === 0, `Randomize picks a stirrable material (${far} of 12 results are not within ${J} of a material's dials; a locked Thickness moved ${moved} times in 6 presses)`);
} catch (e) {
  check(false, `Randomize picks a stirrable material: ${String(e.message).split("\n")[0]}`);
}

try {
  const ctx = await browser.newContext(PHONE);
  const p = await ctx.newPage();
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await p.goto(URL);
  await p.waitForSelector(".phone-layout .ptile canvas", { timeout: 15000 });
  await p.locator(".chips button", { hasText: "Fluid" }).tap();
  await idle(p);
  await p.getByRole("button", { name: "More" }).tap();
  await p.locator(".more-sheet").getByRole("button", { name: "Oobleck", exact: true }).tap();
  await idle(p);
  await p.waitForTimeout(SAVED);
  const dials = dialsOf(await fluidParams(p)), on = await pressed(p);
  await ctx.close();
  check(sameDials(dials, MATS.oobleck) && on.join() === "Oobleck" && errors.length === 0, `on a phone, the More sheet sets the material (${JSON.stringify(dials)}; pressed ${on.join()})`);
} catch (e) {
  check(false, `on a phone, the More sheet sets the material: ${String(e.message).split("\n")[0]}`);
}

// ---------- without Fluid Lab ----------
// Each case opens the app in a fresh context; an init script breaks floats before it starts.
/** Hides float render targets, so supportsFluid() is false. */
const noFloats = () => {
  const get = WebGL2RenderingContext.prototype.getExtension;
  WebGL2RenderingContext.prototype.getExtension = function (name) {
    return name === "EXT_color_buffer_float" ? null : get.call(this, name);
  };
};
/** Keeps supportsFluid() true but fails FluidSim's framebuffer check (nothing else calls it). */
const brokenFloats = () => {
  WebGL2RenderingContext.prototype.checkFramebufferStatus = function () {
    return this.FRAMEBUFFER_INCOMPLETE_ATTACHMENT;
  };
};
/** Opens the app with `init` run first and a saved session on `effectId`; returns the page and its errors. */
const openWithout = async (options, init, effectId) => {
  const ctx = await browser.newContext(options);
  await ctx.addInitScript(init);
  await ctx.addInitScript((id) => localStorage.setItem("lumen.session", JSON.stringify({ effectId: id })), effectId);
  const p = await ctx.newPage();
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await p.goto(URL);
  await p.waitForTimeout(2500);
  return { ctx, page: p, errors };
};
/** What the app shows: the fatal screen's title, effect tabs or chips, the selected one, the
 *  saved effect, whether the live host exists, and the main view's luminance spread. */
const shown = (p) =>
  p.evaluate(() => {
    const c = document.querySelector(".center canvas");
    let spread = 0;
    if (c && c.width > 0) {
      const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
      let sum = 0, sq = 0;
      for (let i = 0; i < d.length; i += 4) {
        const l = 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
        sum += l;
        sq += l * l;
      }
      const n = d.length / 4;
      spread = Math.sqrt(sq / n - (sum / n) ** 2);
    }
    return {
      fatal: document.querySelector(".fatal h1")?.textContent ?? null,
      effects: [...document.querySelectorAll("nav.effects button, .chips button")].map((b) => b.textContent),
      on: document.querySelector("nav.effects button.on, .chips button.on")?.textContent ?? null,
      saved: JSON.parse(localStorage.getItem("lumen.session") ?? "null")?.effectId ?? null,
      host: window.__lumenTest ? window.__lumenTest.liveHost() !== null : null,
      spread,
    };
  });

try {
  const desk = await openWithout(DESKTOP, noFloats, "fluid");
  const before = await shown(desk.page);
  // One past the forges shown (Alien Forge is the ninth without Fluid Lab): nothing happens.
  await desk.page.keyboard.press("0");
  await desk.page.waitForTimeout(800);
  const after = await shown(desk.page);
  const phone = await openWithout(PHONE, noFloats, "fluid");
  const chips = await shown(phone.page);
  const errors = [...desk.errors, ...phone.errors];
  await desk.ctx.close();
  await phone.ctx.close();
  check(
    !before.fatal && before.effects.length === 9 && !before.effects.includes("Fluid Lab") && before.on === "Gradient Lab" &&
      before.saved === "gradient" && before.host === false && before.spread > 8 &&
      after.saved === "gradient" && after.on === "Gradient Lab" &&
      chips.effects.length === 8 && !chips.effects.includes("Fluid") && chips.on === "Gradient" && errors.length === 0,
    `without float targets Fluid Lab is hidden (desktop ${before.effects.length} tabs on ${before.on}, after key 0 on ${after.on}; ` +
      `phone ${chips.effects.length} chips on ${chips.on}${errors.length ? `; errors: ${errors.join(" | ")}` : ""})`,
  );
} catch (e) {
  check(false, `without float targets Fluid Lab is hidden: ${String(e.message).split("\n")[0]}`);
}

try {
  const desk = await openWithout(DESKTOP, brokenFloats, "gradient");
  const s = await shown(desk.page);
  const errors = desk.errors;
  await desk.ctx.close();
  const expected = errors.length === 1 && errors[0].startsWith("Fluid Lab unavailable");
  check(
    !s.fatal && s.effects.length === 9 && !s.effects.includes("Fluid Lab") && s.on === "Gradient Lab" && s.host === false && s.spread > 8 && expected,
    `a Fluid Lab that can't start leaves the rest working (${s.fatal ? `fatal screen: ${s.fatal}` : `${s.effects.length} tabs on ${s.on}, spread ${s.spread.toFixed(1)}`}; ` +
      `${errors.length} console error(s)${errors.length ? `: ${errors.map((t) => t.split("\n")[0]).join(" | ")}` : ""})`,
  );
} catch (e) {
  check(false, `a Fluid Lab that can't start leaves the rest working: ${String(e.message).split("\n")[0]}`);
}

check(errs.length === 0, `no console errors${errs.length ? ": " + errs.join(" | ") : ""}`);
await browser.close();
console.log(failures.length ? `\n${failures.length} check(s) failed` : "\nall checks passed");
process.exit(failures.length ? 1 : 0);
