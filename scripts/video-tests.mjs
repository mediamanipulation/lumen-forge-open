// Browser tests for video export (docs/video.md), against the self-contained build, through the
// #test hook and the Export popover.
//
//   npm run build:web && npm run test:video
//
// Optional env: CHROME_PATH (on Windows, Edge), ONLY=decode,panel,pictures,phone to run some sections.
import { chromium, devices } from "playwright";
import { mkdirSync, statSync } from "node:fs";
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

async function watch(ctx) {
  const page = await ctx.newPage();
  const errs = [];
  page.on("pageerror", (e) => errs.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errs.push(m.text());
  });
  return { page, errs };
}

async function desktop() {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
  const p = await watch(ctx);
  await p.page.goto(URL);
  await p.page.waitForSelector(".mutant canvas");
  await p.page.waitForTimeout(800);
  return { ctx, ...p };
}

const draws = (page) => page.evaluate(() => window.__lumenTest.draws());
async function settle(page) {
  let last = -1;
  for (let i = 0; i < 80; i++) {
    const d = await draws(page);
    if (d === last) return;
    last = d;
    await page.waitForTimeout(300);
  }
}

/** Opens effect with patch over its params (a function of the session gives the patch), by
 *  rewriting the session and reloading. */
async function setParams(page, effect, patch, aspect = 0) {
  await page.waitForFunction(() => !!localStorage.getItem("lumen.session"));
  await page.evaluate(
    ([effect, patch, aspect]) => {
      const s = JSON.parse(localStorage.getItem("lumen.session"));
      const p = typeof patch === "string" ? new Function("s", `return (${patch})(s)`)(s) : patch;
      s.effectId = effect;
      s.aspect = aspect;
      s.genomes[effect] = { ...s.genomes[effect], params: { ...s.genomes[effect].params, ...p } };
      localStorage.setItem("lumen.session", JSON.stringify(s));
    },
    [effect, typeof patch === "function" ? patch.toString() : patch, aspect],
  );
  await page.reload();
  await page.waitForSelector(".mutant canvas");
  await settle(page);
}

/** In the page: decodes the video at url at the given frame times into window.__frames[name + i],
 *  w × h; returns what the element says of it. */
const decodeVideo = (page, url, name, times, w, h) =>
  page.evaluate(
    async ([url, name, times, w, h]) => {
      const v = document.createElement("video");
      v.muted = true;
      v.src = url;
      await new Promise((r, j) => {
        v.onloadeddata = r;
        v.onerror = () => j(new Error(`video error ${v.error?.code}`));
      });
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      const ctx = c.getContext("2d", { willReadFrequently: true });
      window.__frames ??= {};
      for (const [i, t] of times.entries()) {
        v.currentTime = t;
        await new Promise((r) => (v.onseeked = r));
        ctx.drawImage(v, 0, 0, w, h);
        window.__frames[name + i] = ctx.getImageData(0, 0, w, h).data;
      }
      return { duration: v.duration, w: v.videoWidth, h: v.videoHeight };
    },
    [url, name, times, w, h],
  );

/** In the page: decodes a GIF's frames into window.__frames[name + i] with ImageDecoder. */
const decodeGif = (page, url, name, frames) =>
  page.evaluate(
    async ([url, name, frames]) => {
      const blob = await (await fetch(url)).blob();
      const d = new ImageDecoder({ data: blob.stream(), type: "image/gif" });
      await d.tracks.ready;
      await d.completed;
      const count = d.tracks.selectedTrack.frameCount;
      const out = { count, durations: [], w: 0, h: 0 };
      window.__frames ??= {};
      for (const i of frames) {
        const { image } = await d.decode({ frameIndex: i });
        out.durations.push(image.duration);
        out.w = image.displayWidth;
        out.h = image.displayHeight;
        const c = document.createElement("canvas");
        c.width = out.w;
        c.height = out.h;
        const ctx = c.getContext("2d", { willReadFrequently: true });
        ctx.drawImage(image, 0, 0);
        window.__frames[name + i] = ctx.getImageData(0, 0, out.w, out.h).data;
        image.close();
      }
      return out;
    },
    [url, name, frames],
  );

/** Mean absolute RGB difference, 0–255, of a decoded frame and a kept render (or another frame). */
const meanDiff = (page, frame, other) =>
  page.evaluate(
    ([frame, other]) => {
      const x = window.__frames[frame], y = window.__frames[other] ?? window.__lumenTest.kept(other);
      if (!x || !y || x.length !== y.length) return 255;
      let s = 0, n = 0;
      for (let i = 0; i < x.length; i += 4) {
        s += Math.abs(x[i] - y[i]) + Math.abs(x[i + 1] - y[i + 1]) + Math.abs(x[i + 2] - y[i + 2]);
        n += 3;
      }
      return s / n;
    },
    [frame, other],
  );

/** A moving Texture Forge: Evolve once a 2 s loop. */
const MOVING = { mEvolve: 1, loop: 2, loopMode: 0 };

if (want("decode")) {
  console.log("\n# decode: the files are what the look draws");
  const p = await desktop();
  const { page } = p;
  await setParams(page, "textures", MOVING);
  const v = await page.evaluate(() => window.__lumenTest.video({ edge: 512, fps: 24, loops: 1 }));
  check(v.ext === "mp4" && v.mime === "video/mp4", `an MP4 here (${v.ext}, ${v.mime})`);
  check(v.w === 512 && v.h === 512 && v.count === 48, `512 × 512, 48 frames for a 2 s loop at 24 fps (${v.w} × ${v.h}, ${v.count})`);
  await page.evaluate(async () => {
    for (const t of [0, 1, 1 + 3 / 24]) await window.__lumenTest.renderAt(t, 512, `t${t}`);
  });
  const meta = await decodeVideo(page, v.url, "mp4-", [0.5 / 24, 24.5 / 24], 512, 512);
  check(meta.w === 512 && meta.h === 512 && Math.abs(meta.duration - 2) < 0.05, `it decodes: ${meta.w} × ${meta.h}, ${meta.duration.toFixed(3)} s`);
  const d0 = await meanDiff(page, "mp4-0", "t0"), d1 = await meanDiff(page, "mp4-1", "t1"), apart = await meanDiff(page, "mp4-1", "mp4-0");
  const later = await meanDiff(page, "mp4-1", `t${1 + 3 / 24}`);
  // A key frame keeps more than one between: lossy, so a margin.
  check(d0 < 4, `frame 0 is the look at t = 0 (mean diff ${d0.toFixed(2)})`);
  check(d1 < 7 && d1 < later, `frame 24 is the look at t = 1 (mean diff ${d1.toFixed(2)}; ${later.toFixed(2)} from three frames on)`);
  check(apart > 8, `and they differ (mean diff ${apart.toFixed(2)})`);

  const g = await page.evaluate(() => window.__lumenTest.video({ format: "gif", edge: 256, loops: 1 }));
  check(g.ext === "gif" && g.count === 50 && g.w === 256, `a GIF: 50 frames of 256 for 2 s at 25 fps (${g.ext}, ${g.count}, ${g.w})`);
  await page.evaluate(() => window.__lumenTest.renderAt(0, 256, "g0"));
  const gm = await decodeGif(page, g.url, "gif-", [0, 25]);
  check(gm.count === 50 && gm.w === 256 && gm.h === 256, `it decodes: ${gm.count} frames, ${gm.w} × ${gm.h}`);
  check(gm.durations.every((d) => d === 40000), `40 ms frames (${gm.durations.join(", ")} µs)`);
  const gd = await meanDiff(page, "gif-0", "g0");
  check(gd < 6, `its frame 0 is the look at t = 0 (mean diff ${gd.toFixed(2)})`);
  check((await meanDiff(page, "gif-25", "gif-0")) > 8, "and it moves");

  await setParams(page, "textures", { ...MOVING, loopMode: 1 });
  const f = await page.evaluate(() => window.__lumenTest.video({ edge: 256, fps: 30, seconds: 1 }));
  check(f.count === 30, `running free, 1 s at 30 fps is 30 frames (${f.count})`);

  // Every aspect's sizes are even for the encoder: 3:2 at 720p is 1280 × 854.
  await setParams(page, "textures", MOVING);
  const odd = await page.evaluate(() => window.__lumenTest.video({ edge: 1280, fps: 24, loops: 1 }, { w: 3, h: 2 }));
  check(odd.w === 1280 && odd.h === 854 && odd.bytes > 1000, `3:2 at 720p encodes at 1280 × 854 (${odd.w} × ${odd.h}, ${odd.bytes} bytes)`);

  // 4K at 60 fps: Mediabunny names H.264's level from the size alone.
  const uhd = await page.evaluate(() => window.__lumenTest.video({ edge: 3840, fps: 60, loops: 1 }, { w: 16, h: 9 }));
  const uhdMeta = await decodeVideo(page, uhd.url, "uhd-", [0.5 / 60], 3840, 2160);
  check(
    uhd.ext === "mp4" && uhd.count === 120 && uhdMeta.w === 3840 && uhdMeta.h === 2160 && Math.abs(uhdMeta.duration - 2) < 0.05,
    `4K at 60 fps encodes as MP4 and decodes (${uhd.ext}, ${uhd.count} frames, ${uhdMeta.w} × ${uhdMeta.h}, ${uhdMeta.duration.toFixed(3)} s)`,
  );
  noErrors(p, "decode");
  await p.ctx.close();

  // A driver reset mid-video stops it with a reason, rather than saving a broken file.
  const q = await desktop();
  await setParams(q.page, "textures", MOVING);
  const lost = await q.page.evaluate(async () => {
    const job = window.__lumenTest.video({ edge: 512, fps: 24, loops: 4 }).then(
      () => "saved",
      (e) => String(e?.message ?? e),
    );
    await new Promise((r) => setTimeout(r, 400));
    window.__lumenTest.loseContext();
    return job;
  });
  check(/graphics driver reset/.test(lost), `a lost context stops the video and says why (${lost})`);
  await q.ctx.close();
}

if (want("panel")) {
  console.log("\n# panel: the Export popover's Video tab");
  const p = await desktop();
  const { page } = p;
  await setParams(page, "textures", { mEvolve: 0, mColor: 0, mDive: 0 });
  const openVideo = async () => {
    if (!(await page.locator(".export .popover").isVisible())) await page.locator(".export > button.primary").click();
    await page.getByRole("tab", { name: "Video" }).click();
  };
  await openVideo();
  check(await page.getByText("This look doesn't move").isVisible(), "a still look gets the hint instead of Render");
  check((await page.getByRole("button", { name: "Render video" }).count()) === 0, "and no Render video button");

  await setParams(page, "textures", MOVING);
  await openVideo();
  const dims = await page.locator(".export .popover .dims").innerText();
  check(/^1920 × 1920 · 30 fps · 2 s · 60 frames · Square$/.test(dims), `the dims line says what will be made (${dims})`);
  await page.locator(".export .popover").getByRole("button", { name: "4 loops" }).click();
  check((await page.locator(".export .popover .dims").innerText()).includes("8 s · 240 frames"), "4 loops is 8 s, 240 frames");
  await page.locator(".export .popover").getByRole("button", { name: "1 loop", exact: true }).click();
  await page.locator(".export .popover").getByRole("button", { name: "720p" }).click();
  await page.locator(".export .popover").getByRole("button", { name: "24", exact: true }).click();
  await page.screenshot({ path: `${SHOTS}/video-panel.png`, clip: { x: 1440 - 520, y: 0, width: 520, height: 560 } });

  // Playing before: paused while it renders, playing after.
  await page.evaluate(() => window.__lumenTest.clock.play());
  const download = page.waitForEvent("download", { timeout: 120000 });
  await page.getByRole("button", { name: "Render video" }).click();
  await page.locator(".video-progress .frames").waitFor({ timeout: 5000 });
  check(await page.evaluate(() => !window.__lumenTest.clock.playing()), "playback pauses while it renders");
  check(/Frame \d+ of 48/.test(await page.locator(".video-progress .frames").innerText()), "it counts frames of 48");
  const d = await download;
  const path = await d.path();
  check(/^lumen-texture-forge-.*\.mp4$/.test(d.suggestedFilename()) && statSync(path).size > 1000, `Render downloads an .mp4 (${d.suggestedFilename()}, ${statSync(path).size} bytes)`);
  await page.getByText("Saved 1280×1280").waitFor({ timeout: 5000 });
  check(await page.evaluate(() => window.__lumenTest.clock.playing()), "and plays again afterwards");
  await page.evaluate(() => window.__lumenTest.clock.pause());

  // Cancel: a long one, stopped a few frames in.
  await page.locator(".export .popover").getByRole("button", { name: "4 loops" }).click();
  let downloaded = false;
  page.on("download", () => (downloaded = true));
  await page.getByRole("button", { name: "Render video" }).click();
  await page.waitForFunction(() => /Frame [3-9]/.test(document.querySelector(".video-progress .frames")?.textContent ?? ""), null, { timeout: 30000 });
  check(await page.getByRole("button", { name: "Cancel" }).isEnabled(), "Cancel is enabled during the video's own export");
  await page.getByRole("button", { name: "Cancel" }).click();
  await page.getByText("Cancelled").waitFor({ timeout: 10000 });
  await page.waitForTimeout(1500);
  check(!downloaded, "Cancel stops it, and nothing downloads");
  check(await page.getByRole("button", { name: "Render video" }).isVisible(), "Render video is back");
  check(await page.getByRole("button", { name: "Render PNG" }).count() === 0, "(on the Video tab)");

  // GIF from the popover.
  await page.locator(".export .popover").getByRole("button", { name: "1 loop", exact: true }).click();
  await page.locator(".export .popover").getByRole("button", { name: "GIF" }).click();
  check(await page.getByText("GIFs play at 25 frames a second").isVisible(), "GIF says its frame rate");
  await page.locator(".export .popover").getByRole("button", { name: "480" }).click();
  await page.locator(".export .popover").getByRole("button", { name: "4 loops" }).click();
  check(/ 25 fps · 8 s · 200 frames/.test(await page.locator(".export .popover .dims").innerText()), "8 s of GIF is whole");
  await setParams(page, "textures", { ...MOVING, loop: 30 });
  await openVideo();
  await page.locator(".export .popover").getByRole("button", { name: "GIF" }).click();
  const capped = await page.locator(".export .popover .dims").innerText();
  check(/ 25 fps · 20 s · 500 frames/.test(capped) && (await page.getByText("GIFs stop at 20 s, before this loop comes round").isVisible()), `a 30 s loop's GIF stops at 20 s and says so (${capped})`);
  await setParams(page, "textures", MOVING);
  await openVideo();
  await page.locator(".export .popover").getByRole("button", { name: "GIF" }).click();
  await page.locator(".export .popover").getByRole("button", { name: "480" }).click();
  const gifDownload = page.waitForEvent("download", { timeout: 60000 });
  await page.getByRole("button", { name: "Render video" }).click();
  const gd = await gifDownload;
  check(/\.gif$/.test(gd.suggestedFilename()) && statSync(await gd.path()).size > 1000, `GIF downloads a .gif (${gd.suggestedFilename()})`);

  // The choices outlive the popover.
  await page.locator(".export .popover").getByRole("button", { name: "800" }).click();
  await page.locator(".export > button.primary").click();
  await page.locator(".export .popover").waitFor({ state: "hidden" });
  await page.locator(".export > button.primary").click();
  await page.getByRole("tab", { name: "Video" }).click();
  const kept = (n) => page.locator(".export .popover .seg button.on", { hasText: n }).count();
  check((await kept("GIF")) === 1 && (await kept("800")) === 1, "The Video tab keeps its choices after closing");

  // The Image tab is as it was.
  await page.getByRole("tab", { name: "Image" }).click();
  check(await page.getByRole("button", { name: "Render PNG" }).isVisible(), "the Image tab still renders PNGs");
  noErrors(p, "panel");
  await p.ctx.close();
}

if (want("pictures")) {
  console.log("\n# pictures: a still picture is made once for the whole video");
  const p = await desktop();
  const { page } = p;
  await setParams(page, "textures", (s) => ({ picture: JSON.stringify(s.genomes.gradient), picMode: 0, mEvolve: 1, loop: 2, loopMode: 0 }));
  const before = await page.evaluate(() => window.__lumenTest.pictureMakes());
  const v = await page.evaluate(() => window.__lumenTest.video({ edge: 1280, fps: 24, loops: 1 }));
  const made = (await page.evaluate(() => window.__lumenTest.pictureMakes())) - before;
  check(v.count === 48 && made <= 1, `48 frames made the still picture ${made} time(s)`);
  const held = await page.evaluate(() => window.__lumenTest.pictures());
  check(
    held.every(([w, h]) => Math.max(w, h) <= 1024),
    `and the video lets its full-size pictures go (holding ${JSON.stringify(held)})`,
  );
  noErrors(p, "pictures");
  await p.ctx.close();
}

if (want("phone")) {
  console.log("\n# phone: Share video and Share GIF in the More sheet");
  // A phone with a share sheet that records what it was handed, and whether from a tap.
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, screen: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, acceptDownloads: true });
  await ctx.addInitScript(() => {
    window.__shares = [];
    Navigator.prototype.canShare = () => true;
    Navigator.prototype.share = async ({ files }) => {
      window.__shares.push({ tap: navigator.userActivation.isActive, name: files[0].name, type: files[0].type, size: files[0].size });
    };
  });
  const p = await watch(ctx);
  const { page } = p;
  await page.goto(URL);
  await page.waitForSelector(".phone-layout .ptile canvas", { timeout: 15000 });
  await page.waitForTimeout(1000);
  const tiles = () => page.waitForSelector(".phone-layout .ptile canvas", { timeout: 15000 });
  const more = async () => {
    await page.getByRole("button", { name: "More" }).click();
    await page.locator(".more-sheet .share-video").scrollIntoViewIfNeeded();
  };
  const phoneParams = async (patch) => {
    await page.evaluate((patch) => {
      const s = JSON.parse(localStorage.getItem("lumen.session"));
      s.effectId = "textures";
      s.genomes.textures = { ...s.genomes.textures, params: { ...s.genomes.textures.params, ...patch } };
      localStorage.setItem("lumen.session", JSON.stringify(s));
    }, patch);
    await page.reload();
    await tiles();
    await page.waitForTimeout(800);
  };
  await phoneParams({ mEvolve: 0, mColor: 0, mDive: 0 });
  await more();
  check(await page.getByRole("button", { name: "Share video" }).isDisabled(), "Share video waits for a look that moves");
  await phoneParams(MOVING);
  await more();
  await page.getByRole("button", { name: "Share video" }).click();
  check(/Making video/.test(await page.locator(".toast").innerText()), "the toast says it's making the video");
  await page.waitForSelector(".share-ready", { timeout: 120000 });
  check((await page.locator(".share-ready").innerText()).startsWith("Video ready"), "then offers it");
  await page.screenshot({ path: `${SHOTS}/video-phone.png` });
  await page.locator(".share-ready").getByRole("button", { name: "Share video" }).click();
  await page.waitForTimeout(300);
  const shares = await page.evaluate(() => window.__shares);
  check(
    shares.length === 1 && shares[0].tap && shares[0].type === "video/mp4" && /\.mp4$/.test(shares[0].name) && shares[0].size > 1000,
    `the share sheet gets an MP4 straight from the tap (${JSON.stringify(shares)})`,
  );

  // Cancel from the toast (a long loop, so there's time), then a GIF.
  await phoneParams({ ...MOVING, loop: 16 });
  await more();
  await page.getByRole("button", { name: "Share GIF" }).click();
  await page.locator(".toast").getByRole("button", { name: "Cancel" }).click();
  await page.getByText("Cancelled").waitFor({ timeout: 10000 });
  check((await page.locator(".share-ready").count()) === 0, "Cancel in the toast stops it");
  await phoneParams(MOVING);
  await more();
  await page.getByRole("button", { name: "Share GIF" }).click();
  await page.waitForSelector(".share-ready", { timeout: 120000 });
  await page.locator(".share-ready").getByRole("button", { name: "Share GIF" }).click();
  await page.waitForTimeout(300);
  const gif = (await page.evaluate(() => window.__shares)).at(-1);
  check(gif?.type === "image/gif" && /\.gif$/.test(gif.name), `Share GIF hands over a GIF (${JSON.stringify(gif)})`);
  noErrors(p, "phone");
  await ctx.close();
}

await browser.close();
console.log(`\n${failures.length ? `${failures.length} FAILED` : "all passed"}`);
process.exit(failures.length ? 1 : 0);
