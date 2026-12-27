// Shots for "Fractal Forge" (manual/chapters/fractal-forge.md): a gallery of looks, the forge's
// section of the inspector (in a taller window, as it doesn't fit in 900 px), the Mandelbrot set
// beside the Julia set of the point Julia real and Julia imag name, and the Motion section with
// Julia mode on and Color flow set. Its dial strips and clips come from the strips and clips jobs.
// See scripts/manual-shots.mjs for the shape.
import { activeTab, clickTab, FIGURE, hideFigure, sessionShows, showFigure, textOf } from "../ui.mjs";
import { PALETTES } from "./color.mjs";

/** A dial's row in the inspector, by its label. */
const dial = (label) => `.inspector .param:has(label:text-is('${label}'))`;
/** The inspector's section with this heading. */
const section = (heading) => `.inspector > section:has(> .section-head > h3:text-is('${heading}'))`;
const FORGE = section("Fractal Forge");
/** Scrolls the inspector so the first match of sel is at the top of it. */
const scrollTo = (page, sel) => page.locator(sel).first().evaluate((e) => e.scrollIntoView({ block: "start" }));
/** A marker on a dial's row, in a column just left of the values, so the markers line up. */
const rowMarker = (label) => ({ sel: `${dial(label)} .param-head`, at: "right", dx: -80 });
/** A palette's gradient, as a look holds it. */
function palette(name) {
  const hexes = PALETTES.find(([n]) => n === name)[1];
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  return { stops: hexes.map((h, i) => ({ pos: i / (hexes.length - 1), color: rgb(h) })) };
}
/** The labels of the dials a part of the inspector shows, joined by ", ". */
const labelsIn = (page, sel) => page.$$eval(`${sel} .param label`, (ls) => ls.map((l) => l.textContent).join(", "));

/** The gallery: the starting look, then five others, each the starting look with a few dials and
 *  its colors changed. [label, params, palette]. */
const GALLERY = [
  ["The starting look", {}, "Ember"],
  ["Seahorse valley, Zoom 9", { cx: -0.7453, cy: 0.1127, zoom: 9, iter: 600 }, "Lagoon"],
  ["Julia mode On", { julia: 1, cx: 0, cy: 0, zoom: 0.4 }, "Aurora"],
  ["Burning Ship, Rotation 180", { type: 1, cx: -1.76, cy: -0.03, zoom: 4.5, iter: 500, rot: 180 }, "Ember"],
  ["Power 4, Interior Black", { power: 4, inside: 0, cx: 0, zoom: 0.2 }, "Neon"],
  ["Orbit trap 1, Repeat", { trapMix: 1, wrap: 1, cycles: 3 }, "Spectrum"],
];

/** The Julia figure's picture size, in CSS px, and where the Julia point (Julia real -0.8, Julia
 *  imag 0.156) falls on the Mandelbrot picture: the starting view is 3 units high round -0.5 + 0i. */
const SIZE = 340;
const POINT = { dx: ((-0.8 + 0.5) / 3) * SIZE, dy: (-0.156 / 3) * SIZE };

export default [
  {
    device: "desktop",
    shots: [
      {
        id: "fractals-gallery",
        setup: async (page) => {
          await clickTab(page, "Fractal Forge");
          const start = await page.evaluate(() => window.__lumenTest.defaultLook("fractals"));
          const looks = GALLERY.map(([, params, pal], i) => ({
            ...start,
            params: { ...start.params, ...params },
            gradient: i === 0 ? start.gradient : palette(pal),
          }));
          await showFigure(page, { looks, labels: GALLERY.map(([label, , pal]) => `${label}; ${pal}`), size: 270, perRow: 3 });
        },
        clip: FIGURE,
        margin: 0,
        format: "jpeg",
        check: async (page) => {
          const n = await page.locator(`${FIGURE} img`).count();
          return (n === 6 && (await activeTab(page)) === "Fractal Forge") || `${n} pictures in ${await activeTab(page)}`;
        },
      },
      {
        id: "fractals-julia",
        // The starting look with its Julia point marked, then that point's Julia set: Julia mode
        // on and Center X at 0, so the Julia set is in the middle.
        setup: async (page) => {
          const start = await page.evaluate(() => window.__lumenTest.defaultLook("fractals"));
          const julia = { ...start, params: { ...start.params, julia: 1, cx: 0 } };
          await showFigure(page, { looks: [start, julia], labels: ["The Mandelbrot set", "Julia mode On, Center X 0"], size: SIZE });
        },
        clip: FIGURE,
        margin: 0,
        format: "jpeg",
        // 1 the Julia point on the Mandelbrot set.
        markers: [{ sel: `${FIGURE} figure:nth-child(1) img`, ...POINT }],
        check: async (page) => {
          const p = (await page.evaluate(() => window.__lumenTest.defaultLook("fractals"))).params;
          const n = await page.locator(`${FIGURE} img`).count();
          return (n === 2 && p.jr === -0.8 && p.ji === 0.156 && p.cx === -0.5 && p.cy === 0 && p.zoom === 0) || `${n} pictures; the starting look's point is ${p.jr}, ${p.ji}`;
        },
      },
      {
        id: "fractals-motion",
        // Julia mode turned On in the panel, so Orbit shows; Color flow set to 1 with its slider.
        setup: async (page) => {
          await hideFigure(page);
          await page.locator(`${dial("Julia mode")} .seg button:text-is('On')`).click();
          const flow = page.locator(`${dial("Color flow")} input[type=range]`);
          await flow.fill("1");
          await flow.blur();
          await scrollTo(page, ".inspector .motion-section");
        },
        clip: ".inspector .motion-section",
        margin: 0,
        // 1 Color flow, 2 Orbit.
        markers: ["Color flow", "Orbit"].map(rowMarker),
        check: async (page) => {
          const labels = await labelsIn(page, ".inspector .motion-section");
          const flow = await textOf(page, `${dial("Color flow")} .val`);
          if (labels !== "Loop length, Mode, Color flow, Orbit" || flow !== "1.00") return `Motion holds ${labels}, Color flow ${flow}`;
          return sessionShows(page, (s) => s.genomes.fractals.params.mColor === 1 && s.genomes.fractals.params.julia === 1, null, "the look's Color flow isn't 1 or Julia mode isn't On");
        },
      },
    ],
  },
  {
    // The section is taller than a 900 px window: a 1,300 px window shows all of it.
    device: "desktop",
    viewport: { width: 1440, height: 1300 },
    shots: [
      {
        id: "fractals-panel",
        setup: async (page) => {
          await clickTab(page, "Fractal Forge");
          await scrollTo(page, FORGE);
        },
        clip: FORGE,
        margin: 0,
        // 1 Set (the set: Set, Julia mode, Power, Iterations), 2 Julia real (Julia real, Julia
        // imag), 3 Color cycles (the colors: Color cycles, Color phase, Bands, Interior, Orbit
        // trap), 4 Rotation, 5 Center X (the view: Center X, Center Y, Zoom (log₂), no padlocks).
        markers: ["Set", "Julia real", "Color cycles", "Rotation", "Center X"].map(rowMarker),
        check: async (page) => {
          const labels = await labelsIn(page, FORGE);
          const want = "Set, Julia mode, Power, Iterations, Julia real, Julia imag, Color cycles, Color phase, Bands, Interior, Orbit trap, Rotation, Center X, Center Y, Zoom (log₂)";
          if (labels !== want) return `the section holds ${labels}`;
          const locks = await page.locator(`${FORGE} .param button.lock`).count();
          return locks === 12 || `${locks} padlocks, not 12`;
        },
      },
    ],
  },
];
