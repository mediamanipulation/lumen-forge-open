// End-to-end smoke test against the self-contained browser build.
//
//   npm run build:web && npm run smoke
//
// First time only: npx playwright install chromium
// Optional env: CHROME_PATH (use a specific Chromium), CHROME_ARGS (extra flags,
// space-separated, e.g. "--no-sandbox" in containers). Screenshots go to shots/.
import { chromium } from "playwright";
import { mkdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { readLooks } from "./looks-db.mjs";

const URL = pathToFileURL(resolve("dist-web/index.html")).href;
const SHOTS = resolve("shots");
mkdirSync(SHOTS, { recursive: true });

const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || undefined,
  // Software WebGL so results don't depend on the machine's GPU.
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", ...(process.env.CHROME_ARGS || "").split(" ").filter(Boolean)],
});

const failures = [];
const check = (ok, msg) => {
  console.log(`${ok ? "ok  " : "FAIL"}  ${msg}`);
  if (!ok) failures.push(msg);
};
const watch = (page) => {
  const errs = [];
  page.on("pageerror", (e) => errs.push(e.message));
  page.on("console", (m) => m.type() === "error" && errs.push(m.text()));
  return errs;
};
const paramValue = (page, label) =>
  page.evaluate((label) => {
    const p = [...document.querySelectorAll(".param")].find((e) => e.querySelector("label")?.textContent === label);
    return parseFloat(p?.querySelector(".val")?.textContent ?? "NaN");
  }, label);
// Luminance spread of the main view: near zero means a blank or failed render.
const centerSpread = (page) =>
  page.evaluate(() => {
    const c = document.querySelector(".center canvas");
    const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
    let sum = 0, sq = 0, n = 0;
    for (let i = 0; i < d.length; i += 4 * 37) {
      const l = 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
      sum += l; sq += l * l; n++;
    }
    const m = sum / n;
    return Math.sqrt(sq / n - m * m);
  });
const centerHash = (page) =>
  page.evaluate(() => {
    const c = document.querySelector(".center canvas");
    let h = 0;
    for (const v of c.getContext("2d").getImageData(0, 0, c.width, c.height).data) h = (h * 31 + v) >>> 0;
    return h;
  });

// ---------- desktop ----------
{
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
  const errs = watch(page);
  await page.goto(URL);
  await page.waitForTimeout(2500);
  check((await page.locator(".device").textContent()) === "Browser", "desktop detected as Browser");

  const names = ["gradient", "spheroids", "textures", "fractals", "streaks", "fluid"];
  for (let i = 0; i < names.length; i++) {
    await page.keyboard.press(String(i + 1));
    await page.waitForTimeout(2500);
    const shown = await page.evaluate(() => JSON.parse(localStorage.getItem("lumen.session")).effectId);
    check(shown === names[i] && (await centerSpread(page)) > 8, `${names[i]} renders a non-blank image${shown === names[i] ? "" : ` (showing ${shown})`}`);
    check((await page.locator(".mutant").count()) === 12, `${names[i]} shows 12 mutations`);
    await page.screenshot({ path: `${SHOTS}/desktop-${i + 1}-${names[i]}.png` });
  }

  // Fluid Lab (the last one shown) stirs when dragged.
  {
    const before = await centerHash(page);
    const b = await page.locator(".center").boundingBox();
    await page.mouse.move(b.x + b.width * 0.3, b.y + b.height * 0.4);
    await page.mouse.down();
    for (let i = 1; i <= 20; i++) {
      await page.mouse.move(b.x + b.width * (0.3 + 0.02 * i), b.y + b.height * (0.4 + 0.01 * i));
      await page.waitForTimeout(16);
    }
    await page.mouse.up();
    await page.waitForTimeout(1500);
    check((await centerHash(page)) !== before, "a drag stirs Fluid Lab");
  }

  // The Honey button sets Thickness to Honey's value (read through the test hook, not a copy).
  {
    const t = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    const terrs = watch(t);
    await t.goto(URL + "#test");
    // With the first page still open, keys go to whichever page has the focus, and this page
    // can take longer than usual to start listening for them.
    await t.bringToFront();
    await t.waitForTimeout(2500);
    await t.locator("nav.effects button", { hasText: "Fluid Lab" }).waitFor();
    await t.waitForTimeout(500);
    await t.keyboard.press("6");
    await t.waitForTimeout(1500);
    const honey = await t.evaluate(() => window.__lumenTest.fluid.MATERIALS.honey.thickness);
    await t.getByRole("button", { name: "Honey", exact: true }).click();
    await t.waitForTimeout(600);
    const got = await paramValue(t, "Thickness");
    check(Math.abs(got - honey) < 0.01 && terrs.length === 0, `the Honey button sets Thickness (${got}, expected ${honey})`);
    await t.close();
  }

  await page.locator(".mutant").nth(4).click();
  await page.waitForTimeout(1500);
  check((await page.locator(".ancestor").count()) === 1, "picking a mutation adds it to the lineage");
  check(await page.locator('button[title^="Undo"]').isEnabled(), "undo is available after a pick");

  // Shortcuts keep working right after a dial is used; only text fields keep their keys.
  await page.keyboard.press("1");
  await page.waitForTimeout(1200);
  const twist = page.locator("#p-twist");
  const twistBefore = await paramValue(page, "Twist");
  await twist.focus();
  for (let i = 0; i < 5; i++) await page.keyboard.press("ArrowRight");
  await page.waitForTimeout(300);
  const twistMoved = await paramValue(page, "Twist");
  await page.keyboard.press("Control+z");
  await page.waitForTimeout(500);
  const twistUndone = await paramValue(page, "Twist");
  check(twistMoved !== twistBefore && twistUndone === twistBefore, `Ctrl+Z right after moving a slider undoes it (${twistBefore} → ${twistMoved} → ${twistUndone})`);
  await twist.focus();
  const tileHash = () => page.evaluate(() => {
    const c = document.querySelector(".mutant canvas");
    let h = 0;
    for (const v of c.getContext("2d").getImageData(0, 0, c.width, c.height).data) h = (h * 31 + v) >>> 0;
    return h;
  });
  await page.waitForTimeout(600);
  const ringBefore = await tileHash();
  await page.keyboard.press(" ");
  await page.waitForTimeout(1200);
  check(await twist.evaluate((e) => e === document.activeElement) && (await tileHash()) !== ringBefore, "Space mutates with a slider focused");
  const posField = page.locator(".stop-edit input[type=number]");
  await posField.focus();
  const ringTyping = await tileHash();
  await page.keyboard.press("r");
  await page.waitForTimeout(1000);
  check((await tileHash()) === ringTyping && (await posField.evaluate((e) => e === document.activeElement)), "Typing in a text field doesn't trigger shortcuts");
  await posField.evaluate((e) => e.blur());

  // Texture Forge's wheel zooms without limit; the depth lives in the hidden "view" param.
  await page.keyboard.press("3");
  await page.waitForTimeout(800);
  const depth = () => page.evaluate(() => parseFloat(JSON.parse(localStorage.getItem("lumen.session")).genomes.textures.params.view ?? "0"));
  const before = await depth();
  const box = await page.locator(".center").boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  for (let i = 0; i < 40; i++) await page.mouse.wheel(0, -480);
  await page.waitForTimeout(1500);
  const after = await depth();
  check(after > before + 30, `mouse wheel zooms the texture endlessly (${before.toFixed(1)} → ${after.toFixed(1)} doublings)`);
  check((await centerSpread(page)) > 8, "the texture still has detail that deep");

  // A ring tile's ★ saves it to the Library without touching the center.
  const centerBefore = await page.evaluate(() => JSON.stringify(JSON.parse(localStorage.getItem("lumen.session")).genomes.textures));
  const presetsBefore = (await readLooks(page)).length;
  await page.locator(".mutant").nth(2).hover();
  await page.locator(".mutant").nth(2).getByRole("button", { name: /to Library/ }).click();
  await page.waitForTimeout(800);
  check((await readLooks(page)).length === presetsBefore + 1, "a tile's star saves it to the Library");
  check((await page.evaluate(() => JSON.stringify(JSON.parse(localStorage.getItem("lumen.session")).genomes.textures))) === centerBefore, "saving a tile leaves the main image alone");
  check(await page.locator(".lib-rail").isVisible(), "the Library rail shows");

  await page.getByRole("button", { name: "Export", exact: true }).click();
  await page.getByRole("button", { name: "1K" }).click();
  const download = page.waitForEvent("download", { timeout: 60000 });
  await page.getByRole("button", { name: "Render PNG" }).click();
  const file = `${SHOTS}/export.png`;
  await (await download).saveAs(file);
  const png = readFileSync(file);
  check(png.readUInt32BE(16) === 1024 && png.readUInt32BE(20) === 1024, "export writes a 1024×1024 PNG");

  // A ring tile's ⬇ exports it as a mutation.
  await page.locator(".mutant").nth(1).hover();
  await page.locator(".mutant").nth(1).getByRole("button", { name: /^Export mutation/ }).click();
  await page.getByRole("button", { name: "1K" }).click();
  const tileDl = page.waitForEvent("download", { timeout: 60000 });
  await page.getByRole("button", { name: "Render PNG" }).click();
  const tileName = (await tileDl).suggestedFilename();
  check(tileName.includes("-mutation-"), `A ring tile's PNG is named a mutation (${tileName})`);

  // The Export popover closes like a menu, and the gallery has a close button.
  const exportBtn = page.getByRole("button", { name: "Export", exact: true });
  const pop = page.locator(".export .popover");
  await exportBtn.click(); // the render above left it open: close it, then open it afresh
  await exportBtn.click();
  await pop.waitFor();
  await page.keyboard.press("Escape");
  check((await pop.count()) === 0, "Esc closes the Export popover");
  await exportBtn.click();
  await pop.waitFor();
  await page.locator(".lineage-label").click();
  check((await pop.count()) === 0, "A press outside closes the Export popover");
  await page.keyboard.press("l");
  await page.locator(".lib-drawer").waitFor();
  await exportBtn.click();
  await pop.waitFor();
  await page.keyboard.press("Escape");
  check((await pop.count()) === 0 && (await page.locator(".lib-drawer").count()) === 1, "Esc with the popover open leaves the drawer alone");
  await page.keyboard.press("Escape");
  await page.locator(".lib-drawer").waitFor({ state: "detached" });
  await page.locator('button[title="Browse the Library"]').click();
  await page.locator(".lib-gallery").waitFor();
  await page.getByRole("button", { name: "Close the Library" }).click();
  check((await page.locator(".lib-gallery").count()) === 0, "The gallery's ✕ closes it");

  // The ? button opens the manual in a new page: the online manual, since this page is a file.
  // The test answers for the site, so it needs no network.
  await page.context().route("https://mediamanipulation.com/**", (r) => r.fulfill({ contentType: "text/html", body: "<title>Manual</title>" }));
  const manualBtn = page.getByRole("button", { name: "Manual", exact: true });
  check((await manualBtn.textContent())?.trim() === "?" && (await manualBtn.getAttribute("title")) === "Manual", "the top bar has a ? button with the tooltip Manual");
  const popup = page.waitForEvent("popup", { timeout: 5000 }).catch(() => null);
  await manualBtn.click();
  const manual = await popup;
  if (manual) await manual.waitForLoadState().catch(() => {});
  check(!!manual && manual.url().endsWith("/manual/"), `? opens the manual in a new page (${manual ? manual.url() : "no page opened"})`);
  await manual?.close();

  check(errs.length === 0, `no console errors on desktop${errs.length ? ": " + errs.join(" | ") : ""}`);
  await page.close();
}

// ---------- desktop top bar in narrow desktop windows ----------
for (const [w, h] of [[1000, 700], [1280, 800], [1389, 800]]) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  await page.goto(URL);
  await page.waitForTimeout(2000);
  const inside = async (loc) => {
    const b = await loc.boundingBox();
    return !!b && b.x >= 0 && b.x + b.width <= w;
  };
  const exportBtn = page.getByRole("button", { name: "Export", exact: true });
  let ok = (await inside(exportBtn)) && (await inside(page.locator("select.aspect"))) && (await inside(page.getByRole("button", { name: "Manual", exact: true })));
  if (ok) {
    await exportBtn.click();
    ok = (await page.locator(".export .popover").count()) === 1;
  }
  check(ok, `At ${w} px the whole top bar is reachable (Export opens, ? shows)`);
  if (w === 1000) {
    await page.keyboard.press("Escape");
    await page.locator(".lineage-label").click();
    await page.keyboard.press("8");
    await page.waitForTimeout(800);
    const tab = await page.locator(".effects button.on").boundingBox();
    const nav = await page.locator("nav.effects").boundingBox();
    check(!!tab && !!nav && tab.x >= nav.x - 1 && tab.x + tab.width <= nav.x + nav.width + 1, "At 1000 px the selected forge tab scrolls into view");
    await page.screenshot({ path: `${SHOTS}/topbar-1000.png`, clip: { x: 0, y: 0, width: w, height: 60 } });
  }
  if (w === 1280) {
    // The last forge must never be off the edge at a size people use: everything else in the bar gives way.
    const over = [];
    for (const width of [1600, 1440, 1280, 1220, 1219, 1150, 1080, 1079, 1000, 970, 969, 901]) {
      await page.setViewportSize({ width, height: h });
      await page.waitForTimeout(120);
      if (!(await page.locator("nav.effects").evaluate((n) => n.scrollWidth <= n.clientWidth))) over.push(width);
    }
    check(!over.length, `all ten tabs fit from 1600 px down to 901${over.length ? `: not at ${over.join(", ")}` : ""}`);
    await page.setViewportSize({ width: w, height: h });
  }
  if (w === 1000) {
    // With larger text they can't all fit: then they scroll, and fade where more hide.
    await page.addStyleTag({ content: ".effects button { padding: 5px 14px !important; }" });
    const nav = page.locator("nav.effects");
    await page.setViewportSize({ width: w - 1, height: h });
    await page.keyboard.press("1");
    await page.waitForTimeout(800);
    const last = page.locator(".effects button", { hasText: "Alien Forge" });
    check((await nav.getAttribute("data-more-right")) === "true" && (await nav.evaluate((n) => getComputedStyle(n).maskImage)) !== "none", "when they can't fit, the tab strip shows there are more tabs");
    const nb = await nav.boundingBox();
    await page.mouse.move(nb.x + nb.width / 2, nb.y + nb.height / 2);
    await page.mouse.wheel(0, 400);
    await page.waitForTimeout(500);
    const lb = await last.boundingBox();
    check(!!lb && lb.x >= nb.x - 1 && lb.x + lb.width <= nb.x + nb.width + 1, "and a mouse wheel over the tabs scrolls them");
  }
  if (w === 1280) await page.screenshot({ path: `${SHOTS}/topbar-1280.png`, clip: { x: 0, y: 0, width: w, height: 60 } });
  await page.close();
}

// ---------- a narrow desktop window, where the page itself scrolls ----------
{
  const page = await browser.newPage({ viewport: { width: 800, height: 700 } });
  await page.goto(URL);
  await page.waitForTimeout(2000);
  await page.locator(".lineage-label").click();
  const y0 = Math.min(300, await page.evaluate(() => Math.floor((document.documentElement.scrollHeight - innerHeight) / 2)));
  await page.evaluate((y) => window.scrollTo(0, y), y0);
  await page.waitForTimeout(300);
  const tabOn = () => page.evaluate(() => document.querySelector(".effects button.on")?.textContent);
  const [before, forgeBefore] = [await page.evaluate(() => scrollY), await tabOn()];
  await page.keyboard.press("2");
  await page.waitForTimeout(800);
  const [after, forgeAfter] = [await page.evaluate(() => scrollY), await tabOn()];
  check(y0 > 0 && before === y0 && forgeAfter !== forgeBefore && after === before, `Changing forge in a narrow window doesn't jump the page${after === before ? "" : ` (scrollY ${before} → ${after})`}`);
  await page.close();
}

// ---------- phone ----------
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, screen: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  const errs = watch(page);
  await page.goto(URL);
  await page.waitForTimeout(2000);
  // Phones get the phone layout (docs/mobile.md); scripts/phone-tests.mjs covers it in depth.
  check((await page.locator(".phone-layout").count()) === 1, "a phone gets the phone layout");
  check(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "no sideways scroll at phone width");
  check((await page.locator(".chips button").count()) === 9, "the phone shows all nine of its forge chips");

  await page.locator(".chips button", { hasText: "Fractal" }).tap();
  await page.waitForTimeout(1500);
  const zoom = () => page.evaluate(() => JSON.parse(localStorage.getItem("lumen.session")).genomes.fractals.params.zoom);
  const before = await zoom();
  const b = await page.locator(".center").boundingBox();
  const cx = b.x + b.width / 2, cy = b.y + b.height / 2;
  const cdp = await ctx.newCDPSession(page);
  const touches = (d) => [{ x: cx - d, y: cy, id: 1 }, { x: cx + d, y: cy, id: 2 }];
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: touches(20) });
  for (let d = 25; d <= 90; d += 5) {
    await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: touches(d) });
    await page.waitForTimeout(16);
  }
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await page.waitForTimeout(800);
  const gained = (await zoom()) - before;
  // Fingers spread 20 → 90 px = 4.5×, i.e. log2(4.5) ≈ 2.17 zoom levels.
  check(Math.abs(gained - Math.log2(4.5)) < 0.1, `pinch zoom tracks the fingers (gained ${gained.toFixed(2)}, expected 2.17)`);
  await page.screenshot({ path: `${SHOTS}/phone-fractal.png` });

  check(errs.length === 0, `no console errors on phone${errs.length ? ": " + errs.join(" | ") : ""}`);
  await ctx.close();
}

await browser.close();
console.log(failures.length ? `\n${failures.length} check(s) failed` : "\nall checks passed");
process.exit(failures.length ? 1 : 0);
