// Guards refactors of the desktop layout: saves (or compares against) the desktop
// page's DOM structure and the main image's pixels for the default look.
//   npm run build:web && node scripts/desktop-baseline.mjs save
//   npm run build:web && node scripts/desktop-baseline.mjs compare
import { chromium } from "playwright";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const mode = process.argv[2];
const out = resolve("shots/desktop-baseline.json");
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto(pathToFileURL(resolve("dist-web/index.html")).href);
await page.waitForTimeout(2500);
const now = await page.evaluate(() => {
  const app = document.querySelector(".app").cloneNode(true);
  // Ring tiles are random each load; their canvases' content isn't part of the DOM anyway.
  const dom = app.outerHTML;
  const c = document.querySelector(".center canvas");
  const t = document.createElement("canvas");
  t.width = c.width; t.height = c.height;
  const x = t.getContext("2d", { willReadFrequently: true });
  x.drawImage(c, 0, 0);
  let h = 0;
  for (const v of x.getImageData(0, 0, c.width, c.height).data) h = (h * 31 + v) >>> 0;
  return { dom, center: `${c.width}x${c.height}:${h}` };
});
await browser.close();

if (mode === "save") {
  mkdirSync(resolve("shots"), { recursive: true });
  writeFileSync(out, JSON.stringify(now));
  console.log(`saved baseline (${now.dom.length} chars of DOM, center ${now.center})`);
} else {
  const base = JSON.parse(readFileSync(out, "utf8"));
  const domOk = base.dom === now.dom, pixOk = base.center === now.center;
  if (!domOk) {
    let i = 0;
    while (base.dom[i] === now.dom[i]) i++;
    console.log(`DOM differs at ${i}:\n  was: ${base.dom.slice(i - 80, i + 120)}\n  now: ${now.dom.slice(i - 80, i + 120)}`);
  }
  console.log(`${domOk ? "ok  " : "FAIL"}  desktop DOM unchanged`);
  console.log(`${pixOk ? "ok  " : "FAIL"}  main image pixels unchanged (${now.center})`);
  process.exit(domOk && pixOk ? 0 : 1);
}
