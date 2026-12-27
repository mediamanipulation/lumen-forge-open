// Browser tests for Studio Forge (docs/studio.md), against the self-contained build, through the
// #test hook and the screen itself.
//
//   npm run build:web && npm run test:studio
//
// Optional env: CHROME_PATH (on Windows, Edge), ONLY=forge,frames,edit,panel,add,export,nest,phone
// to run some sections. ONLY=long renders a whole 5-minute timeline (several minutes; not run by
// default).
import { chromium, devices } from "playwright";
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const URL = pathToFileURL(resolve("dist-web/index.html")).href + "#test";
const SHOTS = resolve("shots");
mkdirSync(SHOTS, { recursive: true });
const ONLY = (process.env.ONLY || "").split(",").filter(Boolean);
const want = (s) => (ONLY.length ? ONLY.includes(s) : s !== "long");
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
const failures = [];
const check = (ok, msg) => {
  console.log(`${ok ? "ok  " : "FAIL"}  ${msg}`);
  if (!ok) failures.push(msg);
};
const noErrors = (p, where) => check(p.errs.length === 0, `no console errors (${where})${p.errs.length ? ": " + p.errs.join(" | ") : ""}`);

async function watch(ctx) {
  const page = await ctx.newPage();
  const errs = [];
  page.on("pageerror", (e) => errs.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errs.push(m.text());
  });
  return { page, errs };
}

/** A fresh desktop context and page, in Studio Forge unless stay is set. */
async function desktop({ stay = false, viewport = { width: 1440, height: 900 } } = {}) {
  const ctx = await browser.newContext({ viewport, acceptDownloads: true });
  const p = await watch(ctx);
  await p.page.goto(URL);
  await p.page.waitForSelector(".mutant canvas");
  await p.page.waitForTimeout(600);
  if (!stay) await openStudio(p.page);
  return { ctx, ...p };
}
async function openStudio(page) {
  await page.click('nav.effects button:has-text("Studio Forge")');
  await page.waitForSelector(".studio-timeline");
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
/** The session as stored (written 400 ms after a change). */
async function session(page) {
  await page.waitForTimeout(600);
  return page.evaluate(() => JSON.parse(localStorage.getItem("lumen.session")));
}
/** The stored timeline: { clips, off }. */
const timeline = async (page) => JSON.parse((await session(page)).genomes.studio.params.timeline);
const spans = (tl, track = 0) => tl.clips.filter((c) => c.track === track).sort((a, b) => a.start - b.start).map((c) => [c.start, c.dur]);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/** Stores a timeline in the session and reloads into Studio Forge. */
async function setTimeline(page, tl) {
  await page.waitForFunction(() => !!localStorage.getItem("lumen.session"));
  await page.evaluate((tl) => {
    const s = JSON.parse(localStorage.getItem("lumen.session"));
    const end = tl.clips.reduce((n, c) => Math.max(n, c.start + c.dur), 0);
    s.effectId = "studio";
    s.genomes.studio = { ...s.genomes.studio, params: { ...s.genomes.studio.params, timeline: JSON.stringify(tl), loop: Math.min(300, Math.max(2, end)), loopMode: 0 } };
    localStorage.setItem("lumen.session", JSON.stringify(s));
  }, tl);
  await page.reload();
  await page.waitForSelector(".studio-timeline");
  await settle(page);
}

/** In the page: look drawn at w × w and clock time t, kept as pixels under name. */
const keep = (page, name, look, t, w = 256) =>
  page.evaluate(
    async ([name, look, t, w]) => {
      const url = await window.__lumenTest.renderLook(look, w, w, t, "image/png");
      const img = new Image();
      img.src = url;
      await img.decode();
      const c = document.createElement("canvas");
      c.width = c.height = w;
      const ctx = c.getContext("2d");
      ctx.drawImage(img, 0, 0);
      (window.__px ??= {})[name] = ctx.getImageData(0, 0, w, w).data;
    },
    [name, look, t, w],
  );
/** A look kept as a clip draws it: through a one-clip timeline (g is any Studio Forge look), so it's
 *  sampled from a picture as the timeline's own clips are. A detailed look drawn straight at 256 px
 *  differs from the same look drawn at 1024 px and scaled down. */
const ref = (page, name, g, look, t) =>
  keep(page, name, { ...g, params: { ...g.params, loop: 4, timeline: JSON.stringify({ clips: [{ id: "r", track: 0, start: 0, dur: 4, look: JSON.stringify(look), name: "", offset: t, speed: 1, opacity: 1, mode: 0, tin: { kind: 0, dur: 1, dir: 0 }, tout: { kind: 0, dur: 1, dir: 0 } }], off: [] }) } }, 0);
/** Mean absolute RGB difference, 0–255, of two kept pictures; of their left or right halves with side. */
const diff = (page, a, b, side = "") =>
  page.evaluate(
    ([a, b, side]) => {
      const x = window.__px[a], y = window.__px[b];
      const w = Math.sqrt(x.length / 4);
      let s = 0, n = 0;
      for (let i = 0; i < x.length; i += 4) {
        const col = (i / 4) % w;
        if ((side === "left" && col >= w * 0.4) || (side === "right" && col < w * 0.6)) continue;
        s += Math.abs(x[i] - y[i]) + Math.abs(x[i + 1] - y[i + 1]) + Math.abs(x[i + 2] - y[i + 2]);
        n += 3;
      }
      return s / n;
    },
    [a, b, side],
  );
/** The mean of a kept picture's channels, 0–255. */
const mean = (page, a) => page.evaluate((a) => window.__px[a].reduce((s, v, i) => (i % 4 === 3 ? s : s + v), 0) / (window.__px[a].length * 0.75), a);
/** Keeps the mean of two kept pictures under name. */
const blend = (page, name, a, b) =>
  page.evaluate(
    ([name, a, b]) => {
      window.__px[name] = window.__px[a].map((v, i) => (v + window.__px[b][i]) / 2);
    },
    [name, a, b],
  );

const box = async (page, sel) => page.locator(sel).first().boundingBox();
/** Drags from (x, y) by (dx, dy) in steps, as a hand would. */
async function dragBy(page, x, y, dx, dy) {
  await page.mouse.move(x, y);
  await page.mouse.down();
  for (let i = 1; i <= 8; i++) await page.mouse.move(x + (dx * i) / 8, y + (dy * i) / 8);
  await page.mouse.up();
}
/** Pixels a second on the timeline now, from the first clip. */
const pxPerSecond = async (page) => {
  const tl = await timeline(page);
  const c = tl.clips[0];
  return (await box(page, `.clip[data-clip="${c.id}"]`)).width / c.dur;
};
const seek = async (page, t) => {
  await page.evaluate((t) => window.__lumenTest.clock.seek(t), t);
  await settle(page);
};
const studioLook = (page) => page.evaluate(() => JSON.parse(localStorage.getItem("lumen.session")).genomes.studio);
const note = (page) => page.evaluate(() => document.querySelector(".desk-toast")?.textContent ?? "");

// ---------- forge: the tab and its screen ----------
if (want("forge")) {
  console.log("\n# forge: Studio Forge is the ninth forge, with a timeline and no ring");
  const p = await desktop({ stay: true });
  const { page } = p;
  const tabs = await page.locator("nav.effects button").allTextContents();
  check(tabs.length === 10 && tabs[8] === "Studio Forge" && tabs[9] === "Alien Forge", `ten forge tabs, Studio Forge ninth and Alien Forge last (${tabs.length}: ${tabs.slice(8)})`);
  await page.keyboard.press("9");
  await page.waitForSelector(".studio-timeline");
  check((await session(page)).effectId === "studio", "key 9 goes to Studio Forge");
  check((await page.locator(".mutant").count()) === 0 && (await page.locator(".lineage").count()) === 0, "there's no ring and no lineage");
  check((await page.locator(".studio-timeline .clip").count()) === 3, "the example's three clips are on the timeline");
  const tl = await timeline(page);
  check(same(spans(tl), [[0, 6], [6, 6], [12, 6]]), `they're 6 s each, one after another (${JSON.stringify(spans(tl))})`);
  check((await page.locator(".studio-time").textContent()).includes("0:18.0"), "the toolbar shows 18 s");
  check((await page.locator(".inspector .mutation").count()) === 0 && (await page.locator(".studio-summary").textContent()).startsWith("3 clips"), "the panel is the Studio's: 3 clips, no Mutation section");
  await settle(page);
  await page.screenshot({ path: resolve(SHOTS, "studio-forge.png") });

  // Space plays and pauses; the playhead moves.
  const x0 = (await box(page, ".studio-playhead")).x;
  await page.keyboard.press(" ");
  await page.waitForTimeout(900);
  const playing = await page.evaluate(() => window.__lumenTest.clock.playing());
  await page.keyboard.press(" ");
  const t = await page.evaluate(() => window.__lumenTest.clock.time());
  const x1 = (await box(page, ".studio-playhead")).x;
  check(playing && t > 0.5 && !(await page.evaluate(() => window.__lumenTest.clock.playing())), `Space plays and pauses (${t.toFixed(2)} s)`);
  check(x1 > x0 + 5, `the playhead moved with the clock (${Math.round(x1 - x0)} px)`);
  check(same(await timeline(page), tl), "Space changed nothing on the timeline");

  // A press on the ruler moves the playhead there.
  const ruler = await box(page, ".studio-ruler");
  const pps = await pxPerSecond(page);
  await page.mouse.click(ruler.x + 9 * pps, ruler.y + 8);
  const at = await page.evaluate(() => window.__lumenTest.clock.time());
  check(Math.abs(at - 9) < 0.15, `a press on the ruler at 9 s seeks there (${at.toFixed(2)} s)`);
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Shift+ArrowLeft");
  const stepped = await page.evaluate(() => window.__lumenTest.clock.time());
  check(Math.abs(stepped - (at + 0.9)) < 0.01, `→ steps a second and Shift+← a tenth back (${stepped.toFixed(2)} s)`);
  await page.keyboard.press("Home");
  check((await page.evaluate(() => window.__lumenTest.clock.time())) === 0, "Home goes to the start");

  // R, the ring's key, does nothing here.
  await page.keyboard.press("r");
  check(same(await studioLook(page), await studioLook(page)) && same(await timeline(page), tl), "R changes nothing");
  noErrors(p, "forge");
  await p.ctx.close();
}

// ---------- frames: what the timeline draws ----------
if (want("frames")) {
  console.log("\n# frames: each moment shows the right clips, each on its own clock");
  const p = await desktop();
  const { page } = p;
  const g = await studioLook(page);
  const tl = JSON.parse(g.params.timeline);
  const looks = tl.clips.map((c) => JSON.parse(c.look));

  // In a clip: the look itself at the clip's own time.
  await keep(page, "s1", g, 2);
  await ref(page, "a2", g, looks[0], 2);
  await ref(page, "a0", g, looks[0], 0);
  const d1 = await diff(page, "s1", "a2");
  check(d1 < 2.5, `at 2 s it's the first clip's look at 2 s (differs by ${d1.toFixed(2)})`);
  check((await diff(page, "s1", "a0")) > d1 * 3, "and not its first frame: the clip moves");
  await keep(page, "s9", g, 9);
  await ref(page, "b3", g, looks[1], 3);
  await ref(page, "b9", g, looks[1], 9);
  const d2 = await diff(page, "s9", "b3");
  check(d2 < 2.5, `at 9 s it's the second clip's look at 3 s, its own time (differs by ${d2.toFixed(2)})`);
  check((await diff(page, "s9", "b9")) > d2 * 2, "and not that look at 9 s");

  // Half way through the Crossfade: half of each, the first clip playing on past its end.
  await keep(page, "s65", g, 6.5);
  await ref(page, "a65", g, looks[0], 6.5);
  await ref(page, "b05", g, looks[1], 0.5);
  await blend(page, "mix", "a65", "b05");
  const d3 = await diff(page, "s65", "mix");
  check(d3 < 3, `half way through the Crossfade it's half of each (differs by ${d3.toFixed(2)})`);

  // Half way through the Wipe (moving right): the new clip on the left, the old on the right.
  await keep(page, "s125", g, 12.5);
  await ref(page, "b65", g, looks[1], 6.5);
  await ref(page, "c05", g, looks[2], 0.5);
  const left = await diff(page, "s125", "c05", "left"), right = await diff(page, "s125", "b65", "right");
  check(left < 2.5 && right < 2.5, `half way through the Wipe the new clip is on the left and the old on the right (${left.toFixed(2)}, ${right.toFixed(2)})`);

  // The clock loops: 19 s is 1 s.
  await keep(page, "s19", g, 19);
  await keep(page, "s01", g, 1);
  check((await diff(page, "s19", "s01")) === 0, "the timeline loops: 19 s draws as 1 s");

  // The other transitions, and a gap.
  const two = (kind, extra = {}) => ({
    clips: [
      { ...tl.clips[0], start: 0, dur: 4 },
      { ...tl.clips[1], start: 4, dur: 4, tin: { kind, dur: 2, dir: 0 }, ...extra },
    ],
    off: [],
  });
  const withTl = (t) => ({ ...g, params: { ...g.params, timeline: JSON.stringify(t), loop: 8 } });
  await ref(page, "A5", g, looks[0], 5);
  await ref(page, "B1", g, looks[1], 1);
  await keep(page, "dip", withTl(two(2)), 5);
  check((await mean(page, "dip")) < 1, `Dip to black is black half way (mean ${(await mean(page, "dip")).toFixed(2)})`);
  await keep(page, "dipw", withTl(two(3)), 5);
  check((await mean(page, "dipw")) > 254, "Dip to white is white half way");
  await keep(page, "iris", withTl(two(7)), 5);
  const mid = await page.evaluate(() => {
    const at = (name, x, y) => [...window.__px[name].slice((y * 256 + x) * 4, (y * 256 + x) * 4 + 3)];
    const near = (a, b) => a.every((v, i) => Math.abs(v - b[i]) < 12);
    return { center: near(at("iris", 128, 128), at("B1", 128, 128)), corner: near(at("iris", 4, 4), at("A5", 4, 4)) };
  });
  check(mid.center && mid.corner, "Iris half way shows the new clip in the middle and the old in the corners");
  await keep(page, "push", withTl(two(5)), 5);
  const push = await page.evaluate(() => {
    // The new clip's right half is on the left of the frame; the old clip's left half on the right.
    const px = (name, x, y) => [...window.__px[name].slice((y * 256 + x) * 4, (y * 256 + x) * 4 + 3)];
    let dNew = 0, dOld = 0, n = 0;
    for (let y = 8; y < 256; y += 16) for (let x = 8; x < 120; x += 16) {
      const a = px("push", x, y), b = px("B1", x + 128, y), c = px("push", x + 128, y), d = px("A5", x, y);
      dNew += Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]);
      dOld += Math.abs(c[0] - d[0]) + Math.abs(c[1] - d[1]) + Math.abs(c[2] - d[2]);
      n += 3;
    }
    return [dNew / n, dOld / n];
  });
  check(push[0] < 4 && push[1] < 4, `Push half way: the new clip has come half in from the left, the old gone half out to the right (${push.map((v) => v.toFixed(2))})`);
  for (const [kind, name] of [[6, "Zoom"], [8, "Blur"]]) {
    await keep(page, "t", withTl(two(kind)), 5);
    await keep(page, "tEnd", withTl(two(kind)), 6.5);
    await ref(page, "B25", g, looks[1], 2.5);
    const moved = await diff(page, "t", "B1"), done = await diff(page, "tEnd", "B25");
    check(moved > 3 && done < 2.5, `${name}: under way it isn't yet the new clip (${moved.toFixed(1)}), and afterwards it is (${done.toFixed(2)})`);
  }
  await keep(page, "gap", withTl({ clips: [{ ...tl.clips[0], start: 0, dur: 2 }, { ...tl.clips[1], start: 6, dur: 2 }], off: [] }), 4);
  check((await mean(page, "gap")) === 0, "a gap is black");

  // Tracks: an upper clip covers; at half opacity it's half; in Add over itself it's brighter; a track that's off doesn't draw.
  const over = (patch, off = []) => withTl({ clips: [{ ...tl.clips[0], start: 0, dur: 4 }, { ...tl.clips[1], start: 0, dur: 4, track: 2, tin: { kind: 0, dur: 1, dir: 0 }, ...patch }], off });
  await ref(page, "A1", g, looks[0], 1);
  await keep(page, "top", over({}), 1);
  check((await diff(page, "top", "B1")) < 2.5, "a clip on a higher track covers the one below");
  await keep(page, "half", over({ opacity: 0.5 }), 1);
  await blend(page, "mixAB", "A1", "B1");
  check((await diff(page, "half", "mixAB")) < 3, "at Opacity 0.5 it's half of each");
  await keep(page, "add", over({ mode: 6 }), 1);
  check((await mean(page, "add")) > Math.max(await mean(page, "A1"), await mean(page, "B1")) + 5, "in Add it's brighter than either");
  await keep(page, "muted", over({}, [2]), 1);
  check((await diff(page, "muted", "A1")) < 2.5, "a track that's off isn't drawn");

  // Speed and the look's own start time.
  await keep(page, "fast", withTl({ clips: [{ ...tl.clips[0], start: 0, dur: 4, speed: 2, offset: 1 }], off: [] }), 1.5);
  await ref(page, "A4", g, looks[0], 4);
  check((await diff(page, "fast", "A4")) < 2.5, "at Speed 2 from 1 s, 1.5 s in shows the look at 4 s");

  // A big export draws the same picture as a small one (tiles line up, pictures at full size).
  const big = await page.evaluate(async (look) => {
    const url = await window.__lumenTest.renderLook(look, 2304, 2304, 12.5, "image/png");
    const img = new Image();
    img.src = url;
    await img.decode();
    const c = document.createElement("canvas");
    c.width = c.height = 256;
    const ctx = c.getContext("2d");
    ctx.drawImage(img, 0, 0, 256, 256);
    window.__px.big = ctx.getImageData(0, 0, 256, 256).data;
    return [img.naturalWidth, window.__lumenTest.pictures().filter(([w, h]) => Math.max(w, h) > 1024).length];
  }, g);
  const dBig = await diff(page, "big", "s125");
  check(big[0] === 2304 && dBig < 4, `a 2304 px export of the Wipe matches the small one (differs by ${dBig.toFixed(2)})`);
  check(big[1] === 0, "and leaves no export-sized picture behind");
  noErrors(p, "frames");
  await p.ctx.close();
}

// ---------- edit: the timeline by hand ----------
if (want("edit")) {
  console.log("\n# edit: drag, trim, split, duplicate, delete, undo");
  const p = await desktop();
  const { page } = p;
  const before = await timeline(page);
  const pps = await pxPerSecond(page);
  const row = 46;

  // Click selects; the panel shows the clip.
  await page.click('.clip[data-clip="c2"]', { position: { x: 80, y: 20 } });
  check((await page.locator(".clip.on").getAttribute("data-clip")) === "c2" && (await page.inputValue("#clip-name")) === "Texture Forge", "a click selects a clip, and the panel shows it");
  check(same(await timeline(page), before), "a click alone changes nothing");

  // Drag the third clip up two tracks and 4 s later.
  let b = await box(page, '.clip[data-clip="c3"]');
  await dragBy(page, b.x + 100, b.y + 20, 4 * pps, -2 * row);
  let tl = await timeline(page);
  let c3 = tl.clips.find((c) => c.id === "c3");
  check(c3.track === 2 && Math.abs(c3.start - 16) < 0.15, `a drag moves a clip to track 3 and 4 s later (track ${c3.track + 1}, ${c3.start} s)`);
  check(Math.abs((await session(page)).genomes.studio.params.loop - (c3.start + 6)) < 0.001, "the timeline's length follows its last clip");
  await page.keyboard.press("Control+z");
  check(same(await timeline(page), before), "one Ctrl+Z puts it back: a drag is one undo step");

  // Dropped onto another clip, it lands beside it instead.
  b = await box(page, '.clip[data-clip="c3"]');
  await dragBy(page, b.x + 100, b.y + 20, -9 * pps, 0);
  tl = await timeline(page);
  const starts = tl.clips.map((c) => [c.start, c.start + c.dur]).sort((x, y) => x[0] - y[0]);
  check(starts.every((s, i) => i === 0 || s[0] >= starts[i - 1][1] - 0.001), `clips never overlap on a track (${JSON.stringify(starts)})`);
  await page.keyboard.press("Control+z");

  // Drag the last clip's end 3 s later, then its start 2 s later.
  b = await box(page, '.clip[data-clip="c3"]');
  await dragBy(page, b.x + b.width - 3, b.y + 20, 3 * pps, 0);
  c3 = (await timeline(page)).clips.find((c) => c.id === "c3");
  check(Math.abs(c3.dur - 9) < 0.15 && c3.start === 12, `dragging a clip's end makes it longer (${c3.dur} s)`);
  await page.keyboard.press("Control+z");
  b = await box(page, '.clip[data-clip="c1"]');
  await dragBy(page, b.x + b.width - 3, b.y + 20, -2 * pps, 0);
  let c1 = (await timeline(page)).clips.find((c) => c.id === "c1");
  check(Math.abs(c1.dur - 4) < 0.15, `and shorter (${c1.dur} s)`);
  b = await box(page, '.clip[data-clip="c1"]');
  await dragBy(page, b.x + 3, b.y + 20, 1 * pps, 0);
  c1 = (await timeline(page)).clips.find((c) => c.id === "c1");
  check(Math.abs(c1.start - 1) < 0.15 && Math.abs(c1.offset - c1.start) < 0.001, `dragging its start trims the front: it starts at ${c1.start} s showing its look from ${c1.offset.toFixed(2)} s`);
  // A clip's end stops at the next clip.
  b = await box(page, '.clip[data-clip="c1"]');
  await dragBy(page, b.x + b.width - 3, b.y + 20, 8 * pps, 0);
  c1 = (await timeline(page)).clips.find((c) => c.id === "c1");
  check(Math.abs(c1.start + c1.dur - 6) < 0.001, `a clip's end stops at the next clip (${(c1.start + c1.dur).toFixed(2)} s)`);
  await page.screenshot({ path: resolve(SHOTS, "studio-edit.png") });

  // Split at the playhead (B), duplicate (Ctrl+D), delete.
  await setTimeline(page, before);
  await page.click('.clip[data-clip="c2"]', { position: { x: 80, y: 20 } });
  await seek(page, 8);
  await page.keyboard.press("b");
  tl = await timeline(page);
  check(tl.clips.length === 4 && same(spans(tl), [[0, 6], [6, 2], [8, 4], [12, 6]]), `B splits the selected clip at the playhead (${JSON.stringify(spans(tl))})`);
  const second = tl.clips.find((c) => c.start === 8);
  check(Math.abs(second.offset - 2) < 0.001 && second.tin.kind === 0, "the second half carries on where the first stops, with no transition between");
  check((await page.locator(".clip.on").getAttribute("data-clip")) === second.id, "the second half is selected");
  await page.keyboard.press("Control+d");
  tl = await timeline(page);
  check(tl.clips.length === 5 && tl.clips.some((c) => c.track !== 0 || c.start >= 18), `Ctrl+D copies it where there's room (${JSON.stringify(tl.clips.map((c) => [c.track, c.start]))})`);
  await page.keyboard.press("Delete");
  check((await timeline(page)).clips.length === 4 && (await page.locator(".clip.on").count()) === 0, "Delete removes the selected clip");
  await page.keyboard.press("Control+z");
  await page.keyboard.press("Control+z");
  await page.keyboard.press("Control+z");
  check(same(await timeline(page), before), "three undos put the timeline back");

  // Close gaps, and a track's eye.
  await setTimeline(page, { clips: [{ ...before.clips[0], start: 2 }, { ...before.clips[1], start: 10 }, { ...before.clips[2], start: 20, track: 1 }], off: [] });
  await page.click('button:has-text("Close gaps")');
  tl = await timeline(page);
  check(same(spans(tl), [[0, 6], [6, 6]]) && same(spans(tl, 1), [[0, 6]]), `Close gaps with nothing selected closes every track (${JSON.stringify([spans(tl), spans(tl, 1)])})`);
  await page.click('button[aria-label="Track 2 shown"]');
  check(same((await timeline(page)).off, [1]) && (await page.locator(".clip.off").count()) === 1, "a track's dot switches it off, and its clips dim");

  // Zoom: + shows less time; Fit shows it all again.
  const w0 = (await box(page, ".clip")).width;
  await page.click('button[aria-label="Zoom in"]');
  const w1 = (await box(page, ".clip")).width;
  await page.click('.studio-zoom button:has-text("Fit")');
  const w2 = (await box(page, ".clip")).width;
  check(w1 > w0 * 1.1 && Math.abs(w2 - w0) < 1, `+ zooms the timeline in and Fit puts it back (${Math.round(w0)} → ${Math.round(w1)} → ${Math.round(w2)} px)`);
  noErrors(p, "edit");
  await p.ctx.close();
}

// ---------- panel: a clip's settings ----------
if (want("panel")) {
  console.log("\n# panel: a clip's settings");
  const p = await desktop();
  const { page } = p;
  const before = await timeline(page);
  await page.click('.clip[data-clip="c2"]', { position: { x: 80, y: 20 } });
  const setInput = (sel, value) =>
    page.evaluate(
      ([sel, value]) => {
        const el = document.querySelector(sel);
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(el, String(value));
        el.dispatchEvent(new Event("input", { bubbles: true }));
      },
      [sel, value],
    );
  const c2 = async () => (await timeline(page)).clips.find((c) => c.id === "c2");

  await page.selectOption("#clip-in", { label: "Push" });
  await page.click('[aria-label="Arrives moving"] button:has-text("Up")');
  await setInput("#clip-in-dur", 2.5);
  let c = await c2();
  check(same(c.tin, { kind: 5, dur: 2.5, dir: 2 }), `Arrives: Push, moving Up, for 2.5 s (${JSON.stringify(c.tin)})`);
  const options = await page.locator("#clip-in option").allTextContents();
  check(same(options, ["Cut", "Crossfade", "Dip to black", "Dip to white", "Wipe", "Push", "Zoom", "Iris", "Blur"]), `the transitions: ${options.join(", ")}`);

  await setInput("#clip-speed", 2);
  await setInput("#clip-opacity", 0.4);
  await page.selectOption("#clip-blend", { label: "Screen" });
  await setInput("#clip-offset", 3);
  await setInput("#clip-name", "Clouds");
  c = await c2();
  check(c.speed === 2 && c.opacity === 0.4 && c.mode === 2 && c.offset === 3 && c.name === "Clouds", `Speed, Opacity, Blend, Look starts at and Name are set (${[c.speed, c.opacity, c.mode, c.offset, c.name]})`);
  check((await page.locator('.clip[data-clip="c2"] .clip-name').textContent()) === "Clouds", "the clip shows its new name");

  // The second clip's Leaves is covered by the third's arrival; the last clip's plays.
  await page.selectOption("#clip-out", { label: "Crossfade" });
  check((await page.locator(".studio-clip .hint").filter({ hasText: "next clip" }).count()) === 1, "Leaves on a clip that the next one arrives over says so");
  await page.click('.clip[data-clip="c3"]', { position: { x: 80, y: 20 } });
  await page.selectOption("#clip-out", { label: "Dip to black" });
  await setInput("#clip-out-dur", 2);
  const c3 = (await timeline(page)).clips.find((x) => x.id === "c3");
  check(same(c3.tout, { kind: 2, dur: 2, dir: 0 }) && (await page.locator('.clip[data-clip="c3"] .clip-tout').count()) === 1, "the last clip leaves by a Dip to black, shown on the clip");

  // Length and Starts at.
  await setInput("#clip-dur", 9);
  await setInput("#clip-start", 13);
  const moved = (await timeline(page)).clips.find((x) => x.id === "c3");
  check(moved.dur === 9 && moved.start === 13, `Length and Starts at move it (${moved.start} s, ${moved.dur} s long)`);
  await setInput("#clip-start", 3);
  const blocked = (await timeline(page)).clips.find((x) => x.id === "c3");
  check(blocked.start >= 12, `Starts at can't put it on another clip (${blocked.start} s)`);

  // Open in its forge, change it there, take the look back.
  await page.click('.clip[data-clip="c1"]', { position: { x: 80, y: 20 } });
  await page.click('button:has-text("Open in Gradient Lab")');
  await page.waitForSelector(".mutant canvas");
  const s = await session(page);
  check(s.effectId === "gradient" && s.genomes.gradient.params.mFlow === 1, "Open in Gradient Lab opens the clip's look there");
  await page.keyboard.press("r");
  const changed = (await session(page)).genomes.gradient;
  await openStudio(page);
  await page.click('.clip[data-clip="c1"]', { position: { x: 80, y: 20 } });
  await page.click("button:has-text(\"Take Gradient Lab's look\")");
  const taken = JSON.parse((await timeline(page)).clips.find((x) => x.id === "c1").look);
  check(same(taken.params, changed.params) && taken.seed === changed.seed, "Take Gradient Lab's look puts the forge's current look in the clip");
  check(before.clips.length === 3, "(three clips throughout)");
  await page.screenshot({ path: resolve(SHOTS, "studio-panel.png") });
  noErrors(p, "panel");
  await p.ctx.close();
}

// ---------- add: clips from the forges, the Library and the menus ----------
if (want("add")) {
  console.log("\n# add: new clips");
  const p = await desktop();
  const { page } = p;
  await page.click(".add-clip > button");
  const items = await page.locator(".add-clip-forges button").allTextContents();
  check(items.length === 9 && !items.includes("Studio Forge"), `+ Add clip lists the other nine forges (${items.length})`);
  await page.click('.add-clip-forges button:has-text("Fractal Forge")');
  let tl = await timeline(page);
  let last = tl.clips[tl.clips.length - 1];
  check(tl.clips.length === 4 && last.start === 18 && last.dur === 5 && last.tin.kind === 1, `a still look goes on the end for 5 s, arriving by a Crossfade (${last.start} s, ${last.dur} s)`);
  check((await page.locator(".add-clip-menu").count()) === 1, "the menu stays open for more");
  check((await page.locator(".clip.on").getAttribute("data-clip")) === last.id, "the new clip is selected");
  await page.keyboard.press("Escape");
  check((await page.locator(".add-clip-menu").count()) === 0, "Escape closes it");

  // On the selected clip's track.
  await setTimeline(page, { clips: [{ ...tl.clips[0] }, { ...tl.clips[1], track: 3, start: 2 }], off: [] });
  await page.click('.clip[data-clip="c2"]', { position: { x: 80, y: 20 } });
  await page.click(".add-clip > button");
  await page.click('.add-clip-forges button:has-text("Signal Rain")');
  await page.keyboard.press("Escape");
  tl = await timeline(page);
  last = tl.clips[tl.clips.length - 1];
  check(last.track === 3 && last.start === 8, `a new clip goes at the end of the selected clip's track (track ${last.track + 1}, ${last.start} s)`);

  // From another forge's picture menu.
  await page.click('nav.effects button:has-text("Spheroid Forge")');
  await page.waitForSelector(".mutant canvas");
  await page.click(".center", { button: "right" });
  await page.click('.picture-menu button:has-text("Add to Studio Forge")');
  await page.waitForSelector(".studio-timeline");
  tl = await timeline(page);
  last = tl.clips[tl.clips.length - 1];
  check((await session(page)).effectId === "studio" && JSON.parse(last.look).effect === "spheroids" && last.name === "Spheroid Forge", "the picture menu's Add to Studio Forge adds the look and goes there");
  await page.click(".studio-picture", { button: "right" });
  check((await page.locator('.picture-menu button:has-text("Add to Studio Forge")').count()) === 0, "Studio Forge's own picture menu doesn't offer it");
  await page.keyboard.press("Escape");

  // From the Library: save two looks, keep one, add from the menu and from a look's own menu.
  await page.click('nav.effects button:has-text("Texture Forge")');
  await page.waitForSelector(".mutant canvas");
  await page.keyboard.press("s");
  await page.waitForTimeout(700);
  await page.click('nav.effects button:has-text("Fractal Forge")');
  await page.waitForSelector(".mutant canvas");
  await page.keyboard.press("s");
  await page.waitForTimeout(700);
  await openStudio(page);
  const n0 = (await timeline(page)).clips.length;
  await page.click(".add-clip > button");
  await page.waitForSelector(".add-clip-looks button");
  check((await page.locator(".add-clip-looks button").count()) === 2, "the saved looks show in the menu");
  await page.click(".add-clip-looks button >> nth=0");
  await page.keyboard.press("Escape");
  check((await timeline(page)).clips.length === n0 + 1, "a press on one adds it as a clip");
  await page.keyboard.press("l");
  await page.waitForSelector(".lib-drawer .look-open");
  await page.locator(".lib-drawer .look-open").first().click({ button: "right" });
  await page.click('.look-menu button:has-text("Add to Studio Forge")');
  await page.waitForTimeout(300);
  check((await timeline(page)).clips.length === n0 + 2 && (await page.locator(".lib-drawer").count()) === 0, "a saved look's menu has Add to Studio Forge, which closes the Library");

  // A Studio Forge look can be saved, and can't be a clip.
  await page.keyboard.press("s");
  await page.waitForTimeout(700);
  await page.click(".add-clip > button");
  check((await page.locator(".add-clip-looks button").count()) === 2, "a saved Studio Forge look isn't offered as a clip");
  await page.keyboard.press("Escape");

  // The timeline stops at 5 minutes.
  const one = (await timeline(page)).clips[0];
  await setTimeline(page, { clips: [{ ...one, track: 0, start: 0, dur: 298 }], off: [] });
  await page.click('.clip[data-clip]', { position: { x: 80, y: 20 } });
  await page.click(".add-clip > button");
  await page.click('.add-clip-forges button:has-text("Gradient Lab")');
  tl = await timeline(page);
  check(tl.clips.length === 2 && tl.clips[1].start + tl.clips[1].dur === 300, `a clip that would pass 5 minutes is cut short there (${tl.clips[1].dur} s)`);
  await page.click('.add-clip-forges button:has-text("Gradient Lab")');
  check((await timeline(page)).clips.length === 2 && (await note(page)).includes("5 minutes"), `and the next is refused: "${await note(page)}"`);
  await page.keyboard.press("Escape");
  check((await page.locator(".studio-summary").textContent()).includes("5:00.0 of 5:00.0"), "the panel shows 5:00.0 of 5:00.0");
  noErrors(p, "add");
  await p.ctx.close();
}

// ---------- export: the video ----------
if (want("export")) {
  console.log("\n# export: the timeline as a video");
  const p = await desktop();
  const { page } = p;
  // The Video tab offers the whole timeline as 1 loop.
  await page.click('.bar-end button:has-text("Export")');
  await page.click('button:has-text("Video")');
  const dims = await page.locator(".dims").textContent();
  check(/18 s · 540 frames/.test(dims), `the Video tab: 1 loop is the whole timeline (${dims})`);
  await page.keyboard.press("Escape");

  const g = await studioLook(page);
  const v = await page.evaluate(() => window.__lumenTest.video({ format: "mp4", edge: 512, fps: 12, loops: 1 }, { w: 1, h: 1 }));
  check(v.count === 216 && v.bytes > 20000, `an MP4 of the example: ${v.count} frames, ${(v.bytes / 1024).toFixed(0)} KB (${v.ext})`);
  // Its frames are the timeline's moments.
  const meta = await page.evaluate(
    async ([url, times]) => {
      const video = document.createElement("video");
      video.muted = true;
      video.src = url;
      await new Promise((res, rej) => {
        video.onloadedmetadata = res;
        video.onerror = () => rej(new Error("the video didn't load"));
      });
      const c = document.createElement("canvas");
      c.width = c.height = 256;
      const ctx = c.getContext("2d", { willReadFrequently: true });
      for (const [i, t] of times.entries()) {
        video.currentTime = t;
        await new Promise((res) => (video.onseeked = res));
        ctx.drawImage(video, 0, 0, 256, 256);
        (window.__px ??= {})[`v${i}`] = ctx.getImageData(0, 0, 256, 256).data;
      }
      return { w: video.videoWidth, h: video.videoHeight, duration: video.duration };
    },
    [v.url, [2 + 0.5 / 12, 12.5 + 0.5 / 12]],
  );
  check(meta.w === 512 && Math.abs(meta.duration - 18) < 0.1, `it decodes: ${meta.w} × ${meta.h}, ${meta.duration.toFixed(2)} s`);
  await keep(page, "k2", g, 2);
  await keep(page, "k125", g, 12.5);
  const d0 = await diff(page, "v0", "k2"), d1 = await diff(page, "v1", "k125");
  check(d0 < 8 && d1 < 8, `its frames at 2 s and 12.5 s (mid Wipe) are the timeline's (differ by ${d0.toFixed(1)}, ${d1.toFixed(1)})`);
  check((await diff(page, "v0", "k125")) > 20, "and they differ from each other");
  const left = await page.evaluate(() => window.__lumenTest.pictures().filter(([w, h]) => Math.max(w, h) > 1024).length);
  check(left === 0, "no export-sized picture is left behind");

  // A 1080p render holds only the clips on screen: never more than a transition's two at once.
  const peak = await page.evaluate(async () => {
    let most = 0;
    const timer = setInterval(() => (most = Math.max(most, window.__lumenTest.pictures().filter(([w, h]) => Math.max(w, h) > 1024).length)), 5);
    const r = await window.__lumenTest.video({ format: "mp4", edge: 1920, fps: 2, loops: 1 }, { w: 16, h: 9 });
    clearInterval(timer);
    return { most, count: r.count, w: r.w, h: r.h };
  });
  check(peak.count === 36 && peak.w === 1920 && peak.h === 1080, `a 1080p render: ${peak.count} frames at ${peak.w} × ${peak.h}`);
  check(peak.most >= 1 && peak.most <= 3, `it holds at most the clips on screen at full size (${peak.most} at once, of 3 clips)`);
  noErrors(p, "export");
  await p.ctx.close();
}

// ---------- nest: a timeline inside other forges, and a stirred clip ----------
if (want("nest")) {
  console.log("\n# nest: Studio Forge looks elsewhere");
  const p = await desktop();
  const { page } = p;
  const g = await studioLook(page);
  // As Texture Forge's picture, blended: it draws, and follows the clock.
  const tex = await page.evaluate(() => window.__lumenTest.defaultLook("textures"));
  const holder = { ...tex, params: { ...tex.params, picture: JSON.stringify(g), picMode: 2, loop: 18 } };
  await keep(page, "n1", holder, 1);
  await keep(page, "n9", holder, 9);
  await keep(page, "plain", tex, 1);
  check((await diff(page, "n1", "plain")) > 3 && (await diff(page, "n1", "n9")) > 3, "as Texture Forge's picture a timeline draws, and changes with the clock");
  // As a Layer Forge layer.
  const stack = await page.evaluate(() => window.__lumenTest.defaultLook("layers"));
  const layered = { ...stack, params: { ...stack.params, l2: "", l1: JSON.stringify(g), loop: 18 } };
  await keep(page, "l1", layered, 1);
  await keep(page, "l9", layered, 9);
  await keep(page, "s1", g, 1);
  check((await diff(page, "l1", "s1")) < 3 && (await diff(page, "l1", "l9")) > 3, `as Layer Forge's only layer a timeline draws as itself (differs by ${(await diff(page, "l1", "s1")).toFixed(2)}), and changes with the clock`);
  check((await page.locator('.picture-menu button:has-text("Animate")').count()) === 0, "(no menu is open)");
  // The right-click menu offers it from Studio Forge, without Animate.
  await page.click(".studio-picture", { button: "right" });
  const sendable = await page.locator('.picture-menu button:has-text("Blend")').isEnabled();
  check(sendable, "the picture menu can send a timeline to Texture Forge");
  await page.keyboard.press("Escape");
  noErrors(p, "nest");
  await p.ctx.close();
}

// ---------- phone: no Studio Forge there ----------
if (want("phone")) {
  console.log("\n# phone: the phone layout has no Studio Forge");
  const ctx = await browser.newContext({ ...devices["iPhone 13"] });
  await ctx.addInitScript(() => {
    // A session left in Studio Forge by the desktop layout.
    if (!localStorage.getItem("lumen.session")) localStorage.setItem("lumen.session", JSON.stringify({ effectId: "studio", genomes: {}, locks: {}, strength: 0.45, aspect: 0 }));
  });
  const p = await watch(ctx);
  const { page } = p;
  await page.goto(URL);
  await page.waitForSelector(".chips button");
  await page.waitForTimeout(800);
  const chips = await page.locator(".chips button").allTextContents();
  check(chips.length === 9 && !chips.includes("Studio"), `nine forge chips, none of them Studio (${chips.join(", ")})`);
  check((await page.locator(".chips button.on").count()) === 1 && (await session(page)).effectId !== "studio", "a session left in Studio Forge opens on another forge");
  noErrors(p, "phone");
  await ctx.close();
}

// ---------- long: a whole 5 minutes (several minutes to run) ----------
if (want("long")) {
  console.log("\n# long: a 5-minute timeline renders as one video");
  const p = await desktop();
  const { page } = p;
  const base = await timeline(page);
  // 60 clips of 5 s, each of the three looks in turn, a transition of every kind between them.
  const clips = Array.from({ length: 60 }, (_, i) => ({ ...base.clips[i % 3], id: `k${i}`, track: 0, start: i * 5, dur: 5, tin: { kind: i ? 1 + (i % 8) : 0, dur: 1, dir: i % 4 }, tout: { kind: 0, dur: 1, dir: 0 } }));
  await setTimeline(page, { clips, off: [] });
  check((await page.locator(".studio-summary").textContent()).includes("60 clips · 5:00.0"), "60 clips, 5:00.0");
  const t0 = Date.now();
  const v = await page.evaluate(() => window.__lumenTest.video({ format: "mp4", edge: 1280, fps: 30, loops: 1 }, { w: 16, h: 9 }));
  const took = (Date.now() - t0) / 1000;
  check(v.count === 9000 && v.w === 1280 && v.h === 720, `it renders: ${v.count} frames at ${v.w} × ${v.h}, ${(v.bytes / 2 ** 20).toFixed(0)} MB, in ${took.toFixed(0)} s`);
  const meta = await page.evaluate(async (url) => {
    const video = document.createElement("video");
    video.muted = true;
    video.src = url;
    await new Promise((res, rej) => {
      video.onloadedmetadata = res;
      video.onerror = () => rej(new Error("the video didn't load"));
    });
    video.currentTime = 297.5;
    await new Promise((res) => (video.onseeked = res));
    return { duration: video.duration, w: video.videoWidth };
  }, v.url);
  check(Math.abs(meta.duration - 300) < 0.2, `it plays: ${meta.duration.toFixed(2)} s long, and seeks to its last clip`);
  const left = await page.evaluate(() => window.__lumenTest.pictures().filter(([w, h]) => Math.max(w, h) > 1024).length);
  check(left === 0, "no export-sized picture is left behind");
  noErrors(p, "long");
  await p.ctx.close();
}

await browser.close();
if (failures.length) {
  console.log(`\n${failures.length} check(s) failed:`);
  for (const f of failures) console.log(`  - ${f}`);
  process.exit(1);
}
console.log("\nall checks passed");
