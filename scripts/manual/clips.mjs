// The manual's clips (docs/manual.md, "Clips"): short loops of the things that move, as
// manual/shots/clip-*.mp4 with a poster clip-*.jpg. `ONLY=clips npm run manual:shots` makes them.
//
//  - one clip for each forge motion dial at speed 1 on the forge's start look, and for each
//    Animation Forge shape, encoded by the app's own video export (the test hook's video());
//  - one for each Fluid Lab material, stirred with the mouse and recorded off the main image
//    (the hook's recordCanvas: the app's encoder, an MP4).
// The pure parts (the list of clips) come first so Vitest covers them; the job needs the browser.
import { mkdirSync, rmSync, existsSync, writeFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { launch } from "./capture.mjs";

const SIZE = 720;
/** The clip's loop length, s (every look sets Loop length to this). */
const LOOP = 4;
export const MAX_BYTES = 2_500_000;
/** video()'s last argument multiplies the export's target bitrate (codec.ts videoBitrate: about 9 Mbps
 *  at 720x720 at 1), it is not bits a second; 0.3 is about 2.7 Mbps, 1.4 MB for 4 s. */
const BITRATE_FACTOR = 0.3;
export const MATERIALS = ["Water", "Honey", "Ketchup", "Oobleck", "Toothpaste", "Slime"];

const set = (look, params) => ({ ...look, params: { ...look.params, loop: LOOP, ...params } });

/** The Animation Forge shapes, as motion.ts numbers them, with the dial each moves. */
const SHAPES = { sway: [1, "warp"], cycle: [2, "rot"], pulse: [3, "scale"], wander: [4, "turb"] };

/** The forge dials that move on their own, with what each needs to be shown. */
const DIALS = [
  ["gradient", "mFlow"], ["gradient", "mEvolve"],
  ["spheroids", "mFloat"], ["spheroids", "mLight"],
  ["textures", "mEvolve"], ["textures", "mColor"], ["textures", "mDive"],
  ["fractals", "mColor"], ["fractals", "mOrbit", { julia: 1 }],
  ["streaks", "mFall"], ["streaks", "mFlicker"],
  ["alien", "mDrift"], ["alien", "mLight", { lightEl: 35 }],
];

/** { id, effect, key, look(lookOf) }: lookOf(id) is a forge's start look. */
export const CLIPS = [
  ...DIALS.map(([effect, key, extra = {}]) => ({
    id: `clip-${effect}-${key}`,
    effect,
    key,
    look: (lookOf) => set(lookOf(effect), { ...extra, [key]: 1 }),
  })),
  ...Object.entries(SHAPES).map(([name, [shape, key]]) => ({
    id: `clip-shape-${name}`,
    effect: "animate",
    key,
    look: (lookOf) => {
      const base = set(lookOf("textures"), {});
      const moves = { [key]: { shape, amount: 0.3, speed: 1, offset: 0 } };
      const animate = lookOf("animate");
      return { ...animate, params: { ...animate.params, look: JSON.stringify(base), name: "Texture Forge", loop: LOOP, loopMode: 0, moves: JSON.stringify(moves) } };
    },
  })),
];

export const fluidId = (material) => `clip-fluid-${material.toLowerCase()}`;

/** The stir: a figure-eight over the middle 60% of the image; u runs 0..1, the result is [fx, fy]
 *  in 0..1 of the image box. */
export function figureEight(u, reach = 0.3) {
  const a = 2 * Math.PI * u;
  return [0.5 + reach * Math.sin(a), 0.5 + reach * Math.sin(2 * a)];
}

/** How long each material's stir takes, s, and how far it reaches from the middle (default 4 s over
 *  the middle 60%). Oobleck stiffens the faster it is stirred, so the 4 s eight barely moves it; a
 *  slow one (8 s) goes through, and the clip is that long. */
export const STIR = { Oobleck: { seconds: 8 } };
export const stirOf = (material) => ({ seconds: 4, reach: 0.3, ...STIR[material] });

/** Records `seconds` of the main image's canvas (copied to a 720-px square, so the file's size is
 *  fixed) while `during(page)` runs, as an MP4 made by the app's own encoder (the hook's
 *  recordCanvas), so it has a real duration; returns the bytes. Afterwards window.__clipLast is the
 *  last frame as a JPEG data URL. */
export async function recordCanvas(page, seconds, during, selector = ".center canvas") {
  await page.evaluate(
    async ([sel, size, factor]) => {
      const src = document.querySelector(sel);
      const copy = document.createElement("canvas");
      copy.width = copy.height = size;
      const cx = copy.getContext("2d");
      const side = Math.min(src.width, src.height);
      let live = true;
      const draw = () => {
        cx.drawImage(src, (src.width - side) / 2, (src.height - side) / 2, side, side, 0, 0, size, size);
        if (live) requestAnimationFrame(draw);
      };
      draw();
      window.__clip = { copy, stop: () => (live = false), rec: await window.__lumenTest.recordCanvas(copy, 30, factor) };
    },
    [selector, SIZE, BITRATE_FACTOR],
  );
  const t0 = Date.now();
  await during(page);
  const left = seconds * 1000 - (Date.now() - t0);
  if (left > 0) await page.waitForTimeout(left);
  const b64 = await page.evaluate(async () => {
    const { rec, stop, copy } = window.__clip;
    window.__clipLast = copy.toDataURL("image/jpeg", 0.9);
    const v = await rec.stop();
    stop();
    const buf = new Uint8Array(await (await fetch(v.url)).arrayBuffer());
    let s = "";
    for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode(...buf.subarray(i, i + 0x8000));
    return btoa(s);
  });
  return Buffer.from(b64, "base64");
}

/** Why a clip's file can't be kept (empty, or over MAX_BYTES), or null. */
export function clipFileProblem(file, bytes) {
  if (!bytes.length) return `${file} came out empty`;
  if (bytes.length > MAX_BYTES) return `${file} is ${bytes.length} bytes, over ${MAX_BYTES}`;
  return null;
}
/** Writes a clip and then its poster ([[file, bytes], ...] in that order), checking every file
 *  first: a failed or oversized clip never replaces a good one that shots.json still lists, and
 *  the poster is written only once its clip has passed. */
const write = (outDir, files) => {
  for (const [file, bytes] of files) {
    const problem = clipFileProblem(file, bytes);
    if (problem) throw new Error(problem);
  }
  for (const [file, bytes] of files) writeFileSync(join(outDir, file), bytes);
};
const dropStale = (outDir, ...files) => {
  for (const f of files) if (existsSync(join(outDir, f))) rmSync(join(outDir, f));
};
const dataBytes = (url) => Buffer.from(url.split(",")[1], "base64");

export default async function clips({ outDir }) {
  mkdirSync(outDir, { recursive: true });
  const made = {};
  const s = await launch({ device: "desktop", seed: 1 });
  try {
    const check = (what) => {
      if (s.errors.length) throw new Error(`${what}: page errors: ${s.errors.join(" | ")}`);
    };
    check("clips, on opening");
    const defaults = {};
    for (const id of ["gradient", "spheroids", "textures", "fractals", "streaks", "animate", "fluid", "alien"]) {
      defaults[id] = JSON.parse(JSON.stringify(await s.page.evaluate((i) => window.__lumenTest.defaultLook(i), id)));
    }
    const lookOf = (id) => defaults[id];

    // ----- encoded by the app -----
    for (const clip of CLIPS) {
      const look = clip.look(lookOf);
      if (clip.effect !== "animate") {
        const shown = await s.page.evaluate(([l, k]) => window.__lumenTest.shows(l, k), [look, clip.key]);
        if (!shown) throw new Error(`${clip.id}: ${clip.key} is hidden in this look`);
      }
      const r = await s.page.evaluate(async ([l, factor]) => {
        const t = window.__lumenTest;
        t.open(l);
        await new Promise((res) => setTimeout(res, 600));
        const v = await t.video({ format: "mp4", edge: 720, fps: 30, loops: 1 }, { w: 1, h: 1 }, factor);
        const bytes = new Uint8Array(await (await fetch(v.url)).arrayBuffer());
        let s = "";
        for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
        const poster = await t.renderLook(l, 720, 720, 0);
        return { b64: btoa(s), ext: v.ext, w: v.w, h: v.h, count: v.count, poster, mime: v.mime };
      }, [look, BITRATE_FACTOR]);
      check(clip.id);
      const file = `${clip.id}.${r.ext}`;
      write(outDir, [[file, Buffer.from(r.b64, "base64")], [`${clip.id}.jpg`, dataBytes(r.poster)]]);
      dropStale(outDir, `${clip.id}.${r.ext === "mp4" ? "webm" : "mp4"}`);
      made[clip.id] = { file, poster: `${clip.id}.jpg`, kind: "clip", w: r.w, h: r.h, markers: 0, device: "desktop" };
      console.log(`      ${clip.id}  ${r.w}x${r.h} ${r.count} frames ${r.mime}  ${(statSync(join(outDir, file)).size / 1e6).toFixed(2)} MB`);
    }

    // ----- Fluid Lab, stirred and recorded -----
    for (const material of MATERIALS) {
      const id = fluidId(material);
      await s.page.evaluate((l) => window.__lumenTest.open(l), set(lookOf("fluid"), {}));
      await s.page.waitForTimeout(500);
      await s.page.locator(`.materials button:text-is("${material}")`).click();
      await s.page.waitForTimeout(500);
      const pressed = await s.page.locator(".materials button.on").innerText();
      if (pressed !== material) throw new Error(`${id}: the pressed material is ${pressed}`);
      const box = await s.page.locator(".center canvas").boundingBox();
      if (!box || Math.abs(box.width - box.height) > 2) throw new Error(`${id}: the main image isn't square (${box && `${box.width}x${box.height}`})`);
      const stir = stirOf(material);
      const bytes = await recordCanvas(s.page, stir.seconds + 0.5, async (page) => {
        const at = (u) => {
          const [fx, fy] = figureEight(u, stir.reach);
          return [box.x + box.width * fx, box.y + box.height * fy];
        };
        await page.mouse.move(...at(0));
        await page.mouse.down();
        const t0 = Date.now();
        for (;;) {
          const u = (Date.now() - t0) / (stir.seconds * 1000);
          if (u >= 1) break;
          await page.mouse.move(...at(u));
        }
        await page.mouse.up();
      });
      check(id);
      const poster = await s.page.evaluate(() => window.__clipLast);
      write(outDir, [[`${id}.mp4`, bytes], [`${id}.jpg`, dataBytes(poster ?? "data:,")]]);
      dropStale(outDir, `${id}.webm`);
      made[id] = { file: `${id}.mp4`, poster: `${id}.jpg`, kind: "clip", w: SIZE, h: SIZE, markers: 0, device: "desktop" };
      console.log(`      ${id}  ${SIZE}x${SIZE} mp4  ${(bytes.length / 1e6).toFixed(2)} MB`);
    }
  } finally {
    await s.browser.close();
  }
  return made;
}
