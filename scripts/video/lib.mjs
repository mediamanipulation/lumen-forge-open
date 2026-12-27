// The video's recording machinery: a browser on the web build at a real device scale (so the
// screencast's frames are sharp), a Recorder that keeps the screencast's frames and the captions'
// times for each segment, and a Director that moves a visible pointer, clicks, taps and outlines.
// scripts/video/encode.mjs puts the segments together. See scripts/video/README.md.
import { chromium } from "playwright";
import { existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
export const OUT = join(ROOT, "dist-video");
export const FRAMES = join(OUT, "frames");
const APP = join(ROOT, "dist-web", "index.html");
const APP_URL = pathToFileURL(APP).href + "#test";

/** The windows the video shows: CSS px, and the device scale the frames are recorded at. */
export const STAGES = {
  // 1440 x 760 at 1.25 is 1800 x 950 px: the app's frame in a 1920 x 1080 picture.
  desktop: { width: 1440, height: 760, scale: 1.25 },
  phone: { width: 390, height: 844, scale: 2 },
};

/** What hidden Edge's window adds round the page at scale 1.25, CSS px (measured; openStage checks). */
const WINDOW_FRAME = [24, 92];

/** Replaces Math.random with mulberry32(seed), before the app's scripts run (as the manual does). */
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

/** In the page: a pointer that follows the mouse, a ring where it presses, a dot where a finger
 *  touches, and outlines. All in one overlay that takes no input and can't move the layout. */
function installKit(touch) {
  const ACCENT = "#ffb547";
  const make = () => {
    if (document.getElementById("vid-kit") || !document.documentElement) return;
    const root = document.createElement("div");
    root.id = "vid-kit";
    root.setAttribute("aria-hidden", "true");
    root.style.cssText = "position:fixed;inset:0;pointer-events:none;z-index:2147483647;overflow:hidden;contain:strict;";
    const boxes = document.createElement("div");
    root.appendChild(boxes);
    const cursor = document.createElement("div");
    cursor.style.cssText = "position:absolute;left:0;top:0;width:28px;height:28px;transform:translate(-100px,-100px);will-change:transform;";
    cursor.innerHTML = touch
      ? `<div style="position:absolute;left:-22px;top:-22px;width:44px;height:44px;border-radius:50%;background:rgba(255,255,255,.35);border:2px solid rgba(255,255,255,.9);box-shadow:0 0 0 1.5px rgba(0,0,0,.45);opacity:0;transition:opacity .12s" id="vid-finger"></div>`
      : `<svg width="28" height="28" viewBox="0 0 28 28"><path d="M3 2 L3 22 L8.6 17.2 L12.4 25.6 L16 24 L12.3 15.8 L19.6 15.4 Z" fill="#fff" stroke="#111" stroke-width="1.6" stroke-linejoin="round"/></svg>`;
    root.appendChild(cursor);
    document.documentElement.appendChild(root);
    const ripple = (x, y) => {
      const r = document.createElement("div");
      r.style.cssText = `position:absolute;left:${x - 18}px;top:${y - 18}px;width:36px;height:36px;border-radius:50%;border:3px solid ${ACCENT};box-shadow:0 0 0 1.5px rgba(0,0,0,.5);`;
      root.appendChild(r);
      r.animate([{ transform: "scale(.3)", opacity: 1 }, { transform: "scale(1.5)", opacity: 0 }], { duration: 520, easing: "ease-out" }).onfinish = () => r.remove();
    };
    const place = (x, y) => (cursor.style.transform = `translate(${x}px,${y}px)`);
    if (!touch) {
      window.addEventListener("mousemove", (e) => place(e.clientX, e.clientY), true);
      window.addEventListener("mousedown", (e) => ripple(e.clientX, e.clientY), true);
    }
    window.__vid = {
      finger(x, y, down) {
        place(x, y);
        const f = document.getElementById("vid-finger");
        if (f) f.style.opacity = down ? "1" : "0";
        if (down === "tap") ripple(x, y);
      },
      outline(list, pad) {
        boxes.replaceChildren();
        for (const b of list) {
          const o = document.createElement("div");
          o.style.cssText =
            `position:absolute;left:${b.x - pad}px;top:${b.y - pad}px;width:${b.width + 2 * pad}px;height:${b.height + 2 * pad}px;` +
            `box-sizing:border-box;border:3px solid ${ACCENT};border-radius:10px;` +
            "box-shadow:0 0 0 1.5px rgba(0,0,0,.7),inset 0 0 0 1.5px rgba(0,0,0,.7),0 0 24px rgba(255,181,71,.35);";
          boxes.appendChild(o);
          o.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220 });
        }
      },
      clear() {
        for (const o of [...boxes.children]) o.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200 }).onfinish = () => o.remove();
      },
    };
  };
  make();
  document.addEventListener("DOMContentLoaded", make);
}

/**
 * A browser and page on the web build, ready to record: { browser, context, page, cdp, errors }.
 * The desktop is a real window at device scale 1.25 with no emulation (a screencast of an emulated
 * scale comes out at CSS size); the phone is Playwright's emulated phone, which the app needs to
 * see a coarse pointer and a small screen.
 */
export async function openStage({ kind = "desktop", seed = 1, init } = {}) {
  if (!existsSync(APP)) throw new Error("dist-web/index.html is missing: run npm run build:web first");
  const st = STAGES[kind];
  const phone = kind === "phone";
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || undefined,
    args: [`--force-device-scale-factor=${st.scale}`, `--window-size=${st.width + WINDOW_FRAME[0]},${st.height + WINDOW_FRAME[1]}`, "--hide-scrollbars"],
  });
  try {
    const context = await browser.newContext(
      phone
        ? { viewport: { width: st.width, height: st.height }, screen: { width: st.width, height: st.height }, deviceScaleFactor: st.scale, isMobile: true, hasTouch: true, acceptDownloads: true }
        : { viewport: null, acceptDownloads: true },
    );
    await context.addInitScript(seedRandom, seed);
    await context.addInitScript(installKit, phone);
    if (init) {
      const entries = Object.entries(init).map(([k, v]) => [k, typeof v === "string" ? v : JSON.stringify(v)]);
      await context.addInitScript((e) => {
        try {
          if (sessionStorage.getItem("vid.init")) return;
          sessionStorage.setItem("vid.init", "1");
          for (const [k, v] of e) localStorage.setItem(k, v);
        } catch {}
      }, entries);
    }
    const page = await context.newPage();
    const cdp = await context.newCDPSession(page);
    if (!phone) {
      const inner = await page.evaluate(() => [innerWidth, innerHeight]);
      if (inner[0] !== st.width || inner[1] !== st.height) throw new Error(`the page is ${inner.join(" x ")}, not ${st.width} x ${st.height}: adjust WINDOW_FRAME in scripts/video/lib.mjs`);
    }
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    await page.goto(APP_URL);
    await page.waitForFunction(() => !!window.__lumenTest && window.__lumenTest.ring().length > 0 && window.__lumenTest.draws() > 0, null, { timeout: 20000 });
    await settle(page);
    return { browser, context, page, cdp, errors, kind };
  } catch (e) {
    await browser.close();
    throw e;
  }
}

/** Waits until the app's views stop drawing (3 frames and 400 ms with no draw), 10 s at most. */
export function settle(page) {
  return page.evaluate(
    () =>
      new Promise((done) => {
        const start = performance.now();
        let last = -1, frames = 0, since = start;
        const tick = (now) => {
          const d = window.__lumenTest.draws();
          if (d !== last) [last, frames, since] = [d, 0, now];
          else frames++;
          if (frames >= 3 && now - since >= 400) done(true);
          else if (now - start > 10000) done(false);
          else requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }),
  );
}

const now = () => Date.now() / 1000;
const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));

/** Writes a segment that isn't recorded (rendered frames, or still pictures). */
export function writeSegment(seg) {
  mkdirSync(join(FRAMES, seg.name), { recursive: true });
  writeFileSync(join(FRAMES, seg.name, "segment.json"), JSON.stringify(seg));
}

/**
 * Keeps a page's screencast. begin(name, layout) starts a segment (the picture on screen is its
 * first frame), say() and title() mark what the encoder writes over it, end() writes
 * dist-video/frames/<name>/segment.json: { name, layout, duration, frames: [{ t, f }], captions:
 * [{ t0, t1, text }], titles: [{ t0, t1, text, sub }] }, times in seconds from the segment's start.
 */
export class Recorder {
  constructor(stage) {
    this.stage = stage;
    this.seg = null;
    this.last = null;
    this.writes = [];
    this.n = 0;
  }

  async start() {
    const st = STAGES[this.stage.kind];
    this.stage.cdp.on("Page.screencastFrame", (f) => {
      this.stage.cdp.send("Page.screencastFrameAck", { sessionId: f.sessionId }).catch(() => {});
      const buf = Buffer.from(f.data, "base64");
      this.last = { buf, ts: f.metadata.timestamp };
      if (this.seg) this.keep(buf, f.metadata.timestamp - this.seg.t0);
    });
    await this.stage.cdp.send("Page.startScreencast", {
      format: "jpeg",
      quality: 92,
      maxWidth: Math.round(st.width * st.scale),
      maxHeight: Math.round(st.height * st.scale),
      everyNthFrame: 1,
    });
    // A first frame comes once something is drawn.
    for (let i = 0; i < 40 && !this.last; i++) await sleep(50);
    if (!this.last) throw new Error("the screencast gave no frame");
  }

  keep(buf, t) {
    const f = `${this.seg.name}/${this.n++}.jpg`;
    this.seg.frames.push({ t: Math.max(0, +t.toFixed(4)), f });
    this.writes.push(writeFile(join(FRAMES, f), buf));
  }

  begin(name, layout) {
    if (this.seg) throw new Error(`segment ${this.seg.name} is still open`);
    const dir = join(FRAMES, name);
    rmSync(dir, { recursive: true, force: true });
    mkdirSync(dir, { recursive: true });
    this.n = 0;
    this.seg = { name, layout, t0: now(), frames: [], captions: [], titles: [] };
    this.keep(this.last.buf, 0);
  }

  /** Seconds since the segment began. */
  time() {
    return now() - this.seg.t0;
  }

  /** Shows a caption from now until the next say() or hush(). `**x**` is set in the accent color. */
  say(text) {
    this.hush();
    this.seg.captions.push({ t0: +this.time().toFixed(3), t1: null, text });
  }

  hush() {
    const c = this.seg.captions.at(-1);
    if (c && c.t1 === null) c.t1 = +this.time().toFixed(3);
  }

  /** Waits until the segment is t seconds old; says so if it's already later. */
  async at(t) {
    const left = t - this.time();
    if (left < -0.25) console.log(`      ! ${this.seg.name}: ${(-left).toFixed(1)} s late at ${t} s`);
    if (left > 0) await sleep(left * 1000);
  }

  async end() {
    this.hush();
    const seg = this.seg;
    seg.duration = +this.time().toFixed(3);
    this.seg = null;
    await Promise.all(this.writes);
    this.writes = [];
    const { t0, ...rest } = seg;
    writeFileSync(join(FRAMES, seg.name, "segment.json"), JSON.stringify(rest));
    console.log(`      ${seg.name}  ${seg.duration.toFixed(1)} s, ${seg.frames.length} frames`);
    return rest;
  }
}

/** Moves the pointer the way a hand does, clicks with a pause to be seen, and outlines things. */
export function director(stage) {
  const { page, cdp } = stage;
  let pos = [STAGES[stage.kind].width / 2, STAGES[stage.kind].height / 2];
  const ease = (u) => (u < 0.5 ? 2 * u * u : 1 - 2 * (1 - u) * (1 - u));

  const point = async (target, at = [0.5, 0.5]) => {
    if (Array.isArray(target)) return target;
    const loc = typeof target === "string" ? page.locator(target).first() : target;
    await loc.scrollIntoViewIfNeeded({ timeout: 5000 });
    const b = await loc.boundingBox({ timeout: 5000 });
    if (!b) throw new Error(`nothing shown for ${target}`);
    return [b.x + b.width * at[0], b.y + b.height * at[1]];
  };

  const d = {
    /** Glides the pointer to a selector, a locator or [x, y]; `at` is the place in its box. */
    async glide(target, { ms, at } = {}) {
      const [x, y] = await point(target, at);
      const dist = Math.hypot(x - pos[0], y - pos[1]);
      const time = ms ?? Math.min(900, 260 + dist * 0.7);
      const t0 = Date.now();
      for (;;) {
        const u = Math.min(1, (Date.now() - t0) / time);
        const e = ease(u);
        await page.mouse.move(pos[0] + (x - pos[0]) * e, pos[1] + (y - pos[1]) * e);
        if (u >= 1) break;
        await sleep(12);
      }
      pos = [x, y];
    },
    async click(target, opts = {}) {
      await d.glide(target, opts);
      await sleep(opts.before ?? 260);
      await page.mouse.down();
      await sleep(70);
      await page.mouse.up();
      await sleep(opts.after ?? 300);
    },
    /** Presses at one place and drags to another, slowly enough to follow. */
    async drag(from, to, { ms = 900, hold = 150 } = {}) {
      await d.glide(from);
      await sleep(200);
      await page.mouse.down();
      await sleep(hold);
      await d.glide(to, { ms });
      await sleep(hold);
      await page.mouse.up();
    },
    /** Outlines the box round each selector's first match (or round all of them, with `union`). */
    async outline(sels, { pad = 5, union = false } = {}) {
      const list = [];
      for (const sel of [sels].flat()) {
        const b = await page.locator(sel).first().boundingBox({ timeout: 5000 });
        if (!b) throw new Error(`nothing shown for ${sel}`);
        list.push(b);
      }
      const boxes = union
        ? [(() => {
            const x = Math.min(...list.map((b) => b.x)), y = Math.min(...list.map((b) => b.y));
            return { x, y, width: Math.max(...list.map((b) => b.x + b.width)) - x, height: Math.max(...list.map((b) => b.y + b.height)) - y };
          })()]
        : list;
      await page.evaluate(([l, p]) => window.__vid.outline(l, p), [boxes, pad]);
    },
    clear: () => page.evaluate(() => window.__vid.clear()),

    // ----- a finger, on the phone -----
    async tap(target, { at, after = 350 } = {}) {
      const [x, y] = await point(target, at);
      await page.evaluate(([x, y]) => window.__vid.finger(x, y, "tap"), [x, y]);
      await sleep(160);
      await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y, id: 1 }] });
      await sleep(60);
      await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      await sleep(180);
      await page.evaluate(([x, y]) => window.__vid.finger(x, y, false), [x, y]);
      await sleep(after);
    },
    async swipe([x1, y1], [x2, y2], { ms = 380 } = {}) {
      const touch = (type, x, y) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y, id: 1 }] });
      await page.evaluate(([x, y]) => window.__vid.finger(x, y, true), [x1, y1]);
      await sleep(180);
      await touch("touchStart", x1, y1);
      const t0 = Date.now();
      for (;;) {
        const u = Math.min(1, (Date.now() - t0) / ms);
        const [x, y] = [x1 + (x2 - x1) * u, y1 + (y2 - y1) * u];
        await touch("touchMove", x, y);
        await page.evaluate(([x, y]) => window.__vid.finger(x, y, true), [x, y]);
        if (u >= 1) break;
        await sleep(12);
      }
      await touch("touchEnd");
      await page.evaluate(([x, y]) => window.__vid.finger(x, y, false), [x2, y2]);
      await sleep(350);
    },
    sleep,
  };
  return d;
}
