// Browser tests for the Library (docs/library.md), against the self-contained build.
//
//   npm run build:web && npm run test:library
//
// Optional env: CHROME_PATH (on Windows, Edge), ONLY=storage,drawer,... to run some sections.
import { chromium } from "playwright";
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { readLooks, seedLegacy } from "./looks-db.mjs";

const URL = pathToFileURL(resolve("dist-web/index.html")).href;
const ONLY = (process.env.ONLY || "").split(",").filter(Boolean);
const want = (s) => !ONLY.length || ONLY.includes(s);
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
const failures = [];
// OPFS needs a real origin, which file:// isn't: sections that use it load the build over http.
let server = null;
let httpBase = null;
async function httpUrl() {
  if (httpBase) return httpBase;
  const html = readFileSync(resolve("dist-web/index.html"));
  server = createServer((req, res) => {
    if (req.url === "/favicon.ico") return res.writeHead(204).end();
    if (req.url.split(/[?#]/)[0] !== "/") return res.writeHead(404).end();
    res.writeHead(200, { "content-type": "text/html; charset=utf-8" }).end(html);
  });
  await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
  return (httpBase = `http://127.0.0.1:${server.address().port}/`);
}
const check = (ok, msg) => {
  console.log(`${ok ? "ok  " : "FAIL"}  ${msg}`);
  if (!ok) failures.push(msg);
};

/** A fresh desktop context and page, with console errors collected. */
async function desktop({ w = 1440, h = 900, init = null, legacy = null, url = URL } = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, acceptDownloads: true });
  if (legacy) await seedLegacy(ctx, legacy);
  if (init) await ctx.addInitScript(init);
  const page = await ctx.newPage();
  const errs = [];
  page.on("pageerror", (e) => errs.push(e.message));
  page.on("console", (m) => m.type() === "error" && errs.push(m.text()));
  await page.goto(url);
  await page.waitForSelector(".mutant canvas");
  await page.waitForTimeout(800);
  return { ctx, page, errs };
}
const session = (page) => page.evaluate(() => JSON.parse(localStorage.getItem("lumen.session")));
const saveTile = async (page, i = 2) => {
  await page.locator(".mutant").nth(i).hover();
  await page.locator(".mutant").nth(i).getByRole("button", { name: /to Library/ }).click();
  await page.waitForTimeout(400);
};
const noErrors = (p, where) => check(p.errs.length === 0, `no console errors (${where})${p.errs.length ? ": " + p.errs.join(" | ") : ""}`);
const MEMORY_HINT = "Saved looks can't be kept in this browser. Export… keeps a copy.";

if (want("storage")) {
  // Genomes from a real session to build old presets from.
  const probe = await desktop();
  const genomes = (await session(probe.page)).genomes;
  await probe.ctx.close();

  // Migration: old presets are copied once, in order, and left in place.
  const thumb96 = "__THUMB96__";
  const legacy = [
    { id: "p-grad", name: "Old gradient", genome: genomes.gradient, thumb: thumb96 },
    { id: "p-fluid", name: "Old fluid", genome: genomes.fluid, thumb: thumb96 },
    { id: "p-neb", name: "From the future", genome: { ...genomes.gradient, effect: "nebula" }, thumb: thumb96 },
  ];
  // The 96-px JPEG is made in the page before the app reads the presets.
  const m = await desktop({
    legacy,
    init: () => {
      const raw = localStorage.getItem("lumen.presets");
      if (!raw || !raw.includes("__THUMB96__")) return;
      const c = document.createElement("canvas");
      c.width = c.height = 96;
      const x = c.getContext("2d");
      x.fillStyle = "#c84";
      x.fillRect(0, 0, 96, 96);
      localStorage.setItem("lumen.presets", raw.replaceAll("__THUMB96__", c.toDataURL("image/jpeg", 0.85)));
    },
  });
  await m.page.waitForTimeout(3000);
  const seeded = await m.page.evaluate(() => localStorage.getItem("lumen.presets"));
  let looks = await readLooks(m.page);
  check(looks.map((l) => l.id).join() === "p-grad,p-fluid,p-neb", `old presets migrate in order (${looks.map((l) => l.id).join()})`);
  check(looks.every((l) => l.fav === false), "migrated looks aren't favourites");
  const byId = Object.fromEntries(looks.map((l) => [l.id, l]));
  check(byId["p-grad"]?.thumbW === 256 && byId["p-grad"]?.thumbH === 256 && !byId["p-grad"]?.rethumb, `a migrated look is redrawn at 256 px (${byId["p-grad"]?.thumbW}×${byId["p-grad"]?.thumbH})`);
  check(byId["p-fluid"]?.thumbW === 96, `a Fluid Lab look keeps its old thumbnail (${byId["p-fluid"]?.thumbW})`);
  check(!!byId["p-neb"], "a look from an unknown forge is kept");
  await m.page.evaluate(() => localStorage.setItem("lumen.presets", "[]"));
  await m.page.reload();
  await m.page.waitForSelector(".mutant canvas");
  await m.page.waitForTimeout(1500);
  looks = await readLooks(m.page);
  check(looks.length === 3, `a second start doesn't migrate again (${looks.length} looks)`);
  await m.page.evaluate((s) => localStorage.setItem("lumen.presets", s), seeded);
  check(seeded.includes("p-grad") && seeded.includes("p-neb"), "the old presets are left in localStorage");
  noErrors(m, "migration");
  await m.ctx.close();

  // A save survives a reload, with a 256-px thumbnail.
  const s = await desktop();
  await saveTile(s.page);
  await s.page.reload();
  await s.page.waitForSelector(".mutant canvas");
  await s.page.waitForTimeout(800);
  looks = await readLooks(s.page);
  check(looks.length === 1 && looks[0].thumbW === 256 && looks[0].thumbH === 256, `a saved look persists with a 256-px thumbnail (${looks.length}, ${looks[0]?.thumbW})`);
  noErrors(s, "persistence");
  await s.ctx.close();

  // A "lumen" database without our stores, and no IndexedDB at all: the Library runs in memory.
  for (const [name, init] of [
    ["a foreign database", () => { indexedDB.open("lumen", 1); }],
    ["no IndexedDB", () => { Object.defineProperty(window, "indexedDB", { value: undefined }); }],
  ]) {
    const f = await desktop({ init });
    check((await f.page.locator(".mutant canvas").count()) === 12, `the ring renders with ${name}`);
    await saveTile(f.page);
    await f.page.keyboard.press("l");
    check((await f.page.locator(".lib-drawer .look").count()) === 1, `a save shows in the Library with ${name}`);
    check((await f.page.getByText(MEMORY_HINT).count()) > 0, `the Library says it can't keep looks with ${name}`);
    noErrors(f, name);
    await f.ctx.close();
  }
}

/** Saves one ring tile in Spheroid Forge (key 2) and two in Fractal Forge (key 4). */
async function threeLooks(page) {
  await page.keyboard.press("2");
  await page.waitForTimeout(700);
  await saveTile(page, 1);
  await page.keyboard.press("4");
  await page.waitForTimeout(700);
  await saveTile(page, 1);
  await saveTile(page, 5);
}
const count = (page, tab) => page.locator(`.lib-tab[data-tab="${tab}"] .n`).textContent();

if (want("drawer")) {
  const d = await desktop();
  const { page } = d;
  await threeLooks(page);
  check(await page.locator(".lib-rail").isVisible(), "the rail shows");
  check((await page.locator(".lib-count").textContent()) === "3", "the rail counts the saved looks");

  await page.keyboard.press("l");
  check(await page.locator(".lib-drawer").isVisible(), "L opens the drawer");
  await page.keyboard.press("Escape");
  check((await page.locator(".lib-drawer").count()) === 0, "Esc closes the drawer");
  await page.locator(".lib-open").click();
  check(await page.locator(".lib-drawer").isVisible(), "the rail's button opens the drawer");
  await page.mouse.click(1420, 450);
  check((await page.locator(".lib-drawer").count()) === 0, "a click on the dimmed surround closes the drawer");

  await page.keyboard.press("l");
  const before = await session(page);
  await page.keyboard.press(" ");
  await page.keyboard.press("1");
  await page.keyboard.press("r");
  await page.waitForTimeout(600);
  const after = await session(page);
  check(JSON.stringify(after.genomes) === JSON.stringify(before.genomes) && after.effectId === before.effectId, "the surround's keys do nothing while the drawer is open");

  check((await count(page, "all")) === "3" && (await count(page, "fav")) === "0" && (await count(page, "spheroids")) === "1" && (await count(page, "fractals")) === "2", "the tabs count all, favourites and each forge");
  check(await page.locator('.lib-tab[data-tab="gradient"]').evaluate((e) => e.classList.contains("empty")), "a forge with no looks is dimmed");
  await page.locator('.lib-tab[data-tab="fractals"]').click();
  check((await page.locator(".lib-drawer .look").count()) === 2, "a forge's tab shows its looks");
  await page.waitForTimeout(500);
  await page.reload();
  await page.waitForSelector(".mutant canvas");
  await page.waitForTimeout(800);
  await page.keyboard.press("l");
  check((await page.locator('.lib-tab[data-tab="fractals"]').getAttribute("aria-selected")) === "true", "the Library opens on the last tab");

  // Opening a look switches forge and loads it, as one undo step.
  await page.locator('.lib-tab[data-tab="spheroids"]').click();
  const sph = (await readLooks(page)).find((l) => l.genome.effect === "spheroids");
  const sphBefore = JSON.stringify((await session(page)).genomes.spheroids);
  await page.locator(".lib-drawer .look-open").first().click();
  await page.waitForTimeout(600);
  let s = await session(page);
  check((await page.locator(".lib-drawer").count()) === 0 && s.effectId === "spheroids" && JSON.stringify(s.genomes.spheroids) === JSON.stringify(sph.genome), "a click opens the look in its forge and closes the drawer");
  await page.keyboard.press("Control+z");
  await page.waitForTimeout(600);
  s = await session(page);
  check(JSON.stringify(s.genomes.spheroids) === sphBefore, "Ctrl+Z goes back to the look before");

  // S saves the main image and the rail pulses.
  await page.locator(".mutant").first().hover();
  await page.keyboard.press("s");
  await page.waitForTimeout(250);
  check((await page.locator(".lib-open.pulse").count()) === 1, "a save pulses the rail");
  await page.waitForTimeout(400);
  check((await readLooks(page)).length === 4, "S saves the main image");

  // Save current in the header saves and shows the new look first.
  await page.keyboard.press("l");
  await page.locator('.lib-tab[data-tab="all"]').click();
  await page.locator(".lib-drawer").getByRole("button", { name: "Save current" }).click();
  await page.waitForTimeout(500);
  const newest = (await readLooks(page))[0];
  check((await readLooks(page)).length === 5 && (await page.locator(".lib-drawer .look").first().getAttribute("data-id")) === newest.id, "Save current adds the main image first in the grid");

  // Export a forge's tab, then import files.
  await page.locator('.lib-tab[data-tab="fractals"]').click();
  const [dl] = await Promise.all([page.waitForEvent("download"), page.locator(".lib-drawer").getByRole("button", { name: "Export…" }).click()]);
  const file = JSON.parse(readFileSync(await dl.path(), "utf8"));
  check(dl.suggestedFilename() === "lumen-fractal-forge-looks.json" && file.version === 2 && file.looks.length === 2 && file.looks.every((l) => l.thumb.startsWith("data:image/jpeg")), `Export writes the tab's looks (${dl.suggestedFilename()}, ${file.looks?.length})`);
  const importFile = async (obj) => {
    const [chooser] = await Promise.all([page.waitForEvent("filechooser"), page.locator(".lib-drawer").getByRole("button", { name: "Import…" }).click()]);
    await chooser.setFiles({ name: "looks.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(obj)) });
    await page.waitForTimeout(800);
  };
  await importFile({ app: "lumen-forge", version: 1, presets: [{ name: "Imported grad", genome: s.genomes.gradient, thumb: "" }, { name: "Nope", genome: { ...s.genomes.gradient, effect: "nebula" } }] });
  check((await page.getByText("Imported 1 · skipped 1 this version can't open").count()) === 1, "Import reads a version 1 file and says what it skipped");
  check((await count(page, "all")) === "6", "the imported look is counted");
  await importFile({});
  check((await page.getByText("That file isn't a Lumen Forge library").count()) === 1, "Import says when a file isn't a library");
  noErrors(d, "drawer");
  await d.ctx.close();

  // A save pressed before the Library has loaded still lands.
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const p = await ctx.newPage();
    await p.goto(URL);
    await p.waitForSelector(".mutant");
    await p.keyboard.press("s");
    await p.waitForTimeout(3000);
    check((await readLooks(p)).length === 1, "S pressed straight after loading saves once the Library is in");
    await ctx.close();
  }

  // A failed write leaves the Library as it was and says so.
  {
    const f = await desktop();
    await f.page.evaluate(() => {
      IDBObjectStore.prototype.put = () => {
        throw new DOMException("quota", "QuotaExceededError");
      };
    });
    await f.page.keyboard.press("s");
    await f.page.waitForTimeout(800);
    check((await f.page.locator(".lib-count").textContent()) === "0" && (await f.page.getByText("Couldn't save to the Library").count()) === 1, "a failed save is undone and reported");
    await f.ctx.close();
  }
}

if (want("actions")) {
  const d = await desktop();
  const { page } = d;
  await threeLooks(page);
  await page.keyboard.press("l");
  const drawerOpen = async () => (await page.locator(".lib-drawer").count()) === 1;
  const card = (i) => page.locator(".lib-drawer .look").nth(i);
  const byId = async (id) => (await readLooks(page)).find((l) => l.id === id);

  // Favourite from the hover icon.
  const firstId = await card(0).getAttribute("data-id");
  await card(0).hover();
  await card(0).locator(".look-fav").click();
  await page.waitForTimeout(300);
  check((await byId(firstId))?.fav === true, "☆ favourites a look");
  await page.locator('.lib-tab[data-tab="all"]').hover();
  check(await card(0).locator(".look-star").isVisible(), "a favourite shows its ★ without hovering");
  check((await count(page, "fav")) === "1", "the Favourites tab counts it");

  // Rename in place.
  await card(0).locator(".look-name").dblclick();
  await page.keyboard.press("Control+a");
  await page.keyboard.type("Ember Bulb");
  await page.keyboard.press("Enter");
  await page.waitForTimeout(300);
  check((await byId(firstId))?.name === "Ember Bulb", "a double-click renames a look");
  await card(0).locator(".look-name").dblclick();
  await page.locator(".look-rename").fill("   ");
  await page.keyboard.press("Enter");
  await page.waitForTimeout(300);
  check((await byId(firstId))?.name === "Ember Bulb", "a blank name keeps the old one");
  await card(0).locator(".look-name").dblclick();
  await page.keyboard.type("x");
  await page.keyboard.press("ArrowLeft");
  check(await page.evaluate(() => document.activeElement?.classList.contains("look-rename")), "arrow keys stay in the name field");
  await page.keyboard.press("Escape");
  await page.waitForTimeout(200);
  check((await byId(firstId))?.name === "Ember Bulb" && (await drawerOpen()), "Esc cancels a rename and leaves the drawer open");

  // The menu, from a right-click or ⋯; Esc closes only the menu.
  await card(1).locator(".look-open").click({ button: "right" });
  check(await page.locator(".look-menu").isVisible(), "a right-click opens the look's menu");
  await page.keyboard.press("Escape");
  check((await page.locator(".look-menu").count()) === 0 && (await drawerOpen()), "Esc closes the menu and leaves the drawer open");
  await card(1).hover();
  await card(1).locator(".look-more").click();
  check(await page.locator(".look-menu").isVisible(), "⋯ opens the same menu");
  await page.keyboard.press("Escape");

  // Delete, and Undo back in place.
  const ids = async () => page.locator(".lib-drawer .look").evaluateAll((els) => els.map((e) => e.dataset.id));
  const order = await ids();
  const victim = await byId(order[1]);
  await card(1).locator(".look-open").click({ button: "right" });
  await page.locator(".look-menu").getByRole("menuitem", { name: "Delete" }).click();
  await page.waitForTimeout(300);
  check(!(await ids()).includes(victim.id) && !(await byId(victim.id)), "Delete removes the look");
  check((await page.locator(".lib-undo").textContent())?.includes(victim.name), "the undo bar names the deleted look");
  await page.locator(".lib-undo").getByRole("button", { name: "Undo" }).click();
  await page.waitForTimeout(300);
  const back = await byId(victim.id);
  check((await ids()).join() === order.join() && back?.created === victim.created, "Undo puts the look back in its place");

  // Two deletes in a row: Undo brings back only the second.
  const [a, b] = [order[1], order[2]];
  for (const id of [a, b]) {
    await page.locator(`.lib-drawer .look[data-id="${id}"] .look-open`).click({ button: "right" });
    await page.locator(".look-menu").getByRole("menuitem", { name: "Delete" }).click();
    await page.waitForTimeout(250);
  }
  await page.locator(".lib-undo").getByRole("button", { name: "Undo" }).click();
  await page.waitForTimeout(6500);
  check(!(await byId(a)) && !!(await byId(b)), "after two deletes, Undo brings back only the second");

  // The Delete key deletes the focused look.
  const keyVictim = await card(0).getAttribute("data-id");
  await card(0).locator(".look-open").focus();
  await page.keyboard.press("Delete");
  await page.waitForTimeout(300);
  check(!(await byId(keyVictim)), "the Delete key deletes the focused look");
  await page.locator(".lib-undo").getByRole("button", { name: "Undo" }).click();
  await page.waitForTimeout(300);

  // Arrow keys move between thumbnails; Shift+F10 opens the menu.
  await card(0).locator(".look-open").focus();
  await page.keyboard.press("ArrowRight");
  const focusedId = () => page.evaluate(() => document.activeElement?.closest(".look")?.dataset.id);
  check((await focusedId()) === (await card(1).getAttribute("data-id")), "ArrowRight moves to the next look");
  await page.keyboard.press("ArrowLeft");
  check((await focusedId()) === (await card(0).getAttribute("data-id")), "ArrowLeft moves back");
  await page.keyboard.press("Shift+F10");
  check(await page.locator(".look-menu").isVisible(), "Shift+F10 opens the menu");
  await page.keyboard.press("Escape");

  // ⬇ opens Export aimed at the look; the main image stays.
  const mainBefore = JSON.stringify((await session(page)).genomes);
  await card(0).hover();
  await card(0).locator(".look-export").click();
  await page.waitForTimeout(400);
  check(!(await drawerOpen()) && (await page.locator('[aria-label="Export image"] .export-target canvas').isVisible()), "⬇ opens Export aimed at the look");
  check(JSON.stringify((await session(page)).genomes) === mainBefore, "exporting a look leaves the main image alone");
  await page.getByRole("button", { name: "1K" }).click();
  const [savedDl] = await Promise.all([page.waitForEvent("download", { timeout: 60000 }), page.getByRole("button", { name: "Render PNG" }).click()]);
  const savedName = savedDl.suggestedFilename();
  check(/^lumen-[a-z-]+-\d{4}-\d\d-\d\d-\d\d-\d\d-\d\d\.png$/.test(savedName) && !savedName.includes("mutation"), `A saved look's PNG isn't named a mutation (${savedName})`);
  await page.locator(".export > button.primary").click();

  // Save current opens the new name for editing.
  await page.keyboard.press("l");
  await page.locator(".lib-drawer").getByRole("button", { name: "Save current" }).click();
  await page.waitForTimeout(500);
  check(await page.evaluate(() => document.activeElement?.classList.contains("look-rename")), "Save current opens the new look's name");
  await page.keyboard.press("Control+a");
  await page.keyboard.type("Fresh");
  await page.keyboard.press("Enter");
  await page.waitForTimeout(300);
  check((await readLooks(page))[0].name === "Fresh", "the new look takes the typed name");

  // Send a saved look to Texture Forge, and stop at three layers.
  const fractal = (await readLooks(page)).find((l) => l.genome.effect === "fractals");
  const fractalsBefore = JSON.stringify((await session(page)).genomes.fractals);
  const sendFrom = async (id, mode) => {
    if (!(await drawerOpen())) await page.keyboard.press("l");
    await page.locator('.lib-tab[data-tab="all"]').click();
    await page.locator(`.lib-drawer .look[data-id="${id}"] .look-open`).click({ button: "right" });
    await page.locator(".look-menu").getByRole("menuitem", { name: mode }).click();
    await page.waitForTimeout(700);
  };
  await sendFrom(fractal.id, "Relief");
  let s = await session(page);
  check(s.effectId === "textures" && s.genomes.textures.params.picture === JSON.stringify(fractal.genome) && s.genomes.textures.params.picMode === 1 && (await drawerOpen()) === false, "Send puts the saved look into Texture Forge as a picture");
  check(JSON.stringify(s.genomes.fractals) === fractalsBefore, "sending leaves the source forge alone");
  for (let i = 0; i < 2; i++) {
    await page.locator(".mutant").first().hover();
    await page.keyboard.press("s");
    await page.waitForTimeout(500);
    await sendFrom((await readLooks(page))[0].id, "Warp");
  }
  await page.locator(".mutant").first().hover();
  await page.keyboard.press("s");
  await page.waitForTimeout(500);
  await page.keyboard.press("l");
  await page.locator('.lib-tab[data-tab="all"]').click();
  await card(0).locator(".look-open").click({ button: "right" });
  const warp = page.locator(".look-menu").getByRole("menuitem", { name: "Warp" });
  check((await warp.isDisabled()) && (await warp.getAttribute("title")) === "Three layers of pictures is the most", "Send is greyed out at three layers");
  await page.keyboard.press("Escape");
  noErrors(d, "actions");
  await d.ctx.close();

  // A look that can't run here: dimmed, labelled, and only partly usable.
  const probe = await desktop();
  const fluid = (await session(probe.page)).genomes.fluid;
  await probe.ctx.close();
  const n = await desktop({
    legacy: [{ id: "p-fluid", name: "Old fluid", genome: fluid, thumb: "" }],
    init: () => {
      const get = WebGL2RenderingContext.prototype.getExtension;
      WebGL2RenderingContext.prototype.getExtension = function (name) {
        return name === "EXT_color_buffer_float" ? null : get.call(this, name);
      };
    },
  });
  await n.page.keyboard.press("l");
  const off = n.page.locator('.lib-drawer .look[data-id="p-fluid"]');
  check((await off.evaluate((e) => e.classList.contains("off"))) && (await off.textContent()).includes("Can't open on this device"), "a look that can't run here says so");
  const effectBefore = (await session(n.page)).effectId;
  await off.locator(".look-open").click();
  await n.page.waitForTimeout(400);
  check((await session(n.page)).effectId === effectBefore && (await n.page.locator(".lib-drawer").count()) === 1, "clicking it does nothing");
  await off.locator(".look-open").click({ button: "right" });
  const menu = n.page.locator(".look-menu");
  check((await menu.getByRole("menuitem", { name: "Export PNG…" }).isDisabled()) && (await menu.getByRole("menuitem", { name: "Warp" }).isDisabled()) && !(await menu.getByRole("menuitem", { name: "Rename" }).isDisabled()), "its menu offers only what works here");
  await n.ctx.close();
}

if (want("marks")) {
  // Keep / reject marks: keys, hover buttons, menu, undo of a delete, and the Library file.
  const d = await desktop();
  const { page } = d;
  await threeLooks(page);
  await page.locator(".lib-toggle").click();
  const card = (i) => page.locator(".lib-gallery .look").nth(i);
  const byId = async (id) => (await readLooks(page)).find((l) => l.id === id);
  const ids = await page.locator(".lib-gallery .look").evaluateAll((els) => els.map((e) => e.dataset.id));

  await card(0).locator(".look-open").focus();
  await page.keyboard.press("k");
  await page.waitForTimeout(300);
  check((await byId(ids[0]))?.verdict === "keep", "K keeps the focused look");
  check((await card(0).evaluate((e) => e.classList.contains("kept"))) && (await card(0).locator(".look-verdict").textContent()) === "\u2713", "a kept look has its class and a \u2713 badge");
  await page.keyboard.press("x");
  await page.waitForTimeout(300);
  check((await byId(ids[0]))?.verdict === "reject" && (await card(0).evaluate((e) => e.classList.contains("rejected"))), "X rejects it");
  await page.keyboard.press("u");
  await page.waitForTimeout(300);
  check(!("verdict" in (await byId(ids[0]))), "U clears the verdict");

  await card(1).hover();
  await card(1).locator('button[aria-label="Keep"]').click();
  await page.waitForTimeout(300);
  check((await byId(ids[1]))?.verdict === "keep", "the hover \u2713 keeps a look");
  await card(1).hover();
  await card(1).locator('button[aria-label="Keep"]').click();
  await page.waitForTimeout(300);
  check(!("verdict" in (await byId(ids[1]))), "pressing it again clears the verdict");

  await card(2).locator(".look-open").click({ button: "right" });
  const names = await page.locator(".look-menu [role^=menuitem]").evaluateAll((els) => els.map((e) => e.textContent.trim()));
  check(names.slice(0, 4).join("|") === "View full screen|Keep|Reject|Clear verdict", `the menu starts with the view and verdict items (${names.slice(0, 4)})`);
  check(!names.includes("Mark as not exported"), "Mark as not exported is absent for a look never exported");
  await page.locator(".look-menu").getByRole("menuitemradio", { name: "Reject" }).click();
  await page.waitForTimeout(300);
  check((await byId(ids[2]))?.verdict === "reject", "the menu's Reject sets it");
  await card(2).locator(".look-open").click({ button: "right" });
  check((await page.locator(".look-menu").getByRole("menuitemradio", { name: "Reject" }).getAttribute("aria-checked")) === "true", "the menu shows the verdict ticked");
  const ticks = await page.$$eval(".look-menu [role=menuitemradio]", (bs) => bs.map((b) => `${b.textContent.trim()}:${getComputedStyle(b, "::after").content}`));
  check(/^Reject:"✓"/.test(ticks[1]) && ticks[0] === "Keep:none" && ticks[2] === "Clear verdict:none", `the verdict's item shows a visible ✓, the others none (${ticks.join(" | ")})`);
  const checked = await page.locator(".look-menu [role=menuitemradio]").evaluateAll((bs) => bs.map((b) => b.getAttribute("aria-checked")));
  check(checked.join() === "false,true,false", `only the verdict's item is checked (${checked})`);
  await page.keyboard.press("Escape");

  // A kept look deleted and undone comes back kept.
  await card(0).locator(".look-open").focus();
  await page.keyboard.press("k");
  await page.waitForTimeout(300);
  await page.keyboard.press("Delete");
  await page.waitForTimeout(300);
  await page.locator(".lib-undo").getByRole("button", { name: "Undo" }).click();
  await page.waitForTimeout(300);
  check((await byId(ids[0]))?.verdict === "keep", "Undo of a delete brings a look back with its verdict");

  // The Library file carries verdicts.
  const [dl] = await Promise.all([page.waitForEvent("download"), page.locator(".lib-gallery").getByRole("button", { name: "Export…" }).click()]);
  const text = readFileSync(await dl.path(), "utf8");
  const file = JSON.parse(text);
  check(file.looks.filter((l) => l.verdict === "keep").length === 1 && file.looks.filter((l) => l.verdict === "reject").length === 1 && file.looks.every((l) => !("exported" in l)), "the file holds the verdicts and no exported marks");
  const [chooser] = await Promise.all([page.waitForEvent("filechooser"), page.locator(".lib-gallery").getByRole("button", { name: "Import…" }).click()]);
  await chooser.setFiles({ name: "looks.json", mimeType: "application/json", buffer: Buffer.from(text) });
  await page.waitForTimeout(1200);
  const all = await readLooks(page);
  check(all.length === 6 && all.filter((l) => l.verdict === "keep").length === 2 && all.filter((l) => l.verdict === "reject").length === 2, "imported copies keep their verdicts");
  noErrors(d, "marks");
  await d.ctx.close();
}

if (want("gallery")) {
  const d = await desktop();
  const { page } = d;
  await threeLooks(page);
  const galleryOpen = async () => (await page.locator(".lib-gallery").count()) === 1;
  await page.locator(".lib-toggle").click();
  check((await galleryOpen()) && (await page.locator(".workspace").count()) === 0 && (await page.locator(".inspector").count()) === 0, "the top bar's Library button swaps the surround for the gallery");
  const cols = await page.locator(".lib-gallery .looks").evaluate((e) => getComputedStyle(e).gridTemplateColumns.split(" ").length);
  check(cols >= 7, `the gallery fills the width (${cols} columns)`);
  check((await page.locator(".lib-toggle").getAttribute("aria-pressed")) === "true", "the Library button shows it's on");
  const before = await session(page);
  await page.keyboard.press(" ");
  await page.keyboard.press("r");
  await page.waitForTimeout(600);
  check(JSON.stringify((await session(page)).genomes) === JSON.stringify(before.genomes), "the surround's keys do nothing while the gallery is open");
  await page.locator("nav.effects button", { hasText: "Gradient Lab" }).click();
  await page.waitForTimeout(500);
  check(!(await galleryOpen()) && (await session(page)).effectId === "gradient", "a forge tab closes the gallery and switches forge");
  await page.locator(".lib-toggle").click();
  await page.keyboard.press("Escape");
  check(!(await galleryOpen()) && (await page.locator(".workspace").count()) === 1, "Esc closes the gallery");
  await page.locator(".lib-toggle").click();
  await page.locator(".lib-gallery .look-open").first().click();
  await page.waitForTimeout(500);
  check(!(await galleryOpen()) && (await page.locator(".workspace").count()) === 1, "opening a look returns to the surround");
  await page.locator(".lib-toggle").click();
  await page.locator(".lib-open").click();
  check(!(await galleryOpen()) && (await page.locator(".lib-drawer").count()) === 1, "the rail's button turns the gallery into the drawer");
  noErrors(d, "gallery");
  await d.ctx.close();

  // Narrow windows have no rail; L opens the gallery.
  const n = await desktop({ w: 800, h: 900 });
  check(!(await n.page.locator(".lib-rail").isVisible()), "narrow windows have no rail");
  await n.page.keyboard.press("l");
  check((await n.page.locator(".lib-gallery").count()) === 1 && (await n.page.locator(".lib-drawer").count()) === 0, "L opens the gallery in a narrow window");
  noErrors(n, "narrow");
  await n.ctx.close();
}

if (want("stir")) {
  // A look that depends on a stir can't be exported from the Library: only the look on screen
  // has its stir playing.
  const d = await desktop();
  const { page } = d;
  await page.keyboard.press("6");
  await page.waitForTimeout(900);
  await page.locator(".mutant").first().hover();
  await page.keyboard.press("s");
  await page.waitForTimeout(600);
  await page.keyboard.press("l");
  const c = page.locator(".lib-drawer .look").first();
  await c.hover();
  const note = "Open it to export: its stir only plays on screen";
  check((await c.locator(".look-export").isDisabled()) && (await c.locator(".look-export").getAttribute("title")) === note, "⬇ is off for a look that depends on a stir, and says why");
  await c.locator(".look-open").click({ button: "right" });
  const exp = page.locator(".look-menu").getByRole("menuitem", { name: "Export PNG…" });
  check((await exp.isDisabled()) && (await exp.getAttribute("title")) === note, "so is its menu's Export PNG…");
  check(!(await page.locator(".look-menu").getByRole("menuitem", { name: "Warp" }).isDisabled()), "Send still works: Texture Forge plays the picture's stir");
  noErrors(d, "stir");
  await d.ctx.close();
}

if (want("touch")) {
  // A tablet: the desktop layout on a touch screen with no hover.
  const ctx = await browser.newContext({ viewport: { width: 1024, height: 768 }, hasTouch: true, isMobile: false });
  const page = await ctx.newPage();
  await page.goto(URL);
  await page.waitForSelector(".mutant canvas");
  await page.waitForTimeout(800);
  await saveTile(page, 2);
  const cdp = await ctx.newCDPSession(page);
  await cdp.send("Emulation.setEmulatedMedia", { features: [{ name: "hover", value: "none" }, { name: "any-hover", value: "none" }, { name: "pointer", value: "coarse" }] });
  await page.mouse.move(0, 0);
  await page.keyboard.press("l");
  await page.waitForSelector(".lib-drawer .look");
  await page.waitForTimeout(400);
  const shows = (sel) => page.locator(`.lib-drawer .look ${sel}`).first().evaluate((e) => {
    const r = e.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && Number(getComputedStyle(e.closest(".look-acts")).opacity) > 0.9 && getComputedStyle(e.closest(".look-acts")).pointerEvents !== "none";
  });
  check((await shows(".look-fav")) && (await shows(".look-export")) && (await shows(".look-more")), "On a touch screen a card's buttons show without hovering");
  await ctx.close();
}

if (want("filters")) {
  // The filter row: chips with counts, remembered, the review queue's focus, and Export… following it.
  const d = await desktop();
  const { page } = d;
  await threeLooks(page);
  await saveTile(page, 2);
  await saveTile(page, 3);
  await page.locator(".lib-toggle").click();
  const cards = page.locator(".lib-gallery .look");
  const chip = (name) => page.locator(".lib-gallery .lib-filter").getByRole("button", { name });
  const mark = async (i, key) => {
    await cards.nth(i).locator(".look-open").focus();
    await page.keyboard.press(key);
    await page.waitForTimeout(250);
  };
  await mark(0, "k");
  await mark(1, "k");
  await mark(2, "x");
  const labels = async () => (await page.locator(".lib-gallery .lib-filter .lib-chip").allTextContents()).map((t) => t.trim());
  check((await labels()).join("|") === "To review2|\u2713 Kept2|\u2715 Rejected1|Not exported5", `the chips read their counts (${await labels()})`);
  await chip(/Kept/).click();
  check((await cards.count()) === 2, "\u2713 Kept shows the 2 kept looks");
  await chip(/Kept/).click();
  check((await cards.count()) === 5, "pressing it again shows all 5");
  await chip(/To review/).click();
  await chip(/Not exported/).click();
  check((await cards.count()) === 2, "To review and Not exported together show 2");
  await chip(/Not exported/).click();
  check((await page.evaluate(() => JSON.parse(localStorage.getItem("lumen.settings")).libraryVerdict)) === "review", "the filter is saved in the settings");
  await page.waitForTimeout(600);
  await page.reload();
  await page.waitForSelector(".mutant canvas");
  await page.locator(".lib-toggle").click();
  await page.waitForSelector(".lib-gallery .look");
  check((await chip(/To review/).getAttribute("aria-pressed")) === "true" && (await cards.count()) === 2, "after a reload the filter is still on");

  // Review focus: a mark takes the card out of the queue and focus stays at that place.
  await cards.nth(1).locator(".look-open").focus();
  await page.keyboard.press("k");
  await page.waitForTimeout(400);
  check((await cards.count()) === 1 && (await page.evaluate(() => document.activeElement?.classList.contains("look-open"))), "marking the last card leaves one, with focus on it");
  await page.keyboard.press("k");
  await page.waitForTimeout(400);
  check((await cards.count()) === 0 && (await page.locator(".lib-gallery .lib-empty").textContent()) === "Nothing to review", "marking the last one says Nothing to review");

  // Export… follows the filter.
  await chip(/To review/).click();
  await chip(/Kept/).click();
  const [dl] = await Promise.all([page.waitForEvent("download"), page.locator(".lib-gallery").getByRole("button", { name: "Export…" }).click()]);
  const file = JSON.parse(readFileSync(await dl.path(), "utf8"));
  check(file.looks.length === 4 && file.looks.every((l) => l.verdict === "keep"), `Export… with Kept on writes only the kept looks (${file.looks.length})`);

  // Save current with ✓ Kept on: a new look has no verdict, so the filter goes and its name field shows.
  await page.locator(".lib-gallery").getByRole("button", { name: "Save current" }).click();
  await page.waitForTimeout(600);
  const field = page.locator(".lib-gallery .look-rename");
  check((await chip(/Kept/).getAttribute("aria-pressed")) === "false" && (await field.count()) === 1 && (await page.evaluate(() => document.activeElement?.classList.contains("look-rename"))), "Save current with ✓ Kept on turns the verdict filter off and shows the new look's name field, focused");
  await page.keyboard.press("Escape");
  await d.ctx.close();

  // The drawer at 1440x900: the row stays inside it.
  const e = await desktop();
  await threeLooks(e.page);
  await e.page.keyboard.press("l");
  await e.page.waitForSelector(".lib-drawer .lib-filter");
  const inside = await e.page.evaluate(() => {
    const dr = document.querySelector(".lib-drawer").getBoundingClientRect();
    return [...document.querySelectorAll(".lib-drawer .lib-filter > *")].every((c) => {
      const r = c.getBoundingClientRect();
      return r.left >= dr.left - 1 && r.right <= dr.right + 1;
    });
  });
  check(inside, "the filter row fits inside the drawer");
  noErrors(e, "filters");
  await e.ctx.close();
}

if (want("folder")) {
  // The stills folder writers and the cancel signal (docs/review-stills.md), through the #test hook.
  const d = await desktop({ url: (await httpUrl()) + "#test" });
  const { ctx, page, errs } = d;
  await page.evaluate(() => window.__lumenTest.stillsFolder());
  await page.evaluate(() => window.__lumenTest.writeStill("a.png", 64, 32));
  const files = await page.evaluate(() => window.__lumenTest.stillsFiles());
  check(files.length === 1 && files[0].name === "a.png" && files[0].type === "image/png" && files[0].w === 64 && files[0].h === 32 && files[0].bytes > 0, `a still written through the folder reads back (${JSON.stringify(files)})`);
  check((await page.evaluate(() => window.__lumenTest.stillsHas("a.png"))) === true, "has() sees the file");
  check((await page.evaluate(() => window.__lumenTest.stillsHas("b.png"))) === false, "has() doesn't see another");
  await page.evaluate(() => window.__lumenTest.stillsFolder({ failWith: "NotAllowedError" }));
  const failed = await page.evaluate(() => window.__lumenTest.writeStill("c.png", 8, 8).then(() => "wrote", (e) => e.name));
  check(failed === "NotAllowedError", `failWith makes every write throw (${failed})`);
  check((await page.evaluate(() => window.__lumenTest.cancelledRender())) === "AbortError", "an aborted renderTiled throws AbortError");
  for (const when of ["start", "images", "tile"]) {
    const r = await page.evaluate(([w]) => window.__lumenTest.cancelledAt(w, 9000), [when]);
    // The scale guard needs pictures too big for the export budget; on a GPU whose largest texture keeps
    // them within it (budget 1) there's nothing to scale, so that part is skipped there.
    if (r.budget < 1) check(r.name === "AbortError" && r.scale === 1, `a cancel at ${when} of a 9000 px export that needs scaled pictures (budget < 1) throws AbortError and leaves exportScale at 1 (${JSON.stringify(r)})`);
    else {
      console.log(`skip  the scaled-pictures guard at ${when}: this GPU keeps a 9000 px export's pictures within the budget (budget ${r.budget})`);
      check(r.name === "AbortError" && r.scale === 1, `a cancel at ${when} of a 9000 px export throws AbortError and leaves exportScale at 1 (${JSON.stringify(r)})`);
    }
    check(r.orphans[0] === 0 && r.orphans[1] === 0, `a cancel at ${when} leaves no picture texture behind outside the cache (${r.orphans})`);
  }
  const again = await page.evaluate(() => window.__lumenTest.exportNow(512));
  check(typeof again.seam === "number", "an export after a cancelled one still works");
  check(errs.length === 0, `no console errors (folder)${errs.length ? ": " + errs.join(" | ") : ""}`);
  await ctx.close();
}

if (want("batch")) {
  // Batch stills (docs/review-stills.md): looks rendered into the installed folder through the #test hook.
  const d = await desktop({ url: (await httpUrl()) + "#test" });
  const { ctx, page, errs } = d;
  const T = (fn, ...a) => page.evaluate(fn, ...a);
  const saveOpened = async (look) => {
    await T((l) => window.__lumenTest.open(l), look);
    await page.waitForTimeout(500);
    await page.keyboard.press("s");
    await page.waitForTimeout(600);
  };
  const grad = await T(() => window.__lumenTest.defaultLook("gradient"));
  const tex0 = await T(() => window.__lumenTest.defaultLook("textures"));
  const tex = { ...tex0, params: { ...tex0.params, bump: 0 } };
  const withPic = { ...tex, params: { ...tex.params, picture: JSON.stringify(grad) } };
  await saveOpened(grad);
  await saveOpened(withPic);
  // An imported image, through Texture Forge's Open image…
  await T((l) => window.__lumenTest.open(l), tex);
  await page.waitForTimeout(500);
  const bytes = await T(async () => {
    const c = document.createElement("canvas");
    c.width = 300;
    c.height = 200;
    const x = c.getContext("2d");
    x.fillStyle = "#e22";
    x.fillRect(0, 0, 150, 200);
    x.fillStyle = "#22e";
    x.fillRect(150, 0, 150, 200);
    const b = await new Promise((r) => c.toBlob(r, "image/png"));
    return [...new Uint8Array(await b.arrayBuffer())];
  });
  const [chooser] = await Promise.all([page.waitForEvent("filechooser"), page.getByRole("button", { name: "Open image…" }).click()]);
  await chooser.setFiles({ name: "test.png", mimeType: "image/png", buffer: Buffer.from(bytes) });
  await page.waitForFunction(() => JSON.parse(localStorage.getItem("lumen.session") || "{}").genomes?.textures?.params?.picture?.includes("test.png"), null, { timeout: 5000 }).catch(() => {});
  await page.waitForTimeout(800);
  await page.locator(".center").click({ position: { x: 5, y: 5 } }).catch(() => {});
  await page.keyboard.press("s");
  await page.waitForTimeout(1200);
  let looks = await readLooks(page);
  check(looks.length === 3, `three looks are saved (${looks.length})`);
  const ids = looks.map((l) => l.id);
  const png1k = { edge: 1024, type: "png", aspect: 1 };
  await T(() => window.__lumenTest.stillsFolder());
  let msg = await T(([i, c]) => window.__lumenTest.stills(i, c), [ids, png1k]);
  check(msg === "Saved 3 stills to stills", `the batch says what it saved (${msg})`);
  let files = await T(() => window.__lumenTest.stillsFiles());
  const stem = (n) => n.replace(/[<>:"/\|?*]/g, "").trim();
  check(files.length === 3 && files.every((f) => f.type === "image/png" && f.w === 1024 && f.h === 576), `three 1024x576 PNGs (${JSON.stringify(files)})`);
  check(files.map((f) => f.name).sort().join() === looks.map((l) => stem(l.name) + ".png").sort().join(), `named after the looks (${files.map((f) => f.name).join()})`);
  looks = await readLooks(page);
  check(looks.every((l) => l.exported && l.exported.edge === 1024 && l.exported.type === "png" && l.exported.aspect === 1), "each look is marked exported");
  msg = await T(([i, c]) => window.__lumenTest.stills(i, c), [ids, png1k]);
  files = await T(() => window.__lumenTest.stillsFiles());
  check(files.length === 6 && files.filter((f) => f.name.includes(" (2).png")).length === 3, `a second batch adds (2) and overwrites nothing (${files.map((f) => f.name).join()})`);
  msg = await T(([i]) => window.__lumenTest.stills(i, { edge: 2048, type: "jpeg", aspect: 0 }), [ids]);
  files = await T(() => window.__lumenTest.stillsFiles());
  const jpgs = files.filter((f) => f.name.endsWith(".jpg"));
  check(jpgs.length === 3 && jpgs.every((f) => f.type === "image/jpeg" && f.w === 2048 && f.h === 2048), `JPEG at 2048 square (${JSON.stringify(jpgs)})`);
  // A Fluid Lab look depends on a stir.
  await saveOpened(await T(() => window.__lumenTest.defaultLook("fluid")));
  looks = await readLooks(page);
  const fl = looks.find((l) => l.genome.effect === "fluid");
  const all4 = looks.map((l) => l.id);
  await T(() => window.__lumenTest.stillsFolder());
  msg = await T(([i, c]) => window.__lumenTest.stills(i, c), [all4, png1k]);
  check(!!fl && msg === `Saved 3 · 1 skipped: ${fl.name} depends on a stir; open it to export`, `a Fluid Lab look is skipped (${msg})`);
  await T(() => window.__lumenTest.stillsFolder({ failWith: "NotAllowedError" }));
  const before = (await readLooks(page)).map((l) => JSON.stringify(l.exported ?? null));
  msg =await T(([i, c]) => window.__lumenTest.stills(i, c), [ids, { edge: 1024, type: "png", aspect: 0 }]);
  const after = (await readLooks(page)).map((l) => JSON.stringify(l.exported ?? null));
  check(msg === "Can't write to stills: choose the folder again", `a refused folder says so (${msg})`);
  check(before.join("|") === after.join("|"), "a refused write marks nothing");
  await T(() => window.__lumenTest.stillsFolder({ failWith: "QuotaExceededError" }));
  msg = await T(([i, c]) => window.__lumenTest.stills(i, c), [ids, png1k]);
  check(/^Stopped after 0 of 3 at .+: x$/.test(msg), `another write error names the look (${msg})`);
  check(errs.length === 0, `no console errors (batch)${errs.length ? ": " + errs.join(" | ") : ""}`);
  await ctx.close();
}

if (want("stills")) {
  // Export stills… on the desktop (docs/review-stills.md): the panel, its progress and message, marks.
  /** A fresh page over http with `n` looks saved from the first ring tiles and the test folder installed. */
  const fresh = async (n) => {
    const d = await desktop({ url: (await httpUrl()) + "#test" });
    await d.page.evaluate(() => window.__lumenTest.stillsFolder());
    for (let i = 1; i <= n; i++) await saveTile(d.page, i);
    return d;
  };
  const openGallery = async (page) => {
    if (!(await page.locator(".lib-gallery").count())) await page.locator(".lib-toggle").click();
    await page.waitForSelector(".lib-gallery .lib-filter");
  };
  const stillsBtn = (page) => page.locator(".lib-gallery .lib-filter").getByRole("button", { name: "Export stills…" });
  const panel = (page) => page.locator(".lib-stills");
  const note = (page) => page.locator(".lib-gallery .lib-stills-note span");
  const pressed = async (loc, name) => (await loc.getByRole("button", { name, exact: true }).getAttribute("aria-pressed")) === "true";
  const folderCount = (page) =>
    page.evaluate(async () => {
      let n = 0;
      for await (const _ of (await (await navigator.storage.getDirectory()).getDirectoryHandle("stills")).keys()) n++;
      return n;
    });
  const watchProgress = (page) =>
    page.evaluate(() => {
      window.__seen = [];
      new MutationObserver(() => {
        const e = document.querySelector(".lib-progress-text");
        if (e && window.__seen[window.__seen.length - 1] !== e.textContent) window.__seen.push(e.textContent);
      }).observe(document.body, { subtree: true, childList: true, characterData: true });
    });

  // The first batch: kept and not exported, 2K JPEG; the choices persist; a single export marks a look.
  {
    const { ctx, page, errs } = await fresh(4);
    await openGallery(page);
    const cards = page.locator(".lib-gallery .look");
    const chip = (name) => page.locator(".lib-gallery .lib-filter").getByRole("button", { name });
    await chip(/Kept/).click();
    const dis = await stillsBtn(page).isDisabled();
    const tip = await stillsBtn(page).getAttribute("title");
    check(dis && !!tip, `Export stills… is disabled with a reason when the grid shows nothing (${dis}, ${tip})`);
    await chip(/Kept/).click();
    for (let i = 0; i < 3; i++) {
      await cards.nth(i).locator(".look-open").focus();
      await page.keyboard.press("k");
      await page.waitForTimeout(250);
    }
    await chip(/Kept/).click();
    await chip(/Not exported/).click();
    check((await cards.count()) === 3, "Kept + Not exported shows 3");
    await stillsBtn(page).click();
    const dlg = page.getByRole("dialog", { name: "Export 3 stills" });
    check(await dlg.isVisible(), "Export stills… opens a dialog titled Export 3 stills");
    check((await dlg.getByText("Kept · Not exported", { exact: true }).count()) === 1, "the filters are named under the title");
    await dlg.getByRole("button", { name: "2K", exact: true }).click();
    await dlg.getByRole("button", { name: "JPEG", exact: true }).click();
    await watchProgress(page);
    await dlg.getByRole("button", { name: "Export 3 stills" }).click();
    await page.waitForSelector(".lib-progress");
    check(!(await panel(page).count()), "the panel closes when the batch starts");
    check(await stillsBtn(page).isDisabled(), "Export stills… is disabled while a batch runs");
    await note(page).waitFor({ timeout: 60000 });
    const said = await note(page).textContent();
    check(said === "Saved 3 stills to stills", `the batch says what it saved (${said})`);
    const seen = await page.evaluate(() => window.__seen);
    check(/^Exporting 1 of 3 · .+/.test(seen[0] ?? ""), `the row shows the first look (${seen.join(" | ")})`);
    check((await page.locator(".lib-progress").count()) === 0, "the progress goes when the batch ends");
    check(/No kept looks left to export/.test(await page.locator(".lib-gallery .lib-empty").textContent()), "the grid is empty: No kept looks left to export");
    const files = await page.evaluate(() => window.__lumenTest.stillsFiles());
    check(files.length === 3 && files.every((f) => f.type === "image/jpeg" && Math.max(f.w, f.h) === 2048), `three 2K JPEGs (${JSON.stringify(files.map((f) => [f.type, f.w, f.h]))})`);
    const marks = (await readLooks(page)).filter((l) => l.exported);
    check(marks.length === 3 && marks.every((l) => l.exported.edge === 2048 && l.exported.type === "jpeg"), "the three are marked exported at 2K JPEG");
    // Choices persist.
    await chip(/Not exported/).click();
    await stillsBtn(page).click();
    check((await pressed(panel(page), "2K")) && (await pressed(panel(page), "JPEG")), "reopening shows 2K and JPEG");
    await page.keyboard.press("Escape");
    check(!(await panel(page).count()) && (await page.locator(".lib-gallery").count()) === 1, "Esc closes the panel and leaves the Library open");
    await stillsBtn(page).click();
    await page.mouse.click(720, 30);
    check(!(await panel(page).count()), "a press outside closes the panel");
    await page.waitForTimeout(600);
    await page.reload();
    await page.waitForSelector(".mutant canvas");
    await page.waitForTimeout(800);
    await openGallery(page);
    await stillsBtn(page).click();
    check((await pressed(panel(page), "2K")) && (await pressed(panel(page), "JPEG")), "after a reload 2K and JPEG are still selected");
    await page.keyboard.press("Escape");
    await chip(/Kept/).click();
    // A single export from a card marks that look, and its menu undoes it.
    const id = (await readLooks(page)).find((l) => !l.exported)?.id;
    const card = page.locator(`.lib-gallery .look[data-id="${id}"]`);
    await card.hover();
    await card.locator(".look-export").click();
    await page.waitForSelector(".popover[aria-label='Export image']");
    const [dl] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Render PNG" }).click()]);
    await dl.path();
    await page.waitForTimeout(600);
    const one = (await readLooks(page)).find((l) => l.id === id);
    check(!!one?.exported && one.exported.edge === 4096 && one.exported.type === "png", `a single export marks the look with the popover's size (${JSON.stringify(one?.exported)})`);
    await page.keyboard.press("Escape");
    await openGallery(page);
    await page.locator(`.lib-gallery .look[data-id="${id}"] .look-open`).click({ button: "right" });
    await page.locator(".look-menu").getByRole("menuitem", { name: "Mark as not exported" }).click();
    await page.waitForTimeout(400);
    check(!(await readLooks(page)).find((l) => l.id === id)?.exported, "Mark as not exported removes the mark");
    check(errs.length === 0, `no console errors (stills first batch)${errs.length ? ": " + errs.join(" | ") : ""}`);
    await ctx.close();
  }

  // Cancel, and running again over what's left.
  {
    const { ctx, page, errs } = await fresh(4);
    await openGallery(page);
    await stillsBtn(page).click();
    const dlg = page.getByRole("dialog", { name: "Export 4 stills" });
    await dlg.getByRole("button", { name: "8K", exact: true }).click();
    await dlg.getByRole("button", { name: "PNG", exact: true }).click();
    await dlg.getByRole("button", { name: "Export 4 stills" }).click();
    await page.waitForSelector(".lib-progress");
    for (let i = 0; i < 600; i++) {
      if ((await readLooks(page)).some((l) => l.exported)) break;
      await page.waitForTimeout(50);
    }
    const t0 = Date.now();
    await page.locator(".lib-progress").getByRole("button", { name: "Cancel" }).click();
    await note(page).waitFor({ timeout: 3000 });
    const took = Date.now() - t0;
    const text = await note(page).textContent();
    const m = text.match(/^Cancelled after (\d) of 4$/);
    const k = m ? +m[1] : -1;
    check(!!m && (k === 1 || k === 2) && took < 3000, `Cancel says how far it got within 3 s (${text}, ${took} ms)`);
    check((await folderCount(page)) === k && (await readLooks(page)).filter((l) => l.exported).length === k, `exactly ${k} files and marks`);
    await page.locator(".lib-gallery .lib-filter").getByRole("button", { name: /Not exported/ }).click();
    check((await page.locator(".lib-gallery .look").count()) === 4 - k, `Not exported shows the ${4 - k} left`);
    await stillsBtn(page).click();
    const left = `Export ${4 - k} ${4 - k === 1 ? "still" : "stills"}`;
    await page.getByRole("dialog", { name: left }).getByRole("button", { name: left }).click();
    await page.waitForFunction(() => /^Saved \d+ stills? to stills$/.test(document.querySelector(".lib-stills-note span")?.textContent ?? ""), null, { timeout: 90000 });
    check((await folderCount(page)) === 4 && (await readLooks(page)).every((l) => l.exported), "running again wrote only the rest");
    check(errs.length === 0, `no console errors (stills cancel)${errs.length ? ": " + errs.join(" | ") : ""}`);
    await ctx.close();
  }

  // A held batch (the #test folder's gate): the busy state, then marks and deletes while it runs.
  {
    const { ctx, page, errs } = await fresh(4);
    await page.evaluate(() => window.__lumenTest.stillsFolder({ hold: true }));
    await openGallery(page);
    const ids = await page.locator(".lib-gallery .look").evaluateAll((els) => els.map((e) => e.dataset.id));
    await stillsBtn(page).click();
    const dlg = page.getByRole("dialog", { name: "Export 4 stills" });
    await dlg.getByRole("button", { name: "1K", exact: true }).click();
    await dlg.getByRole("button", { name: "PNG", exact: true }).click();
    await dlg.getByRole("button", { name: "Export 4 stills" }).click();
    await page.waitForSelector(".lib-progress");
    await page.waitForTimeout(1500); // the first look is drawn and waits at its write
    const row = page.locator(".lib-gallery .lib-filter .lib-progress-text");
    check(/^Exporting 1 of 4 · /.test((await row.textContent()) ?? ""), `the filter row shows the held batch (${await row.textContent()})`);
    check(!/ 0 s left/.test((await row.textContent()) ?? ""), "the row never says 0 s left");
    check(await stillsBtn(page).isDisabled(), "Export stills… is disabled while the batch is held");
    await page.locator(`.lib-gallery .look[data-id="${ids[3]}"] .look-open`).focus();
    await page.keyboard.press("k");
    await page.locator(`.lib-gallery .look[data-id="${ids[2]}"] .look-open`).click({ button: "right" });
    await page.locator(".look-menu").getByRole("menuitem", { name: "Delete" }).click();
    await page.waitForTimeout(300);
    await page.getByRole("button", { name: "Close the Library" }).click();
    await page.locator(".export > button.primary").click();
    check(await page.getByRole("button", { name: "Render PNG" }).isDisabled(), "Render PNG is disabled while the batch is held");
    await page.keyboard.press("Escape");
    await page.locator(".lib-toggle").click();
    await page.waitForSelector(".lib-gallery .lib-progress");
    check(/^Exporting 1 of 4 · /.test((await page.locator(".lib-gallery .lib-progress-text").textContent()) ?? ""), "the progress shows again when the Library reopens");
    check((await folderCount(page)) === 0, "nothing is written while held");
    await page.evaluate(() => window.__lumenTest.releaseStills());
    await note(page).waitFor({ timeout: 90000 });
    const msg = await note(page).textContent();
    const looks = await readLooks(page);
    const l3 = looks.find((l) => l.id === ids[3]);
    check(msg === "Saved 3 stills to stills", `the batch skips the deleted look (${msg})`);
    check(l3?.verdict === "keep" && !!l3?.exported, "a look marked kept during the batch ends kept and exported");
    check(!looks.some((l) => l.id === ids[2]) && (await folderCount(page)) === 3, "the deleted look's file isn't written");
    check((await page.locator(".lib-progress").count()) === 0, "the progress goes after the release");
    check(errs.length === 0, `no console errors (stills busy)${errs.length ? ": " + errs.join(" | ") : ""}`);
    await ctx.close();
  }
}

if (want("viewer")) {
  // The full-screen viewer (docs/review-stills.md): review with keys, a strip, fading controls.
  const NO_FS = () => { Element.prototype.requestFullscreen = () => Promise.reject(new Error("no")); };
  const fiveLooks = async (page) => {
    await threeLooks(page);
    await saveTile(page, 2);
    await saveTile(page, 3);
  };
  const cardsOf = (page) => page.locator(".lib-drawer .look");
  const markCard = async (page, i, key) => {
    await cardsOf(page).nth(i).locator(".look-open").focus();
    await page.keyboard.press(key);
    await page.waitForTimeout(250);
  };
  const d = await desktop({ init: NO_FS, url: URL + "#test" });
  const { page } = d;
  await fiveLooks(page);
  await page.keyboard.press("l");
  await page.waitForSelector(".lib-drawer .look");
  const ids = await cardsOf(page).evaluateAll((els) => els.map((e) => e.dataset.id));
  await markCard(page, 0, "k");
  await markCard(page, 1, "x");
  const toReview = page.locator(".lib-drawer .lib-filter").getByRole("button", { name: /To review/ });
  await toReview.click();
  check((await cardsOf(page).count()) === 3, "To review shows 3 of 5");
  const viewer = page.locator(".viewer");
  const pos = () => page.locator(".viewer-pos").textContent();
  const byId = async (id) => (await readLooks(page)).find((l) => l.id === id);
  const reviewIds = ids.slice(2);

  await cardsOf(page).first().locator(".look-open").focus();
  await page.locator(".lib-drawer").getByRole("button", { name: "Review", exact: true }).click();
  await viewer.waitFor();
  await page.waitForTimeout(600);
  const box = await viewer.boundingBox();
  check(box.x === 0 && box.y === 0 && box.width === 1440 && box.height === 900, `the viewer covers the window although full screen is refused (${JSON.stringify(box)})`);
  check((await pos()) === "1 / 3 · To review", `the top reads the position and the filter (${await pos()})`);
  check((await page.locator(".viewer-strip-item").count()) === 3, "the strip has 3 items");
  check((await viewer.getAttribute("data-effect")) !== null, "the root carries data-effect");

  // A still look: nothing else draws while the viewer is open.
  await page.waitForTimeout(1200);
  const d1 = await page.evaluate(() => window.__lumenTest.draws());
  await page.waitForTimeout(1000);
  const d2 = await page.evaluate(() => window.__lumenTest.draws());
  check(d1 === d2, `no draws while the viewer shows a still look (${d1} -> ${d2})`);
  check((await page.locator(".viewer canvas").count()) === 1, "the look is drawn live in a canvas");

  await page.keyboard.press("ArrowRight");
  check((await pos()) === "2 / 3 · To review", "ArrowRight steps on");
  await page.keyboard.press("k");
  await page.waitForTimeout(100);
  check((await page.locator(".viewer-flash").textContent().catch(() => "")) === "✓", "K flashes a tick");
  await page.waitForTimeout(250);
  check((await byId(reviewIds[1]))?.verdict === "keep", "K keeps the look");
  check((await pos()).startsWith("3 / 3"), `and moves to the next still to review (${await pos()})`);
  await page.waitForTimeout(500);
  check((await page.locator(".viewer-flash").count()) === 0, "the flash goes after 400 ms");
  await page.keyboard.press("x");
  await page.waitForTimeout(250);
  check((await byId(reviewIds[2]))?.verdict === "reject", "X rejects the look");
  check((await pos()).startsWith("1 / 3"), `the next still to review wraps to the first (${await pos()})`);
  await page.keyboard.press("k");
  await page.waitForTimeout(300);
  check((await page.locator(".viewer-done").textContent().catch(() => "")) === "All reviewed" && (await pos()).startsWith("1 / 3"), "once all are decided, All reviewed shows and the position stays");
  check((await page.locator(".viewer-strip-item").count()) === 3, "the list hasn't shrunk");
  await page.keyboard.press("ArrowLeft");
  check((await pos()).startsWith("1 / 3"), "ArrowLeft stops at the first");
  await page.keyboard.press("End");
  check((await pos()).startsWith("3 / 3"), "End goes to the last");
  await page.keyboard.press("ArrowLeft");
  check((await pos()).startsWith("2 / 3"), "ArrowLeft goes back over decided looks");
  await page.keyboard.press("Home");
  check((await pos()).startsWith("1 / 3"), "Home goes to the first");
  await page.keyboard.press("u");
  await page.waitForTimeout(250);
  check(!("verdict" in ((await byId(reviewIds[0])) ?? {})), "U clears the verdict");

  // Controls fade after 2 s and come back with the mouse.
  await page.mouse.move(700, 400);
  await page.mouse.move(720, 420);
  await page.waitForTimeout(2300);
  const faded = await page.evaluate(() => [getComputedStyle(document.querySelector(".viewer-controls")).opacity, getComputedStyle(document.querySelector(".viewer")).cursor]);
  check(faded[0] === "0" && faded[1] === "none", `controls and cursor hide after 2 s (${faded})`);
  await page.mouse.move(400, 300);
  await page.waitForTimeout(500);
  check((await page.evaluate(() => getComputedStyle(document.querySelector(".viewer-controls")).opacity)) === "1", "a mouse move brings them back");

  // The focus stays in the viewer: Tab can't reach the Library behind it, and Delete deletes nothing there.
  const nLooks = (await readLooks(page)).length;
  // Where each Tab lands: in the viewer, or (past its last button) out of the page, never behind it.
  const stops = [];
  for (let i = 0; i < 16; i++) {
    await page.keyboard.press("Tab");
    stops.push(await page.evaluate(() => (document.activeElement?.closest(".viewer") ? "viewer" : document.activeElement === document.body || !document.activeElement ? "page" : "behind")));
  }
  await page.evaluate(() => document.querySelector(".lib-drawer .look-open")?.focus());
  const reached = await page.evaluate(() => !!document.activeElement?.closest(".lib-drawer"));
  if (!(await page.evaluate(() => !!document.activeElement?.closest(".viewer")))) await viewer.focus();
  await page.keyboard.press("Delete");
  await page.waitForTimeout(300);
  const inertNow = await page.locator(".lib-drawer").evaluate((e) => e.closest("[inert]") !== null);
  check(stops.includes("viewer") && !stops.includes("behind") && !reached && inertNow && (await viewer.getAttribute("aria-modal")) === "true", `the Library behind the viewer is inert: Tab never reaches it, nor does focus() (Tab stops ${[...new Set(stops)]}, a card took the focus ${reached}, inert ${inertNow})`);
  check((await readLooks(page)).length === nLooks, "Delete with the viewer open deletes nothing");

  // Esc closes only the viewer; the drawer is still open and the grid shows what's left.
  await page.keyboard.press("Escape");
  await page.waitForTimeout(300);
  check((await viewer.count()) === 0 && (await page.locator(".lib-drawer").count()) === 1, "Esc closes the viewer and leaves the drawer open");
  check(await page.locator(".lib-drawer").evaluate((e) => e.closest("[inert]") === null), "the drawer isn't inert once the viewer has closed");
  check((await cardsOf(page).count()) === 1, `the grid now shows what's still to review (${await cardsOf(page).count()})`);

  // ⬇ opens the Export popover aimed at the look; its PNG marks the look exported.
  await page.locator(".lib-drawer").getByRole("button", { name: "Review", exact: true }).click();
  await viewer.waitFor();
  await page.waitForTimeout(500);
  await page.locator(".viewer-export").click();
  await page.waitForTimeout(300);
  check((await viewer.count()) === 0, "⬇ closes the viewer");
  const [dl] = await Promise.all([page.waitForEvent("download", { timeout: 60000 }), page.getByRole("button", { name: "Render PNG" }).click()]);
  await dl.path();
  await page.waitForTimeout(500);
  check(!!(await byId(reviewIds[0]))?.exported, "its Render PNG marks the look exported");
  noErrors(d, "viewer");
  await d.ctx.close();

  // Review is off, with a reason, when the grid shows nothing.
  const e = await desktop();
  await e.page.keyboard.press("l");
  await e.page.waitForSelector(".lib-drawer .lib-filter");
  const btn = e.page.locator(".lib-drawer").getByRole("button", { name: "Review", exact: true });
  check((await btn.isDisabled()) && ((await btn.getAttribute("title")) ?? "") !== "", "Review is disabled with a reason when nothing is shown");
  await e.ctx.close();

  // Open loads the look in its forge and closes the viewer and the Library.
  const o = await desktop({ url: URL + "#test" });
  await fiveLooks(o.page);
  const before = (await session(o.page)).effectId;
  await o.page.keyboard.press("l");
  await o.page.waitForSelector(".lib-drawer .look");
  await cardsOf(o.page).first().locator(".look-open").focus();
  await o.page.locator(".lib-drawer").getByRole("button", { name: "Review", exact: true }).click();
  await o.page.locator(".viewer").waitFor();
  await o.page.keyboard.press("End");
  const eff = await o.page.locator(".viewer").getAttribute("data-effect");
  await o.page.locator(".viewer-open").click();
  await o.page.waitForTimeout(800);
  check(eff !== before && (await session(o.page)).effectId === eff, `Open loads the look's forge (${before} -> ${eff})`);
  check((await o.page.locator(".viewer").count()) === 0 && (await o.page.locator(".lib-drawer").count()) === 0, "Open closes the viewer and the Library");
  noErrors(o, "viewer open");
  await o.ctx.close();

  // A stirred Fluid Lab look is shown as its thumbnail.
  const s = await desktop({ url: URL + "#test" });
  await s.page.keyboard.press("6");
  await s.page.waitForTimeout(900);
  await s.page.locator(".mutant").first().hover();
  await s.page.keyboard.press("s");
  await s.page.waitForTimeout(600);
  await s.page.keyboard.press("l");
  await s.page.waitForSelector(".lib-drawer .look");
  await s.page.locator(".lib-drawer").getByRole("button", { name: "Review", exact: true }).click();
  await s.page.locator(".viewer").waitFor();
  const stirNote = await s.page.locator(".viewer-note").textContent().catch(() => "");
  check(stirNote.includes("Open it to see it full size") && (await s.page.locator(".viewer img.viewer-pic-img").count()) === 1 && (await s.page.locator(".viewer canvas").count()) === 0, `a stirred look shows its thumbnail and says to open it (${stirNote})`);
  noErrors(s, "viewer stir");
  await s.ctx.close();

  // One picture: from the main image's menu and from a ring tile's menu.
  const v = await desktop({ init: NO_FS, url: URL + "#test" });
  const vp = v.page;
  const vv = vp.locator(".viewer");
  const count = async () => (await readLooks(vp)).length;
  await vp.locator(".center").click({ button: "right" });
  const first = await vp.locator(".picture-menu button").first().textContent();
  check(first === "View full screen", `the picture menu's first item is View full screen (${first})`);
  await vp.locator(".picture-menu").getByRole("menuitem", { name: "View full screen" }).click();
  await vv.waitFor();
  await vp.waitForTimeout(400);
  check((await vp.locator(".viewer-strip-item").count()) === 0 && (await vp.locator(".viewer-keep, .viewer-reject").count()) === 0, "single picture: no strip, no verdict buttons");
  check((await vp.locator(".viewer canvas").count()) === 1, "the main image is drawn live");
  check((await vp.locator(".viewer-nav").count()) === 0, "no stepping");
  await vp.keyboard.press("ArrowRight");
  check((await vv.count()) === 1, "an arrow key does nothing");
  const n0 = await count();
  await vp.locator(".viewer-save").click();
  await vp.waitForTimeout(500);
  check((await count()) === n0 + 1, "☆ saves it to the Library");
  await vp.keyboard.press("s");
  await vp.waitForTimeout(500);
  check((await count()) === n0 + 2, "S saves it too");
  await vp.locator(".viewer-export").click();
  await vp.waitForTimeout(300);
  check((await vv.count()) === 0 && (await vp.getByRole("button", { name: "Render PNG" }).count()) === 1, "⬇ closes the viewer and opens the Export popover");
  check((await vp.locator(".export .popover .export-target").count()) === 0, "aimed at the main image itself: no \"Exporting this look\" block");
  await vp.keyboard.press("Escape");

  // Keys the viewer doesn't handle reach the app.
  await vp.locator(".center").click({ button: "right" });
  await vp.locator(".picture-menu").getByRole("menuitem", { name: "View full screen" }).click();
  await vv.waitFor();
  const through = await vp.evaluate(() => new Promise((res) => {
    let got = false;
    window.addEventListener("keydown", (e) => { if (e.key === "q") got = true; });
    document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "q", bubbles: true, cancelable: true }));
    setTimeout(() => res(got), 50);
  }));
  check(through === true, "a key the viewer doesn't handle still reaches the page");
  await vp.keyboard.press("Escape");
  await vp.waitForTimeout(200);

  // The app's shortcuts stay quiet behind the viewer.
  await vp.waitForTimeout(600);
  const sBefore = await session(vp);
  await vp.locator(".center").click({ button: "right" });
  await vp.locator(".picture-menu").getByRole("menuitem", { name: "View full screen" }).click();
  await vv.waitFor();
  for (const k of ["r", "2", " ", "p"]) await vp.keyboard.press(k);
  await vp.keyboard.press("Escape");
  await vp.waitForTimeout(800);
  const sAfter = await session(vp);
  check(sAfter.effectId === sBefore.effectId && JSON.stringify(sAfter.genomes) === JSON.stringify(sBefore.genomes), "r, 2 and Space do nothing to the app behind the viewer");

  // A ring tile's menu.
  const ring = await vp.evaluate(() => window.__lumenTest.ring());
  await vp.locator(".mutant").nth(2).click({ button: "right" });
  const items = await vp.locator(".tile-menu button").allTextContents();
  check(items.join("|") === "View full screen|Save to Library|Export PNG…", `the tile menu items (${items})`);
  const n1 = await count();
  await vp.locator(".tile-menu").getByRole("menuitem", { name: "Save to Library" }).click();
  await vp.waitForTimeout(500);
  check((await count()) === n1 + 1 && (await vp.locator(".tile-menu").count()) === 0, "Save to Library from the tile menu adds a look and closes it");
  await vp.locator(".mutant").nth(2).click({ button: "right" });
  await vp.keyboard.press("Escape");
  check((await vp.locator(".tile-menu").count()) === 0, "Esc closes the tile menu");
  await vp.locator(".mutant").nth(2).click({ button: "right" });
  await vp.mouse.click(5, 5);
  check((await vp.locator(".tile-menu").count()) === 0, "a press elsewhere closes the tile menu");
  await vp.locator(".mutant").nth(2).click({ button: "right" });
  await vp.locator(".tile-menu").getByRole("menuitem", { name: "View full screen" }).click();
  await vv.waitFor();
  const shown = JSON.stringify(await vp.evaluate(() => window.__lumenTest.viewerGenome()));
  const mainNow = await vp.evaluate(() => JSON.stringify(JSON.parse(localStorage.getItem("lumen.session")).genomes[JSON.parse(localStorage.getItem("lumen.session")).effectId]));
  check(shown === JSON.stringify(ring[2]) && shown !== mainNow && (await vp.locator(".viewer-strip-item").count()) === 0, "View full screen opens that tile's genome (not the main look) with no strip");
  check((await vv.getAttribute("data-genome")) === null, "the viewer doesn't write its genome into the page");
  // Its ⬇ exports the tile as a mutation, as the tile's own ⬇ does.
  await vp.locator(".viewer-export").click();
  await vp.waitForTimeout(300);
  check((await vp.locator(".export .popover .export-target .hint").textContent().catch(() => "")) === "Exporting this look. The main image stays as it is.", "a tile's ⬇ in the viewer aims the Export popover at the tile");
  await vp.keyboard.press("Escape");
  check((await vp.evaluate(() => window.__lumenTest.viewerGenome())) === null, "the hook's viewer genome is null once it's closed");
  await vp.locator(".mutant").nth(2).click({ button: "right" });
  await vp.locator(".tile-menu").getByRole("menuitem", { name: "Export PNG…" }).click();
  await vp.waitForTimeout(300);
  check((await vp.getByRole("button", { name: "Render PNG" }).count()) === 1, "Export PNG… opens the Export popover");
  noErrors(v, "viewer single");
  await v.ctx.close();

  // A stirred main image is drawn live in single-picture mode.
  const f = await desktop({ url: URL + "#test" });
  await f.page.keyboard.press("6");
  await f.page.waitForTimeout(900);
  await f.page.locator(".center").click({ button: "right" });
  await f.page.locator(".picture-menu").getByRole("menuitem", { name: "View full screen" }).click();
  await f.page.locator(".viewer").waitFor();
  check((await f.page.locator(".viewer canvas").count()) === 1 && (await f.page.locator(".viewer-note").count()) === 0, "a stirred main image is drawn live, with no note");
  noErrors(f, "viewer stirred single");
  await f.ctx.close();

  // A Format that isn't square: the picture keeps its shape. The canvas stays within one tile (1024 px),
  // so it matches an export of the same look at its size rather than a square draw stretched.
  const a = await desktop({ init: NO_FS, url: URL + "#test" });
  await a.page.locator("select.aspect").selectOption({ label: "16:9" });
  await a.page.waitForTimeout(800);
  await a.page.locator(".center").click({ button: "right" });
  await a.page.locator(".picture-menu").getByRole("menuitem", { name: "View full screen" }).click();
  await a.page.locator(".viewer canvas").waitFor();
  await a.page.waitForTimeout(1500);
  const pic = await a.page.evaluate(async () => {
    const c = document.querySelector(".viewer canvas");
    const url = await window.__lumenTest.renderLook(window.__lumenTest.viewerGenome(), c.width, c.height, 0, "image/png");
    const img = new Image();
    img.src = url;
    await img.decode();
    const o = document.createElement("canvas");
    o.width = c.width;
    o.height = c.height;
    const x = o.getContext("2d");
    x.drawImage(img, 0, 0);
    const want = x.getImageData(0, 0, c.width, c.height).data;
    const got = c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
    let sum = 0;
    for (let i = 0; i < want.length; i += 4) sum += Math.abs(want[i] - got[i]) + Math.abs(want[i + 1] - got[i + 1]) + Math.abs(want[i + 2] - got[i + 2]);
    const box = c.getBoundingClientRect();
    return { w: c.width, h: c.height, cssRatio: box.width / box.height, mean: sum / (want.length / 4) / 3 };
  });
  check(pic.w <= 1024 && pic.h <= 1024 && Math.abs(pic.w / pic.h - 16 / 9) < 0.01 && Math.abs(pic.cssRatio - 16 / 9) < 0.01, `at 16:9 the viewer's canvas is ${pic.w}×${pic.h}, within one tile and 16:9 on screen (${pic.cssRatio.toFixed(3)})`);
  check(pic.mean < 2, `and it matches an export of the look at that size, not a stretched square (mean difference ${pic.mean.toFixed(2)})`);
  noErrors(a, "viewer 16:9");
  await a.ctx.close();

  // A computer whose screen takes touch, used with a mouse: mouse behavior until a finger touches the
  // viewer, and back again when the mouse moves. ⬇ stays Export (only the phone layout says Share).
  // Touch points with a mouse as the main (fine) pointer; Playwright's hasTouch would make the pointer
  // coarse, a tablet, so the touch points are set in the page and the tap is sent over CDP.
  const tctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await tctx.addInitScript(NO_FS);
  await tctx.addInitScript(() => Object.defineProperty(Navigator.prototype, "maxTouchPoints", { get: () => 10 }));
  const tp = await tctx.newPage();
  const tcdp = await tctx.newCDPSession(tp);
  const tap = async (x, y) => {
    await tcdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y, id: 1 }] });
    await tcdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  };
  const terrs = [];
  tp.on("pageerror", (e) => terrs.push(e.message));
  await tp.goto(URL + "#test");
  await tp.waitForSelector(".mutant canvas");
  await tp.waitForTimeout(800);
  const kind = await tp.evaluate(() => [navigator.maxTouchPoints, matchMedia("(pointer: coarse)").matches, document.querySelector(".device")?.textContent, document.querySelector(".device")?.title]);
  check(kind[0] > 0 && !kind[1] && kind[2] === "Browser" && /touch input/.test(kind[3]), `the touch-screen computer runs as a browser with touch input and a fine pointer (${kind})`);
  await saveTile(tp, 1);
  await saveTile(tp, 2);
  await tp.keyboard.press("l");
  await tp.waitForSelector(".lib-drawer .look");
  await tp.locator(".lib-drawer").getByRole("button", { name: "Review", exact: true }).click();
  const tv = tp.locator(".viewer");
  await tv.waitFor();
  await tp.mouse.move(700, 400);
  await tp.mouse.move(720, 420);
  const exp = tp.locator(".viewer-export");
  check((await tv.getAttribute("data-touch")) === null && (await tp.locator(".viewer-nav").count()) === 2 && (await exp.textContent()) === "⬇" && (await exp.getAttribute("aria-label")) === "Export this one", "opened with the mouse: ‹ › show and ⬇ is Export");
  await tp.waitForTimeout(2300);
  check((await tv.getAttribute("data-idle")) === "true", "the controls fade after 2 s without the mouse moving");
  await tap(720, 450);
  await tp.waitForTimeout(300);
  check((await tv.getAttribute("data-touch")) === "true" && (await tp.locator(".viewer-nav").count()) === 0 && (await tv.getAttribute("data-idle")) === null, "a tap brings the controls back and switches to touch: no ‹ ›");
  await tp.waitForTimeout(2600);
  check((await tv.getAttribute("data-idle")) === null, "with touch they don't fade on a timer");
  await tp.mouse.move(600, 300);
  await tp.mouse.move(610, 310);
  await tp.waitForTimeout(200);
  check((await tv.getAttribute("data-touch")) === null && (await tp.locator(".viewer-nav").count()) === 2 && (await exp.textContent()) === "⬇", "a mouse move switches back: ‹ › again, ⬇ still Export");
  check(terrs.length === 0, `no page errors (viewer on a touch-screen computer)${terrs.length ? ": " + terrs.join(" | ") : ""}`);
  await tctx.close();
}

await browser.close();
server?.close();
if (failures.length) {
  console.log(`\n${failures.length} failed`);
  process.exit(1);
}
console.log("\nall passed");
