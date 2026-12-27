// The manual's capture machinery (docs/manual.md, "Screenshots and clips"): a seeded browser on the
// web build, a wait for the views to settle, and a checked, marked screenshot.
//
// A Shot (scripts/manual/shots/<chapter>.mjs) is declarative:
//   { id, setup?, check, clip?, margin?, markers?, highlight?, format?, moving? }
//   id         the shot's id and file name (<id>.png or <id>.jpg in manual/shots/)
//   setup      async (page) => {}: puts the app in the state the picture shows
//   check      async (page) => true | "why not": confirms the app shows what the picture claims
//   clip       a selector, or a list of them: the picture is that element's box (or the box round
//              all of theirs) plus `margin` px (default 12); else the whole window
//   markers    numbered circles, in order: a selector, or { sel, at?, dx?, dy? } where `at` is
//              "center" (default), "top", "bottom", "left", "right", "top-left", "top-right",
//              "bottom-left" or "bottom-right" (inside the box), and dx/dy nudge it in CSS px
//   highlight  selectors to draw an outline round
//   format     "png" or "jpeg" (default PNG for a clip, JPEG for the window)
//   moving     true for a picture of something meant to be moving (a playing look): the shot
//              waits QUIET_MS instead of for the views to settle. Without it, views that keep
//              drawing for 10 s fail the shot ("didn't settle"), so no picture is taken mid-motion.
// Selectors are Playwright selectors (CSS, plus :has-text() and the like); each marks its first
// match, and one that matches nothing, or nothing shown, fails the shot. A page or console error
// before the picture is written fails the shot too, and then nothing is written.
import { chromium } from "playwright";
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
export const APP = join(ROOT, "dist-web", "index.html");
export const APP_URL = pathToFileURL(APP).href + "#test";

/** The web build served over http on 127.0.0.1, for runs that need a real origin: the
 *  origin-private file system, which the stills tests' folder lives in, isn't there for a file://
 *  page. One server for the whole capture, unref'd so it doesn't keep the process alive. */
let httpBase = null;
async function httpUrl() {
  if (httpBase) return httpBase;
  const html = readFileSync(APP);
  const server = createServer((req, res) => {
    if (req.url === "/favicon.ico") return res.writeHead(204).end();
    if (req.url.split(/[?#]/)[0] !== "/") return res.writeHead(404).end();
    res.writeHead(200, { "content-type": "text/html; charset=utf-8" }).end(html);
  });
  await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
  server.unref();
  return (httpBase = `http://127.0.0.1:${server.address().port}/`);
}

/** The browser contexts of the devices the manual shows. A tablet is a touch screen whose short
 *  side is 600 px or more (src/device.ts): the desktop layout, with a Phone layout button. */
export const DEVICES = {
  desktop: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 },
  phone: { viewport: { width: 390, height: 844 }, screen: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true },
  tablet: { viewport: { width: 1024, height: 768 }, screen: { width: 1024, height: 768 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
};

/** How wide the site shows a picture at most (manual/site/manual.css: .main, the phone frame). */
const SHOWN_WIDTH = { desktop: 888, phone: 272, tablet: 888 };
/** A phone on its side is drawn in a wider, sideways phone (manual.css: .phone.landscape .frame). */
const SHOWN_WIDTH_SIDEWAYS = 546;
/** The marker and outline color: the site's accent, as on the numbered list after a shot. */
const ACCENT = "#ffb547";
const INK = "#1a1206";

/** Replaces Math.random with mulberry32(seed), before the app's scripts run. */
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

/** Fills localStorage on the page's first load only, so a reload keeps what the app wrote. */
function fillStorage(entries) {
  try {
    if (sessionStorage.getItem("manual.init")) return;
    sessionStorage.setItem("manual.init", "1");
    for (const [k, v] of entries) localStorage.setItem(k, v);
  } catch {
    // about:blank has no storage; the app's page does.
  }
}

/** The device each page from launch() was opened as, and its list of page and console errors. */
const deviceOf = new WeakMap();
const errorsOf = new WeakMap();

/**
 * A fresh browser and page on the web build with the #test hook, waiting until the app has drawn
 * its ring. `init` maps localStorage keys to values (anything but a string is stored as JSON).
 * `viewport` ({ width, height }) replaces the device's window size, and its screen size where the
 * device has one (a small desktop window, a phone on its side). `http` loads the build over http
 * from 127.0.0.1 rather than from its file (see httpUrl). Page errors and console errors collect in
 * `errors`. Close `browser` when done.
 */
export async function launch({ device = "desktop", seed = 1, init, viewport, http = false } = {}) {
  const base = DEVICES[device];
  if (!base) throw new Error(`unknown device ${device}`);
  if (viewport && !(viewport.width > 0 && viewport.height > 0)) throw new Error(`viewport must be { width, height } in px, not ${JSON.stringify(viewport)}`);
  const spec = viewport ? { ...base, viewport, ...(base.screen ? { screen: viewport } : {}) } : base;
  if (!existsSync(APP)) throw new Error("dist-web/index.html is missing: run npm run build:web first");
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
  try {
    const context = await browser.newContext({ ...spec, acceptDownloads: true });
    await context.addInitScript(seedRandom, seed);
    // A desktop in the manual has a mouse, whatever this PC has: with a touch screen attached the app
    // says "pinch" for "scroll" and its badge "touch input".
    if (!spec.hasTouch) await context.addInitScript(() => Object.defineProperty(Navigator.prototype, "maxTouchPoints", { get: () => 0 }));
    if (init) {
      const entries = Object.entries(init).map(([k, v]) => [k, typeof v === "string" ? v : JSON.stringify(v)]);
      await context.addInitScript(fillStorage, entries);
    }
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    await page.goto(http ? (await httpUrl()) + "#test" : APP_URL);
    await page
      .waitForFunction(() => !!window.__lumenTest && window.__lumenTest.ring().length > 0 && window.__lumenTest.draws() > 0, null, { timeout: 20000 })
      .catch(() => {
        throw new Error(`the app didn't start${errors.length ? ": " + errors.join(" | ") : ""}`);
      });
    if (!(await settle(page))) throw new Error("the app didn't settle after opening: its views kept drawing for 10 s");
    deviceOf.set(page, device);
    errorsOf.set(page, errors);
    return { browser, context, page, errors };
  } catch (e) {
    await browser.close();
    throw e;
  }
}

/** How long the draw count must stay the same, besides 3 frames: the ring regrows 220 ms after
 *  the main image changes (useLumen), so 3 frames alone could end before it starts. */
const QUIET_MS = 400;

/** Waits until __lumenTest.draws() stays the same across 3 animation frames and QUIET_MS: true
 *  once it has, false if the views were still drawing after 10 s (a look that keeps playing). */
export async function settle(page) {
  return page.evaluate(
    (quiet) =>
      new Promise((done) => {
        const start = performance.now();
        let last = -1, frames = 0, since = start;
        const tick = (now) => {
          const d = window.__lumenTest.draws();
          if (d !== last) [last, frames, since] = [d, 0, now];
          else frames++;
          if (frames >= 3 && now - since >= quiet) done(true);
          else if (now - start > 10000) done(false);
          else requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }),
    QUIET_MS,
  );
}

/** The first match of sel, shown: its box in CSS px, or an error naming what. */
async function boxOf(page, sel, what) {
  const loc = page.locator(sel).first();
  if ((await loc.count()) === 0) throw new Error(`${what} ${sel} matches nothing`);
  const box = await loc.boundingBox({ timeout: 2000 }).catch(() => null);
  if (!box || box.width === 0 || box.height === 0) throw new Error(`${what} ${sel} isn't shown`);
  return box;
}

/** The box round the first match of each selector (one selector or a list of them). */
async function unionBox(page, sels, what) {
  const boxes = [];
  for (const sel of [sels].flat()) boxes.push(await boxOf(page, sel, what));
  if (!boxes.length) throw new Error(`${what} is an empty list`);
  const x = Math.min(...boxes.map((b) => b.x)), y = Math.min(...boxes.map((b) => b.y));
  const r = Math.max(...boxes.map((b) => b.x + b.width)), btm = Math.max(...boxes.map((b) => b.y + b.height));
  return { x, y, width: r - x, height: btm - y };
}

/** A marker's place in its box, as fractions across and down. */
const PLACES = {
  center: [0.5, 0.5], top: [0.5, 0], bottom: [0.5, 1], left: [0, 0.5], right: [1, 0.5],
  "top-left": [0, 0], "top-right": [1, 0], "bottom-left": [0, 1], "bottom-right": [1, 1],
};
/** Where a marker's center goes: its place in the box, kept pad px inside the edges it names. */
function markerPoint(box, at = "center", pad) {
  const f = PLACES[at];
  if (!f) throw new Error(`marker place ${at} isn't one of ${Object.keys(PLACES).join(", ")}`);
  const along = (start, size, k) => (k === 0.5 ? start + size / 2 : k === 0 ? start + Math.min(pad, size / 2) : start + size - Math.min(pad, size / 2));
  return [along(box.x, box.width, f[0]), along(box.y, box.height, f[1])];
}

/** Draws the markers and outlines in an overlay that can't move the app's layout. */
function drawOverlay({ markers, outlines, size, ring, accent, ink }) {
  document.getElementById("manual-overlay")?.remove();
  const root = document.createElement("div");
  root.id = "manual-overlay";
  root.setAttribute("aria-hidden", "true");
  root.style.cssText = "position:fixed;inset:0;pointer-events:none;z-index:2147483647;overflow:hidden;contain:strict;";
  for (const b of outlines) {
    const o = document.createElement("div");
    const g = ring + 3;
    o.style.cssText =
      `position:absolute;left:${b.x - g}px;top:${b.y - g}px;width:${b.width + 2 * g}px;height:${b.height + 2 * g}px;` +
      `box-sizing:border-box;border:${ring}px solid ${accent};border-radius:${ring + 4}px;` +
      "box-shadow:0 0 0 1.5px rgba(0,0,0,.7),inset 0 0 0 1.5px rgba(0,0,0,.7);";
    root.appendChild(o);
  }
  markers.forEach(([x, y], i) => {
    const m = document.createElement("div");
    m.textContent = String(i + 1);
    m.style.cssText =
      `position:absolute;left:${x - size / 2}px;top:${y - size / 2}px;width:${size}px;height:${size}px;` +
      `box-sizing:border-box;border-radius:50%;background:${accent};color:${ink};border:2px solid ${ink};` +
      `display:grid;place-items:center;font:700 ${Math.round(size * 0.54)}px/1 system-ui,"Segoe UI",sans-serif;` +
      "box-shadow:0 0 0 2px rgba(255,255,255,.9),0 2px 8px rgba(0,0,0,.55);";
    root.appendChild(m);
  });
  document.documentElement.appendChild(root);
}

/** A PNG's or JPEG's size in pixels. */
function imageSize(buf) {
  if (buf.readUInt32BE(0) === 0x89504e47) return [buf.readUInt32BE(16), buf.readUInt32BE(20)];
  for (let i = 2; i + 9 < buf.length; ) {
    if (buf[i] !== 0xff) throw new Error("not a JPEG");
    const marker = buf[i + 1];
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) return [buf.readUInt16BE(i + 7), buf.readUInt16BE(i + 5)];
    i += 2 + buf.readUInt16BE(i + 2);
  }
  throw new Error("no JPEG frame header");
}

/**
 * Takes one shot (see the top of this file): setup, settle, check, overlay, screenshot. Writes
 * <outDir>/<id>.png or .jpg and returns its ShotInfo, with w and h in CSS px. Any failure throws
 * "shot <id>: <reason>".
 */
export async function shoot(page, shot, outDir) {
  try {
    if (shot.setup) await shot.setup(page);
    if (shot.moving) await page.waitForTimeout(QUIET_MS);
    else if (!(await settle(page))) throw new Error("didn't settle: the views kept drawing for 10 s (a shot meant to be moving needs moving: true)");
    const ok = await shot.check(page);
    if (ok !== true) throw new Error(typeof ok === "string" && ok ? ok : `its check gave ${JSON.stringify(ok)}`);

    const view = page.viewportSize();
    const device = deviceOf.get(page) ?? ((await page.evaluate(() => matchMedia("(pointer: coarse)").matches)) ? "phone" : "desktop");
    const scale = await page.evaluate(() => devicePixelRatio);
    let clip = null;
    if (shot.clip) {
      const b = await unionBox(page, shot.clip, "clip");
      const m = shot.margin ?? 12;
      const x = Math.max(0, Math.floor(b.x - m)), y = Math.max(0, Math.floor(b.y - m));
      const r = Math.min(view.width, Math.ceil(b.x + b.width + m)), btm = Math.min(view.height, Math.ceil(b.y + b.height + m));
      clip = { x, y, width: r - x, height: btm - y };
    }
    const area = clip ?? { x: 0, y: 0, ...view };

    // Markers sized to read at about 22 px where the site shows the picture.
    const sideways = device === "phone" && view.width > view.height;
    const shown = Math.min(1, (sideways ? SHOWN_WIDTH_SIDEWAYS : SHOWN_WIDTH[device]) / area.width);
    const size = Math.round(Math.min(36, Math.max(22, 22 / shown)));
    const ring = size >= 30 ? 4 : 3;
    const points = [];
    for (const [i, mk] of (shot.markers ?? []).entries()) {
      const spec = typeof mk === "string" ? { sel: mk } : mk;
      const b = await boxOf(page, spec.sel, `marker ${i + 1}`);
      const [x, y] = markerPoint(b, spec.at, size / 2 + 5);
      const p = [x + (spec.dx ?? 0), y + (spec.dy ?? 0)];
      if (p[0] < area.x || p[0] > area.x + area.width || p[1] < area.y || p[1] > area.y + area.height) {
        throw new Error(`marker ${i + 1} (${spec.sel}) falls outside the picture`);
      }
      points.push(p);
    }
    const outlines = [];
    for (const sel of shot.highlight ?? []) outlines.push(await boxOf(page, sel, "highlight"));

    const format = shot.format ?? (shot.clip ? "png" : "jpeg");
    if (!["png", "jpeg"].includes(format)) throw new Error(`format ${format} isn't png or jpeg`);
    let buf;
    await page.evaluate(drawOverlay, { markers: points, outlines, size, ring, accent: ACCENT, ink: INK });
    try {
      buf = await page.screenshot({ type: format, ...(format === "jpeg" ? { quality: 90 } : {}), ...(clip ? { clip } : {}), animations: "disabled" });
    } finally {
      await page.evaluate(() => document.getElementById("manual-overlay")?.remove());
    }
    // Checked before writing: a shot that fails leaves the old file, as it leaves the old entry.
    const errors = errorsOf.get(page) ?? [];
    if (errors.length) throw new Error(`page errors: ${errors.join(" | ")}`);

    const ext = format === "png" ? "png" : "jpg";
    const file = `${shot.id}.${ext}`;
    writeFileSync(join(outDir, file), buf);
    // A retake in the other format leaves no stale file behind.
    const other = join(outDir, `${shot.id}.${ext === "png" ? "jpg" : "png"}`);
    if (existsSync(other)) rmSync(other);
    const [pw, ph] = imageSize(buf);
    return { file, kind: "image", w: Math.round(pw / scale), h: Math.round(ph / scale), markers: points.length, device };
  } catch (e) {
    throw new Error(`shot ${shot.id}: ${e.message}`);
  }
}
