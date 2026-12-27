// Shots for "Signal Rain" (manual/chapters/signal-rain.md): a gallery of looks, the forge's section
// of the inspector (in a taller window, as it doesn't fit in 900 px), the Motion section with Fall
// set, and close-ups of the dials whose strips change only a little (Density drift, Ragged edges,
// Wobble and the halo), drawn where their change shows. Its dial strips and clips come from the
// strips and clips jobs. See scripts/manual-shots.mjs for the shape.
import { activeTab, clickTab, FIGURE, hideFigure, sessionShows, showFigure, textOf } from "../ui.mjs";
import { PALETTES } from "./color.mjs";

/** A dial's row in the inspector, by its label. */
const dial = (label) => `.inspector .param:has(label:text-is('${label}'))`;
/** The inspector's section with this heading. */
const section = (heading) => `.inspector > section:has(> .section-head > h3:text-is('${heading}'))`;
const FORGE = section("Signal Rain");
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
/** Signal Rain's starting look. */
const startLook = (page) => page.evaluate(() => window.__lumenTest.defaultLook("streaks"));

/** The gallery: the starting look, then five others, each the starting look with a few dials and
 *  its colors changed. [label, params, palette or null for the starting look's own colors]. */
const GALLERY = [
  ["The starting look", {}, null],
  ["Angle 90, Dash rate 12", { angle: 90, dashFreq: 12, columns: 60, gaps: 0.55 }, "Neon"],
  ["Columns 24, Pixelate 1", { columns: 24, width: 2.2, pixel: 1, gaps: 0.4, dashFreq: 2 }, "Ember"],
  ["Gaps 0, Wobble 1, Density 1", { gaps: 0, wobble: 1, density: 1, columns: 70, width: 0.9, pixel: 0 }, "Aurora"],
  ["Posterize 3, Blockiness 1", { levels: 3, blocks: 1, bgLevel: 1, density: 0.35 }, "Moss"],
  ["Angle 30, Halo size 1", { angle: 30, halo: 1, haloDark: 1, bgLevel: 1, density: 0.4, pixel: 0, scale: 0.7 }, "Lagoon"],
];

/** Close-ups of the dials whose strips change only a little: the starting look with a few other
 *  dials set so the change shows, drawn at two or three values. { id, base, cases: [label,
 *  params] }. The chapter's captions name each base. */
const CLOSEUPS = [
  {
    // Few streaks, seen from far out on a dim backdrop: the drift gathers them into clumps.
    id: "streaks-drift",
    base: { density: 0.15, scale: 4, pixel: 0, bgLevel: 0.3 },
    cases: [["Density drift 0", { clump: 0 }], ["Density drift 1", { clump: 1 }]],
  },
  {
    // Unbroken lines, few and wide: their edges show.
    id: "streaks-ragged",
    base: { gaps: 0, columns: 20, width: 1.2, pixel: 0, density: 0.6 },
    cases: [["Ragged edges 0", { ragged: 0 }], ["Ragged edges 1", { ragged: 1 }]],
  },
  {
    // Unbroken lines, few and thin: their bends show.
    id: "streaks-wobble",
    base: { gaps: 0, columns: 20, width: 0.6, pixel: 0, density: 0.6 },
    cases: [["Wobble 0", { wobble: 0 }], ["Wobble 1", { wobble: 1 }]],
  },
  {
    // Fewer, bigger streaks on the brightest backdrop: the dark band round each shows.
    id: "streaks-halo",
    base: { bgLevel: 1, pixel: 0, scale: 0.5, density: 0.35 },
    cases: [
      ["Halo size 1, darkness 0", { halo: 1, haloDark: 0 }],
      ["Halo size 0, darkness 1", { halo: 0, haloDark: 1 }],
      ["Halo size 1, darkness 1", { halo: 1, haloDark: 1 }],
    ],
  },
];

export default [
  {
    device: "desktop",
    shots: [
      {
        id: "streaks-gallery",
        setup: async (page) => {
          await clickTab(page, "Signal Rain");
          const start = await startLook(page);
          const looks = GALLERY.map(([, params, pal]) => ({
            ...start,
            params: { ...start.params, ...params },
            gradient: pal ? palette(pal) : start.gradient,
          }));
          await showFigure(page, { looks, labels: GALLERY.map(([label, , pal]) => `${label}; ${pal ?? "its own colors"}`), size: 270, perRow: 3 });
        },
        clip: FIGURE,
        margin: 0,
        format: "jpeg",
        check: async (page) => {
          const n = await page.locator(`${FIGURE} img`).count();
          return (n === 6 && (await activeTab(page)) === "Signal Rain") || `${n} pictures in ${await activeTab(page)}`;
        },
      },
      ...CLOSEUPS.map(({ id, base, cases }) => ({
        id,
        setup: async (page) => {
          const start = await startLook(page);
          const looks = cases.map(([, params]) => ({ ...start, params: { ...start.params, ...base, ...params } }));
          await showFigure(page, { looks, labels: cases.map(([label]) => label), size: cases.length > 2 ? 300 : 340 });
        },
        clip: FIGURE,
        margin: 0,
        format: "jpeg",
        check: async (page) => {
          const n = await page.locator(`${FIGURE} img`).count();
          return n === cases.length || `${n} pictures, not ${cases.length}`;
        },
      })),
      {
        id: "streaks-motion",
        // Fall set to 1 with its slider.
        setup: async (page) => {
          await hideFigure(page);
          const fall = page.locator(`${dial("Fall")} input[type=range]`);
          await fall.fill("1");
          await fall.blur();
          await scrollTo(page, ".inspector .motion-section");
        },
        clip: ".inspector .motion-section",
        margin: 0,
        // 1 Fall, 2 Flicker.
        markers: ["Fall", "Flicker"].map(rowMarker),
        check: async (page) => {
          const labels = await labelsIn(page, ".inspector .motion-section");
          const fall = await textOf(page, `${dial("Fall")} .val`);
          if (labels !== "Loop length, Mode, Fall, Flicker" || fall !== "1.00") return `Motion holds ${labels}, Fall ${fall}`;
          return sessionShows(page, (s) => s.genomes.streaks.params.mFall === 1, null, "the look's Fall isn't 1");
        },
      },
    ],
  },
  {
    // The section is taller than a 900 px window: a 1,500 px window shows all of it.
    device: "desktop",
    viewport: { width: 1440, height: 1500 },
    shots: [
      {
        id: "streaks-panel",
        setup: async (page) => {
          await clickTab(page, "Signal Rain");
          await scrollTo(page, FORGE);
        },
        clip: FORGE,
        margin: 0,
        // 1 Columns (the streaks: Columns to Wobble), 2 Halo size (the halo and the backdrop: Halo
        // size, Halo darkness, Backdrop), 3 Blockiness (the video look: Blockiness, Pixelate,
        // Posterize, Screen lines), 4 Angle, 5 Scale (the view: Scale, Offset X, Offset Y, no padlocks).
        markers: ["Columns", "Halo size", "Blockiness", "Angle", "Scale"].map(rowMarker),
        check: async (page) => {
          const labels = await labelsIn(page, FORGE);
          const want =
            "Columns, Density, Density drift, Line width, Dash rate, Gaps, Ragged edges, Wobble, Halo size, Halo darkness, Backdrop, Blockiness, Pixelate, Posterize, Screen lines, Angle, Scale, Offset X, Offset Y";
          if (labels !== want) return `the section holds ${labels}`;
          const locks = await page.locator(`${FORGE} .param button.lock`).count();
          return locks === 16 || `${locks} padlocks, not 16`;
        },
      },
    ],
  },
];
