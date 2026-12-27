// Records "Lumen Forge: Getting started" (part one of the manual, as a 7-minute video): each
// session below drives the real app in a hidden Edge and keeps what the screen showed, with the
// captions' times, as segments in dist-video/frames/. scripts/video/encode.mjs puts them together.
//   npm run build:web
//   node scripts/video/getting-started.mjs      ONLY=hook,install,forges,tour,walk,phone,play picks sessions
//   node scripts/video/encode.mjs
// Each scene keeps to its length with rec.at(seconds), and checks that the app did what the
// caption says, so a recording that went wrong fails here and not in the edit.
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { FRAMES, Recorder, director, openStage, settle, writeSegment } from "./lib.mjs";

const only = process.env.ONLY?.split(",");
const wants = (name) => !only || only.includes(name);

/** The nine forges and what each makes, in the app's own words (manual/chapters/welcome.md). */
const FORGES = [
  ["Gradient Lab", "shaped, swirled and distorted color sweeps"],
  ["Spheroid Forge", "lit, glassy, gradient-mapped orbs"],
  ["Texture Forge", "warped noise, marble, cells and wood with relief lighting"],
  ["Fractal Forge", "Mandelbrot, Julia, Burning Ship and Tricorn sets"],
  ["Signal Rain", "smeared video streaks, dashes and halos"],
  ["Fluid Lab", "stir thick and thin fluids"],
  ["Layer Forge", "stack looks and images that bend, mask, light and recolor each other"],
  ["Animation Forge", "set any look's dials in motion"],
  ["Studio Forge", "cut looks together on a timeline"],
];

const tab = (page, name) => page.locator(".topbar .effects button", { hasText: name });
const param = (name) => `.inspector .param:has(label:text-is('${name}'))`;
const mutation = (page, n) => page.getByRole("button", { name: `Mutation ${n}`, exact: true });
const mutateAgain = ".mut-actions button:has-text('Mutate again')";

function must(ok, what) {
  if (!ok) throw new Error(what);
}

/** One browser, recorded: fn gets { page, rec, d }. Page errors fail the session. */
async function session(name, opts, fn) {
  if (!wants(name)) return;
  console.log(`  ${name}`);
  const stage = await openStage(opts);
  try {
    const rec = new Recorder(stage);
    await rec.start();
    await fn({ page: stage.page, rec, d: director(stage), stage });
    must(!stage.errors.length, `${name}: page errors: ${stage.errors.join(" | ")}`);
  } finally {
    await stage.browser.close();
  }
}

/** Drags a slider's thumb to a value, slowly enough to watch the picture follow. */
async function slide(page, d, sel, to, ms = 1500) {
  const loc = page.locator(sel).first();
  await loc.scrollIntoViewIfNeeded();
  const b = await loc.boundingBox();
  const { min, max, value } = await loc.evaluate((e) => ({ min: +e.min, max: +e.max, value: +e.value }));
  const x = (v) => b.x + 8 + ((b.width - 16) * (v - min)) / (max - min);
  const y = b.y + b.height / 2;
  await d.drag([x(value), y], [x(to), y], { ms });
}

// ---------------------------------------------------------------------------------------------
// Rendered pictures: moving looks drawn by the app's own export path, a frame at a time, for the
// opening, the address and the end. Kept between runs (delete dist-video/frames/loop-* to redo).
// ---------------------------------------------------------------------------------------------
const LOOP_FPS = 30;
const LOOPS = {
  dive: { seconds: 5, forge: "textures", params: { mDive: 1, mEvolve: 1, loop: 14 } },
  orbs: { seconds: 5, forge: "spheroids", params: { mFloat: 1, mLight: 1, loop: 10 } },
  sweep: { seconds: 6, forge: "gradient", params: { mFlow: 1, mEvolve: 1, loop: 12 } },
  julia: { seconds: 6, forge: "fractals", params: { julia: 1, mOrbit: 1, mColor: 1, loop: 16 } },
  rain: { seconds: 12, forge: "streaks", params: { mFall: 1, mFlicker: 1, loop: 12 } },
};

async function renderLoops(page) {
  for (const [name, spec] of Object.entries(LOOPS)) {
    const dir = join(FRAMES, `loop-${name}`);
    const key = JSON.stringify(spec);
    const n = spec.seconds * LOOP_FPS;
    if (existsSync(join(dir, "loop.json")) && readFileSync(join(dir, "loop.json"), "utf8") === key) continue;
    rmSync(dir, { recursive: true, force: true });
    mkdirSync(dir, { recursive: true });
    const look = await page.evaluate(([id, params]) => {
      const l = window.__lumenTest.defaultLook(id);
      return { ...l, params: { ...l.params, ...params } };
    }, [spec.forge, spec.params]);
    for (const key of Object.keys(spec.params)) {
      if (key === "loop") continue;
      must(await page.evaluate(([l, k]) => window.__lumenTest.shows(l, k), [look, key]), `loop ${name}: the dial ${key} is hidden in this look`);
    }
    for (let i = 0; i < n; i++) {
      const url = await page.evaluate(([l, t]) => window.__lumenTest.renderLook(l, 1920, 1080, t), [look, i / LOOP_FPS]);
      writeFileSync(join(dir, `${i}.jpg`), Buffer.from(url.split(",")[1], "base64"));
    }
    writeFileSync(join(dir, "loop.json"), key);
    console.log(`      loop-${name}  ${n} frames`);
  }
}

/** A segment of a loop's frames: `seconds` long, starting `from` seconds into the loop. */
function loopSegment(name, loop, seconds, extra = {}, from = 0) {
  const frames = [];
  for (let i = 0; i < Math.round(seconds * LOOP_FPS); i++) frames.push({ t: +(i / LOOP_FPS).toFixed(4), f: `loop-${loop}/${i + Math.round(from * LOOP_FPS)}.jpg` });
  writeSegment({ name, layout: "full", duration: seconds, frames, captions: [], titles: [], ...extra });
  console.log(`      ${name}  ${seconds.toFixed(1)} s`);
}

if (wants("hook")) {
  console.log("  hook");
  const stage = await openStage({ kind: "desktop" });
  try {
    await renderLoops(stage.page);
    must(!stage.errors.length, `hook: page errors: ${stage.errors.join(" | ")}`);
  } finally {
    await stage.browser.close();
  }
  // 0:00, 20 s: what Lumen Forge is, in three lines, then the title.
  loopSegment("hook-1", "dive", 5, { captions: [{ t0: 0.7, t1: 4.7, text: "Lumen Forge makes pictures, still or moving." }] });
  loopSegment("hook-2", "orbs", 5, { captions: [{ t0: 0.3, t1: 4.7, text: "Pick a starting point, and it shows you **twelve variations** of it." }] });
  loopSegment("hook-3", "sweep", 4.5, { captions: [{ t0: 0.3, t1: 4.2, text: "Keep the one you like, and go again." }] });
  loopSegment("hook-4", "julia", 5.5, { titles: [{ t0: 0.5, t1: 5.1, text: "Lumen Forge", sub: "Getting started" }] });
  // 12 s: the address.
  loopSegment("url", "rain", 12, {
    titles: [{ t0: 0.5, t1: 11.6, text: "mediamanipulation.com/lumen", sub: "Open it in any current browser. Nothing to install, no sign-in." }],
  });
  // 6 s: the end.
  loopSegment("end", "sweep", 6, { titles: [{ t0: 0.3, t1: 6, text: "mediamanipulation.com/lumen", sub: "The manual explains everything else: press **?** in the app." }] });
}

// ---------------------------------------------------------------------------------------------
// The Windows installer: two of the pictures taken by hand for the manual, 9 s each.
// ---------------------------------------------------------------------------------------------
if (wants("install")) {
  console.log("  install");
  const still = (name, file, text) => {
    writeSegment({ name, layout: "still", duration: 9, frames: [{ t: 0, f: `@win/${file}` }], captions: [{ t0: 0.4, t1: 8.7, text }], titles: [] });
    console.log(`      ${name}  9.0 s`);
  };
  still("install-1", "win-welcome.png", "On Windows there's also an app. Of its two installers, pick the **setup program** (.exe), unless you're installing for everyone who uses the PC.");
  still("install-2", "win-finished.png", "It installs for you alone and asks for no administrator permission. Leave **Run Lumen Forge** ticked and click **Finish**.");
}

// ---------------------------------------------------------------------------------------------
// The nine forges, and what a look is. 55 s.
// ---------------------------------------------------------------------------------------------
await session("forges", { kind: "desktop" }, async ({ page, rec, d }) => {
  await d.glide([520, 300], { ms: 10 });
  await d.sleep(300);
  rec.begin("forges", "desktop");
  rec.say("Every picture comes from a **forge**: a small picture-making machine with a style of its own.");
  await d.sleep(900);
  await d.glide(tab(page, "Gradient Lab"));
  await d.glide(tab(page, "Studio Forge"), { ms: 2200 });
  await rec.at(5.5);
  for (const [i, [name, blurb]] of FORGES.entries()) {
    await d.click(tab(page, name), { before: 120, after: 0 });
    rec.say(`**${name}** · ${blurb}`);
    must((await page.locator(".topbar .effects button.on").textContent())?.trim() === name, `forges: ${name}'s tab isn't lit`);
    await rec.at(5.5 + (i + 1) * 3.7);
  }
  // Animation Forge and Studio Forge set the clock going; stop it for the still looks.
  await page.evaluate(() => window.__lumenTest.clock.pause());
  rec.say("A picture made by a forge is called a **look**. A look is a recipe: the forge, plus the setting of each of its **dials**.");
  await d.click(tab(page, "Spheroid Forge"), { after: 900 });
  await slide(page, d, `${param("Count")} input[type=range]`, 40, 1800);
  await d.sleep(500);
  await slide(page, d, `${param("Size")} input[type=range]`, 1.6, 1500);
  await rec.at(47.3);
  rec.say("Because it's a recipe and not a fixed picture, Lumen Forge can draw it at any size, up to 8,192 pixels across.");
  await slide(page, d, `${param("Size variance")} input[type=range]`, 0.95, 1400);
  await d.sleep(500);
  await slide(page, d, `${param("Count")} input[type=range]`, 18, 1800);
  await rec.at(55);
  await rec.end();
});

// ---------------------------------------------------------------------------------------------
// A tour of the screen. 70 s.
// ---------------------------------------------------------------------------------------------
await session("tour", { kind: "desktop" }, async ({ page, rec, d }) => {
  // Two looks adopted beforehand, so that the lineage strip has something in it.
  await mutation(page, 2).click();
  await settle(page);
  await mutation(page, 5).click();
  // The click leaves the keyboard focus on the tile, which would show its ★ and ⬇.
  await page.evaluate(() => document.activeElement?.blur());
  await settle(page);
  await d.glide([700, 420], { ms: 10 });
  await d.sleep(600);
  must((await page.locator(".lineage .ancestor").count()) === 2, "tour: the lineage doesn't hold 2 looks");

  rec.begin("tour", "desktop");
  rec.say("The **top bar**: the nine forges, the Library, Undo and Redo, the Format, **Export**, and **?** for the manual.");
  await d.sleep(500);
  await d.outline(".topbar", { pad: -3 });
  await d.glide(tab(page, "Gradient Lab"));
  await d.glide(".topbar .manual-btn", { ms: 3200 });
  await rec.at(9);

  rec.say("The **main image**: the look you're working on. Everything you change shows here first.");
  await d.outline(".center");
  await d.glide(".center", { ms: 900 });
  await rec.at(15);

  rec.say("Around it, the **ring**: twelve **mutations** of the main image, each a copy with some dials changed at random.");
  await d.outline(".stage");
  await rec.at(22.5);

  rec.say("They run clockwise from the gentlest, at the top left, to the wildest. The bar under each tile shows how far it strays.");
  await d.clear();
  for (let n = 1; n <= 12; n++) await d.glide(mutation(page, n), { ms: n === 1 ? 700 : 470 });
  await rec.at(32);

  rec.say("The **inspector**: every dial of the look, and the buttons that grow the ring.");
  await d.outline(".inspector", { pad: -3 });
  await d.glide(".inspector", { at: [0.5, 0.6] });
  for (const dy of [60, 80, 100, 100, 80, 60]) {
    await page.mouse.wheel(0, dy);
    await d.sleep(180);
  }
  await d.sleep(900);
  for (const dy of [-120, -160, -120, -80]) {
    await page.mouse.wheel(0, dy);
    await d.sleep(180);
  }
  await rec.at(40);

  rec.say("**Gentle–Wild** sets how far the mutations stray. Toward Wild they're bolder; toward Gentle they fine-tune.");
  await d.outline(".strength");
  const strength = ".strength input[type=range]";
  await slide(page, d, strength, 0.95, 1300);
  await d.sleep(1700);
  await slide(page, d, strength, 0.12, 1500);
  await d.sleep(1500);
  await slide(page, d, strength, 0.5, 900);
  await rec.at(49.5);

  rec.say("The **lineage strip** collects the looks you adopted from, oldest on the left. Click one to go back to it.");
  await d.outline(".lineage");
  await d.glide(page.locator(".lineage .ancestor").first(), { ms: 900 });
  await rec.at(56.5);

  rec.say("The **Library rail**: **▦** opens your saved looks, and **☆** saves the main image.");
  await d.outline(".lib-rail");
  await d.glide(".lib-open", { ms: 900 });
  await d.sleep(900);
  await d.glide(".lib-save", { ms: 600 });
  await rec.at(63);

  rec.say("Drag the main image, or turn the mouse wheel over it. A hint along its bottom edge says what that does in each forge.");
  await d.clear();
  const c = await page.locator(".center").boundingBox();
  const mid = [c.x + c.width / 2, c.y + c.height / 2];
  await d.drag(mid, [mid[0] - 110, mid[1] - 60], { ms: 1300 });
  await d.sleep(400);
  for (let i = 0; i < 6; i++) {
    await page.mouse.wheel(0, -100);
    await d.sleep(160);
  }
  await d.sleep(500);
  for (let i = 0; i < 6; i++) {
    await page.mouse.wheel(0, 100);
    await d.sleep(160);
  }
  await rec.at(70);
  await rec.end();
});

// ---------------------------------------------------------------------------------------------
// Your first look, in eight steps (manual/chapters/first-look.md). 185 s.
// ---------------------------------------------------------------------------------------------
await session("walk", { kind: "desktop" }, async ({ page, rec, d }) => {
  const LAYOUT = param("Layout");
  const ring = () => page.evaluate(() => JSON.stringify(window.__lumenTest.ring()));
  const fresh = async (was, what) => {
    await page.waitForFunction((w) => JSON.stringify(window.__lumenTest.ring()) !== w, was, { timeout: 5000 }).catch(() => must(false, `walk: ${what}: the ring didn't change`));
  };
  await d.glide([700, 430], { ms: 10 });
  await d.sleep(500);

  rec.begin("walk", "desktop");
  rec.say("Now make a look from start to finish, in eight steps.");
  await rec.at(6);

  // Step 1
  rec.say("**Step 1 · Pick a forge.** Click **Spheroid Forge** in the top bar, or press **2**.");
  await d.sleep(1200);
  await d.click(tab(page, "Spheroid Forge"));
  must((await page.locator(".topbar .effects button.on").textContent())?.trim() === "Spheroid Forge", "walk: Spheroid Forge's tab isn't lit");
  await rec.at(13);
  rec.say("It opens on its starting look, a scatter of golden orbs, with a ring of twelve mutations around it.");
  await d.glide(".center", { ms: 1100 });
  await rec.at(20);

  // Step 2
  rec.say("**Step 2 · Grow a fresh ring.** If none of the twelve appeals, click **Mutate again**, or press **Space**.");
  let was = await ring();
  await d.sleep(1500);
  await d.click(mutateAgain);
  await fresh(was, "step 2");
  await rec.at(28);
  await d.click(mutateAgain, { before: 80 });
  await rec.at(31.5);
  rec.say("The main image stays as it was. Only the ring changes, so do it as often as you like.");
  await d.sleep(1800);
  await d.click(mutateAgain, { before: 80 });
  await rec.at(42);

  // Step 3
  rec.say("**Step 3 · Adopt a tile.** Click a tile that catches your eye. It becomes the main image…");
  await d.sleep(1600);
  const third = await page.evaluate(() => JSON.stringify(window.__lumenTest.ring()[2]));
  await d.click(mutation(page, 3));
  await d.glide([1010, 715], { ms: 700 });
  await rec.at(50);
  rec.say("…and a new ring grows around it. The look it replaced goes into the **lineage strip**.");
  must((await page.locator(".lineage .ancestor").count()) === 1, "walk: step 3: the lineage doesn't hold 1 look");
  await d.outline(".lineage .ancestor");
  await rec.at(56.5);
  rec.say("Carry on from there: adopt, look at the new ring, adopt again.");
  await d.clear();
  await d.click(mutation(page, 6));
  await d.glide([1010, 715], { ms: 700 });
  await rec.at(63.5);
  rec.say("Changed your mind? **Undo**, or **Ctrl+Z**, brings back the main image you had.");
  await d.sleep(900);
  await d.click(".history button[title^='Undo']");
  must(await page.waitForFunction((t) => JSON.stringify(JSON.parse(localStorage.getItem("lumen.session")).genomes.spheroids) === t, third, { timeout: 3000 }).then(() => true, () => false), "walk: step 3: Undo didn't bring back the third tile's look");
  await rec.at(72);

  // Step 4
  rec.say("**Step 4 · Change a dial.** Mutations change dials at random. You can also set a dial yourself.");
  await d.glide(`${LAYOUT} label`, { ms: 1300 });
  await rec.at(79);
  rec.say("In the inspector, find **Layout** and click **Grid**. The orbs line up in rows and columns.");
  await d.outline(`${LAYOUT} .seg`);
  await d.sleep(1100);
  await d.click(`${LAYOUT} button[role=radio]:text-is('Grid')`);
  must((await page.locator(`${LAYOUT} button[aria-checked=true]`).textContent())?.trim() === "Grid", "walk: step 4: Layout isn't Grid");
  await rec.at(87.5);
  rec.say("The ring regrows around the changed main image, so every tile now starts from your change.");
  await d.clear();
  await d.glide(".center", { ms: 1000 });
  await rec.at(94);

  // Step 5
  rec.say("**Step 5 · Lock the dial.** Click the padlock at the right end of the dial's name.");
  await d.sleep(1200);
  await d.click(`${LAYOUT} button.lock`);
  must((await page.locator(`${LAYOUT} button.lock`).getAttribute("aria-pressed")) === "true", "walk: step 5: Layout isn't locked");
  await d.outline(`${LAYOUT} .param-head`);
  await rec.at(102);
  rec.say("The padlock closes and the name turns amber. The ring and **Randomize** now leave Layout alone; you can still change it yourself.");
  await d.glide([1090, 560], { ms: 800 });
  await rec.at(112);

  // Step 6
  rec.say("**Step 6 · Mutate again.** Every tile keeps its orbs in a grid, while colors, sizes and light still vary.");
  await d.clear();
  was = await ring();
  await d.click(mutateAgain);
  await fresh(was, "step 6");
  const layouts = await page.evaluate(() => window.__lumenTest.ring().map((g) => g.params.layout));
  must(layouts.every((l) => l === 1), `walk: step 6: the tiles' Layouts are ${layouts.join(", ")}, not all Grid`);
  await rec.at(119.5);
  await d.click(mutateAgain, { before: 80 });
  await rec.at(124);
  rec.say("Adopt again whenever a tile beats your main image. Keep going until you have a look you like.");
  await d.sleep(1400);
  await d.click(mutation(page, 4));
  await d.glide([1010, 715], { ms: 700 });
  await rec.at(134);

  // Step 7
  rec.say("**Step 7 · Save the look.** Click **☆** in the Library rail, or press **S**.");
  await d.sleep(1200);
  await d.click(".lib-save");
  await page.waitForFunction(() => document.querySelector(".lib-count")?.textContent === "1", null, { timeout: 5000 });
  await d.outline(".lib-count", { pad: 8 });
  await rec.at(141);
  rec.say("Click **▦**, or press **L**, to open the Library. There it is: “Spheroid Forge 1”.");
  await d.clear();
  await d.click(".lib-open");
  await page.locator(".lib-drawer .look").first().waitFor();
  must((await page.locator(".lib-drawer .look-name").allTextContents()).join(", ") === "Spheroid Forge 1", "walk: step 7: the drawer doesn't hold Spheroid Forge 1");
  await d.sleep(600);
  await d.outline(".lib-drawer .look");
  await d.glide(".lib-drawer .look", { ms: 800, at: [0.5, 1.25] });
  await rec.at(149);
  rec.say("The Library keeps the look itself, not a picture of it. Open it later to carry on, or export it at any size.");
  await rec.at(156);
  await d.clear();
  await page.keyboard.press("Escape");
  await rec.at(158);

  // Step 8
  rec.say("**Step 8 · Export a picture.** Click **Export**. Leave **Long edge** at **4K**, and click **Render PNG**.");
  await d.sleep(900);
  await d.click(".export > button.primary", { after: 900 });
  await d.outline(".popover .seg:not(.export-tabs) button.on");
  await d.sleep(1300);
  await d.click(".popover button:has-text('Render PNG')");
  await page.locator(".popover .hint", { hasText: "Saved 4096×4096" }).waitFor({ timeout: 60000 });
  await d.clear();
  await rec.at(171);
  rec.say("“Saved”: in a browser the PNG is in your downloads folder. The Windows app asks where to put it first.");
  await d.glide([760, 430], { ms: 1100 });
  await rec.at(179);
  await page.keyboard.press("Escape");
  rec.say("That's a whole look, from start to finish.");
  await rec.at(185);
  await rec.end();
});

// ---------------------------------------------------------------------------------------------
// The phone: opening it (15 s, plays in "Opening Lumen Forge"), then the same idea by thumb (30 s).
// ---------------------------------------------------------------------------------------------
await session("phone", { kind: "phone" }, async ({ page, rec, d }) => {
  const tiles = await page.locator(".pager-view").boundingBox();
  const y = tiles.y + tiles.height / 2;
  const left = () => d.swipe([330, y], [60, y]);
  const right = () => d.swipe([60, y], [330, y]);
  await d.sleep(4500); // the hint on the main image fades after 4 s

  rec.begin("phone-open", "phone");
  rec.say("On a phone, open the same address in its browser. The screen is made for a thumb: four mutations at a time, the main image, and a bar of buttons.");
  await d.sleep(2600);
  await left();
  await d.sleep(1300);
  await left();
  await rec.at(8);
  rec.say("There's no app to install from an app store. Bookmark the page to come back to it.");
  await d.sleep(1500);
  await right();
  await d.sleep(900);
  await right();
  await rec.at(15);
  await rec.end();

  rec.begin("phone", "phone");
  rec.say("On a phone it's the same idea. Tap a forge chip, then tap a tile to adopt it.");
  await d.sleep(1300);
  await d.tap(".chips button:has-text('Spheroid')", { after: 1500 });
  must((await page.locator(".chips button.on").textContent())?.trim() === "Spheroid", "phone: the Spheroid chip isn't lit");
  await d.tap(".ptile[data-i='2']");
  await rec.at(8.5);
  rec.say("Swipe sideways across the tiles for the other eight.");
  await d.sleep(700);
  await left();
  await d.sleep(1100);
  await left();
  await d.sleep(1100);
  await right();
  await right();
  await rec.at(15.5);
  rec.say("**Mutate** grows a fresh ring, and **☆** saves the look to your Library.");
  await d.sleep(600);
  await d.tap(".bar .mutate", { after: 1700 });
  await d.tap(".bar .save");
  await page.locator(".toast", { hasText: "Saved" }).waitFor({ timeout: 5000 });
  await rec.at(22.5);
  rec.say("**⬇** makes a picture, then **Share image** hands it to the phone's share sheet.");
  // Edge on Windows may not share files; a phone's browser can. Pinned so the screen is the phone's.
  await page.evaluate(() => (navigator.canShare = () => true));
  await d.sleep(600);
  await d.tap(".bar .share");
  await page.locator(".share-ready").waitFor({ timeout: 30000 });
  must((await page.locator(".share-ready").getAttribute("aria-label")) === "Image ready", "phone: the bar isn't Image ready");
  await rec.at(30);
  await rec.end();
});

// ---------------------------------------------------------------------------------------------
// Where to go next: looks can move. 9 s.
// ---------------------------------------------------------------------------------------------
await session("play", { kind: "desktop" }, async ({ page, rec, d }) => {
  await page.evaluate(() => {
    const t = window.__lumenTest;
    const l = t.defaultLook("textures");
    t.open({ ...l, params: { ...l.params, mDive: 1, loop: 10 } });
  });
  await settle(page);
  await d.glide([980, 300], { ms: 10 });
  await d.sleep(500);
  rec.begin("play", "desktop");
  rec.say("One more thing: looks can move. Turn up a **Motion** dial and press **Play**.");
  await d.sleep(1500);
  await d.click(".center button.play");
  must(await page.evaluate(() => window.__lumenTest.clock.playing()), "play: nothing is playing");
  await d.glide([1010, 715], { ms: 900 });
  await rec.at(9);
  await rec.end();
});

console.log("  recorded");
