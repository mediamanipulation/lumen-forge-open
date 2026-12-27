// Pictures in Texture Forge (docs/pictures.md), end to end against the browser build.
//
//   npm run build:web && npm run test:picture
//
// Optional env: BASE_WEB=<path to an older dist-web/index.html> also renders the existing looks
// (every effect's default, and Texture Forge without a picture in each style, flat and zoomed)
// in that build and checks they're pixel-identical here. CHROME_PATH and CHROME_ARGS as for
// the smoke test. Screenshots go to shots/.
import { chromium } from "playwright";
import { mkdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const URL = pathToFileURL(resolve("dist-web/index.html")).href;
const BASE = process.env.BASE_WEB ? pathToFileURL(resolve(process.env.BASE_WEB)).href : null;
const SHOTS = resolve("shots");
mkdirSync(SHOTS, { recursive: true });

const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || undefined,
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", ...(process.env.CHROME_ARGS || "").split(" ").filter(Boolean)],
});

/** ONLY=modes,exports,… runs just those sections. */
const run = (name) => !process.env.ONLY || process.env.ONLY.split(",").includes(name);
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

/** The main view's pixels, as RGBA bytes. */
const centerPixels = (page) =>
  page.evaluate(() => {
    const c = document.querySelector(".center canvas");
    const t = document.createElement("canvas");
    t.width = c.width;
    t.height = c.height;
    const x = t.getContext("2d", { willReadFrequently: true });
    x.drawImage(c, 0, 0);
    return { w: c.width, h: c.height, data: Array.from(x.getImageData(0, 0, c.width, c.height).data) };
  });
const hash = (px) => {
  let h = 0;
  for (const v of px.data) h = (h * 31 + v) >>> 0;
  return `${px.w}x${px.h}:${h}`;
};
/** Mean absolute difference of two same-size pictures, in levels of 255. */
const meanDiff = (a, b) => {
  if (a.w !== b.w || a.h !== b.h) return Infinity;
  let s = 0, n = 0;
  for (let i = 0; i < a.data.length; i += 4) {
    s += Math.abs(a.data[i] - b.data[i]) + Math.abs(a.data[i + 1] - b.data[i + 1]) + Math.abs(a.data[i + 2] - b.data[i + 2]);
    n += 3;
  }
  return s / n;
};
/** Luminance spread: near zero means a blank or failed render. */
const spread = (px) => {
  let sum = 0, sq = 0, n = 0;
  for (let i = 0; i < px.data.length; i += 4 * 37) {
    const l = 0.2126 * px.data[i] + 0.7152 * px.data[i + 1] + 0.0722 * px.data[i + 2];
    sum += l; sq += l * l; n++;
  }
  const m = sum / n;
  return Math.sqrt(sq / n - m * m);
};
/** Waits until the main view stops changing. */
async function settle(page) {
  await page.waitForTimeout(800);
  let last = hash(await centerPixels(page));
  for (let i = 0; i < 30; i++) {
    await page.waitForTimeout(300);
    const now = hash(await centerPixels(page));
    if (now === last) return;
    last = now;
  }
}
const session = (page) => page.evaluate(() => JSON.parse(localStorage.getItem("lumen.session")));
/** The saved session once ok(session) holds, or the last one read after ms. The session is
 *  written 400 ms after a change, later when the page is busy. */
async function until(page, ok, ms = 4000) {
  const end = Date.now() + ms;
  let s = await session(page);
  while (!ok(s) && Date.now() < end) {
    await page.waitForTimeout(150);
    s = await session(page);
  }
  return s;
}
/** Merges patch into the saved session (genomes one by one), reloads, and waits for the picture. */
async function setSession(page, patch) {
  await page.evaluate((patch) => {
    const s = JSON.parse(localStorage.getItem("lumen.session") || "{}");
    const genomes = { ...s.genomes, ...patch.genomes };
    localStorage.setItem("lumen.session", JSON.stringify({ ...s, ...patch, genomes }));
  }, patch);
  await page.reload();
  await settle(page);
}
async function openPage(url, viewport = { width: 1440, height: 900 }) {
  const context = await browser.newContext({ viewport, acceptDownloads: true });
  const page = await context.newPage();
  const errs = watch(page);
  await page.goto(url);
  await page.waitForTimeout(1500);
  return { page, errs, context };
}

// ---------- existing looks are unchanged ----------
if (BASE && run("base")) {
  const here = await openPage(URL);
  const defaults = (await session(here.page)).genomes;
  const looks = Object.values(defaults).map((g) => ({ name: `${g.effect} default`, g }));
  const tex = defaults.textures;
  ["Clouds", "Ridged", "Billow", "Marble", "Cells", "Wood"].forEach((style, i) =>
    looks.push({ name: `Texture Forge ${style}`, g: { ...tex, params: { ...tex.params, style: i } } }),
  );
  looks.push({ name: "Texture Forge with Relief 0", g: { ...tex, params: { ...tex.params, bump: 0 } } });
  // A deep view, made by the wheel here and carried to the old build as its view string.
  await setSession(here.page, { effectId: "textures", genomes: { textures: tex } });
  const box = await here.page.locator(".center").boundingBox();
  await here.page.mouse.move(box.x + box.width * 0.4, box.y + box.height * 0.6);
  for (let i = 0; i < 20; i++) await here.page.mouse.wheel(0, -300);
  await here.page.waitForTimeout(800);
  looks.push({ name: "Texture Forge zoomed in", g: (await session(here.page)).genomes.textures });

  const base = await openPage(BASE);
  // Forges the older build doesn't have (Layer Forge, docs/layers.md) have nothing to compare.
  const known = Object.keys((await session(base.page)).genomes);
  for (const { name, g } of looks.filter((l) => known.includes(l.g.effect))) {
    const patch = { effectId: g.effect, genomes: { [g.effect]: g } };
    await setSession(here.page, patch);
    await setSession(base.page, patch);
    const a = await centerPixels(here.page), b = await centerPixels(base.page);
    check(hash(a) === hash(b), `${name} renders as before${hash(a) === hash(b) ? "" : ` (mean difference ${meanDiff(a, b).toFixed(3)})`}`);
  }
  check(here.errs.length === 0, `no console errors${here.errs.length ? ": " + here.errs.join(" | ") : ""}`);
  await here.context.close();
  await base.context.close();
} else {
  console.log("skip  existing looks: set BASE_WEB to an older dist-web/index.html to compare");
}

// ---------- Texture Forge's picture modes ----------
// G is Gradient Lab's default look; T(params) is Texture Forge holding G as its picture.
const fresh = await openPage(URL);
const defaults = (await session(fresh.page)).genomes;
await fresh.context.close();
const G = defaults.gradient;
const T = (params = {}) => ({ ...defaults.textures, params: { ...defaults.textures.params, picture: JSON.stringify(G), picMode: 0, ...params } });
if (run("modes")) {
  const { page, errs, context } = await openPage(URL);
  await setSession(page, { effectId: "gradient", genomes: { gradient: G } });
  const source = await centerPixels(page);
  await setSession(page, { effectId: "textures", genomes: { textures: T({ distort: 0, bump: 0 }) } });
  const d = meanDiff(await centerPixels(page), source);
  check(d <= 3, `Warp with Distortion 0 and Relief 0 shows the source (mean difference ${d.toFixed(2)})`);

  const modes = [];
  for (const [i, name] of ["warp", "relief", "blend"].entries()) {
    await setSession(page, { effectId: "textures", genomes: { textures: T({ picMode: i }) } });
    modes.push(await centerPixels(page));
    await page.screenshot({ path: `${SHOTS}/picture-${name}.png` });
  }
  check(new Set(modes.map(hash)).size === 3 && modes.every((px) => spread(px) > 8), `Warp, Relief and Blend each render and differ (spreads ${modes.map((px) => spread(px).toFixed(1)).join(", ")})`);

  const before = hash(await centerPixels(page));
  await page.reload();
  await settle(page);
  check(hash(await centerPixels(page)) === before, "a reload restores the picture");
  check(errs.length === 0, `no console errors in the picture modes${errs.length ? ": " + errs.join(" | ") : ""}`);
  await context.close();
}

// ---------- exports ----------
/** Exports through the Export menu at edge ("2K"); tile is a ring index to export instead. */
async function exportPng(page, edge, name, tile = null) {
  if (tile !== null) {
    await page.locator(".mutant").nth(tile).hover();
    await page.getByRole("button", { name: `Export mutation ${tile + 1}` }).click();
  } else if (!(await page.locator(".export .popover").isVisible())) {
    await page.getByRole("button", { name: "Export", exact: true }).click();
  }
  await page.locator(".export .popover").getByRole("button", { name: edge, exact: true }).click();
  const download = page.waitForEvent("download", { timeout: 120000 });
  await page.getByRole("button", { name: "Render PNG" }).click();
  const file = `${SHOTS}/${name}`;
  await (await download).saveAs(file);
  return file;
}
/** A PNG's size, the spread of each 1024-px tile of it, and the PNG scaled to w × h. */
const pngStats = (page, file, w, h) =>
  page.evaluate(
    async ({ b64, w, h }) => {
      const img = new Image();
      img.src = `data:image/png;base64,${b64}`;
      await img.decode();
      const full = document.createElement("canvas");
      full.width = img.width;
      full.height = img.height;
      const fx = full.getContext("2d", { willReadFrequently: true });
      fx.drawImage(img, 0, 0);
      const spreads = [];
      for (let y = 0; y < img.height; y += 1024)
        for (let x = 0; x < img.width; x += 1024) {
          const d = fx.getImageData(x, y, Math.min(1024, img.width - x), Math.min(1024, img.height - y)).data;
          let sum = 0, sq = 0, n = 0;
          for (let i = 0; i < d.length; i += 4 * 37) {
            const l = 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
            sum += l; sq += l * l; n++;
          }
          spreads.push(Math.sqrt(sq / n - (sum / n) ** 2));
        }
      const small = document.createElement("canvas");
      small.width = w;
      small.height = h;
      const sx = small.getContext("2d", { willReadFrequently: true });
      sx.imageSmoothingQuality = "high";
      sx.drawImage(img, 0, 0, w, h);
      return { w: img.width, h: img.height, spreads, small: { w, h, data: Array.from(sx.getImageData(0, 0, w, h).data) } };
    },
    { b64: readFileSync(file).toString("base64"), w, h },
  );
const tilePixels = (page, i) =>
  page.evaluate((i) => {
    const c = document.querySelectorAll(".mutant canvas")[i];
    const t = document.createElement("canvas");
    t.width = c.width;
    t.height = c.height;
    const x = t.getContext("2d", { willReadFrequently: true });
    x.drawImage(c, 0, 0);
    return { w: c.width, h: c.height, data: Array.from(x.getImageData(0, 0, c.width, c.height).data) };
  }, i);
if (run("exports")) {
  const { page, errs, context } = await openPage(URL + "#test");
  // Relief is lit at the pixel, so a 2K render and a small view differ in shading by design:
  // compare framing without it (and lock it, so the ring keeps it off too).
  const locks = { ...(await session(page)).locks, textures: ["bump"] };
  await setSession(page, { effectId: "textures", aspect: 0, locks, genomes: { textures: T({ bump: 0 }) } });
  const center = await centerPixels(page);
  const a = await pngStats(page, await exportPng(page, "2K", "picture-export-2k.png"), center.w, center.h);
  check(a.w === 2048 && a.h === 2048 && a.spreads.length === 4 && a.spreads.every((s) => s > 8), `a 2K export of a picture is 2048×2048 with no blank tiles (${a.w}×${a.h}, spreads ${a.spreads.map((s) => s.toFixed(0)).join(" ")})`);
  const d = meanDiff(a.small, center);
  check(d <= 6, `the export is framed like the main view (mean difference ${d.toFixed(2)})`);
  const held = await page.evaluate(() => window.__lumenTest.pictures());
  check(held.every(([w, h]) => Math.max(w, h) <= 1024), `an export frees its full-size pictures (holding ${JSON.stringify(held)})`);

  // (Review 4) A ring tile at 16:9.
  await setSession(page, { aspect: 1 });
  const tile = await tilePixels(page, 3);
  const b = await pngStats(page, await exportPng(page, "2K", "picture-export-tile.png", 3), tile.w, tile.h);
  const dt = meanDiff(b.small, tile);
  check(b.w === 2048 && b.h === 1152 && dt <= 6, `a ring tile exports at 16:9, framed like the tile (${b.w}×${b.h}, mean difference ${dt.toFixed(2)})`);
  check(errs.length === 0, `no console errors in exports${errs.length ? ": " + errs.join(" | ") : ""}`);
  await setSession(page, { aspect: 0 });
  await context.close();
}

// ---------- sending from the right-click menu ----------
const layersOf = (g) => {
  let n = 0;
  for (; g.params.picture; n++) g = JSON.parse(g.params.picture);
  return n;
};
/** Right-clicks the main view and returns the menu's items, or null if no menu opened. */
async function openMenu(page) {
  const b = await page.locator(".center").boundingBox();
  await page.mouse.click(b.x + b.width * 0.5, b.y + b.height * 0.5, { button: "right" });
  const menu = page.locator(".picture-menu");
  if (!(await menu.isVisible())) return null;
  return menu.getByRole("menuitem");
}
const send = async (page, mode) => {
  const items = await openMenu(page);
  await items.filter({ hasText: mode }).click();
  await settle(page);
  await page.waitForTimeout(500);
};
if (run("sending")) {
  const { page, errs, context } = await openPage(URL + "#test");
  await setSession(page, { effectId: "fluid", aspect: 0, genomes: { fluid: defaults.fluid } });
  const b = await page.locator(".center").boundingBox();
  const drag = async (button) => {
    await page.mouse.move(b.x + b.width * 0.3, b.y + b.height * 0.4);
    await page.mouse.down({ button });
    for (let i = 1; i <= 20; i++) {
      await page.mouse.move(b.x + b.width * (0.3 + 0.02 * i), b.y + b.height * (0.4 + 0.01 * i));
      await page.waitForTimeout(16);
    }
    await page.mouse.up({ button });
    await page.waitForTimeout(1500);
  };
  await drag("right");
  await page.keyboard.press("Escape");
  check((await session(page)).genomes.fluid.params.stir === "", "a right-drag doesn't stir Fluid Lab");

  await drag("left");
  const fluidBefore = JSON.stringify((await until(page, (s) => s.genomes.fluid.params.stir !== "")).genomes.fluid);
  const items = await openMenu(page);
  check(items && (await items.allTextContents()).join(",") === "View full screen,Add to Layer Forge,Animate,Add to Studio Forge,Warp,Relief,Blend", "a right-click opens the menu with View full screen, Add to Layer Forge, Animate, Add to Studio Forge, Warp, Relief and Blend");
  await send(page, "Warp");
  let s = await until(page, (s) => s.effectId === "textures" && !!s.genomes.textures.params.picture);
  check(
    s.effectId === "textures" && s.genomes.textures.params.picture === fluidBefore && s.genomes.textures.params.picMode === 0,
    "Warp opens Texture Forge with the stirred Fluid Lab as its picture",
  );
  check(JSON.stringify(s.genomes.fluid) === fluidBefore && spread(await centerPixels(page)) > 8, "Fluid Lab is left alone and the picture renders");

  await page.keyboard.press("Control+z");
  check((await until(page, (s) => s.genomes.textures.params.picture === "")).genomes.textures.params.picture === "", "one Ctrl+Z takes the picture out");
  await page.keyboard.press("Control+y");
  check((await until(page, (s) => s.genomes.textures.params.picture === fluidBefore)).genomes.textures.params.picture === fluidBefore, "Ctrl+Y brings it back");
  await settle(page);

  // (Review 2) Fluid Lab changed afterwards: Texture Forge keeps the stir it was sent.
  const sent = await centerPixels(page);
  await page.keyboard.press("6");
  await settle(page);
  await page.getByRole("button", { name: "Clear stir" }).click();
  await settle(page);
  await page.keyboard.press("3");
  await settle(page);
  const back = meanDiff(await centerPixels(page), sent);
  check(back <= 1, `after Clear stir in Fluid Lab, Texture Forge still shows the stir it was sent (mean difference ${back.toFixed(2)})`);

  // (Review 3) A Format change redraws the picture at the new aspect.
  await page.locator("select.aspect").selectOption("1");
  await settle(page);
  const wide = await centerPixels(page);
  check(spread(wide) > 8 && Math.abs(wide.w / wide.h - 16 / 9) < 0.03, `at 16:9 the picture renders at 16:9 (${wide.w}×${wide.h})`);
  await page.screenshot({ path: `${SHOTS}/picture-fluid-16x9.png` });
  await page.locator("select.aspect").selectOption("0");
  await settle(page);

  // Layers: a picture of a picture, up to three.
  await send(page, "Warp");
  await send(page, "Relief");
  s = await until(page, (s) => layersOf(s.genomes.textures) === 3);
  check(layersOf(s.genomes.textures) === 3 && spread(await centerPixels(page)) > 8, `a picture of a picture of a picture renders (${layersOf(s.genomes.textures)} layers)`);
  const full = await openMenu(page);
  // Texture Forge's items; Add to Layer Forge has limits of its own (docs/layers.md).
  const modes = full ? await full.all() : [];
  const disabled = [];
  for (const i of modes) if (["Warp", "Relief", "Blend"].includes((await i.textContent()).trim())) disabled.push(await i.isDisabled());
  check(disabled.length === 3 && disabled.every(Boolean), "at three layers the menu's items are disabled");
  await page.keyboard.press("Escape");
  check(!(await page.locator(".picture-menu").isVisible()), "Escape closes the menu");
  check(errs.length === 0, `no console errors in sending${errs.length ? ": " + errs.join(" | ") : ""}`);
  await context.close();
}

// ---------- the Picture section ----------
if (run("section")) {
  const { page, errs, context } = await openPage(URL);
  await setSession(page, { effectId: "textures", aspect: 0, locks: { ...defaults.locks }, genomes: { textures: T() } });
  const section = page.locator(".inspector section.picture");
  check((await section.textContent())?.includes("From Gradient Lab"), "the Picture section names the source");
  const mainLabels = () => page.locator(".inspector section:not(.picture) .params label").allTextContents();
  check(!(await mainLabels()).includes("Contrast"), "Warp hides the gradient's dials");
  check((await section.locator(".param").filter({ hasText: "Mode" }).locator(".lock").count()) === 0, "Mode has no lock");

  // (Review 5) A mode change is one undo step.
  const warp = hash(await centerPixels(page));
  await section.getByRole("radio", { name: "Relief" }).click();
  await settle(page);
  check((await until(page, (s) => s.genomes.textures.params.picMode === 1)).genomes.textures.params.picMode === 1 && hash(await centerPixels(page)) !== warp, "the section's Relief switches the mode");
  await page.keyboard.press("Control+z");
  check((await until(page, (s) => s.genomes.textures.params.picMode === 0)).genomes.textures.params.picMode === 0, "one Ctrl+Z goes back to Warp");
  await section.getByRole("radio", { name: "Blend" }).click();
  await page.waitForTimeout(700);
  check((await mainLabels()).includes("Contrast"), "Blend shows the gradient's dials");

  // The ring and Randomize never change the picture or the mode.
  const kept = (g) => g.params.picture === JSON.stringify(G) && g.params.picMode === 2;
  const beforeR = JSON.stringify((await until(page, (s) => s.genomes.textures.params.picMode === 2)).genomes.textures);
  await page.keyboard.press("r");
  const afterR = (await until(page, (s) => JSON.stringify(s.genomes.textures) !== beforeR)).genomes.textures;
  await page.keyboard.press(" ");
  await page.waitForTimeout(1200);
  await page.locator(".mutant .adopt").nth(5).click();
  const picked = (await until(page, (s) => JSON.stringify(s.genomes.textures) !== JSON.stringify(afterR))).genomes.textures;
  check(JSON.stringify(afterR) !== beforeR && JSON.stringify(picked) !== JSON.stringify(afterR) && kept(afterR) && kept(picked), "Randomize, Mutate again and a picked tile keep the picture and the mode");

  await section.getByRole("button", { name: "Remove picture" }).click();
  await settle(page);
  const plain = (await until(page, (s) => s.genomes.textures.params.picture === "")).genomes.textures;
  const removed = hash(await centerPixels(page));
  await setSession(page, { genomes: { textures: plain } });
  // Texture Forge keeps its Picture section, offering Open image… (docs/layers.md).
  const left = (await section.count()) === 1 && (await section.getByRole("button", { name: "Open image…" }).count()) === 1 && !(await section.getByRole("button", { name: "Remove picture" }).count());
  check(plain.params.picture === "" && hash(await centerPixels(page)) === removed && left, "Remove picture gives the plain look and leaves only Open image…");
  check(errs.length === 0, `no console errors in the Picture section${errs.length ? ": " + errs.join(" | ") : ""}`);
  await context.close();
}

// ---------- pictures that can't be used (a hand-edited session or preset, or a newer build's) ----------
if (run("corrupt")) {
  const { page, errs, context } = await openPage(URL);
  const section = page.locator(".inspector section.picture");
  const mainLabels = () => page.locator(".inspector section:not(.picture) .params label").allTextContents();
  const brokenStops = { ...G, gradient: { stops: [{ pos: "x", color: [0, 0, 0] }, { pos: 1, color: [1, 1, 1] }] } };
  const cases = [
    ["bad JSON", "{not json"],
    ["an effect this build doesn't know", JSON.stringify({ ...G, effect: "photo" })],
    ["a source whose gradient can't be read", JSON.stringify(brokenStops)],
  ];
  for (const [name, picture] of cases) {
    await setSession(page, { effectId: "textures", aspect: 0, genomes: { textures: T({ picture }) } });
    await page.waitForTimeout(1000);
    const said = (await section.count()) && (await section.textContent())?.includes("can't be read");
    check(spread(await centerPixels(page)) > 8 && said && errs.length === 0, `a picture with ${name} draws plain Texture Forge and says it can't be read${errs.length ? ": " + errs.slice(0, 2).join(" | ") : ""}`);
    errs.length = 0;
    if (await section.count()) await section.getByRole("button", { name: "Remove picture" }).click();
    const s = await until(page, (s) => s.genomes.textures.params.picture === "");
    await page.waitForTimeout(300);
    check(s.genomes.textures.params.picture === "" && (await mainLabels()).includes("Contrast"), `Remove picture clears a picture with ${name}`);
  }
  // Five layers, past MAX_LAYERS: the innermost draw plain.
  let deep = G;
  for (let i = 0; i < 5; i++) deep = T({ picture: JSON.stringify(deep) });
  await setSession(page, { effectId: "textures", genomes: { textures: deep } });
  check(spread(await centerPixels(page)) > 8 && (await section.textContent())?.includes("From Texture Forge"), "a picture five layers deep renders");
  check(errs.length === 0, `no console errors with pictures that can't be used${errs.length ? ": " + errs.join(" | ") : ""}`);
  await context.close();
}

// ---------- phones ----------
if (run("phone")) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, screen: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  const page = await context.newPage();
  const errs = watch(page);
  await page.goto(URL);
  await page.waitForTimeout(1500);
  await setSession(page, { effectId: "gradient", aspect: 0, genomes: { gradient: G, textures: defaults.textures } });
  await page.getByRole("button", { name: "More" }).tap();
  await page.waitForTimeout(500);
  const row = page.locator(".more-sheet .send-picture");
  await row.getByRole("button", { name: "Warp" }).tap();
  await settle(page);
  let s = await until(page, (s) => s.effectId === "textures");
  check(s.effectId === "textures" && s.genomes.textures.params.picture === JSON.stringify(G) && spread(await centerPixels(page)) > 8, "on a phone, the More sheet sends the picture to Texture Forge");
  if (!(await page.locator(".more-sheet").isVisible())) await page.getByRole("button", { name: "More" }).tap();
  await page.waitForTimeout(400);
  await page.locator(".more-sheet .picture-mode").getByRole("button", { name: "Blend" }).tap();
  s = await until(page, (s) => s.genomes.textures.params.picMode === 2);
  check(s.genomes.textures.params.picMode === 2, "the More sheet switches the mode");
  await page.screenshot({ path: `${SHOTS}/picture-phone.png` });
  check(errs.length === 0, `no console errors on the phone${errs.length ? ": " + errs.join(" | ") : ""}`);
  await context.close();
}

await browser.close();
console.log(failures.length ? `\n${failures.length} check(s) failed` : "\nall checks passed");
process.exit(failures.length ? 1 : 0);
