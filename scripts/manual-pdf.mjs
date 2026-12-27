// Prints the manual to <dir>/lumen-forge-manual.pdf from <dir>/print.html (build it with manual-build.mjs).
// Two passes: count the pages of the front matter and of each chapter alone, then print the whole book
// with those start pages filled into the contents. Each print first redraws the page's screenshots
// smaller, as JPEGs (shrinkFigures): the site's files are sized for screens, and the PDF would embed
// them whole. Fails if the front matter or a chapter counts 0 pages (the contents would be numbered
// wrongly), or if the PDF is over 25 MB or the folder with it over 120 MB.
// Usage: node scripts/manual-pdf.mjs [--dir dist-manual]
// Optional env: CHROME_PATH (use a specific Chromium, e.g. Edge).
import { chromium } from "playwright";
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { resolve, join } from "node:path";
import { pathToFileURL } from "node:url";
import { chapterStarts, countPdfPages, pageCountProblem } from "./manual/pdf.mjs";

const args = process.argv.slice(2);
const at = args.indexOf("--dir");
const dir = resolve(at >= 0 ? args[at + 1] : "dist-manual");
const printUrl = pathToFileURL(join(dir, "print.html")).href;
const version = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")).version;

const html = readFileSync(join(dir, "print.html"), "utf8");
const ids = [...html.matchAll(/<section class="chapter" id="([^"]+)"/g)].map((m) => m[1]);
if (!ids.length) throw new Error("no chapters found in " + join(dir, "print.html"));

const footer =
  `<div style="width:100%;font-size:8px;text-align:center;font-family:Segoe UI,Arial,sans-serif;color:#555">` +
  `Lumen Forge ${version} manual · <span class="pageNumber"></span></div>`;

/** Limits: the PDF, and the folder with it, which is the upload (docs/manual.md, "Publishing"). */
const PDF_MB = 25;
const UPLOAD_MB = 120;

/** Print widths in px, about 200 dpi: a figure is at most 160 mm wide, the drawn phone 62 mm (here
 *  245 dpi), a sideways one 128 mm, a clip's still 110 mm. 240 dpi made a 26 MB PDF. */
const SHRINK = { widths: { figure: 1275, phone: 600, sideways: 1100, clip: 765 }, quality: 0.68 };

/**
 * Runs in the page: every figure's picture is redrawn on a canvas at most its width in `widths`
 * (a clip's still, a phone shot in its drawn phone, a phone on its side, anything else) and put
 * back as a JPEG of `quality`, over white in case a PNG has clear parts. The img keeps its width
 * and height attributes, so the layout, and with it the page count, stays the same. JPEGs already
 * within their width are redrawn too: the shots are saved at quality 90, more than paper needs.
 * Returns how many were redrawn.
 */
async function shrinkFigures({ widths, quality }) {
  let n = 0;
  for (const img of document.querySelectorAll("figure.shot img")) {
    img.loading = "eager";
    if (!img.complete) {
      await new Promise((done) => {
        img.addEventListener("load", done, { once: true });
        img.addEventListener("error", done, { once: true });
      });
    }
    await img.decode().catch(() => {});
    if (!img.naturalWidth) continue;
    const fig = img.closest("figure.shot");
    const target = img.classList.contains("print-poster")
      ? widths.clip
      : fig.classList.contains("landscape")
        ? widths.sideways
        : fig.classList.contains("phone")
          ? widths.phone
          : widths.figure;
    const w = Math.min(img.naturalWidth, target);
    const h = Math.max(1, Math.round((img.naturalHeight * w) / img.naturalWidth));
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, w, h);
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, w, h);
    img.src = c.toDataURL("image/jpeg", quality);
    await img.decode().catch(() => {});
    n++;
  }
  return n;
}

// Pages opened from files can't read each other's pixels without this flag: the canvas would be
// tainted, and toDataURL would throw.
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ["--allow-file-access-from-files"] });
try {
  const page = await browser.newPage();
  async function print(query, path) {
    await page.goto(printUrl + query, { waitUntil: "load" });
    await page.evaluate(() => document.fonts && document.fonts.ready);
    await page.evaluate(shrinkFigures, SHRINK);
    return page.pdf({
      path,
      format: "A4",
      printBackground: true,
      outline: true,
      tagged: true,
      margin: { top: "18mm", bottom: "18mm", left: "16mm", right: "16mm" },
      displayHeaderFooter: true,
      headerTemplate: "<span></span>",
      footerTemplate: footer,
    });
  }
  const count = async (query) => countPdfPages(await print(query, undefined));

  const front = await count("?only=front");
  const chapterPages = [];
  for (const id of ids) chapterPages.push(await count("?only=" + encodeURIComponent(id)));
  // A part that counted 0 pages means the counting failed; stop before printing a book whose
  // contents would be numbered wrongly.
  const problem = pageCountProblem(front, ids, chapterPages);
  if (problem) throw new Error(problem);
  const starts = chapterStarts(front, chapterPages);
  const map = Object.fromEntries(ids.map((id, i) => [id, starts[i]]));

  const out = join(dir, "lumen-forge-manual.pdf");
  const bytes = await print("?pages=" + encodeURIComponent(JSON.stringify(map)), out);
  const total = countPdfPages(bytes);
  const expected = front + chapterPages.reduce((a, b) => a + b, 0);
  console.log(`front ${front} pages; chapters ${chapterPages.join(", ")}; book ${total} pages (expected ${expected})`);
  if (total !== expected) {
    console.error("The book's page count differs from front + chapters, so the contents numbers may be off.");
    process.exitCode = 1;
  }
  console.log("wrote " + out);
  // The upload is the whole folder, the PDF included (docs/manual.md, "Publishing"); the build's
  // 120 MB limit is for the site alone, since it runs before the PDF exists.
  const sizeOf = (p) => (statSync(p).isDirectory() ? readdirSync(p).reduce((n, f) => n + sizeOf(join(p, f)), 0) : statSync(p).size);
  const mb = (n) => `${(n / 1024 / 1024).toFixed(1)} MB`;
  const all = sizeOf(dir);
  console.log(`  PDF ${mb(bytes.length)} (limit ${PDF_MB} MB); the folder with it ${mb(all)} (limit ${UPLOAD_MB} MB)`);
  if (bytes.length > PDF_MB * 1024 * 1024) {
    console.error(`The PDF is ${mb(bytes.length)}, over the ${PDF_MB} MB limit.`);
    process.exitCode = 1;
  }
  if (all > UPLOAD_MB * 1024 * 1024) {
    console.error(`The folder with the PDF is ${mb(all)}, over the ${UPLOAD_MB} MB limit.`);
    process.exitCode = 1;
  }
} finally {
  await browser.close();
}
