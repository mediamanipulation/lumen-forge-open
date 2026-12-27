// Two thumbnail options for the video, 1280 x 720 JPEGs in dist-video/, made from its own
// pictures: the rendered loops and a frame of the walk-through (so record first).
import { chromium } from "playwright";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { FRAMES, OUT } from "./lib.mjs";

const url = (rel) => pathToFileURL(join(FRAMES, rel)).href;
/** The walk-through's picture at t seconds: the ring of orbs in a grid, after step 6. */
const walk = JSON.parse(readFileSync(join(FRAMES, "walk", "segment.json"), "utf8"));
const app = url(walk.frames.findLast((f) => f.t <= 133).f);

const BASE = `
  * { box-sizing: border-box; margin: 0; }
  body { width: 1280px; height: 720px; overflow: hidden; background: #0a0a0e; color: #f2efe8; font-family: "Segoe UI", system-ui, sans-serif; position: relative; }
  .kicker { font: 700 30px/1 "Segoe UI"; letter-spacing: 7px; color: #ffb547; text-transform: uppercase; }
  h1 { font: 800 118px/0.98 "Segoe UI"; letter-spacing: -2px; text-shadow: 0 4px 30px rgba(0,0,0,.6); }
  .sub { font: 600 38px/1.25 "Segoe UI"; color: #f2efe8; }
  .rule { width: 110px; height: 7px; background: #ffb547; margin: 30px 0 26px; }
`;

const PAGES = {
  // The app itself, with the promise beside it.
  a: `<style>${BASE}
      .bg { position: absolute; inset: 0; background: url("${url("loop-dive/40.jpg")}") center/cover; filter: brightness(.5) saturate(1.1); }
      .shade { position: absolute; inset: 0; background: linear-gradient(90deg, rgba(6,6,10,.94) 0%, rgba(6,6,10,.78) 40%, rgba(6,6,10,.1) 78%); }
      .text { position: absolute; left: 64px; top: 120px; width: 620px; }
      .app { position: absolute; left: 610px; top: 150px; width: 900px; border-radius: 14px; border: 2px solid rgba(255,255,255,.18); box-shadow: 0 30px 80px rgba(0,0,0,.75); transform: perspective(1600px) rotateY(-14deg) rotateX(3deg); transform-origin: left center; }
    </style>
    <div class="bg"></div><div class="shade"></div>
    <img class="app" src="${app}" />
    <div class="text"><div class="kicker">Lumen Forge</div><div class="rule"></div><h1>Getting<br />started</h1><div class="sub" style="margin-top:34px">Pictures, still or moving,<br />twelve variations at a time</div></div>`,
  // Four forges' looks, with the opening line beside them.
  b: `<style>${BASE}
      body { background: radial-gradient(900px 600px at 20% 110%, rgba(255,181,71,.16), transparent), #0a0a0e; }
      .text { position: absolute; left: 60px; top: 96px; width: 640px; }
      h1 { font-size: 92px; }
      .grid { position: absolute; right: 44px; top: 44px; width: 632px; height: 632px; display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
      .grid div { background-size: cover; background-position: center; border-radius: 18px; border: 2px solid rgba(255,255,255,.16); box-shadow: 0 14px 40px rgba(0,0,0,.6); }
    </style>
    <div class="text"><div class="kicker">Lumen Forge</div><div class="rule"></div><h1>Pick.<br />Mutate.<br />Keep.</h1><div class="sub" style="margin-top:34px">Getting started in 7 minutes</div></div>
    <div class="grid">
      <div style='background-image:url("${url("loop-sweep/60.jpg")}")'></div>
      <div style='background-image:url("${url("loop-orbs/60.jpg")}")'></div>
      <div style='background-image:url("${url("loop-dive/40.jpg")}")'></div>
      <div style='background-image:url("${url("loop-julia/100.jpg")}")'></div>
    </div>`,
};

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  for (const [name, html] of Object.entries(PAGES)) {
    const file = join(OUT, `thumb-${name}.html`);
    writeFileSync(file, `<!doctype html><meta charset="utf-8">${html}`);
    await page.goto(pathToFileURL(file).href);
    await page.waitForFunction(() => [...document.images].every((i) => i.complete && i.naturalWidth > 0));
    await page.waitForTimeout(300);
    const out = join(OUT, `thumbnail-${name}.jpg`);
    writeFileSync(out, await page.screenshot({ type: "jpeg", quality: 92 }));
    console.log(`      ${out}  ${(readFileSync(out).length / 1e6).toFixed(2)} MB`);
  }
} finally {
  await browser.close();
}
