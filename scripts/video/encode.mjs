// Puts the recorded segments (dist-video/frames/<name>/segment.json) together as
// dist-video/lumen-forge-getting-started.mp4, in a hidden Edge that draws and encodes each frame
// (scripts/video/encoder.html). Also writes chapters.txt, the chapter times for the description.
//   ONLY=tour,walk      just those segments, to dist-video/preview.mp4
//   STILLS=12.5,40      no video: JPEGs of those moments, in dist-video/stills/
import { chromium } from "playwright";
import { closeSync, createReadStream, existsSync, mkdirSync, openSync, readFileSync, statSync, writeFileSync, writeSync } from "node:fs";
import { createServer } from "node:http";
import { join, normalize } from "node:path";
import { BITRATE, FILE, FPS, SEGMENTS } from "./plan.mjs";
import { FRAMES, OUT, ROOT } from "./lib.mjs";

const only = process.env.ONLY?.split(",");
const stills = process.env.STILLS?.split(",").map(Number);
const names = SEGMENTS.filter((s) => !only || only.includes(s.name));
const segments = names.map(({ name }) => {
  const file = join(FRAMES, name, "segment.json");
  if (!existsSync(file)) throw new Error(`segment ${name} isn't recorded yet (${file})`);
  return JSON.parse(readFileSync(file, "utf8"));
});
const plan = { fps: FPS, bitrate: BITRATE, segments, ...(stills ? { stills } : {}) };

const outFile = join(OUT, only ? "preview.mp4" : FILE);
mkdirSync(join(OUT, "stills"), { recursive: true });
const fd = stills ? null : openSync(outFile, "w");

const TYPES = { ".jpg": "image/jpeg", ".png": "image/png", ".html": "text/html; charset=utf-8", ".mjs": "text/javascript", ".json": "application/json" };
const send = (res, file) => {
  if (!existsSync(file)) return res.writeHead(404).end();
  res.writeHead(200, { "content-type": TYPES[file.slice(file.lastIndexOf("."))] ?? "application/octet-stream", "content-length": statSync(file).size });
  createReadStream(file).pipe(res);
};
const body = (req) => new Promise((ok, no) => {
  const parts = [];
  req.on("data", (d) => parts.push(d)).on("end", () => ok(Buffer.concat(parts))).on("error", no);
});
const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, "http://x");
    const path = decodeURIComponent(url.pathname);
    if (path === "/") return send(res, join(ROOT, "scripts", "video", "encoder.html"));
    if (path === "/mediabunny.mjs") return send(res, join(ROOT, "node_modules", "mediabunny", "dist", "bundles", "mediabunny.mjs"));
    if (path === "/plan.json") return res.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify(plan));
    if (path.startsWith("/frames/")) {
      const rel = normalize(path.slice(8));
      if (rel.startsWith("..")) return res.writeHead(403).end();
      // "@win/x.png" is one of the Windows pictures taken by hand for the manual.
      return send(res, rel.startsWith("@win") ? join(ROOT, "manual", "windows-shots", rel.slice(5)) : join(FRAMES, rel));
    }
    if (req.method === "POST" && path === "/out") {
      const data = await body(req);
      writeSync(fd, data, 0, data.length, Number(url.searchParams.get("pos")));
      return res.writeHead(204).end();
    }
    if (req.method === "POST" && path === "/still-out") {
      writeFileSync(join(OUT, "stills", `${url.searchParams.get("name")}.jpg`), await body(req));
      return res.writeHead(204).end();
    }
    res.writeHead(404).end();
  } catch (e) {
    console.error(e);
    res.writeHead(500).end();
  }
});
await new Promise((ok) => server.listen(0, "127.0.0.1", ok));

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
try {
  const page = await browser.newPage();
  page.on("console", (m) => (m.text().startsWith("progress") ? process.stdout.write(`\r      ${m.text()}   `) : console.log("      page:", m.text())));
  page.on("pageerror", (e) => console.log("      page error:", e.message));
  const t0 = Date.now();
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  await page.waitForFunction(() => window.__done || window.__fail, null, { timeout: 60 * 60 * 1000, polling: 500 });
  const fail = await page.evaluate(() => window.__fail);
  if (fail) throw new Error(fail);
  const done = await page.evaluate(() => window.__done);
  process.stdout.write("\n");
  if (stills) console.log(`      ${done.stills} stills in dist-video/stills/`);
  else {
    closeSync(fd);
    const m = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
    console.log(`      ${outFile}: ${m(done.seconds)} (${done.frames} frames), ${(statSync(outFile).size / 1e6).toFixed(1)} MB, encoded in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
    if (!only) {
      let t = 0;
      const lines = [];
      for (const [i, seg] of segments.entries()) {
        if (names[i].chapter) lines.push(`${m(t)} ${names[i].chapter}`);
        t += Math.round(seg.duration * FPS) / FPS;
      }
      writeFileSync(join(OUT, "chapters.txt"), lines.join("\n") + "\n");
      console.log(lines.map((l) => "      " + l).join("\n"));
    }
  }
} finally {
  await browser.close();
  server.close();
}
