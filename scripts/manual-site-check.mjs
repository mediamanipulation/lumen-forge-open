// Checks a built manual the way a reader opens it: from a folder (file://), in Edge.
//
//   npm run manual:build && npm run manual:check        (or: node scripts/manual-site-check.mjs [dir])
//
// Optional env: CHROME_PATH (on Windows, Edge: "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe").
import { chromium } from "playwright";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const DIR = resolve(process.argv[2] || "dist-manual");
if (!existsSync(join(DIR, "index.html"))) {
  console.error(`No manual in ${DIR}: run npm run manual:build first.`);
  process.exit(1);
}
const PAGES = readdirSync(DIR).filter((f) => f.endsWith(".html"));
const urlOf = (file, rest = "") => pathToFileURL(join(DIR, file)).href + rest;

const failures = [];
const check = (ok, msg) => {
  console.log(`${ok ? "ok  " : "FAIL"}  ${msg}`);
  if (!ok) failures.push(msg);
};
const pageErrors = [];
const watch = (page) => {
  page.on("pageerror", (e) => pageErrors.push(`${page.url()}: ${e.message}`));
  page.on("console", (m) => m.type() === "error" && pageErrors.push(`${page.url()}: ${m.text()}`));
  return page;
};

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
const open = async (options = {}) => {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, ...options });
  return { context, page: watch(await context.newPage()) };
};

try {
  // ---------- every local link and file resolves (read from the files) ----------
  {
    const idsOf = new Map();
    const ids = (file) => {
      if (!idsOf.has(file)) idsOf.set(file, new Set([...readFileSync(join(DIR, file), "utf8").matchAll(/ id="([^"]+)"/g)].map((m) => m[1])));
      return idsOf.get(file);
    };
    const broken = [];
    let links = 0;
    let pdfMissing = false;
    for (const file of PAGES) {
      const html = readFileSync(join(DIR, file), "utf8");
      const refs = [...html.matchAll(/<(a|img|video|source|script|link)\b[^>]*>/g)].flatMap(([t, tag]) =>
        [...t.matchAll(/\s(href|src|poster)="([^"]*)"/g)].map(([, attr, value]) => [tag, attr, value])
      );
      for (const [tag, attr, value] of refs) {
        if (/^[a-z][a-z0-9+.-]*:/i.test(value) || value === "") continue;
        links++;
        const [path, hash] = value.split("#");
        const target = path ? resolve(dirname(join(DIR, file)), decodeURIComponent(path)) : join(DIR, file);
        if (!existsSync(target)) {
          if (path === "lumen-forge-manual.pdf") pdfMissing = true;
          else broken.push(`${file}: <${tag} ${attr}="${value}"> - no such file`);
          continue;
        }
        if (hash && target.endsWith(".html") && !ids(target.slice(DIR.length + 1)).has(decodeURIComponent(hash))) {
          broken.push(`${file}: <${tag} ${attr}="${value}"> - no such id`);
        }
      }
    }
    check(broken.length === 0, `every local link and file resolves (${links} on ${PAGES.length} pages)${broken.length ? `:\n        ${broken.slice(0, 20).join("\n        ")}` : ""}`);
    if (pdfMissing) console.log("note  lumen-forge-manual.pdf isn't built yet (npm run manual:pdf)");
  }

  // ---------- the cover opens from a folder, and search finds a page ----------
  {
    const { context, page } = await open();
    await page.goto(urlOf("index.html"));
    check((await page.title()) === "Lumen Forge manual", "index.html opens over file://");
    const word = await page.evaluate(() => {
      const e = (window.MANUAL_INDEX || []).find((x) => x.heading !== x.title) || (window.MANUAL_INDEX || [])[0];
      return e ? e.heading.split(/[^A-Za-z]+/).sort((a, b) => b.length - a.length)[0] : null;
    });
    check(!!word, `the search index has entries (searching for "${word}")`);
    if (word) {
      await page.locator(".search-input").pressSequentially(word.toLowerCase());
      const first = page.locator(".search-results a").first();
      const shown = await first.waitFor({ timeout: 3000 }).then(() => true, () => false);
      const href = shown ? await first.getAttribute("href") : null;
      check(shown, `typing "${word.toLowerCase()}" lists results (first: ${href})`);
      if (shown) {
        await Promise.all([page.waitForURL((u) => u.pathname.endsWith(href.split("#")[0])), first.click()]);
        const file = fileURLToPath(page.url().split("#")[0]);
        const hash = decodeURIComponent(new URL(page.url()).hash.slice(1));
        const target = hash ? await page.locator(`[id="${hash}"]`).count() : 1;
        check(existsSync(file) && target === 1, `the result opens ${page.url().slice(page.url().lastIndexOf("/") + 1)}`);
      }
    }
    await context.close();
  }

  // ---------- the theme toggle, remembered, and with storage blocked ----------
  {
    const chapter = PAGES.find((f) => !["index.html", "print.html"].includes(f)) ?? "index.html";
    const { context, page } = await open();
    await page.goto(urlOf(chapter));
    const theme = () => page.evaluate(() => document.documentElement.getAttribute("data-theme"));
    const bg = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    const before = await theme();
    const bgBefore = await bg();
    await page.click(".theme-btn");
    const after = await theme();
    check(after && after !== before && (await bg()) !== bgBefore, `the theme button switches the theme (${before ?? "system"} → ${after})`);
    await page.reload();
    check((await theme()) === after, "the chosen theme is remembered on the next page load");
    await page.click(".theme-btn");
    check((await theme()) !== after, "a second press switches it back");
    await context.close();

    const blocked = await open();
    await blocked.context.addInitScript(() => {
      Object.defineProperty(window, "localStorage", {
        configurable: true,
        get() {
          throw new DOMException("The operation is insecure.", "SecurityError");
        },
      });
    });
    const errorsBefore = pageErrors.length;
    await blocked.page.goto(urlOf(chapter));
    const t0 = await blocked.page.evaluate(() => document.documentElement.getAttribute("data-theme"));
    await blocked.page.click(".theme-btn");
    const t1 = await blocked.page.evaluate(() => document.documentElement.getAttribute("data-theme"));
    await blocked.page.click(".theme-btn");
    const t2 = await blocked.page.evaluate(() => document.documentElement.getAttribute("data-theme"));
    check(t1 && t1 !== t0 && t2 !== t1 && pageErrors.length === errorsBefore, `with storage blocked the theme button still works (${t0 ?? "system"} → ${t1} → ${t2}) and nothing throws`);
    await blocked.context.close();
  }

  // ---------- a phone: no sideways scrolling, and the contents fold away ----------
  {
    const { context, page } = await open({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    const wide = [];
    for (const file of PAGES) {
      await page.goto(urlOf(file));
      const w = await page.evaluate(() => document.documentElement.scrollWidth);
      if (w > 390) wide.push(`${file} (${w} px)`);
    }
    check(wide.length === 0, `at 390×844 no page scrolls sideways${wide.length ? `: ${wide.join(", ")}` : ` (${PAGES.length} pages)`}`);
    await page.goto(urlOf("index.html"));
    const hidden = !(await page.locator(".sidebar").isVisible());
    await page.click(".menu-btn");
    const opened = await page.locator(".sidebar").isVisible();
    check(hidden && opened, "at 390 px the contents are behind the Contents button, which opens them");
    await context.close();
  }

  // ---------- printing a page leaves out the sidebar, search and buttons ----------
  {
    const chapter = PAGES.find((f) => !["index.html", "print.html"].includes(f)) ?? "index.html";
    const { context, page } = await open();
    await page.goto(urlOf(chapter));
    await page.emulateMedia({ media: "print" });
    const shown = await page.evaluate(() =>
      [".sidebar", ".search", ".theme-btn", ".prevnext"].filter((s) => {
        const el = document.querySelector(s);
        return el && getComputedStyle(el).display !== "none";
      })
    );
    check(shown.length === 0, `printing ${chapter} hides the sidebar, search, theme button and previous/next${shown.length ? ` (shown: ${shown.join(", ")})` : ""}`);
    await context.close();
  }

  // ---------- print.html: ?only= and ?pages= ----------
  {
    const { context, page } = await open();
    await page.goto(urlOf("print.html", "?only=front"));
    const front = await page.evaluate(() => ({ front: document.querySelectorAll(".front").length, chapters: document.querySelectorAll("section.chapter").length, pg: document.querySelectorAll("ol.toc .pg[data-for]").length }));
    const ids = await page.evaluate(() => [...document.querySelectorAll("ol.toc .pg[data-for]")].map((s) => s.getAttribute("data-for")));
    check(front.front === 1 && front.chapters === 0 && front.pg > 0, `print.html?only=front keeps the cover and contents only (${front.pg} contents entries)`);
    if (ids.length) {
      await page.goto(urlOf("print.html", `?only=${ids[0]}`));
      const one = await page.evaluate(() => ({ front: document.querySelectorAll(".front").length, ids: [...document.querySelectorAll("section.chapter")].map((s) => s.id) }));
      check(one.front === 0 && one.ids.length === 1 && one.ids[0] === ids[0], `print.html?only=${ids[0]} keeps that chapter only`);
      const pages = Object.fromEntries(ids.map((id, i) => [id, 3 + i * 2]));
      await page.goto(urlOf("print.html", `?pages=${encodeURIComponent(JSON.stringify(pages))}`));
      const filled = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll(".pg[data-for]")].map((s) => [s.getAttribute("data-for"), s.textContent])));
      check(ids.every((id) => filled[id] === String(pages[id])), "print.html?pages= fills in the contents' page numbers");
    }
    await context.close();
  }

  // ---------- clips: play on screen, or wait with controls under reduced motion ----------
  {
    const withClip = PAGES.find((f) => f !== "print.html" && readFileSync(join(DIR, f), "utf8").includes("<video"));
    if (!withClip) console.log("note  no clips to check");
    else {
      const state = (page) =>
        page.evaluate(() => {
          const v = document.querySelector("figure.shot video");
          return { paused: v.paused, controls: v.controls, time: v.currentTime };
        });
      const moving = await open();
      await moving.page.goto(urlOf(withClip));
      await moving.page.locator("figure.shot video").first().scrollIntoViewIfNeeded();
      const played = await moving.page
        .waitForFunction(() => {
          const v = document.querySelector("figure.shot video");
          return !v.paused && v.currentTime > 0;
        }, null, { timeout: 8000 })
        .then(() => true, () => false);
      const s1 = await state(moving.page);
      check(played && !s1.controls, `a clip on ${withClip} plays by itself once it's on screen`);
      await moving.context.close();

      const still = await open({ reducedMotion: "reduce" });
      await still.page.goto(urlOf(withClip));
      await still.page.locator("figure.shot video").first().scrollIntoViewIfNeeded();
      await still.page.waitForTimeout(1500);
      const s2 = await state(still.page);
      check(s2.paused && s2.controls && s2.time === 0, "with reduced motion the clip doesn't play and shows its controls");
      await still.context.close();
    }
  }

  check(pageErrors.length === 0, `no page or console errors${pageErrors.length ? `:\n        ${pageErrors.slice(0, 20).join("\n        ")}` : ""}`);
} finally {
  await browser.close();
}

if (failures.length) {
  console.log(`\n${failures.length} check(s) failed.`);
  process.exit(1);
}
console.log("\nAll manual site checks passed.");
