// Takes the user manual's screenshots from the web build (docs/manual.md, "Screenshots and clips").
//
//   npm run build:web && npm run manual:shots
//   ONLY=tour,ring npm run manual:shots     retakes just those
//
// CHROME_PATH picks the browser (on Windows, Edge). ONLY takes chapter ids, each a shot module
// scripts/manual/shots/<id>.mjs, and the pseudo-ids in JOBS below. Writes the pictures into
// manual/shots/ and merges their entries into manual/shots/shots.json, keeping the others. A failed
// check, or any page or console error, stops the run, names the shot and exits 1 (the shots taken
// before it are kept).
//
// A shot module's default export is a list of runs, each a fresh browser page whose shots share it
// in order:
//   [{ device: "desktop" | "phone" | "tablet", seed?: number, init?: { [localStorage key]: value },
//      viewport?: { width, height }, http?: true, shots: Shot[] }]
// viewport replaces the device's window size for that run (a 900 px window, say); http loads the
// build over http from 127.0.0.1, for a run that needs a real origin (the origin-private file
// system). (Shot: see scripts/manual/capture.mjs.)
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { DEVICES, launch, shoot } from "./manual/capture.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const MODULES = join(ROOT, "scripts", "manual", "shots");
const OUT = join(ROOT, "manual", "shots");
const INDEX = join(OUT, "shots.json");

/** Pseudo-ids: jobs that make pictures their own way. Each is a module whose default export is
 *  async ({ outDir }) => ({ [id]: ShotInfo }), throwing "<id>: <reason>" to fail (capture.mjs has
 *  launch and shoot). */
const JOBS = {
  strips: "./manual/strips.mjs",
  clips: "./manual/clips.mjs",
};
const PLANNED = [];

const fail = (msg) => {
  console.log(`FAIL  ${msg}`);
  process.exit(1);
};

// ---------- what to take ----------
const chapters = existsSync(MODULES) ? readdirSync(MODULES).filter((f) => f.endsWith(".mjs")).map((f) => f.slice(0, -4)).sort() : [];
const ONLY = (process.env.ONLY || "").split(",").map((s) => s.trim()).filter(Boolean);
for (const id of ONLY) {
  if (chapters.includes(id) || id in JOBS) continue;
  fail(PLANNED.includes(id) ? `${id} isn't built yet` : `no shot module scripts/manual/shots/${id}.mjs`);
}
const want = (id) => !ONLY.length || ONLY.includes(id);

const modules = [];
const seen = new Map();
for (const id of chapters.filter(want)) {
  const runs = (await import(pathToFileURL(join(MODULES, `${id}.mjs`)).href)).default;
  if (!Array.isArray(runs)) fail(`shots/${id}.mjs: the default export must be a list of runs`);
  runs.forEach((run, r) => {
    const where = `shots/${id}.mjs run ${r + 1}`;
    if (!run || !(run.device in DEVICES)) fail(`${where}: device must be one of ${Object.keys(DEVICES).join(", ")}`);
    if (!Array.isArray(run.shots)) fail(`${where}: needs a shots list`);
    if (run.viewport !== undefined && !(run.viewport?.width > 0 && run.viewport?.height > 0)) fail(`${where}: viewport must be { width, height }`);
    for (const shot of run.shots) {
      if (typeof shot?.id !== "string" || !/^[a-z0-9][a-z0-9-]*$/.test(shot.id)) fail(`${where}: bad shot id ${JSON.stringify(shot?.id)} (a-z, 0-9 and -)`);
      if (typeof shot.check !== "function") fail(`${where}: shot ${shot.id} needs a check`);
      if (seen.has(shot.id)) fail(`shot ${shot.id} is in both ${seen.get(shot.id)} and shots/${id}.mjs`);
      seen.set(shot.id, `shots/${id}.mjs`);
    }
  });
  modules.push({ id, runs });
}
const jobs = Object.keys(JOBS).filter(want);

// ---------- taking them ----------
mkdirSync(OUT, { recursive: true });
let index = {};
if (existsSync(INDEX)) {
  try {
    index = JSON.parse(readFileSync(INDEX, "utf8"));
  } catch (e) {
    fail(`manual/shots/shots.json can't be read (${e.message}); delete it and take every shot again`);
  }
}
const made = {};
let failure = null;

outer: for (const { id, runs } of modules) {
  for (const [r, run] of runs.entries()) {
    let s = null;
    try {
      s = await launch({ device: run.device, seed: run.seed ?? 1, init: run.init, viewport: run.viewport, http: run.http === true }).catch((e) => {
        throw new Error(`shots/${id}.mjs run ${r + 1} (${run.device}): ${e.message}`);
      });
      const errorsIn = (what) => {
        if (s.errors.length) throw new Error(`${what}: page errors: ${s.errors.join(" | ")}`);
      };
      errorsIn(`shots/${id}.mjs run ${r + 1} (${run.device}), on opening`);
      for (const shot of run.shots) {
        // shoot() fails before writing on a page error; one after it still fails the run, but
        // the file it wrote is indexed first, so the file and its entry always agree.
        const info = await shoot(s.page, shot, OUT);
        made[shot.id] = info;
        errorsIn(`shot ${shot.id}`);
        console.log(`ok    ${shot.id}  ${info.w}×${info.h} ${run.device}${info.markers ? `, ${info.markers} marker${info.markers === 1 ? "" : "s"}` : ""}`);
      }
    } catch (e) {
      failure = e.message;
      break outer;
    } finally {
      await s?.browser.close();
    }
  }
}

if (!failure) {
  for (const job of jobs) {
    try {
      const run = (await import(new URL(JOBS[job], import.meta.url).href)).default;
      const entries = await run({ outDir: OUT });
      for (const [id, info] of Object.entries(entries)) {
        made[id] = info;
        console.log(`ok    ${id}`);
      }
    } catch (e) {
      failure = e.message;
      break;
    }
  }
}

// ---------- the index ----------
const n = Object.keys(made).length;
if (n) {
  const merged = { ...index, ...made };
  const sorted = Object.fromEntries(Object.keys(merged).sort().map((k) => [k, merged[k]]));
  writeFileSync(INDEX, JSON.stringify(sorted, null, 2) + "\n");
}
if (failure) fail(`${failure}${n ? ` (${n} shots taken before it are kept)` : ""}`);
console.log(`${n} shots ok`);
