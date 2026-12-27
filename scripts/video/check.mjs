// Plays the finished file back in Edge: its size and length, and JPEGs of a few moments (in
// dist-video/check/) decoded from the MP4 itself, to look at what a viewer will see.
//   node scripts/video/check.mjs [seconds ...]
import { chromium } from "playwright";
import { createReadStream, mkdirSync, statSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { join } from "node:path";
import { FILE } from "./plan.mjs";
import { OUT } from "./lib.mjs";

const file = join(OUT, FILE);
const size = statSync(file).size;
const times = process.argv.slice(2).map(Number);
const server = createServer((req, res) => {
  if (req.url === "/") return res.writeHead(200, { "content-type": "text/html" }).end("<video id=v src=/v.mp4 muted preload=auto></video>");
  if (req.url !== "/v.mp4") return res.writeHead(404).end();
  const m = /bytes=(\d+)-(\d*)/.exec(req.headers.range ?? "");
  const start = m ? +m[1] : 0, end = m && m[2] ? +m[2] : size - 1;
  res.writeHead(m ? 206 : 200, { "content-type": "video/mp4", "accept-ranges": "bytes", "content-length": end - start + 1, ...(m ? { "content-range": `bytes ${start}-${end}/${size}` } : {}) });
  createReadStream(file, { start, end }).pipe(res);
});
await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
try {
  const page = await browser.newPage();
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  const info = await page.evaluate(async () => {
    const v = document.getElementById("v");
    if (v.readyState < 1) await new Promise((ok, no) => ((v.onloadedmetadata = ok), (v.onerror = () => no(new Error("the video can't be played: " + v.error?.message)))));
    return { w: v.videoWidth, h: v.videoHeight, duration: v.duration };
  });
  console.log(`      ${info.w} x ${info.h}, ${info.duration.toFixed(2)} s, ${(size / 1e6).toFixed(1)} MB`);
  mkdirSync(join(OUT, "check"), { recursive: true });
  for (const t of times) {
    const url = await page.evaluate(async (t) => {
      const v = document.getElementById("v");
      await new Promise((ok) => ((v.onseeked = ok), (v.currentTime = t)));
      const c = document.createElement("canvas");
      [c.width, c.height] = [v.videoWidth, v.videoHeight];
      c.getContext("2d").drawImage(v, 0, 0);
      return c.toDataURL("image/jpeg", 0.9);
    }, t);
    writeFileSync(join(OUT, "check", `at-${t}.jpg`), Buffer.from(url.split(",")[1], "base64"));
  }
  if (times.length) console.log(`      ${times.length} frames in dist-video/check/`);
} finally {
  await browser.close();
  server.close();
}
