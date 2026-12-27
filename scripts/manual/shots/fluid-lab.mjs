// Shots for "Fluid Lab" (manual/chapters/fluid-lab.md): the screen after a stir, a tile before and
// after it's adopted (tiles draw through your fluid, so a tile's material shows only once adopted),
// one stroke with a thin, the starting and a wide brush, the "Stir log full" hint, a gallery of
// stirred looks, the forge's section of the inspector (in a taller window), and the phone's More
// sheet. The material clips and the three dial strips come from the clips and strips jobs. See
// scripts/manual-shots.mjs for the shape.
//
// Stirring goes through the mouse, as the chapter tells the reader, except where a figure needs a
// stir that would take minutes (the full log) or several looks in a row (the gallery): those open
// looks whose stirs are made here, through the #test hook. A stir settles 3 s after its last
// stroke, so each setup waits for the live simulation to settle.
import { settle } from "../capture.mjs";
import { activeChip, activeTab, clickTab, FIGURE, hideFigure, session, showFigure, textOf } from "../ui.mjs";
import { PALETTES } from "./color.mjs";

/** A dial's row in the inspector, by its label. */
const dial = (label) => `.inspector .param:has(label:text-is('${label}'))`;
/** The inspector's section with this heading. */
const section = (heading) => `.inspector > section:has(> .section-head > h3:text-is('${heading}'))`;
const FORGE = section("Fluid Lab");
const CLEAR = ".inspector .mutation button:text-is('Clear stir')";
const UNDO = ".topbar .history button[title='Undo (Ctrl+Z)']";
/** A material's button, on the desktop or in the phone's More sheet. */
const material = (name) => `.materials button:text-is('${name}')`;
/** Scrolls the inspector so the first match of sel is at the top of it. */
const scrollTo = (page, sel) => page.locator(sel).first().evaluate((e) => e.scrollIntoView({ block: "start" }));
/** A marker on a dial's row, in a column just left of the values, so the markers line up. */
const rowMarker = (label) => ({ sel: `${dial(label)} .param-head`, at: "right", dx: -80 });
/** The labels of the dials a part of the inspector shows, joined by ", ". */
const labelsIn = (page, sel) => page.$$eval(`${sel} .param label`, (ls) => ls.map((l) => l.textContent).join(", "));
/** A palette's gradient, as a look holds it. */
function palette(name) {
  const hexes = PALETTES.find(([n]) => n === name)[1];
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  return { stops: hexes.map((h, i) => ({ pos: i / (hexes.length - 1), color: rgb(h) })) };
}
/** The five material dials of each material (src/effects/materials.ts). */
const MATERIALS = {
  Water: { thickness: 0, response: 0, memory: 0, yield: 0, spring: 0 },
  Honey: { thickness: 0.85, response: 0, memory: 0, yield: 0, spring: 0 },
  Ketchup: { thickness: 0.55, response: -0.7, memory: 0.7, yield: 0.35, spring: 0 },
  Oobleck: { thickness: 0.6, response: 1, memory: 0, yield: 0.32, spring: 0 },
  Toothpaste: { thickness: 0.3, response: -1, memory: 0, yield: 0.6, spring: 0 },
  Slime: { thickness: 0.3, response: -0.2, memory: 0.3, yield: 0, spring: 0.4 },
};
const MATERIAL_KEYS = Object.keys(MATERIALS.Water);

/** Waits until the live simulation has played and settled what it was given, then for the views
 *  to finish drawing it. */
async function fluidSettled(page) {
  await page.waitForTimeout(300); // the new target reaches the simulation after a render
  await page.evaluate(() => window.__lumenTest.liveHost().settled());
  await settle(page);
}

/** Drags across the main image along path(u), u from 0 to 1, over `seconds`: one stroke. path
 *  gives [fx, fy] in 0..1 of the image box, from its top-left corner. */
async function stroke(page, path, seconds) {
  const b = await page.locator(".center").boundingBox();
  const at = (u) => [b.x + b.width * path(u)[0], b.y + b.height * path(u)[1]];
  await page.mouse.move(...at(0));
  await page.mouse.down();
  const t0 = Date.now();
  for (;;) {
    const u = (Date.now() - t0) / (seconds * 1000);
    if (u >= 1) break;
    await page.mouse.move(...at(u));
    await page.waitForTimeout(12);
  }
  await page.mouse.move(...at(1));
  await page.mouse.up();
  await page.mouse.move(700, 880); // off the image, so its hint fades
}
/** Turns the mouse wheel over the main image, a notch of `delta` at a time, until the Brush size
 *  the panel shows passes done(value); at most 40 notches. */
async function wheelBrush(page, delta, done) {
  const b = await page.locator(".center").boundingBox();
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  for (let k = 0; k < 40; k++) {
    if (done(parseFloat(await textOf(page, `${dial("Brush size")} .val`)))) return;
    await page.mouse.wheel(0, delta);
    await page.waitForTimeout(60);
  }
  throw new Error(`the wheel left Brush size at ${await textOf(page, `${dial("Brush size")} .val`)}`);
}
/** A figure eight over the middle of the image. */
const eight = (u) => [0.5 + 0.3 * Math.sin(2 * Math.PI * u), 0.5 + 0.25 * Math.sin(4 * Math.PI * u)];
/** A wave from left to right, its middle at height y (0 top, 1 bottom). */
const wave = (y) => (u) => [0.12 + 0.76 * u, y + 0.08 * Math.sin(2 * Math.PI * u)];

/** The stir log (decoded) the saved session holds for Fluid Lab. */
const savedStrokes = (page) =>
  page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem("lumen.session") || "null");
    return window.__lumenTest.stir.decodeStir(s?.genomes.fluid.params.stir).strokes.map((k) => ({ radius: k.radius, n: k.pts.length }));
  });

/**
 * Stir logs made in the page, for figures that can't be stirred by hand in a shot: each path is
 * [[fx, fy] in 0..1 from the top-left, …] sampled once per tick (60 a second), as a stroke records
 * the pointer. Returns the encoded log.
 */
function makeStir(page, strokes) {
  return page.evaluate((strokes) => {
    const T = window.__lumenTest;
    const log = strokes.map(({ path, ticks, radius = 0.05, gap = 30 }) => {
      const pts = [];
      for (let i = 0; i < ticks; i++) {
        const u = i / (ticks - 1);
        const [fx, fy] = new Function("u", `return (${path})(u)`)(u);
        pts.push([fx, 1 - fy]); // uv: y runs up
      }
      return { gap, radius, pts };
    });
    return T.stir.encodeStir({ strokes: log });
  }, strokes.map((s) => ({ ...s, path: s.path.toString() })));
}

/** The gallery: the starting look, then five stirred looks, each the starting look with a
 *  material, a dial or two and its colors changed. [label, material, params, palette, strokes]. */
const GALLERY = [
  ["The starting look, not stirred", null, {}, "Lagoon", []],
  ["Water, two crossing strokes", "Water", {}, "Neon", [
    { path: (u) => [0.15 + 0.7 * u, 0.3 + 0.4 * u], ticks: 150 },
    { path: (u) => [0.85 - 0.7 * u, 0.3 + 0.4 * u], ticks: 150 },
  ]],
  ["Honey, Blob size 6", "Honey", { blobSize: 6 }, "Ember", [
    { path: (u) => [0.15 + 0.7 * u, 0.5 + 0.25 * Math.sin(2 * Math.PI * u)], ticks: 200, radius: 0.08 },
  ]],
  ["Slime, Softness 0", "Slime", { softness: 0 }, "Aurora", [
    { path: (u) => [0.5 + 0.28 * Math.cos(2 * Math.PI * u), 0.5 + 0.28 * Math.sin(2 * Math.PI * u)], ticks: 240, radius: 0.07 },
  ]],
  ["Ketchup, Contrast 2.5", "Ketchup", { contrast: 2.5 }, "Gold leaf", [
    { path: (u) => [0.15 + 0.7 * u, 0.25 + 0.5 * Math.abs(((u * 4) % 2) - 1)], ticks: 200, radius: 0.06 },
  ]],
  ["Water, Blob size 1.5, a spiral", "Water", { blobSize: 1.5, softness: 0.6 }, "Moss", [
    { path: (u) => [0.5 + 0.38 * (1 - u) * Math.cos(5 * Math.PI * u), 0.5 + 0.38 * (1 - u) * Math.sin(5 * Math.PI * u)], ticks: 240, radius: 0.06 },
  ]],
];

/** A stir that fills the log: 30 slow strokes of 6 s each (10,800 ticks), each a short drift across
 *  a different part of the image, so the picture is only smeared, not mixed through. */
const FULL = Array.from({ length: 30 }, (_, k) => {
  const x = 0.15 + 0.7 * ((k % 6) / 5), y = 0.15 + 0.7 * (Math.floor(k / 6) / 4);
  return { path: `(u) => [${x} + 0.08 * u, ${y} + 0.04 * Math.sin(3.14159 * u)]`, ticks: 360, radius: 0.04 };
});

export default [
  {
    device: "desktop",
    shots: [
      {
        id: "fluid-stirred",
        // Fluid Lab from its tab, stirred once with a figure-eight drag.
        setup: async (page) => {
          await clickTab(page, "Fluid Lab");
          await settle(page);
          await stroke(page, eight, 2.5);
          await fluidSettled(page);
        },
        // 1 the stirred main image, 2 a tile of the ring (the same stir, other blobs and colors),
        // 3 Clear stir, 4 Undo.
        markers: [{ sel: ".center", at: "bottom-left" }, { sel: ".mutant", at: "top-left" }, { sel: CLEAR, at: "right", dx: 45 }, { sel: UNDO, dx: -36 }],
        check: async (page) => {
          if ((await activeTab(page)) !== "Fluid Lab") return `the active tab is ${await activeTab(page)}`;
          const strokes = await savedStrokes(page);
          if (strokes.length !== 1) return `the look holds ${strokes.length} strokes, not 1`;
          if (await page.locator(CLEAR).isDisabled()) return "Clear stir is grayed out";
          return (await page.locator(UNDO).isEnabled()) || "Undo is grayed out";
        },
      },
      {
        id: "fluid-adopt",
        // The tile whose material differs most from the main image's, and the main image once that
        // tile is adopted: the stir replayed in the tile's material.
        setup: async (page) => {
          const main = (await session(page)).genomes.fluid.params;
          const ring = await page.evaluate(() => window.__lumenTest.ring());
          let best = -1, i = 0;
          ring.forEach((g, k) => {
            const d = MATERIAL_KEYS.reduce((n, key) => n + Math.abs(g.params[key] - main[key]), 0);
            if (d > best) [best, i] = [d, k];
          });
          const before = await page.locator(".mutant canvas").nth(i).evaluate((c) => c.toDataURL("image/png"));
          await page.evaluate((m) => (window.__manualTile = m), { i, params: ring[i].params });
          await page.locator(".mutant .adopt").nth(i).click();
          await fluidSettled(page);
          const after = await page.locator(".center canvas").evaluate((c) => c.toDataURL("image/png"));
          await showFigure(page, { images: [before, after], labels: [`Tile ${i + 1} in the ring`, "The same tile, adopted"], size: 340 });
        },
        clip: FIGURE,
        margin: 0,
        format: "jpeg",
        check: async (page) => {
          const tile = await page.evaluate(() => window.__manualTile);
          const p = (await session(page)).genomes.fluid.params;
          if (!MATERIAL_KEYS.every((k) => p[k] === tile.params[k])) return "the main image hasn't the tile's material";
          if (p.stir !== tile.params.stir) return "the stir changed";
          // The chapter says the tile's material is near Slime.
          const caption = await textOf(page, `${FORGE} .materials .caption`);
          if (caption !== "Closest: Slime") return `the adopted tile's caption reads ${caption}`;
          const n = await page.locator(`${FIGURE} img`).count();
          return n === 2 || `${n} pictures`;
        },
      },
      {
        id: "fluid-brush",
        // Undo takes the adopted tile back; then the same wave stirred into the still fluid three
        // times, Clear stir between: with the starting brush, a thin one (the wheel turned toward
        // you) and a wide one (turned away).
        setup: async (page) => {
          await hideFigure(page);
          await page.locator(UNDO).click();
          await fluidSettled(page);
          const brushed = async (delta, done) => {
            await page.locator(CLEAR).click();
            await fluidSettled(page);
            if (delta) await wheelBrush(page, delta, done);
            const brush = await textOf(page, `${dial("Brush size")} .val`);
            await stroke(page, wave(0.5), 1.6);
            await fluidSettled(page);
            const strokes = await savedStrokes(page);
            return { brush, strokes, url: await page.locator(".center canvas").evaluate((c) => c.toDataURL("image/png")) };
          };
          const start = await brushed(0);
          const thin = await brushed(120, (v) => v <= 0.025);
          const wide = await brushed(-120, (v) => v >= 0.15);
          const all = [thin, start, wide];
          await page.evaluate((s) => (window.__manualBrushes = s), all.map((b) => b.strokes));
          await showFigure(page, { images: all.map((b) => b.url), labels: all.map((b) => `Brush size ${b.brush}`), size: 300 });
        },
        clip: FIGURE,
        margin: 0,
        format: "jpeg",
        check: async (page) => {
          const [thin, start, wide] = await page.evaluate(() => window.__manualBrushes);
          const radii = [thin, start, wide].map((s) => s.map((k) => k.radius.toFixed(3)).join("+")).join(", ");
          const ok = [thin, start, wide].every((s) => s.length === 1) && thin[0].radius <= 0.026 && Math.abs(start[0].radius - 0.05) < 0.001 && wide[0].radius >= 0.149;
          if (!ok) return `the strokes' brushes are ${radii}`;
          const p = (await session(page)).genomes.fluid.params;
          if (!MATERIAL_KEYS.every((k) => p[k] === [0.3, 0, 0, 0, 0][MATERIAL_KEYS.indexOf(k)])) return "the material dials aren't the starting look's";
          const n = await page.locator(`${FIGURE} img`).count();
          return n === 3 || `${n} pictures`;
        },
      },
      {
        id: "fluid-full",
        // A look whose stir fills the log, opened through the hook (stirring it by hand would take
        // three minutes): the hint says so and stays up.
        setup: async (page) => {
          await hideFigure(page);
          const stir = await makeStir(page, FULL);
          await page.evaluate((stir) => {
            const look = window.__lumenTest.defaultLook("fluid");
            window.__lumenTest.open({ ...look, params: { ...look.params, ...{ thickness: 0.85, response: 0, memory: 0, yield: 0, spring: 0 }, stir } });
          }, stir);
          await fluidSettled(page);
        },
        clip: ".center",
        margin: 0,
        // 1 the hint.
        markers: [{ sel: ".center .nav-hint", at: "left", dx: -30 }],
        check: async (page) => {
          const hint = await textOf(page, ".center .nav-hint");
          if (hint !== "Stir log full · Clear stir to start over") return `the hint reads ${hint}`;
          const n = (await savedStrokes(page)).reduce((t, s) => t + s.n, 0);
          if (n !== 10800) return `the log holds ${n} ticks`;
          return (await page.evaluate(() => window.__lumenTest.liveHost().full)) || "the simulation doesn't say the log is full";
        },
      },
      {
        id: "fluid-gallery",
        setup: async (page) => {
          const images = [];
          for (const [, mat, params, pal, strokes] of GALLERY) {
            const stir = strokes.length ? await makeStir(page, strokes) : "";
            await page.evaluate((look) => {
              const start = window.__lumenTest.defaultLook("fluid");
              window.__lumenTest.open({ ...start, params: { ...start.params, ...look.params, stir: look.stir }, gradient: look.gradient });
            }, { params: { ...(mat ? MATERIALS[mat] : {}), ...params }, stir, gradient: palette(pal) });
            await fluidSettled(page);
            images.push(await page.locator(".center canvas").evaluate((c) => c.toDataURL("image/png")));
          }
          await showFigure(page, { images, labels: GALLERY.map(([label, , , pal]) => `${label}; ${pal}`), size: 270, perRow: 3 });
        },
        clip: FIGURE,
        margin: 0,
        format: "jpeg",
        check: async (page) => {
          const n = await page.locator(`${FIGURE} img`).count();
          return (n === 6 && (await activeTab(page)) === "Fluid Lab") || `${n} pictures in ${await activeTab(page)}`;
        },
      },
    ],
  },
  {
    // The section and the Motion section below it are taller than a 900 px window.
    device: "desktop",
    viewport: { width: 1440, height: 1300 },
    shots: [
      {
        id: "fluid-panel",
        setup: async (page) => {
          await clickTab(page, "Fluid Lab");
          await scrollTo(page, FORGE);
        },
        clip: FORGE,
        margin: 0,
        // 1 the material buttons, 2 the "Closest:" caption, 3 Thickness (the five material dials),
        // 4 Blob size (Blob size, Softness, Contrast), 5 Brush size (no padlock).
        markers: [
          { sel: `${FORGE} .materials .seg`, at: "right", dx: 6 },
          { sel: `${FORGE} .materials .caption`, at: "left", dx: 110 },
          rowMarker("Thickness"),
          rowMarker("Blob size"),
          rowMarker("Brush size"),
        ],
        check: async (page) => {
          const labels = await labelsIn(page, FORGE);
          const want = "Thickness, Stir response, Memory, Yield, Springiness, Blob size, Softness, Contrast, Brush size";
          if (labels !== want) return `the section holds ${labels}`;
          const buttons = await page.$$eval(`${FORGE} .materials button`, (bs) => bs.map((b) => b.textContent + (b.classList.contains("on") ? "*" : "")).join(" "));
          if (buttons !== "Water* Honey Ketchup Oobleck Toothpaste Slime") return `the buttons are ${buttons}`;
          const caption = await textOf(page, `${FORGE} .materials .caption`);
          if (caption !== "Closest: Water") return `the caption reads ${caption}`;
          const locks = await page.locator(`${FORGE} .param button.lock`).count();
          return locks === 8 || `${locks} padlocks, not 8`;
        },
      },
    ],
  },
  {
    device: "phone",
    shots: [
      {
        id: "fluid-phone",
        // Fluid Lab on a phone, stirred (a look opened through the hook), with the More sheet open
        // at its Material buttons.
        setup: async (page) => {
          await page.locator(".chips button", { hasText: "Fluid" }).tap();
          await settle(page);
          const stir = await makeStir(page, [GALLERY[1][4][0]]);
          await page.evaluate((stir) => {
            const look = window.__lumenTest.defaultLook("fluid");
            window.__lumenTest.open({ ...look, params: { ...look.params, stir } });
          }, stir);
          await fluidSettled(page);
          await page.locator(".bar .more").tap();
          await page.locator(".sheet[aria-label='More']").waitFor();
          await page.locator(".more-sheet section:has(h3:text-is('Material'))").evaluate((e) => e.scrollIntoView({ block: "end" }));
          await page.waitForTimeout(400);
        },
        // 1 Clear stir, 2 the Material buttons, 3 the "Closest:" caption.
        markers: [
          { sel: ".more-sheet button:text-is('Clear stir')", at: "right" },
          { sel: ".more-sheet .materials .seg", at: "right", dx: 4 },
          { sel: ".more-sheet .materials .caption", at: "left", dx: 110 },
        ],
        check: async (page) => {
          if ((await activeChip(page)) !== "Fluid") return `the lit chip is ${await activeChip(page)}`;
          if (await page.locator(".more-sheet button:text-is('Clear stir')").isDisabled()) return "Clear stir is grayed out";
          const caption = await textOf(page, ".more-sheet .materials .caption");
          return caption === "Closest: Water" || `the caption reads ${caption}`;
        },
      },
    ],
  },
];
