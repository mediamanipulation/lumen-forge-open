// Shots for "Gradient Lab" (manual/chapters/gradient-lab.md): a gallery of looks, the forge's section
// of the inspector, a drag of the center, and the Motion section with Flow set. Its dial strips and
// clips come from the strips and clips jobs. See scripts/manual-shots.mjs for the shape.
import { activeTab, FIGURE, hideFigure, session, sessionShows, showFigure, textOf } from "../ui.mjs";
import { PALETTES } from "./color.mjs";

/** A dial's row in the inspector, by its label. */
const dial = (label) => `.inspector .param:has(label:text-is('${label}'))`;
/** The inspector's section with this heading. */
const section = (heading) => `.inspector > section:has(> .section-head > h3:text-is('${heading}'))`;
const FORGE = section("Gradient Lab");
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
  ["The starting look", {}, null],
  ["Linear, Twist 0, Clamp", { shape: 0, twist: 0, repeats: 1, wrap: 0, distort: 0.12, angle: 60 }, "Ember"],
  ["Radial, Repeats 6 on Repeat", { shape: 1, twist: 0, repeats: 6, wrap: 1, distort: 0.5 }, "Lagoon"],
  ["Star, Frequency 7, Twist 4", { shape: 6, freq: 7, twist: 4, repeats: 3, distort: 0.15 }, "Neon"],
  ["Wave, Frequency 6", { shape: 5, freq: 6, twist: 0.4, repeats: 2, distort: 0.3 }, "Moss"],
  ["Diamond, Twist −8, Scale 0.6", { shape: 3, twist: -8, scale: 0.6, repeats: 3, wrap: 1, distort: 0.3 }, "Spectrum"],
];

/** The middle of the main image, in page px, and its height. */
async function middle(page) {
  const b = await page.locator(".center").boundingBox();
  return { x: b.x + b.width / 2, y: b.y + b.height / 2, h: b.height };
}

export default [
  {
    device: "desktop",
    shots: [
      {
        id: "gradient-gallery",
        setup: async (page) => {
          const start = await page.evaluate(() => window.__lumenTest.defaultLook("gradient"));
          const looks = GALLERY.map(([, params, pal]) => ({
            ...start,
            params: { ...start.params, ...params },
            gradient: pal ? palette(pal) : start.gradient,
          }));
          await showFigure(page, { looks, labels: GALLERY.map(([label, , pal]) => (pal ? `${label}; ${pal}` : `${label}; Aurora`)), size: 270, perRow: 3 });
        },
        clip: FIGURE,
        margin: 0,
        format: "jpeg",
        check: async (page) => {
          const n = await page.locator(`${FIGURE} img`).count();
          return (n === 6 && (await activeTab(page)) === "Gradient Lab") || `${n} pictures in ${await activeTab(page)}`;
        },
      },
      {
        id: "gradient-panel",
        setup: async (page) => {
          await hideFigure(page);
          await scrollTo(page, FORGE);
        },
        clip: FORGE,
        margin: 0,
        // 1 Shape (the sweep: Shape, Angle, Scale, Twist), 2 Repeats (the colors: Repeats, Offset,
        // Edges), 3 Distort (Distort, Frequency), 4 Center X (Center X, Center Y, no padlocks).
        markers: ["Shape", "Repeats", "Distort", "Center X"].map(rowMarker),
        check: async (page) => {
          const labels = await page.$$eval(`${FORGE} .param label`, (ls) => ls.map((l) => l.textContent).join(", "));
          const want = "Shape, Angle, Scale, Twist, Repeats, Offset, Edges, Distort, Frequency, Center X, Center Y";
          if (labels !== want) return `the section holds ${labels}`;
          const locks = await page.locator(`${FORGE} .param button.lock`).count();
          return locks === 9 || `${locks} padlocks, not 9`;
        },
      },
      {
        id: "gradient-nav",
        // A drag on the main image, up and to the right by a quarter of its height each way: the
        // center of the sweep follows. The look before and after, side by side.
        setup: async (page) => {
          const m = await middle(page);
          const [x, y] = [Math.round(m.x), Math.round(m.y)];
          await page.mouse.move(x, y);
          await page.mouse.down();
          await page.mouse.move(x + m.h / 4, y - m.h / 4, { steps: 10 });
          await page.mouse.up();
          const ok = await sessionShows(page, (s) => Math.abs(s.genomes.gradient.params.cx - 0.25) < 0.005 && Math.abs(s.genomes.gradient.params.cy - 0.25) < 0.005, null, "the drag didn't move the center by a quarter each way");
          if (ok !== true) throw new Error(ok);
          const before = await page.evaluate(() => window.__lumenTest.defaultLook("gradient"));
          const after = (await session(page)).genomes.gradient;
          await page.mouse.move(700, 880);
          await showFigure(page, { looks: [before, after], labels: ["Before", "After a drag up and to the right"], size: 340 });
        },
        clip: FIGURE,
        margin: 0,
        format: "jpeg",
        check: async (page) => {
          // A drag of a quarter of the image's height, in whole pixels: 0.251 each way.
          const shown = await page.$$eval(`${dial("Center X")} .val, ${dial("Center Y")} .val`, (vs) => vs.map((v) => v.textContent).join());
          return shown === "0.251,0.251" || `the panel shows Center X, Y as ${shown}`;
        },
      },
      {
        id: "gradient-motion",
        // Flow set to 1 with its slider, the way the chapter says.
        setup: async (page) => {
          await hideFigure(page);
          const flow = page.locator(`${dial("Flow")} input[type=range]`);
          await flow.fill("1");
          await flow.blur();
          await scrollTo(page, ".inspector .motion-section");
        },
        clip: ".inspector .motion-section",
        margin: 0,
        // 1 Flow, 2 Evolve.
        markers: ["Flow", "Evolve"].map(rowMarker),
        check: async (page) => {
          const labels = await page.$$eval(".inspector .motion-section .param label", (ls) => ls.map((l) => l.textContent).join(", "));
          const flow = await textOf(page, `${dial("Flow")} .val`);
          if (labels !== "Loop length, Mode, Flow, Evolve" || flow !== "1.00") return `Motion holds ${labels}, Flow ${flow}`;
          return sessionShows(page, (s) => s.genomes.gradient.params.mFlow === 1, null, "the look's Flow isn't 1");
        },
      },
    ],
  },
];
