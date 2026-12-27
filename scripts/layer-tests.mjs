// Browser tests for Layer Forge and imported images (docs/layers.md), against the self-contained
// build.
//
//   npm run build:web && npm run test:layers
//
// Optional env: CHROME_PATH (on Windows, Edge), ONLY=texture,library,... to run some sections.
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { readFileSync } from "node:fs";
import { deleteImage, putImages, readImages } from "./images-db.mjs";
import { readLooks } from "./looks-db.mjs";

const URL = pathToFileURL(resolve("dist-web/index.html")).href;
const SHOTS = resolve("shots");
mkdirSync(SHOTS, { recursive: true });
const ONLY = (process.env.ONLY || "").split(",").filter(Boolean);
const want = (s) => !ONLY.length || ONLY.includes(s);
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
const failures = [];
const check = (ok, msg) => {
  console.log(`${ok ? "ok  " : "FAIL"}  ${msg}`);
  if (!ok) failures.push(msg);
};
const noErrors = (p, where) => check(p.errs.length === 0, `no console errors (${where})${p.errs.length ? ": " + p.errs.join(" | ") : ""}`);

/** init is a function to run before the app, or [function, argument]. */
async function watch(ctx, init) {
  if (init) await ctx.addInitScript(...(Array.isArray(init) ? init : [init]));
  const page = await ctx.newPage();
  const errs = [];
  page.on("pageerror", (e) => errs.push(e.message));
  page.on("console", (m) => m.type() === "error" && errs.push(m.text()));
  return { page, errs };
}

/** A fresh desktop context and page. */
async function desktop({ init = null, hash = "" } = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
  const { page, errs } = await watch(ctx, init);
  await page.goto(URL + hash);
  await page.waitForSelector(".mutant canvas");
  await page.waitForTimeout(800);
  return { ctx, page, errs };
}

/** A fresh phone context and page (as phone-tests.mjs). */
async function phone({ init = null } = {}) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, screen: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, acceptDownloads: true });
  await ctx.addInitScript(() => {
    delete Navigator.prototype.share;
    delete Navigator.prototype.canShare;
  });
  const { page, errs } = await watch(ctx, init);
  await page.goto(URL);
  await page.waitForSelector(".phone-layout .ptile canvas", { timeout: 15000 }).catch(() => {});
  await page.waitForTimeout(1200);
  return { ctx, page, errs };
}

const session = (page) => page.evaluate(() => JSON.parse(localStorage.getItem("lumen.session")));
const sourceIn = (s, effect, key) => {
  const json = s.genomes[effect].params[key];
  return json ? JSON.parse(json) : null;
};

/** A PNG made in the page: left half one color, right half another. */
const png = async (page, { w = 300, h = 200, left = "#ff0000", right = "#0000ff", name = "test.png" } = {}) => {
  const bytes = await page.evaluate(
    async ({ w, h, left, right }) => {
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      const x = c.getContext("2d");
      x.fillStyle = left;
      x.fillRect(0, 0, w / 2, h);
      x.fillStyle = right;
      x.fillRect(w / 2, 0, w - w / 2, h);
      const b = await new Promise((r) => c.toBlob(r, "image/png"));
      return [...new Uint8Array(await b.arrayBuffer())];
    },
    { w, h, left, right },
  );
  return { name, mimeType: "image/png", buffer: Buffer.from(bytes) };
};

/** Whether a canvas shows a strong red pixel and a strong blue one. */
const redAndBlue = (page, sel = ".center canvas") =>
  page.evaluate((sel) => {
    const c = document.querySelector(sel);
    const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
    let red = false, blue = false;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i] > 200 && d[i + 2] < 60 && d[i + 1] < 60) red = true;
      if (d[i + 2] > 200 && d[i] < 60 && d[i + 1] < 60) blue = true;
    }
    return { red, blue };
  }, sel);

/** Sets a range input (ParamPanel's #p-<key>) as a drag would. */
const setRange = (page, key, value) =>
  page.evaluate(
    ({ key, value }) => {
      const el = document.getElementById(`p-${key}`);
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(el, String(value));
      el.dispatchEvent(new Event("input", { bubbles: true }));
    },
    { key, value },
  );

/** Drops files on an element, as dragging them from the desktop would. */
const drop = (page, files, sel = ".center") =>
  page.evaluate(
    async ({ files, sel }) => {
      const el = document.querySelector(sel);
      const r = el.getBoundingClientRect();
      const dt = new DataTransfer();
      for (const f of files) dt.items.add(new File([new Uint8Array(f.bytes)], f.name, { type: f.mimeType }));
      const at = { bubbles: true, cancelable: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2, dataTransfer: dt };
      el.dispatchEvent(new DragEvent("dragenter", at));
      el.dispatchEvent(new DragEvent("dragover", at));
      el.dispatchEvent(new DragEvent("drop", at));
    },
    { files: files.map((f) => ({ name: f.name, mimeType: f.mimeType, bytes: [...f.buffer] })), sel },
  );

/** Clicks what opens a file chooser and picks files in it. */
const choose = async (page, click, files) => {
  const [chooser] = await Promise.all([page.waitForEvent("filechooser"), click()]);
  await chooser.setFiles(files);
  await page.waitForTimeout(1200);
};

const forge = (page, name) => page.locator("nav.effects button", { hasText: name }).click();

if (want("texture")) {
  const p = await desktop();
  const { page } = p;
  await forge(page, "Texture Forge");
  await page.waitForTimeout(400);
  const file = await png(page);
  const open = page.getByRole("button", { name: "Open image…" });
  check(await open.isVisible().catch(() => false), "Texture Forge's Picture section has Open image…");
  if (await open.isVisible().catch(() => false)) {
    await choose(page, () => open.click(), file);
    let s = await session(page);
    const pic = sourceIn(s, "textures", "picture");
    check(pic?.effect === "image" && pic.params.name === "test.png" && pic.params.w === 300 && pic.params.h === 200, `the picture is the image (${pic && JSON.stringify(pic.params)})`);
    check(s.genomes.textures.params.picMode === 0, "in Warp");
    check(await page.locator(".picture").getByText("From test.png").isVisible(), "the section says From test.png");
    await setRange(page, "distort", 0);
    await setRange(page, "bump", 0);
    await page.waitForTimeout(1500);
    let rb = await redAndBlue(page);
    check(rb.red && rb.blue, `the main image shows the image's red and blue (${JSON.stringify(rb)})`);
    await page.screenshot({ path: resolve(SHOTS, "layers-1-texture-image.png") });
    const imgs = await readImages(page);
    check(imgs.length === 1 && imgs[0].name === "test.png" && imgs[0].w === 300, `one image is stored (${imgs.map((i) => `${i.name} ${i.w}x${i.h}`).join()})`);

    await page.reload();
    await page.waitForSelector(".mutant canvas");
    await page.waitForTimeout(2000);
    rb = await redAndBlue(page);
    check(rb.red && rb.blue, `after a reload the image draws again (${JSON.stringify(rb)})`);

    // A dropped image replaces the picture; a dropped text file changes nothing.
    await drop(page, [await png(page, { left: "#00ff00", right: "#ffff00", name: "drop.png" })]);
    await page.waitForTimeout(1200);
    s = await session(page);
    check(sourceIn(s, "textures", "picture")?.params.name === "drop.png", "a dropped image becomes the picture");
    const before = JSON.stringify(s.genomes.textures);
    await drop(page, [{ name: "notes.txt", mimeType: "text/plain", buffer: Buffer.from("hello") }]);
    await page.waitForTimeout(600);
    check(await page.getByText("Lumen can't read that image").isVisible().catch(() => false), "a dropped text file says Lumen can't read that image");
    check(JSON.stringify((await session(page)).genomes.textures) === before, "and changes nothing");

    // Elsewhere a drop asks what to do.
    await forge(page, "Gradient Lab");
    await page.waitForTimeout(300);
    await drop(page, [file]);
    await page.waitForTimeout(800);
    const menu = page.getByRole("menu");
    check(await menu.getByRole("menuitem", { name: "Relief" }).isVisible().catch(() => false), "a drop in Gradient Lab offers Warp, Relief and Blend");
    await menu.getByRole("menuitem", { name: "Relief" }).click().catch(() => {});
    await page.waitForTimeout(1000);
    s = await session(page);
    check(s.effectId === "textures" && s.genomes.textures.params.picMode === 1 && sourceIn(s, "textures", "picture")?.params.name === "test.png", `Relief lands in Texture Forge (${s.effectId}, mode ${s.genomes.textures.params.picMode})`);
  }
  noErrors(p, "texture");
  await p.ctx.close();

  // A picture naming an image that isn't stored.
  const missing = JSON.stringify({ effect: "image", params: { image: "img-missing", name: "gone.png", w: 300, h: 200 }, gradient: { stops: [{ pos: 0, color: [0, 0, 0] }, { pos: 1, color: [1, 1, 1] }] }, seed: 0 });
  const m = await desktop({
    hash: "#test",
    init: [
      (missing) => {
        if (localStorage.getItem("lumen.session")) return;
        localStorage.setItem("lumen.session", JSON.stringify({ effectId: "textures", genomes: { textures: { effect: "textures", params: { picture: missing, picMode: 0 }, gradient: { stops: [{ pos: 0, color: [0, 0, 0] }, { pos: 1, color: [1, 1, 1] }] }, seed: 3 } } }));
      },
      missing,
    ],
  });
  await m.page.waitForTimeout(1000);
  check(await m.page.locator(".picture").getByText("Image missing").isVisible().catch(() => false), "a missing image says Image missing");
  check(await m.page.getByRole("button", { name: "Replace with image…" }).isVisible().catch(() => false), "and offers Replace with image…");
  // It settles: no redraws once it's known to be missing (review fix).
  await m.page.waitForTimeout(1500);
  const d0 = await m.page.evaluate(() => window.__lumenTest.draws());
  await m.page.waitForTimeout(1000);
  const d1 = await m.page.evaluate(() => window.__lumenTest.draws());
  check(d1 - d0 < 10, `a missing image settles: ${d1 - d0} draws in a second`);
  // A Library file that brings the image back makes it draw, without a reload.
  const mp = await png(m.page);
  const lib = JSON.stringify({ app: "lumen-forge", version: 2, looks: [], images: { "img-missing": { name: "gone.png", type: "image/png", w: 300, h: 200, data: `data:image/png;base64,${mp.buffer.toString("base64")}` } } });
  await m.page.locator(".lib-open").click();
  await m.page.waitForTimeout(400);
  const [imp] = await Promise.all([m.page.waitForEvent("filechooser"), m.page.getByRole("button", { name: "Import…" }).click()]);
  await imp.setFiles({ name: "looks.json", mimeType: "application/json", buffer: Buffer.from(lib) });
  await m.page.waitForTimeout(800);
  await m.page.keyboard.press("Escape");
  await setRange(m.page, "bump", 0);
  await m.page.waitForTimeout(1500);
  const back = await redAndBlue(m.page);
  check(back.red && back.blue && !(await m.page.locator(".picture").getByText("Image missing").isVisible().catch(() => false)), `an image imported later draws at once (${JSON.stringify(back)})`);
  noErrors(m, "missing image");
  await m.ctx.close();

  // Phones open an image from the More sheet.
  const ph = await phone();
  await ph.page.locator(".chips button", { hasText: "Texture" }).click();
  await ph.page.waitForTimeout(400);
  await ph.page.locator(".bar .more").click();
  await ph.page.waitForTimeout(400);
  const phOpen = ph.page.locator(".more-sheet").getByRole("button", { name: "Open image…" });
  check(await phOpen.isVisible().catch(() => false), "the phone's More sheet has Open image… in Texture Forge");
  if (await phOpen.isVisible().catch(() => false)) {
    await choose(ph.page, () => phOpen.click(), await png(ph.page));
    check(sourceIn(await session(ph.page), "textures", "picture")?.params.name === "test.png", "and it sets the picture");
  }
  noErrors(ph, "phone texture");
  await ph.ctx.close();
}

/** Whether the newest saved look's thumbnail shows strong red and strong blue. */
const thumbRedBlue = (page) =>
  page.evaluate(async () => {
    const db = await new Promise((res, rej) => {
      const r = indexedDB.open("lumen");
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
    const all = await new Promise((res, rej) => {
      const r = db.transaction("looks").objectStore("looks").getAll();
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
    db.close();
    const l = all.sort((a, b) => b.created - a.created)[0];
    if (!l?.thumb?.size) return { red: false, blue: false };
    const bmp = await createImageBitmap(l.thumb);
    const c = new OffscreenCanvas(bmp.width, bmp.height);
    const x = c.getContext("2d");
    x.drawImage(bmp, 0, 0);
    const d = x.getImageData(0, 0, bmp.width, bmp.height).data;
    let red = false, blue = false;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i] > 200 && d[i + 2] < 60 && d[i + 1] < 60) red = true;
      if (d[i + 2] > 200 && d[i] < 60 && d[i + 1] < 60) blue = true;
    }
    return { red, blue };
  });

/** Texture Forge with Relief at 0, so a picture in Warp shows in its own colors (moved about). */
const plainPicture = async (page) => {
  await forge(page, "Texture Forge");
  await page.waitForTimeout(300);
  await setRange(page, "bump", 0);
};

/** Export… in the Library drawer: the file's JSON and the note shown. */
const exportLibrary = async (page) => {
  await page.locator(".lib-open").click();
  await page.waitForTimeout(400);
  const [dl] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Export…" }).click()]);
  const text = readFileSync(await dl.path(), "utf8");
  await page.waitForTimeout(300);
  const note = await page.locator(".lib-note").innerText().catch(() => "");
  await page.keyboard.press("Escape");
  return { file: JSON.parse(text), text, note };
};

if (want("library")) {
  const a = await desktop();
  const { page } = a;
  await plainPicture(page);
  // Saved straight away, while the image may still be decoding: the thumbnail must wait for it.
  const [chooser] = await Promise.all([page.waitForEvent("filechooser"), page.getByRole("button", { name: "Open image…" }).click()]);
  await chooser.setFiles(await png(page));
  await page.waitForFunction(() => JSON.parse(localStorage.getItem("lumen.session") || "{}").genomes?.textures?.params?.picture?.includes("test.png"), null, { timeout: 5000 }).catch(() => {});
  await page.locator(".center").click({ position: { x: 5, y: 5 } }).catch(() => {});
  await page.keyboard.press("s");
  await page.waitForTimeout(1500);
  const tb = await thumbRedBlue(page);
  check(tb.red && tb.blue, `a look saved at once has the image in its thumbnail (${JSON.stringify(tb)})`);
  const id = sourceIn(await session(page), "textures", "picture")?.params.image;

  const ex = await exportLibrary(page);
  check(!!ex.file.images?.[id]?.data?.startsWith("data:image/png"), "the exported file holds the image");
  check(/Exported 1 · includes 1 image · \d+ MB/.test(ex.note), `the note counts it (${ex.note})`);

  // Into a fresh profile: the image comes with the look.
  const b = await desktop();
  await b.page.locator(".lib-open").click();
  await b.page.waitForTimeout(400);
  const [imp] = await Promise.all([b.page.waitForEvent("filechooser"), b.page.getByRole("button", { name: "Import…" }).click()]);
  await imp.setFiles({ name: "looks.json", mimeType: "application/json", buffer: Buffer.from(ex.text) });
  await b.page.waitForTimeout(1500);
  const bImgs = await readImages(b.page);
  check(bImgs.some((i) => i.id === id && i.w === 300), "importing stores the image");
  await b.page.locator(".look-open").first().click();
  await b.page.waitForTimeout(2000);
  const brb = await redAndBlue(b.page);
  check(brb.red && brb.blue, `the imported look draws the image (${JSON.stringify(brb)})`);
  noErrors(b, "library import");
  await b.ctx.close();

  // Cleanup: unreferenced images past the 12 most recent go at the next start.
  await putImages(page, Array.from({ length: 13 }, (_, i) => ({ id: `img-old${i}`, used: 1000 + i })));
  await page.reload();
  await page.waitForSelector(".mutant canvas");
  await page.waitForTimeout(2000);
  const left = await readImages(page);
  check(left.length === 12 && left.some((i) => i.id === id), `12 images remain, the one in use among them (${left.length})`);
  check(!left.some((i) => i.id === "img-old0") && !left.some((i) => i.id === "img-old1"), "the two oldest unused ones are gone");

  // An image lost from storage: Export… still works and leaves it out.
  await deleteImage(page, id);
  const ex2 = await exportLibrary(page);
  check(ex2.note === "Exported 1" && !Object.keys(ex2.file.images ?? {}).length, `exporting without the image still works (${ex2.note})`);
  noErrors(a, "library");
  await a.ctx.close();
}

// ---------- how layers combine ----------
/** A Layer Forge genome from base with these layers: [{ genome, ...slot params by suffix }]. */
const SLOT = { "": "", Name: "", Show: 1, Drift: 0, Mode: 0, Opacity: 1, Job: 0, Strength: 0.5, Style: 0, Shows: 0, LightFrom: 135, Shift: 0.3, X: 0, Y: 0, Scale: 1, Rotate: 0, Edges: 0 };
const stackOf = (base, layers) => {
  const params = { ...base.params };
  for (let k = 1; k <= 6; k++) {
    const L = layers[k - 1];
    for (const [suffix, d] of Object.entries(SLOT)) params[`l${k}${suffix}`] = L ? (suffix === "" ? JSON.stringify(L.genome) : (L[suffix] ?? d)) : d;
  }
  return { ...base, params };
};
/** The main image's pixels with g as Layer Forge's look. */
const renderStack = async (page, g) => {
  await page.evaluate((g) => localStorage.setItem("lumen.session", JSON.stringify({ effectId: "layers", genomes: { layers: g } })), g);
  await page.reload();
  await page.waitForSelector(".center canvas");
  await page.waitForTimeout(1800);
  return page.evaluate(() => {
    const c = document.querySelector(".center canvas");
    return Array.from(c.getContext("2d").getImageData(0, 0, c.width, c.height).data);
  });
};
const maxDiff = (a, b) => {
  if (a.length !== b.length) return 255;
  let m = 0;
  for (let i = 0; i < a.length; i++) m = Math.max(m, Math.abs(a[i] - b[i]));
  return m;
};
const meanDiff = (a, b) => {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += Math.abs(a[i] - b[i]);
  return s / a.length;
};

if (want("combine")) {
  const p = await desktop();
  const { page } = p;
  const genomes = (await session(page)).genomes;
  check(!!genomes.layers, "Layer Forge has a genome in the session");
  if (genomes.layers) {
    await forge(page, "Layer Forge");
    await page.waitForTimeout(1500);
    const shown = await page.evaluate(() => {
      const c = document.querySelector(".center canvas");
      const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
      let lo = 255, hi = 0;
      for (let i = 0; i < d.length; i += 4) { const v = (d[i] + d[i + 1] + d[i + 2]) / 3; lo = Math.min(lo, v); hi = Math.max(hi, v); }
      return hi - lo;
    });
    check(shown > 60, `the default stack renders, not flat (range ${Math.round(shown)})`);
    await page.screenshot({ path: resolve(SHOTS, "layers-2-default.png") });

    const base = genomes.layers;
    const G = { genome: genomes.gradient };
    const T = { genome: genomes.textures };
    const black = { genome: { ...genomes.gradient, gradient: { stops: [{ pos: 0, color: [0, 0, 0] }, { pos: 1, color: [0, 0, 0] }] } } };
    const onlyG = await renderStack(page, stackOf(base, [G]));
    const none = await renderStack(page, stackOf(base, [G, { ...T, Mode: 4, Opacity: 0.6 }]));
    for (const [job, name] of [[1, "Bend"], [2, "Mask"], [3, "Light"], [4, "Recolor"]]) {
      // Mask acts on the layer below, so it's tested from a third layer.
      const layers = job === 2 ? [G, { ...T, Mode: 4, Opacity: 0.6 }, { ...G, Opacity: 0, Job: 2, Strength: 1 }] : [G, { ...T, Mode: 4, Opacity: 0.6, Job: job, Strength: 1 }];
      const px = await renderStack(page, stackOf(base, layers));
      const d = meanDiff(px, none);
      check(d > 1, `${name} changes the image (mean difference ${d.toFixed(2)})`);
      await page.screenshot({ path: resolve(SHOTS, `layers-job-${name.toLowerCase()}.png`) });
    }
    const bend0 = await renderStack(page, stackOf(base, [G, { ...T, Opacity: 0, Job: 1, Strength: 0 }]));
    check(maxDiff(bend0, onlyG) === 0, `Bend at Strength 0 and opacity 0 equals the layer below alone (${maxDiff(bend0, onlyG)})`);
    const invisible = await renderStack(page, stackOf(base, [G, { ...T, Opacity: 0 }]));
    check(maxDiff(invisible, onlyG) === 0, `a layer at opacity 0 with no job adds nothing (${maxDiff(invisible, onlyG)})`);
    const hidden = await renderStack(page, stackOf(base, [G, { ...T, Show: 0, Job: 1, Strength: 1 }]));
    check(maxDiff(hidden, onlyG) === 0, `a hidden layer adds nothing, job and all (${maxDiff(hidden, onlyG)})`);
    const masked = await renderStack(page, stackOf(base, [G, T, { ...black, Opacity: 0, Job: 2, Strength: 1 }]));
    check(maxDiff(masked, onlyG) <= 2, `a black Bright Mask hides the layer under it (${maxDiff(masked, onlyG)})`);
  }
  noErrors(p, "combine");
  await p.ctx.close();
}

// ---------- the desktop Layers section ----------
const rowNames = (page) => page.locator(".layer-row .layer-name").allInnerTexts();
const selectedName = (page) => page.locator(".layer-row.on .layer-name").innerText().catch(() => "");
const layersOf = async (page) => (await session(page)).genomes.layers;
/** The session is written 400 ms after a change, later after a long task: wait (up to 10 s) until it satisfies a test run in the page, then return it. */
const sessionWhen = async (page, test) => {
  await page.waitForFunction(`(() => { try { const s = JSON.parse(localStorage.getItem("lumen.session")); return !!(${test})(s); } catch { return false; } })()`, null, { timeout: 10000 }).catch(() => {});
  return session(page);
};
/** The names of the stack as the page sees them in a session. */
const NAMES_IN_PAGE = `(s) => [1,2,3,4,5,6].filter((k) => s.genomes.layers.params["l" + k]).map((k) => s.genomes.layers.params["l" + k + "Name"])`;
/** Waits until the Layer Forge genome satisfies cond, an in-page (g, names) => boolean, then returns it. */
const layersWhen = async (page, cond) => (await sessionWhen(page, `(s) => (${cond})(s.genomes.layers, ${NAMES_FN})`)).genomes.layers;
const NAMES_FN = `(g) => [1,2,3,4,5,6].filter((k) => g.params["l" + k]).map((k) => g.params["l" + k + "Name"])`;
const stackWhen = (page, cond) => sessionWhen(page, `(s) => (${cond})((${NAMES_IN_PAGE})(s), s)`);
const stackNames = (g) => [1, 2, 3, 4, 5, 6].filter((k) => g.params[`l${k}`]).map((k) => g.params[`l${k}Name`]);
const addMenu = async (page) => {
  await page.getByRole("button", { name: "+ Add" }).click();
  await page.waitForTimeout(200);
  return page.locator(".add-layer-menu");
};
/** A hash of the main image's pixels. */
const renderedHash = (page) =>
  page.evaluate(() => {
    const c = document.querySelector(".center canvas");
    const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
    let h = 2166136261;
    for (let i = 0; i < d.length; i += 7) h = Math.imul(h ^ d[i], 16777619) >>> 0;
    return h;
  });
/** Sets the Gentle–Wild slider. */
const setStrength = (page, v) =>
  page.evaluate((v) => {
    const el = document.querySelector('input[aria-label="Mutation strength"]');
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(el, String(v));
    el.dispatchEvent(new Event("input", { bubbles: true }));
  }, v);
/** Clicks somewhere harmless, so keys go to the page rather than a field. */
const blurFields = (page) => page.locator(".lineage-label").click();

if (want("panel")) {
  const p = await desktop();
  const { page } = p;
  await forge(page, "Layer Forge");
  await page.waitForTimeout(800);
  check(JSON.stringify(await rowNames(page)) === JSON.stringify(["Texture Forge", "Gradient Lab"]), `two rows, top first (${await rowNames(page)})`);
  check((await page.locator(".layer-row").first().locator(".layer-meta").innerText().catch(() => "")) === "Soft light · Bend", "the top row says Soft light · Bend");
  check((await page.locator(".layer-row canvas").count()) === 2, "each row has a thumbnail");

  // + Add: an image, then a forge's current look.
  let menu = await addMenu(page);
  await choose(page, () => menu.getByRole("menuitem", { name: "Open file…" }).click(), await png(page));
  let g = await layersOf(page);
  check(JSON.stringify(stackNames(g)) === JSON.stringify(["Gradient Lab", "Texture Forge", "test.png"]) && g.params.l3Mode === 4 && g.params.l3Opacity === 0.7, `Open file… adds test.png on top in Soft light at 0.7 (${stackNames(g)})`);
  check((await selectedName(page)) === "test.png", "the new layer is selected");
  menu = await addMenu(page);
  await menu.getByRole("menuitem", { name: "Current look of Fractal Forge" }).click();
  g = (await stackWhen(page, `(n) => n[3] === "Fractal Forge"`)).genomes.layers;
  check(stackNames(g)[3] === "Fractal Forge" && JSON.parse(g.params.l4).effect === "fractals", `Current look of Fractal Forge adds a layer (${stackNames(g)})`);
  await page.screenshot({ path: resolve(SHOTS, "layers-3-panel.png") });

  // The eye, ↑, dragging a row, Remove and undo.
  const before = await renderedHash(page);
  await page.getByRole("button", { name: "Hide Fractal Forge" }).click();
  g = await layersWhen(page, "(g) => g.params.l4Show === 0");
  await page.waitForTimeout(800);
  check(g.params.l4Show === 0 && (await renderedHash(page)) !== before, `the eye hides a layer and the image changes (l4Show ${g.params.l4Show})`);
  await page.getByRole("button", { name: "Show Fractal Forge" }).click();
  await page.locator(".layer-row", { hasText: "test.png" }).locator(".layer-pick").click();
  await page.getByRole("button", { name: "Move up" }).click();
  g = await layersWhen(page, '(g, N) => N(g)[3] === "test.png"');
  check(stackNames(g)[3] === "test.png" && (await selectedName(page)) === "test.png", `↑ moves the selected layer up, and it stays selected (${stackNames(g)}, selected ${await selectedName(page)})`);
  await page.locator(".layer-row", { hasText: "Gradient Lab" }).dragTo(page.locator(".layer-row", { hasText: "Texture Forge" }));
  g = await layersWhen(page, '(g, N) => N(g)[1] === "Gradient Lab"');
  check(stackNames(g)[1] === "Gradient Lab", `dragging a row onto another reorders (${stackNames(g)})`);
  await page.locator(".layer-row", { hasText: "Fractal Forge" }).locator(".layer-pick").click();
  await page.getByRole("button", { name: "Remove layer" }).click();
  g = await layersWhen(page, '(g, N) => !N(g).includes("Fractal Forge")');
  check(!stackNames(g).includes("Fractal Forge"), `Remove layer removes it (${stackNames(g)})`);
  await blurFields(page);
  await page.keyboard.press("Control+z");
  g = await layersWhen(page, '(g, N) => N(g).includes("Fractal Forge")');
  check(stackNames(g).includes("Fractal Forge"), `Ctrl+Z puts it back (${stackNames(g)})`);

  // Selection after the stack shrinks and grows again; a drag then moves a real layer.
  const top = stackNames(await layersOf(page)).at(-1);
  await page.locator(".layer-row").first().locator(".layer-pick").click();
  await page.getByRole("button", { name: "Remove layer" }).click();
  const newTop = stackNames(await layersWhen(page, `(g, N) => N(g).at(-1) !== ${JSON.stringify(top)}`)).at(-1);
  check((await selectedName(page)) === newTop, `removing the selected top layer selects the new top (${await selectedName(page)})`);
  await blurFields(page);
  await page.keyboard.press("Control+z");
  await layersWhen(page, `(g, N) => N(g).at(-1) === ${JSON.stringify(top)}`);
  check((await selectedName(page)) === top, `after an undo the top layer is selected (${await selectedName(page)})`);
  g = await layersOf(page);
  const n = stackNames(g).length;
  const box = await page.locator(".center").boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 60, box.y + box.height / 2 - 40, { steps: 6 });
  await page.mouse.up();
  const moved = await layersWhen(page, `(g) => g.params.l${n}X > 0.05 && g.params.l${n}Y > 0.05`);
  check(moved.params[`l${n}X`] > 0.05 && moved.params[`l${n}Y`] > 0.05, `dragging the main image moves the selected layer (${moved.params[`l${n}X`]}, ${moved.params[`l${n}Y`]})`);
  check(!moved.params[`l${n + 1}`] && !moved.params[`l${n + 1}X`], "and writes nothing to the empty slot above");
  await page.mouse.wheel(0, -400);
  const scaled = await layersWhen(page, `(g) => g.params.l${n}Scale > 1.05`);
  check(scaled.params[`l${n}Scale`] > 1.05, `the wheel scales it (${scaled.params[`l${n}Scale`]})`);

  // A forge layer's own dials, in place.
  await page.locator(".layer-row", { hasText: "Texture Forge" }).locator(".layer-pick").click();
  await page.getByText("Texture Forge dials").click();
  const k = stackNames(await layersOf(page)).indexOf("Texture Forge") + 1;
  const scaleBefore = JSON.parse((await layersOf(page)).params[`l${k}`]).params.scale;
  await setRange(page, "scale", 9);
  const scaled9 = await layersWhen(page, `(g) => Math.abs(JSON.parse(g.params.l${k}).params.scale - 9) < 0.02`);
  check(Math.abs(JSON.parse(scaled9.params[`l${k}`]).params.scale - 9) < 0.02, `Texture Forge's Scale dial changes the layer's own look (${JSON.parse(scaled9.params[`l${k}`]).params.scale})`);
  await blurFields(page);
  await page.keyboard.press("Control+z");
  const undone = await layersWhen(page, `(g) => JSON.parse(g.params.l${k}).params.scale === ${scaleBefore}`);
  check(JSON.parse(undone.params[`l${k}`]).params.scale === scaleBefore, `one undo takes it back (${JSON.parse(undone.params[`l${k}`]).params.scale}, was ${scaleBefore})`);

  // Ring can change this layer; adopting tiles at Wild; Randomize.
  await page.getByLabel("Ring can change this layer").check();
  const drifted = await layersWhen(page, `(g) => g.params.l${k}Drift === 1`);
  check(drifted.params[`l${k}Drift`] === 1, `Ring can change this layer is saved (${drifted.params[`l${k}Drift`]})`);
  await setStrength(page, 1);
  const srcBy = (g) => Object.fromEntries([1, 2, 3, 4, 5, 6].filter((i) => g.params[`l${i}`]).map((i) => [g.params[`l${i}Name`], g.params[`l${i}`]]));
  const start = srcBy(await layersOf(page));
  let driftChanged = false, othersKept = true;
  for (let i = 0; i < 3; i++) {
    await page.waitForTimeout(900);
    await page.locator(".mutant .adopt").nth(8 + i).click();
    await page.waitForTimeout(700);
    const now = srcBy(await layersOf(page));
    for (const [name, src] of Object.entries(now)) {
      if (name === "Texture Forge") driftChanged ||= src !== start[name];
      else othersKept &&= src === start[name];
    }
  }
  check(driftChanged, "adopting tiles changes the layer the ring may change");
  check(othersKept, "and no other layer's look");
  const beforeLayers = await layersOf(page);
  const beforeR = JSON.stringify(stackNames(beforeLayers).sort());
  await page.getByRole("button", { name: "Randomize" }).click();
  const afterR = await layersWhen(page, `(g) => JSON.stringify(g) !== ${JSON.stringify(JSON.stringify(beforeLayers))}`);
  check(JSON.stringify(stackNames(afterR).sort()) === beforeR, `Randomize keeps the stack (${stackNames(afterR).sort()})`);
  noErrors(p, "panel");
  await p.ctx.close();

  // Add to Layer Forge from the right-click menu and from the Library.
  const q = await desktop();
  await q.page.locator(".center").click({ button: "right" });
  await q.page.getByRole("menuitem", { name: "Add to Layer Forge" }).click();
  let s = await stackWhen(q.page, `(n) => n.length === 3 && n[2] === "Gradient Lab"`);
  check(s.effectId === "layers" && stackNames(s.genomes.layers).at(-1) === "Gradient Lab" && stackNames(s.genomes.layers).length === 3, `the right-click menu's Add to Layer Forge adds Gradient Lab on top (${stackNames(s.genomes.layers)})`);
  await forge(q.page, "Spheroid Forge");
  await q.page.waitForTimeout(700);
  await q.page.keyboard.press("s");
  await q.page.waitForTimeout(800);
  await q.page.locator(".lib-open").click();
  await q.page.waitForTimeout(700);
  await q.page.locator(".look").first().hover();
  await q.page.locator(".look").first().locator(".look-more").click();
  await q.page.getByRole("menuitem", { name: "Add to Layer Forge" }).click();
  s = await stackWhen(q.page, `(n) => n.at(-1) === "Spheroid Forge 1"`);
  check(s.effectId === "layers" && stackNames(s.genomes.layers).at(-1) === "Spheroid Forge 1", `a saved look's Add to Layer Forge adds it by name (${stackNames(s.genomes.layers).at(-1)})`);

  // Drops, and a full stack.
  await drop(q.page, [await png(q.page, { name: "a.png" }), await png(q.page, { name: "b.png" })]);
  s = await stackWhen(q.page, `(n) => n.at(-2) === "a.png" && n.at(-1) === "b.png"`);
  check(JSON.stringify(stackNames(s.genomes.layers).slice(-2)) === JSON.stringify(["a.png", "b.png"]), `dropping two images in Layer Forge adds both (${stackNames(s.genomes.layers)})`);
  menu = await addMenu(q.page);
  const fullItem = menu.getByRole("menuitem", { name: "Current look of Fractal Forge" });
  check((await fullItem.isDisabled()) && (await fullItem.getAttribute("title")) === "Layer Forge holds 6 layers at most", "at 6 layers + Add's items are disabled, saying why");
  await q.page.keyboard.press("Escape");
  await forge(q.page, "Gradient Lab");
  await q.page.waitForTimeout(700);
  await drop(q.page, [await png(q.page)]);
  await q.page.waitForTimeout(600);
  check(await q.page.getByRole("menuitem", { name: "Add to Layer Forge" }).isVisible().catch(() => false), "the drop menu offers Add to Layer Forge");
  await q.page.keyboard.press("Escape");
  noErrors(q, "adding");
  await q.ctx.close();

  // A layer whose image is missing.
  const probe = await desktop();
  const base = (await session(probe.page)).genomes.layers;
  await probe.ctx.close();
  const missing = { effect: "image", params: { image: "img-missing", name: "gone.png", w: 10, h: 10 }, gradient: { stops: [{ pos: 0, color: [0, 0, 0] }, { pos: 1, color: [1, 1, 1] }] }, seed: 0 };
  const withMissing = { ...base, params: { ...base.params, l3: JSON.stringify(missing), l3Name: "gone.png", l3Show: 1, l3Mode: 2, l3Opacity: 0.7 } };
  const m = await desktop({
    init: [
      (g) => {
        if (!localStorage.getItem("lumen.session")) localStorage.setItem("lumen.session", JSON.stringify({ effectId: "layers", genomes: { layers: g } }));
      },
      withMissing,
    ],
  });
  await m.page.waitForTimeout(800);
  const gone = m.page.locator(".layer-row", { hasText: "gone.png" });
  check(await gone.getByText("Image missing").isVisible().catch(() => false), "a missing image's row says Image missing");
  const replace = gone.getByRole("button", { name: "Replace…" });
  check(await replace.isVisible().catch(() => false), "with Replace…");
  if (await replace.isVisible().catch(() => false)) {
    await choose(m.page, () => replace.click(), await png(m.page));
    g = await layersOf(m.page);
    check(JSON.parse(g.params.l3).params.name === "test.png" && g.params.l3Mode === 2, "replacing keeps the layer's settings");
  }
  noErrors(m, "missing layer image");
  await m.ctx.close();
}

// ---------- phones ----------
/** Touch gestures through CDP, as phone-tests.mjs does. */
const touches = async (ctx, page) => {
  const cdp = await ctx.newCDPSession(page);
  const touch = (type, x, y) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y, id: 1 }] });
  return {
    press: async (x, y, ms) => {
      await touch("touchStart", x, y);
      await page.waitForTimeout(ms);
      await touch("touchEnd");
      await page.waitForTimeout(300);
    },
    drag: async (x1, y1, x2, y2, steps = 10) => {
      await touch("touchStart", x1, y1);
      for (let i = 1; i <= steps; i++) {
        await touch("touchMove", x1 + ((x2 - x1) * i) / steps, y1 + ((y2 - y1) * i) / steps);
        await page.waitForTimeout(16);
      }
      await touch("touchEnd");
      await page.waitForTimeout(700);
    },
  };
};

if (want("phone")) {
  const ph = await phone();
  const { page } = ph;
  const t = await touches(ph.ctx, page);
  check(await page.locator(".chips button", { hasText: "Layer" }).isVisible().catch(() => false), "phones have a Layer Forge chip");
  await page.locator(".chips button", { hasText: "Layer" }).click();
  await page.waitForTimeout(600);
  const more = async () => {
    await page.locator(".bar .more").click();
    await page.waitForTimeout(500);
    return page.locator(".more-sheet .phone-layers");
  };
  const closeSheet = async () => {
    await page.locator(".sheet-backdrop").click({ position: { x: 10, y: 10 } });
    await page.waitForTimeout(500);
  };
  let sec = await more();
  check((await sec.locator(".layer-row").count()) === 2, `More → Layers lists the two layers (${await sec.locator(".layer-row").count()})`);
  await choose(page, () => sec.getByRole("button", { name: "Add image" }).click(), await png(page));
  check(stackNames(await layersOf(page)).at(-1) === "test.png" && (await sec.locator(".layer-row").count()) === 3, "Add image adds a layer");
  await sec.locator(".layer-row", { hasText: "Gradient Lab" }).locator(".layer-pick").click();
  await sec.getByRole("button", { name: "Move up" }).click();
  await page.waitForTimeout(700);
  check(stackNames(await layersOf(page))[1] === "Gradient Lab", `↑ reorders (${stackNames(await layersOf(page))})`);
  await sec.getByRole("button", { name: "Hide Gradient Lab" }).click();
  await page.waitForTimeout(700);
  check((await layersOf(page)).params.l2Show === 0, "the eye hides it");
  await sec.getByRole("button", { name: "Remove Gradient Lab" }).click();
  await page.waitForTimeout(700);
  check(!stackNames(await layersOf(page)).includes("Gradient Lab"), "✕ removes it");
  await sec.getByLabel("Add look").selectOption({ label: "Fractal Forge" });
  await page.waitForTimeout(700);
  check(stackNames(await layersOf(page)).at(-1) === "Fractal Forge", "Add look with Fractal Forge adds a layer");
  await page.screenshot({ path: resolve(SHOTS, "layers-5-phone.png") });
  await closeSheet();

  // Dragging the main image moves the selected (top) layer.
  const n = stackNames(await layersOf(page)).length;
  const box = await page.locator(".phone-main").boundingBox();
  await t.drag(box.x + box.width / 2, box.y + box.height / 2, box.x + box.width / 2 + 50, box.y + box.height / 2 - 30);
  const g = await layersOf(page);
  check(g.params[`l${n}X`] > 0.05, `dragging the main image moves the selected layer (${g.params[`l${n}X`]})`);

  // The Library's action sheet.
  await page.locator(".chips button", { hasText: "Gradient" }).click();
  await page.waitForTimeout(400);
  await page.locator(".bar .save").click();
  await page.waitForTimeout(800);
  await page.locator(".bar .lib").click();
  await page.waitForTimeout(500);
  const look = page.locator('.sheet[aria-label="Library"] .look').first().locator(".look-open");
  const b = await look.boundingBox();
  await t.press(b.x + b.width / 2, b.y + b.height / 2, 650);
  const add = page.locator(".look-actions").getByRole("menuitem", { name: "Add to Layer Forge" });
  check(await add.isVisible().catch(() => false), "the Library's action sheet has Add to Layer Forge");
  if (await add.isVisible().catch(() => false)) {
    await add.click();
    await page.waitForTimeout(800);
    const s = await session(page);
    check(s.effectId === "layers" && stackNames(s.genomes.layers).at(-1) === "Gradient Lab 1", `and it adds the look (${stackNames(s.genomes.layers).at(-1)})`);
  }
  noErrors(ph, "phone layers");
  await ph.ctx.close();
}

// ---------- exports ----------
if (want("export")) {
  const p = await desktop();
  const { page } = p;
  await forge(page, "Layer Forge");
  await page.waitForTimeout(600);
  // An image layer on top, Normal at full opacity, exported straight away while it may still be decoding.
  const menu = await addMenu(page);
  await choose(page, () => menu.getByRole("menuitem", { name: "Open file…" }).click(), await png(page));
  await page.locator("#p-l3Mode").selectOption({ label: "Normal" });
  await setRange(page, "l3Opacity", 1);
  await page.getByRole("button", { name: "Export", exact: true }).click();
  await page.locator(".export .popover").getByRole("button", { name: "2K", exact: true }).click();
  check(!(await page.getByText("Layers are drawn at").isVisible().catch(() => false)), "a 2K export of three layers needs no shrinking");
  const download = page.waitForEvent("download", { timeout: 120000 });
  await page.getByRole("button", { name: "Render PNG" }).click();
  const file = resolve(SHOTS, "layers-export-2k.png");
  await (await download).saveAs(file);
  const stats = await page.evaluate(async (b64) => {
    const img = new Image();
    img.src = `data:image/png;base64,${b64}`;
    await img.decode();
    const c = document.createElement("canvas");
    c.width = img.width;
    c.height = img.height;
    const x = c.getContext("2d", { willReadFrequently: true });
    x.drawImage(img, 0, 0);
    const spreads = [];
    let red = false, blue = false;
    for (let ty = 0; ty < img.height; ty += 1024)
      for (let tx = 0; tx < img.width; tx += 1024) {
        const d = x.getImageData(tx, ty, Math.min(1024, img.width - tx), Math.min(1024, img.height - ty)).data;
        let sum = 0, n = 0, dark = 0;
        for (let i = 0; i < d.length; i += 4 * 37) {
          sum += d[i] + d[i + 1] + d[i + 2];
          if (d[i] + d[i + 1] + d[i + 2] < 15) dark++;
          if (d[i] > 200 && d[i + 2] < 60 && d[i + 1] < 60) red = true;
          if (d[i + 2] > 200 && d[i] < 60 && d[i + 1] < 60) blue = true;
          n++;
        }
        spreads.push({ mean: sum / n / 3, dark: dark / n });
      }
    return { w: img.width, h: img.height, spreads, red, blue };
  }, readFileSync(file).toString("base64"));
  check(stats.w === 2048 && stats.h === 2048, `the export is 2048×2048 (${stats.w}×${stats.h})`);
  check(stats.spreads.length === 4 && stats.spreads.every((t) => t.dark < 0.9), `no tile is black (${stats.spreads.map((t) => t.dark.toFixed(2)).join(" ")})`);
  check(stats.red && stats.blue, "the image layer is in the export, red and blue");

  // Six layers at 8K wouldn't fit in 1 GB of GPU memory: the panel says they'll be drawn smaller.
  const base = await layersOf(page);
  const g = (await session(page)).genomes;
  const six = stackOf(base, ["gradient", "spheroids", "textures", "fractals", "streaks", "gradient"].map((id) => ({ genome: g[id], Mode: 4, Opacity: 0.6 })));
  await page.evaluate((six) => localStorage.setItem("lumen.session", JSON.stringify({ effectId: "layers", genomes: { layers: six } })), six);
  await page.reload();
  await page.waitForSelector(".center canvas");
  await page.waitForTimeout(1000);
  await page.getByRole("button", { name: "Export", exact: true }).click();
  await page.locator(".export .popover").getByRole("button", { name: "8K", exact: true }).click();
  const note = await page.getByText("Layers are drawn at").innerText().catch(() => "");
  check(/Layers are drawn at \d+ px to fit in GPU memory/.test(note), `at 8K six layers are drawn smaller, and the panel says so (${note})`);
  noErrors(p, "export");
  await p.ctx.close();
}

await browser.close();
console.log(failures.length ? `\n${failures.length} failed` : "\nall checks passed");
process.exit(failures.length ? 1 : 0);
