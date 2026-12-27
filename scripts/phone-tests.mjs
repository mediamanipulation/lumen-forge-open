// Phone layout checks on simulated phones with real touch input (CDP touch events).
//   npm run build:web && npm run test:phone
// CHROME_PATH picks the browser (e.g. Edge on Windows). Real GPU by default.
import { chromium } from "playwright";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { readLooks } from "./looks-db.mjs";

const URL = pathToFileURL(resolve("dist-web/index.html")).href;
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
const failures = [];
const check = (ok, msg) => {
  console.log(`${ok ? "ok  " : "FAIL"}  ${msg}`);
  if (!ok) failures.push(msg);
};

async function phone(w, h, { share = false, init = null } = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, screen: { width: Math.min(w, h), height: Math.max(w, h) }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, acceptDownloads: true });
  // Headless Edge on Windows has a share sheet; the phone tests want the download path.
  if (!share) await ctx.addInitScript(() => { delete Navigator.prototype.share; delete Navigator.prototype.canShare; });
  if (init) await ctx.addInitScript(init);
  const page = await ctx.newPage();
  const errs = [];
  page.on("pageerror", (e) => errs.push(e.message));
  page.on("console", (m) => m.type() === "error" && errs.push(m.text()));
  await page.goto(URL);
  await page.waitForSelector(".phone-layout .ptile canvas", { timeout: 15000 }).catch(() => {});
  await page.waitForTimeout(1200);
  const cdp = await ctx.newCDPSession(page);
  const touch = async (type, x, y) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y, id: 1 }] });
  const drag = async (x1, y1, x2, y2, steps = 10, ms = 16) => {
    await touch("touchStart", x1, y1);
    for (let i = 1; i <= steps; i++) {
      await touch("touchMove", x1 + ((x2 - x1) * i) / steps, y1 + ((y2 - y1) * i) / steps);
      await page.waitForTimeout(ms);
    }
    await touch("touchEnd");
    await page.waitForTimeout(500);
  };
  const press = async (x, y, ms) => {
    await touch("touchStart", x, y);
    await page.waitForTimeout(ms);
    await touch("touchEnd");
    await page.waitForTimeout(300);
  };
  const box = (sel) => page.locator(sel).first().boundingBox({ timeout: 3000 }).catch(() => null);
  const session = () => page.evaluate(() => JSON.parse(localStorage.getItem("lumen.session") || "null"));
  const center = async () => { const s = await session(); return JSON.stringify(s.genomes[s.effectId]); };
  const pageIndex = () => page.evaluate(() => [...document.querySelectorAll(".dots span")].findIndex((d) => d.classList.contains("on")));
  const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.documentElement.scrollHeight <= innerHeight);
  return { ctx, page, errs, drag, press, box, session, center, pageIndex, fits };
}

// FNV-1a over the genome JSON, the same as TilePager's data-g.
const keyOf = (g) => { let h = 2166136261; for (const c of JSON.stringify(g)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } return h.toString(36); };

// ---------- sizes ----------
for (const [w, h, name] of [[390, 844, "iPhone"], [412, 915, "Android"], [844, 390, "iPhone sideways"], [915, 412, "Android sideways"]]) {
  const p = await phone(w, h);
  check(await p.page.locator(".phone-layout").count() === 1, `${name}: phone layout`);
  check(await p.page.locator(".pager-page").first().locator(".ptile").count() === 4, `${name}: four tiles on the first page`);
  check(await p.fits(), `${name}: no sideways scroll and no page scroll`);
  const m = await p.box(".phone-main");
  check(m && m.width > 150 && m.height > 150, `${name}: main image is large (${m && Math.round(m.width)}x${m && Math.round(m.height)})`);
  check(p.errs.length === 0, `${name}: no console errors${p.errs.length ? ": " + p.errs.join(" | ") : ""}`);
  await p.ctx.close();
}

// ---------- the main image fills its box ----------
{
  const p = await phone(390, 844);
  const fill = () => p.page.evaluate(() => {
    const c = document.querySelector(".phone-main canvas"), b = document.querySelector(".phone-main"); /* content box, inside any border */
    return { cw: c.clientWidth, ch: c.clientHeight, bw: b.clientWidth, bh: b.clientHeight, w: c.width, h: c.height };
  });
  const ok = (f, aspect) => Math.abs(f.cw - f.bw) <= 1 && Math.abs(f.ch - f.bh) <= 1 && Math.abs(f.w / f.h / aspect - 1) < 0.02;
  const sq = await fill();
  let good = ok(sq, 1);
  await p.page.locator(".bar .more").click();
  await p.page.waitForTimeout(400);
  await p.page.locator(".sheet .seg button", { hasText: "16:9" }).click();
  await p.page.waitForTimeout(800);
  const wide = await fill();
  good = good && ok(wide, 16 / 9);
  check(good, `The phone's main image fills its box at the Format's aspect (${JSON.stringify(sq)} ${JSON.stringify(wide)})`);
  await p.page.screenshot({ path: "shots/phone-main-fill.png" });
  await p.ctx.close();
}

// ---------- gestures, upright iPhone ----------
{
  const p = await phone(390, 844);
  const g = await p.box(".pager");
  const cy = g.y + g.height / 2;
  await p.drag(g.x + g.width * 0.8, cy, g.x + g.width * 0.2, cy);
  check(await p.pageIndex() === 1, "swipe left goes to page 2");
  await p.drag(g.x + g.width * 0.8, cy, g.x + g.width * 0.2, cy);
  check(await p.pageIndex() === 2, "a second swipe reaches page 3 (wild)");
  await p.drag(g.x + g.width * 0.2, cy, g.x + g.width * 0.8, cy);
  await p.drag(g.x + g.width * 0.2, cy, g.x + g.width * 0.8, cy);
  check(await p.pageIndex() === 0, "swiping right comes back to page 1");

  const before = await p.center();
  const t = await p.box(".pager-page .ptile");
  await p.drag(t.x + t.width / 2, t.y + t.height / 2, t.x + t.width / 2 + 4, t.y + t.height / 2 + 2, 3);
  await p.page.waitForTimeout(600);
  check((await p.center()) !== before, "a tap with 4 px of drift adopts the tile");
  check(await p.page.locator(".bar .undo").isEnabled(), "Undo is enabled after adopting");
  await p.page.locator(".bar .undo").click();
  await p.page.waitForTimeout(600);
  check((await p.center()) === before, "Undo brings back the previous main image");

  const ring0 = await p.page.locator(".pager").getAttribute("data-ring");
  await p.drag(g.x + g.width / 2, g.y + 20, g.x + g.width / 2, g.y + 140);
  check((await p.page.locator(".pager").getAttribute("data-ring")) !== ring0, "pulling down grows a fresh set");
  const ring1 = await p.page.locator(".pager").getAttribute("data-ring");
  await p.page.locator(".bar .mutate").click();
  await p.page.waitForTimeout(400);
  check((await p.page.locator(".pager").getAttribute("data-ring")) !== ring1, "the Mutate button grows a fresh set");
  // Touch screens leave a tapped button "hovered"; the desktop hover style must not grey it out.
  const accent = "rgb(255, 181, 71)";
  check((await p.page.locator(".bar .mutate").evaluate((e) => getComputedStyle(e).backgroundColor)) === accent, "the Mutate button keeps its color after a tap");
  await p.page.locator(".chips button", { hasText: "Fractal" }).click();
  await p.page.waitForTimeout(300);
  check((await p.page.locator(".chips button.on").evaluate((e) => getComputedStyle(e).backgroundColor)) === accent, "a tapped effect chip shows as selected");
  await p.page.locator(".chips button", { hasText: "Gradient" }).click();
  await p.page.waitForTimeout(600);

  // Long-press menu saves the tile it was opened on, even if the ring regrows meanwhile.
  await p.page.waitForTimeout(400);
  const centerBefore = await p.center();
  const tile = p.page.locator(".pager-page").first().locator(".ptile").first();
  const tileKey = await tile.getAttribute("data-g");
  const tb = await tile.boundingBox();
  await p.press(tb.x + tb.width / 2, tb.y + tb.height / 2, 650);
  check(await p.page.locator(".tile-menu").isVisible(), "a long-press opens the tile menu");
  await p.page.evaluate(() => document.querySelector(".bar .mutate").click());
  await p.page.waitForTimeout(400);
  await p.page.locator(".tile-menu").getByRole("button", { name: "Save to Library" }).click();
  await p.page.waitForTimeout(300);
  const presets = await readLooks(p.page);
  check(presets.length === 1 && keyOf(presets[0].genome) === tileKey, "the menu saves the tile it was opened on, after a regrow");
  check((await p.center()) === centerBefore, "saving a tile leaves the main image alone");

  // More sheet.
  await p.page.locator(".bar .more").click();
  await p.page.waitForTimeout(400);
  const sheet = await p.box(".sheet");
  const main = await p.box(".phone-main");
  check(sheet && sheet.height <= 844 * 0.6 + 1, `the More sheet takes at most 60% (${sheet && Math.round(sheet.height)} px)`);
  check(main && main.y + 60 < sheet.y, "the main image stays visible above the sheet");
  const grad0 = JSON.stringify((await p.session()).genomes[(await p.session()).effectId].gradient);
  await p.page.locator(".sheet .swatch").nth(3).click();
  await p.page.waitForTimeout(600);
  check(JSON.stringify((await p.session()).genomes[(await p.session()).effectId].gradient) !== grad0, "a palette swatch changes the gradient");

  // Rotate with the sheet open, on page 2.
  await p.page.locator(".sheet-backdrop").click({ position: { x: 10, y: 10 } });
  await p.drag(g.x + g.width * 0.8, cy, g.x + g.width * 0.2, cy);
  await p.page.locator(".bar .more").click();
  await p.page.setViewportSize({ width: 844, height: 390 });
  await p.page.waitForTimeout(600);
  check(await p.pageIndex() === 1, "rotating keeps the page");
  check(await p.fits(), "rotating with the sheet open reflows without overflow");
  await p.page.setViewportSize({ width: 390, height: 844 });
  await p.page.waitForTimeout(400);

  // Settings: turn off swiping; it stays off after a reload.
  await p.page.locator(".sheet").getByLabel("Swipe pages").uncheck();
  await p.page.reload();
  await p.page.waitForTimeout(1500);
  const g2 = await p.box(".pager");
  const page0 = await p.pageIndex();
  await p.drag(g2.x + g2.width * 0.8, g2.y + g2.height / 2, g2.x + g2.width * 0.2, g2.y + g2.height / 2);
  check(await p.pageIndex() === page0, "with Swipe pages off, swiping doesn't change page (after a reload)");

  // Share without a share sheet downloads a 2048 px PNG.
  const [dl] = await Promise.all([p.page.waitForEvent("download", { timeout: 60000 }), p.page.locator(".bar .share").click()]);
  const png = readFileSync(await dl.path());
  const sw = png.readUInt32BE(16), sh = png.readUInt32BE(20);
  check(Math.max(sw, sh) === 2048, `Share downloads a 2048 px PNG (${sw}x${sh})`);
  check(p.errs.length === 0, `no console errors in the gesture run${p.errs.length ? ": " + p.errs.join(" | ") : ""}`);
  await p.ctx.close();
}

// ---------- review fixes ----------
{
  // 1. The browser's own pull-to-refresh and pinch-zoom stay out of the phone layout.
  const p = await phone(390, 844);
  const css = await p.page.evaluate(() => ({
    root: getComputedStyle(document.documentElement).overscrollBehaviorY,
    body: getComputedStyle(document.body).overscrollBehaviorY,
    layout: getComputedStyle(document.querySelector(".phone-layout")).touchAction,
    chips: getComputedStyle(document.querySelector(".chips")).touchAction,
  }));
  check(css.root === "none" && css.body === "none" && css.layout === "none" && css.chips === "pan-x", `browser refresh and zoom gestures are off (${JSON.stringify(css)})`);
  await p.page.locator(".bar .more").click();
  await p.page.waitForTimeout(400);
  const sheetCss = await p.page.evaluate(() => { const s = getComputedStyle(document.querySelector(".sheet")); return { ta: s.touchAction, ob: s.overscrollBehaviorY }; });
  check(sheetCss.ta === "pan-y" && sheetCss.ob === "contain", `the sheet scrolls without handing the gesture to the browser (${JSON.stringify(sheetCss)})`);
  const grip = await p.box(".sheet-grip");
  if (grip) await p.drag(grip.x + grip.width / 2, grip.y + grip.height / 2, grip.x + grip.width / 2, grip.y + 160);
  check(!!grip && (await p.page.locator(".sheet").count()) === 0, "dragging the sheet down closes it");
  if (await p.page.locator(".sheet").count()) await p.page.locator(".sheet-backdrop").click({ position: { x: 10, y: 10 } });

  // 5. A second finger cancels the gesture instead of opening the menu or flipping the page.
  const t = await p.box(".pager-page .ptile");
  const before = await p.center();
  const cdp = await p.ctx.newCDPSession(p.page);
  const two = (dx) => [{ x: t.x + 30, y: t.y + 30, id: 1 }, { x: t.x + 60 + dx, y: t.y + 60, id: 2 }];
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [two(0)[0]] });
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: two(0) });
  for (let i = 1; i <= 6; i++) { await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: two(i * 15) }); await p.page.waitForTimeout(100); }
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await p.page.waitForTimeout(400);
  check((await p.page.locator(".tile-menu").count()) === 0 && (await p.pageIndex()) === 0 && (await p.center()) === before, "two fingers on the tiles neither open the menu, flip the page, nor adopt");
  if (await p.page.locator(".tile-menu").count()) await p.page.mouse.click(5, 5);

  await p.ctx.close();
}
{
  // 4. The Library sheet: tabs that scroll, three across, tap to open, long-press for actions in the app.
  const p = await phone(390, 844);
  let dialogs = 0;
  p.page.on("dialog", (d) => { dialogs++; d.dismiss(); });
  const original = await p.center();
  await p.page.locator(".bar .save").click();
  await p.page.waitForTimeout(400);
  await p.page.locator(".pager-page").first().locator(".ptile").first().click();
  await p.page.waitForTimeout(500);
  await p.page.locator(".bar .save").click();
  await p.page.waitForTimeout(400);
  check(((await p.page.locator(".toast").textContent()) ?? "").includes("Saved · Rename"), "the save toast offers Rename");
  await p.page.locator(".bar .lib").click();
  await p.page.waitForTimeout(400);
  const sheet = p.page.locator('.sheet[aria-label="Library"]');
  check((await sheet.locator(".look").count()) === 2, "▦ opens the Library sheet with the saved looks");
  check((await sheet.locator(".looks").evaluate((e) => getComputedStyle(e).gridTemplateColumns.split(" ").length)) === 3, "the phone's grid is three across");
  check(await sheet.locator(".lib-tabs").evaluate((e) => e.scrollWidth > e.clientWidth), "the tab row scrolls sideways");
  check((await sheet.locator(".look img").first().getAttribute("draggable")) === "false", "library thumbnails can't be dragged out as images");
  const first = sheet.locator(".look").first();
  const id = await first.getAttribute("data-id");
  const hold = async () => {
    const b = await first.locator(".look-open").boundingBox();
    await p.press(b.x + b.width / 2, b.y + b.height / 2, 650);
  };
  const actions = p.page.locator(".look-actions");
  await hold();
  check(dialogs === 0 && (await actions.isVisible()) && (await sheet.count()) === 1, "a long-press shows the look's actions inside the app, and doesn't open the look");
  await actions.getByRole("menuitem", { name: "Favourite" }).click();
  await p.page.waitForTimeout(300);
  check((await readLooks(p.page)).find((l) => l.id === id)?.fav === true, "Favourite from the actions");
  await hold();
  await actions.getByRole("menuitem", { name: "Rename" }).click();
  await actions.locator("input").fill("Pocket");
  await actions.locator("input").press("Enter");
  await p.page.waitForTimeout(300);
  check((await readLooks(p.page)).find((l) => l.id === id)?.name === "Pocket", "Rename from the actions");
  await hold();
  await actions.getByRole("menuitem", { name: "Delete" }).click();
  await p.page.waitForTimeout(300);
  check((await readLooks(p.page)).length === 1 && ((await p.page.locator(".toast").textContent()) ?? "").includes("Deleted 'Pocket'"), "Delete removes the saved look and says so");
  await p.page.locator(".toast").getByRole("button", { name: "Undo" }).click();
  await p.page.waitForTimeout(300);
  check((await readLooks(p.page)).length === 2, "the toast's Undo brings it back");
  await sheet.locator(".look").nth(1).locator(".look-open").click();
  await p.page.waitForTimeout(500);
  check((await sheet.count()) === 0 && (await p.center()) === original, "a tap opens the look and closes the sheet");
  await p.page.locator(".bar .save").click();
  await p.page.waitForTimeout(400);
  await p.page.locator(".toast").getByRole("button", { name: "Rename" }).click();
  await p.page.waitForTimeout(400);
  check((await sheet.count()) === 1 && (await p.page.evaluate(() => document.activeElement?.classList.contains("look-rename"))), "the toast's Rename opens the new look's name in the Library");
  check(p.errs.length === 0, `no console errors in the Library sheet${p.errs.length ? ": " + p.errs.join(" | ") : ""}`);
  await p.ctx.close();
}
{
  // 4b. The save toast's Rename finds the new look even when the Library was left on Favourites.
  const p = await phone(390, 844, { init: () => localStorage.setItem("lumen.settings", JSON.stringify({ libraryTab: "fav" })) });
  await p.page.locator(".bar .save").click();
  await p.page.waitForTimeout(400);
  await p.page.locator(".toast").getByRole("button", { name: "Rename" }).click();
  await p.page.waitForTimeout(400);
  check(await p.page.evaluate(() => document.activeElement?.classList.contains("look-rename")), "the toast's Rename shows the new look's name from any tab");
  await p.ctx.close();
}
{
  // 4c. Renaming in the action sheet: Escape goes back to the list, Save and leaving the field keep the name.
  const p = await phone(390, 844);
  await p.page.locator(".bar .save").click();
  await p.page.waitForTimeout(400);
  await p.page.locator(".bar .lib").click();
  await p.page.waitForTimeout(400);
  const look = p.page.locator('.sheet[aria-label="Library"] .look').first();
  const id = await look.getAttribute("data-id");
  const actions = p.page.locator(".look-actions");
  const rename = async (name) => {
    const b = await look.locator(".look-open").boundingBox();
    await p.press(b.x + b.width / 2, b.y + b.height / 2, 650);
    await actions.getByRole("menuitem", { name: "Rename" }).click();
    await actions.locator("input").fill(name);
  };
  const nameOf = async () => (await readLooks(p.page)).find((l) => l.id === id)?.name;
  await rename("Couch");
  await actions.locator("input").press("Escape");
  check((await actions.isVisible()) && (await actions.locator("input").count()) === 0 && (await nameOf()) !== "Couch", "Escape in the name field goes back to the actions");
  await actions.getByRole("menuitem", { name: "Rename" }).click();
  await actions.locator("input").fill("Couch");
  await actions.getByRole("button", { name: "Save" }).click();
  await p.page.waitForTimeout(300);
  check((await nameOf()) === "Couch" && (await actions.count()) === 0, "Save keeps the new name");
  await rename("Sofa");
  await actions.locator(".look-actions-head").click();
  await p.page.waitForTimeout(300);
  check((await nameOf()) === "Sofa", "leaving the name field keeps the new name");
  await p.ctx.close();
}
{
  // 2. Sideways, the More sheet leaves the main image in view.
  const p = await phone(844, 390);
  await p.page.locator(".bar .more").click();
  await p.page.waitForTimeout(500);
  const m = await p.box(".phone-main"), s = await p.box(".sheet");
  const covered = Math.max(0, Math.min(m.x + m.width, s.x + s.width) - Math.max(m.x, s.x));
  check(covered / m.width < 0.2, `sideways, the sheet covers ${Math.round((100 * covered) / m.width)}% of the main image`);
  await p.ctx.close();
}
{
  // The More sheet ends with Manual, which opens the manual in a new page: the online manual,
  // since this page is a file. The test answers for the site, so it needs no network.
  const p = await phone(390, 844);
  await p.ctx.route("https://mediamanipulation.com/**", (r) => r.fulfill({ contentType: "text/html", body: "<title>Manual</title>" }));
  await p.page.locator(".bar .more").click();
  await p.page.waitForTimeout(400);
  const last = (await p.page.locator(".more-sheet > section:last-child").innerText()).trim();
  check(last === "Manual", `the More sheet ends with Manual (${JSON.stringify(last)})`);
  const popup = p.page.waitForEvent("popup", { timeout: 5000 }).catch(() => null);
  await p.page.locator(".more-sheet").getByRole("button", { name: "Manual", exact: true }).tap();
  const manual = await popup;
  if (manual) await manual.waitForLoadState().catch(() => {});
  check(!!manual && manual.url().endsWith("/manual/"), `Manual in the More sheet opens the manual in a new page (${manual ? manual.url() : "no page opened"})`);
  check(p.errs.length === 0, `no console errors opening the manual${p.errs.length ? ": " + p.errs.join(" | ") : ""}`);
  await p.ctx.close();
}
{
  // 3. With a share sheet: render first, then share from a fresh tap; one render at a time.
  const p = await phone(390, 844, {
    share: true,
    init: () => {
      window.__shares = [];
      Navigator.prototype.canShare = () => true;
      Navigator.prototype.share = async () => { window.__shares.push(navigator.userActivation.isActive); };
    },
  });
  await p.page.locator(".bar .share").click();
  await p.page.locator(".bar .share").click();
  await p.page.waitForSelector(".share-ready", { timeout: 20000 }).catch(() => {});
  check((await p.page.evaluate(() => window.__shares.length)) === 0 && (await p.page.locator(".share-ready").count()) === 1, "Share renders first and offers one 'Share image' button");
  if (await p.page.locator(".share-ready").count()) await p.page.locator(".share-ready").getByRole("button", { name: "Share image" }).click();
  await p.page.waitForTimeout(300);
  const shares = await p.page.evaluate(() => window.__shares);
  check(shares.length === 1 && shares[0] === true, `the share sheet opens straight from that tap (${JSON.stringify(shares)})`);
  await p.ctx.close();
}
{
  // 3b. Without a share sheet, two quick taps download once.
  const p = await phone(390, 844);
  let downloads = 0;
  p.page.on("download", () => downloads++);
  await p.page.locator(".bar .share").click();
  await p.page.locator(".bar .share").click();
  await p.page.waitForTimeout(5000);
  check(downloads === 1, `two quick Share taps download one image (${downloads})`);
  await p.ctx.close();
}
{
  // 7. Saving works on plain http, where crypto.randomUUID doesn't exist.
  const p = await phone(390, 844, { init: () => { delete Crypto.prototype.randomUUID; } });
  await p.page.locator(".bar .save").click();
  await p.page.waitForTimeout(400);
  check((await readLooks(p.page)).length === 1 && p.errs.length === 0, `Save works without crypto.randomUUID${p.errs.length ? ": " + p.errs.join(" | ") : ""}`);
  await p.ctx.close();
}
{
  // 6. A touchscreen laptop (fine pointer, touch points) gets no Phone layout button.
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await ctx.addInitScript(() => Object.defineProperty(Navigator.prototype, "maxTouchPoints", { get: () => 10 }));
  const page = await ctx.newPage();
  await page.goto(URL);
  await page.waitForTimeout(1500);
  check((await page.getByRole("button", { name: "Phone layout" }).count()) === 0, "a touchscreen laptop gets no Phone layout button");
  await ctx.close();
}

// ---------- page dots ----------
{
  const p = await phone(390, 844, { init: () => localStorage.setItem("lumen.settings", JSON.stringify({ swipePages: false })) });
  const dot = (n) => p.page.locator(".dots button").nth(n);
  const tilesShown = () => p.page.evaluate(() => {
    const view = document.querySelector(".pager-view").getBoundingClientRect();
    const t = document.querySelectorAll(".ptile")[8].getBoundingClientRect();
    return t.left >= view.left - 1 && t.right <= view.right + 1;
  });
  const b = await dot(2).boundingBox().catch(() => null);
  check(!!b && b.width >= 28 && b.height >= 32, "each page dot has a touch target of about 32 px");
  const c = await p.center();
  if (b) await p.press(b.x + b.width / 2, b.y + b.height / 2, 60);
  await p.page.waitForTimeout(500);
  check((await p.pageIndex()) === 2 && (await dot(2).getAttribute("aria-current")) === "page" && (await tilesShown()), "With Swipe pages off, tapping a page dot turns the page");
  check((await p.center()) === c && (await p.page.locator(".pull").count()) === 0, "a tap on a dot adopts no tile and pulls nothing");
  const b0 = await dot(0).boundingBox().catch(() => null);
  if (b0) await p.press(b0.x + b0.width / 2, b0.y + b0.height / 2, 60);
  await p.page.waitForTimeout(500);
  check((await p.pageIndex()) === 0 && (await dot(0).getAttribute("aria-current")) === "page", "With Swipe pages off, tapping dot 1 brings page 1 back");
  await p.ctx.close();
}

// ---------- who gets which layout ----------
{
  const tablet = await phone(820, 1180);
  check(await tablet.page.locator(".phone-layout").count() === 0 && await tablet.page.locator(".app .topbar").count() === 1, "a touch tablet gets the desktop layout");
  await tablet.page.getByRole("button", { name: "Phone layout" }).click();
  await tablet.page.waitForTimeout(800);
  check(await tablet.page.locator(".phone-layout").count() === 1, "the Phone layout button switches a tablet to the phone layout");
  await tablet.page.reload();
  await tablet.page.waitForTimeout(1500);
  check(await tablet.page.locator(".phone-layout").count() === 1, "the tablet stays in the phone layout after a reload");
  await tablet.ctx.close();

  const desk = await phone(390, 844, { init: () => localStorage.setItem("lumen.settings", JSON.stringify({ layout: "desktop" })) });
  const shown = (await desk.page.locator(".phone-layout").count()) === 0 && (await desk.page.getByRole("button", { name: "Phone layout" }).count()) === 1;
  if (shown) { await desk.page.getByRole("button", { name: "Phone layout" }).click(); await desk.page.waitForTimeout(800); }
  check(shown && (await desk.page.locator(".phone-layout").count()) === 1, "A phone set to the desktop layout offers Phone layout, which goes back");
  await desk.ctx.close();

  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await ctx.newPage();
  await page.goto(URL);
  await page.waitForTimeout(1500);
  check(await page.locator(".phone-layout").count() === 0 && await page.getByRole("button", { name: "Phone layout" }).count() === 0, "a narrow desktop window without touch keeps the desktop layout, with no Phone layout button");
  await ctx.close();
}

// ---------- review, marks and Share stills (docs/review-stills.md, Phones) ----------
{
  // A first run only to read the starting look, which twelve saved looks are then made of.
  const first = await phone(390, 844);
  const s0 = await first.session();
  const g0 = s0.genomes[s0.effectId];
  await first.ctx.close();
  const presets = Array.from({ length: 12 }, (_, i) => ({ name: `Look ${i + 1}`, genome: { ...g0, seed: g0.seed + i + 1 } }));
  const init = `
    if (localStorage.getItem("lumen.presets") === null) localStorage.setItem("lumen.presets", ${JSON.stringify(JSON.stringify(presets))});
    Element.prototype.requestFullscreen = undefined;
    navigator.canShare = () => true;
    navigator.share = async ({ files }) => {
      if (window.__shareFail) throw new DOMException("x", "AbortError");
      window.__shared = (window.__shared || []).concat([files.map((f) => ({ name: f.name, type: f.type, size: f.size }))]);
    };
  `;
  const p = await phone(390, 844, { share: true, init });
  const { page } = p;
  const sheet = page.locator('.sheet[aria-label="Library"]');
  await page.locator(".bar .lib").click();
  await page.waitForFunction(() => document.querySelectorAll('.sheet[aria-label="Library"] .look').length === 12, null, { timeout: 15000 }).catch(() => {});
  await page.waitForTimeout(800);
  check((await sheet.locator(".look").count()) === 12, "twelve saved looks open in the Library sheet");

  // The chips and the two buttons are one row that scrolls sideways.
  const row = await sheet.locator(".lib-chips").evaluate((e) => {
    const names = [...e.children].map((c) => c.textContent.replace(/\d+$/, "").trim());
    const tops = new Set([...e.children].map((c) => Math.round(c.getBoundingClientRect().top)));
    return { scroll: e.scrollWidth > e.clientWidth, names, rows: tops.size };
  });
  check(row.scroll && row.rows === 1 && row.names.slice(-2).join("|") === "Review|Share stills", `the filter chips are one sideways row ending in Review and Share stills (${JSON.stringify(row)})`);

  // Long-press: the actions with the marks.
  const look = sheet.locator(".look").first();
  const id = await look.getAttribute("data-id");
  const actions = page.locator(".look-actions");
  const hold = async (n = 0) => {
    const b = await sheet.locator(".look").nth(n).locator(".look-open").boundingBox();
    await p.press(b.x + b.width / 2, b.y + b.height / 2, 650);
  };
  await hold();
  const items = (await actions.getByRole("menuitem").allTextContents()).concat(await actions.getByRole("menuitemradio").allTextContents()).map((t) => t.trim());
  check(["View full screen", "✓ Keep", "✕ Reject", "Clear verdict"].every((t) => items.includes(t)), `the long-press list has View full screen and the marks (${items.join(" | ")})`);
  await actions.getByRole("menuitemradio", { name: "✓ Keep" }).click();
  await page.waitForTimeout(300);
  check((await readLooks(page)).find((l) => l.id === id)?.verdict === "keep", "✓ Keep sets the verdict");
  await hold();
  const ticks = await actions.locator("[role=menuitemradio]").evaluateAll((bs) => bs.map((b) => `${b.textContent.trim()}:${getComputedStyle(b, "::after").content}`));
  check(/^✓ Keep:"✓"/.test(ticks[0]) && ticks[1] === "✕ Reject:none" && ticks[2] === "Clear verdict:none", `the list ticks the look's verdict visibly (${ticks.join(" | ")})`);
  await actions.getByRole("menuitemradio", { name: "Clear verdict" }).click();
  await page.waitForTimeout(300);

  // Review: a swipe steps, a tap hides and shows the controls, the close button closes.
  await sheet.locator(".lib-chips").getByRole("button", { name: "Review", exact: true }).click();
  await page.waitForTimeout(800);
  const viewer = page.locator(".viewer");
  const pos = () => page.locator(".viewer-pos").textContent().catch(() => "");
  check((await viewer.count()) === 1 && (await pos()) === "1 / 12" && (await page.evaluate(() => !document.fullscreenElement)), "Review opens the viewer at 1 / 12 without element full screen");
  const c = await viewer.boundingBox();
  const mid = [c.x + c.width / 2, c.y + c.height / 2];
  await p.drag(mid[0] + 100, mid[1], mid[0] - 100, mid[1], 8, 12);
  check((await pos()) === "2 / 12", `a swipe left steps to 2 / 12 (${await pos()})`);
  await p.drag(mid[0] - 100, mid[1], mid[0] + 100, mid[1], 8, 12);
  check((await pos()) === "1 / 12", "a swipe right steps back");
  await p.drag(mid[0], mid[1] - 100, mid[0], mid[1] + 100, 8, 12);
  check((await pos()) === "1 / 12", "a vertical move does nothing");
  const idle = () => viewer.getAttribute("data-idle");
  check((await idle()) === null, "the controls are up");
  await page.waitForTimeout(2600);
  check((await idle()) === null, "they don't fade on a timer");
  await p.press(mid[0], mid[1], 60);
  check((await idle()) === "true", "a tap hides the controls");
  await p.press(mid[0], mid[1], 60);
  check((await idle()) === null, "a tap shows them again");
  check((await pos()) === "1 / 12", "taps don't step");
  await page.locator(".viewer-keep").click();
  await page.waitForTimeout(300);
  check((await readLooks(page)).find((l) => l.id === id)?.verdict === "keep" && (await pos()) === "2 / 12", "Keep marks the look and moves on");
  await page.locator(".viewer-reject").click();
  await page.waitForTimeout(300);
  check((await readLooks(page)).filter((l) => l.verdict === "reject").length === 1, "Reject marks the next one");
  await page.locator(".viewer-close").click();
  await page.waitForTimeout(400);
  check((await viewer.count()) === 0, "the close button closes the viewer");

  // Share stills: render, then one button per group.
  await sheet.locator(".lib-chips").getByRole("button", { name: "Share stills", exact: true }).click();
  await page.waitForTimeout(500);
  const st = page.locator('.sheet[aria-label="Share stills"]');
  check((await st.getByRole("button", { name: "2K" }).getAttribute("aria-pressed")) === "true" && (await st.getByRole("button", { name: "JPEG" }).getAttribute("aria-pressed")) === "true", "Share stills starts at 2K JPEG");
  await st.getByRole("button", { name: /Render 12 stills/ }).click();
  await page.waitForSelector('.sheet[aria-label="Share stills"] button:has-text("Share 1–10")', { timeout: 90000 }).catch(() => {});
  const g1 = st.getByRole("button", { name: "Share 1–10" });
  const g2 = st.getByRole("button", { name: "Share 11–12" });
  check((await g1.count()) === 1 && (await g2.count()) === 1, "after rendering: Share 1–10 and Share 11–12");
  check((await readLooks(page)).filter((l) => l.exported).length === 0, "nothing is marked before a share");
  await g1.click();
  await page.waitForTimeout(600);
  const shared = await page.evaluate(() => window.__shared || []);
  check(shared.length === 1 && shared[0].length === 10 && shared[0].every((f) => f.type === "image/jpeg" && f.name.endsWith(".jpg") && f.size > 1000), `the first group is ten JPEG files (${JSON.stringify(shared.map((g) => g.length))})`);
  const marked = (await readLooks(page)).filter((l) => l.exported);
  check(marked.length === 10 && marked.every((l) => l.exported.type === "jpeg" && l.exported.edge === 2048), "those ten looks are marked exported");
  check((await g1.count()) === 0 && (await g2.count()) === 1, "its button is gone");
  // Review Focus 5: a cancelled share marks nothing and keeps the button.
  await page.evaluate(() => (window.__shareFail = true));
  await g2.click();
  await page.waitForTimeout(500);
  check((await g2.count()) === 1 && (await readLooks(page)).filter((l) => l.exported).length === 10, "a cancelled share keeps its button and marks nothing");
  await page.evaluate(() => (window.__shareFail = false));
  await g2.click();
  await page.waitForTimeout(600);
  check((await readLooks(page)).filter((l) => l.exported).length === 12 && (await st.count()) === 0, "the last group marks the rest and the sheet closes");

  // A single share from the long-press marks the look exported as a PNG.
  await hold(3);
  await actions.getByRole("menuitem", { name: "Mark as not exported" }).click();
  await page.waitForTimeout(300);
  const three = await sheet.locator(".look").nth(3).getAttribute("data-id");
  check(!(await readLooks(page)).find((l) => l.id === three)?.exported, "Mark as not exported clears the mark");
  await hold(3);
  await actions.getByRole("menuitem", { name: "Share image" }).click();
  await page.waitForSelector(".share-ready button.primary", { timeout: 60000 });
  await page.locator(".share-ready button.primary").click();
  await page.waitForTimeout(600);
  const one = (await readLooks(page)).find((l) => l.id === three)?.exported;
  check(one?.type === "png" && one?.edge === 2048, `a Library share marks the look exported as a 2K PNG (${JSON.stringify(one)})`);

  // More: View full screen shows the main image alone.
  if (await sheet.count()) await page.locator(".sheet-grip").first().click();
  await page.waitForTimeout(400);
  await page.locator(".bar .more").click();
  await page.waitForTimeout(400);
  await page.getByRole("button", { name: "View full screen" }).click();
  await page.waitForTimeout(600);
  check((await viewer.count()) === 1 && (await page.locator(".viewer-pos").count()) === 0 && (await page.locator(".viewer canvas").count()) === 1, "More: View full screen shows the main image in the viewer");
  await page.locator(".viewer-close").click();
  await page.waitForTimeout(300);
  check((await viewer.count()) === 0, "and the close button closes it");
  check(p.errs.length === 0, `no console errors in review and stills${p.errs.length ? ": " + p.errs.join(" | ") : ""}`);
  await p.ctx.close();
}

await browser.close();
console.log(failures.length ? `\n${failures.length} check(s) failed` : "\nall checks passed");
process.exit(failures.length ? 1 : 0);
