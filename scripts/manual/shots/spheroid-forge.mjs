// Shots for "Spheroid Forge" (manual/chapters/spheroid-forge.md): a gallery of looks, the forge's
// section of the inspector (in a taller window, as it doesn't fit in 900 px), and the Motion section
// with Float set. Its dial strips and clips come from the strips and clips jobs. See
// scripts/manual-shots.mjs for the shape.
import { activeTab, clickTab, FIGURE, hideFigure, sessionShows, showFigure, textOf } from "../ui.mjs";
import { PALETTES } from "./color.mjs";

/** A dial's row in the inspector, by its label. */
const dial = (label) => `.inspector .param:has(label:text-is('${label}'))`;
/** The inspector's section with this heading. */
const section = (heading) => `.inspector > section:has(> .section-head > h3:text-is('${heading}'))`;
const FORGE = section("Spheroid Forge");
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

/** The gallery: the starting look, then five others, each the starting look with a few dials and
 *  its colors changed. [label, params, palette]. */
const GALLERY = [
  ["The starting look", {}, "Gold leaf"],
  ["Grid of 36, Sequence, Black", { count: 36, layout: 1, colorMode: 3, bgMode: 2, sizeVar: 0.2 }, "Spectrum"],
  ["Orbit of 24, Iridescent", { count: 24, layout: 2, colorMode: 2, size: 1.3, sizeVar: 0, bgDim: 0.85 }, "Neon"],
  ["Cluster, Glass 0.85", { count: 20, layout: 3, glass: 0.85, refract: 1, bgDim: 0.2, size: 1.2 }, "Lagoon"],
  ["Shade map on a pale Solid", { count: 8, colorMode: 1, size: 1.5, bgMode: 1, bgColor: [0.85, 0.85, 0.87], shadow: 0.9 }, "Chrome"],
  ["Three orbs, low light", { count: 3, size: 2.2, sizeVar: 0.3, lightEl: 12, rim: 1, ambient: 0.05 }, "Ember"],
];

export default [
  {
    device: "desktop",
    shots: [
      {
        id: "spheroids-gallery",
        setup: async (page) => {
          await clickTab(page, "Spheroid Forge");
          const start = await page.evaluate(() => window.__lumenTest.defaultLook("spheroids"));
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
          return (n === 6 && (await activeTab(page)) === "Spheroid Forge") || `${n} pictures in ${await activeTab(page)}`;
        },
      },
      {
        id: "spheroids-motion",
        // Float set to 1 with its slider, the way the chapter says.
        setup: async (page) => {
          await hideFigure(page);
          const float = page.locator(`${dial("Float")} input[type=range]`);
          await float.fill("1");
          await float.blur();
          await scrollTo(page, ".inspector .motion-section");
        },
        clip: ".inspector .motion-section",
        margin: 0,
        // 1 Float, 2 Light circles.
        markers: ["Float", "Light circles"].map(rowMarker),
        check: async (page) => {
          const labels = await page.$$eval(".inspector .motion-section .param label", (ls) => ls.map((l) => l.textContent).join(", "));
          const float = await textOf(page, `${dial("Float")} .val`);
          if (labels !== "Loop length, Mode, Float, Light circles" || float !== "1.00") return `Motion holds ${labels}, Float ${float}`;
          return sessionShows(page, (s) => s.genomes.spheroids.params.mFloat === 1, null, "the look's Float isn't 1");
        },
      },
    ],
  },
  {
    // The section is about 1,130 px tall: a 1,300 px window shows all of it.
    device: "desktop",
    viewport: { width: 1440, height: 1300 },
    shots: [
      {
        id: "spheroids-panel",
        setup: async (page) => {
          await clickTab(page, "Spheroid Forge");
          await scrollTo(page, FORGE);
        },
        clip: FORGE,
        margin: 0,
        // 1 Count (the orbs: Count to Orbit spin), 2 Coloring, 3 Light angle (the light: Light
        // angle to Rim glow), 4 Glass (Glass, Refraction, Shadow), 5 Background (Background,
        // Backdrop color, Backdrop dim).
        markers: ["Count", "Coloring", "Light angle", "Glass", "Background"].map(rowMarker),
        check: async (page) => {
          const labels = await page.$$eval(`${FORGE} .param label`, (ls) => ls.map((l) => l.textContent).join(", "));
          const want =
            "Count, Layout, Size, Size variance, Orbit spin, Coloring, Light angle, Light height, Ambient, Highlight, Gloss, Rim glow, Glass, Refraction, Shadow, Background, Backdrop color, Backdrop dim";
          if (labels !== want) return `the section holds ${labels}`;
          const locks = await page.locator(`${FORGE} .param button.lock`).count();
          return locks === 18 || `${locks} padlocks, not 18`;
        },
      },
    ],
  },
];
