// Cuts the sizzle reel's shots (scripts/video/sizzle.mjs) into dist-video/lumen-forge-sizzle.mp4, in
// a hidden Edge that draws the titles, makes the music and encodes (scripts/video/sizzle.html), then
// plays the file back and checks it.
//   STILLS=1.2,7.5   no video: JPEGs of those moments, in dist-video/sizzle-stills/
import { chromium } from "playwright";
import { createReadStream, existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { join, normalize } from "node:path";
import { OUT, ROOT } from "./lib.mjs";

const stills = process.env.STILLS;
const FILE = join(OUT, "lumen-forge-sizzle.mp4"), STILLS = join(OUT, "sizzle-stills");
mkdirSync(STILLS, { recursive: true });

const FILES = {
  "/": [join(ROOT, "scripts", "video", "sizzle.html"), "text/html; charset=utf-8"],
  "/sizzle-looks.mjs": [join(ROOT, "scripts", "video", "sizzle-looks.mjs"), "text/javascript"],
  "/mediabunny.mjs": [join(ROOT, "node_modules", "mediabunny", "dist", "bundles", "mediabunny.mjs"), "text/javascript"],
};
const body = (req) => new Promise((ok, no) => {
  const parts = [];
  req.on("data", (d) => parts.push(d)).on("end", () => ok(Buffer.concat(parts))).on("error", no);
});
const server = createServer(async (req, res) => {
  const url = new URL(req.url, "http://x"), path = decodeURIComponent(url.pathname);
  if (req.method === "POST") {
    const data = await body(req);
    if (path === "/out") writeFileSync(FILE, data);
    else if (path === "/still") writeFileSync(join(STILLS, `${Number(url.searchParams.get("name"))}.jpg`), data);
    return res.writeHead(204).end();
  }
  if (FILES[path]) return res.writeHead(200, { "content-type": FILES[path][1] }).end(readFileSync(FILES[path][0]));
  if (path === "/favicon.ico") return res.writeHead(204).end();
  if (path === "/play") return res.writeHead(200, { "content-type": "text/html" }).end("<video id=v preload=auto></video>");
  const rel = normalize(path.slice(path.startsWith("/shots/") ? 7 : 1));
  const file = path === "/reel.mp4" ? FILE : join(OUT, "sizzle", rel);
  if (rel.startsWith("..") || !existsSync(file)) return res.writeHead(404).end();
  const size = statSync(file).size, m = /bytes=(\d+)-(\d*)/.exec(req.headers.range ?? "");
  const start = m ? +m[1] : 0, end = m && m[2] ? +m[2] : size - 1;
  res.writeHead(m ? 206 : 200, { "content-type": file.endsWith(".mp4") ? "video/mp4" : file.endsWith(".json") ? "application/json" : "image/jpeg", "accept-ranges": "bytes", "content-length": end - start + 1, ...(m ? { "content-range": `bytes ${start}-${end}/${size}` } : {}) });
  createReadStream(file, { start, end }).pipe(res);
});
await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
const base = `http://127.0.0.1:${server.address().port}`;

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
try {
  const page = await browser.newPage();
  page.on("console", (m) => console.log("      " + m.text()));
  const t0 = Date.now();
  await page.goto(`${base}/${stills ? `?stills=${stills}` : ""}`);
  await page.waitForFunction(() => window.__done || window.__fail, null, { timeout: 5 * 60 * 1000, polling: 200 });
  const fail = await page.evaluate(() => window.__fail);
  if (fail) throw new Error(fail);
  console.log(`      done in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  if (!stills) {
    // What a viewer gets: the file's size, length and sound, decoded.
    await page.goto(`${base}/play`);
    const info = await page.evaluate(async () => {
      const v = document.getElementById("v");
      await new Promise((ok, no) => ((v.onloadedmetadata = ok), (v.onerror = () => no(new Error(v.error?.message))), (v.src = "/reel.mp4")));
      const a = await new OfflineAudioContext(2, 48000, 48000).decodeAudioData(await (await fetch("/reel.mp4")).arrayBuffer());
      let peak = 0;
      for (const x of a.getChannelData(0)) peak = Math.max(peak, Math.abs(x));
      return { w: v.videoWidth, h: v.videoHeight, seconds: v.duration, sound: a.duration, channels: a.numberOfChannels, peak };
    });
    console.log(`      ${FILE}: ${info.w} x ${info.h}, ${info.seconds.toFixed(2)} s, sound ${info.sound.toFixed(2)} s in ${info.channels} channels (peak ${info.peak.toFixed(2)}), ${(statSync(FILE).size / 1e6).toFixed(1)} MB`);
    if (info.w !== 1080 || info.h !== 1350 || Math.abs(info.seconds - 20) > 0.1 || info.peak < 0.1) throw new Error("the file isn't what it should be");
  }
} finally {
  await browser.close();
  server.close();
}
