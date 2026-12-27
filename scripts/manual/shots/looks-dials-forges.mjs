// Shots for "Looks, dials and forges" (manual/chapters/looks-dials-forges.md): every forge's
// starting look, and how the inspector shows dials. See scripts/manual-shots.mjs for the shape.
import { activeTab, clickTab, FIGURE, hideFigure, sessionShows, showFigure, textOf } from "../ui.mjs";

/** The forges in tab order, as the tabs name them. */
const FORGES = [
  ["gradient", "Gradient Lab"],
  ["spheroids", "Spheroid Forge"],
  ["textures", "Texture Forge"],
  ["fractals", "Fractal Forge"],
  ["streaks", "Signal Rain"],
  ["fluid", "Fluid Lab"],
  ["layers", "Layer Forge"],
  ["animate", "Animation Forge"],
  ["alien", "Alien Forge"],
];
/** A dial's row in the inspector, by its label. */
const dial = (label) => `.inspector .param:has(label:text-is('${label}'))`;
/** A section of the inspector, by its heading. */
const section = (heading) => `.inspector > section:has(> .section-head > h3:text-is('${heading}'))`;
/** The labels of the Motion section's dials, top to bottom. */
const motionDials = (page) => page.$$eval(".inspector .motion-section .param label", (ls) => ls.map((l) => l.textContent));
/** The Backdrop color picked for dials-color. */
const TEAL = "#2a6f7a";
/** Scrolls the inspector so the first match of sel is at the top of it. */
const scrollTo = (page, sel) => page.locator(sel).first().evaluate((e) => e.scrollIntoView({ block: "start" }));

export default [
  {
    device: "desktop",
    shots: [
      {
        id: "forges-start",
        // Each tab, clicked in turn on a fresh start, shows its forge's starting look; the figure
        // draws those looks side by side.
        setup: async (page) => {
          const seen = [];
          for (const [id, name] of FORGES) {
            await clickTab(page, name);
            const same = await sessionShows(
              page,
              (s, a) => s.effectId === a.id && JSON.stringify(s.genomes[a.id]) === JSON.stringify(window.__lumenTest.defaultLook(a.id)),
              { id },
              `${name} doesn't show its starting look`,
            );
            seen.push(same === true ? name : same);
          }
          await page.evaluate((s) => (window.__manualSeen = s), seen);
          // Animation Forge plays when you arrive; back in Gradient Lab, P pauses it.
          await clickTab(page, "Gradient Lab");
          await page.keyboard.press("p");
          const looks = await page.evaluate((ids) => ids.map((id) => window.__lumenTest.defaultLook(id)), FORGES.map(([id]) => id));
          await showFigure(page, { looks, labels: FORGES.map(([, name]) => name), size: 240, perRow: 3 });
        },
        clip: FIGURE,
        margin: 0,
        format: "jpeg",
        check: async (page) => {
          const seen = await page.evaluate(() => window.__manualSeen);
          const wrong = seen.filter((s, i) => s !== FORGES[i][1]);
          if (wrong.length) return wrong.join("; ");
          const playing = await page.evaluate(() => window.__lumenTest.clock.playing());
          const pictures = await page.locator(`${FIGURE} img`).count();
          return (!playing && pictures === FORGES.length && (await activeTab(page)) === "Gradient Lab") || `playing ${playing}, ${pictures} pictures`;
        },
      },
      {
        id: "dials-panel",
        setup: async (page) => {
          await hideFigure(page);
          await scrollTo(page, section("Gradient Lab"));
        },
        clip: [`${section("Gradient Lab")} .section-head`, dial("Edges")],
        // 1 a dial's name, 2 its value, 3 its padlock, 4 a slider, 5 a dropdown, 6 segmented buttons.
        markers: [
          { sel: `${dial("Angle")} label`, at: "left", dx: 58 },
          { sel: `${dial("Angle")} .val`, at: "left", dx: -30 },
          { sel: `${dial("Angle")} button.lock`, dy: 22 },
          { sel: `${dial("Angle")} input[type=range]`, at: "left", dx: 70, dy: 16 },
          { sel: `${dial("Shape")} select` },
          { sel: `${dial("Edges")} .seg`, at: "left", dx: 82 },
        ],
        check: async (page) => {
          const shape = await page.locator(`${dial("Shape")} select`).evaluate((s) => s.selectedOptions[0].textContent);
          const angle = await textOf(page, `${dial("Angle")} .val`);
          const edges = await textOf(page, `${dial("Edges")} button[aria-checked=true]`);
          const lock = await page.locator(`${dial("Angle")} button.lock`).getAttribute("title");
          const got = [shape, angle, edges, lock].join(" | ");
          return got === "Angular | 30 | Mirror | Lock against mutation" || `the panel shows ${got}`;
        },
      },
      {
        id: "dials-nav",
        clip: [dial("Center X"), dial("Center Y")],
        highlight: [`${dial("Center X")} .param-head`, `${dial("Center Y")} .param-head`],
        check: async (page) => {
          const locks = await page.locator(`${dial("Center X")} button.lock, ${dial("Center Y")} button.lock`).count();
          return locks === 0 || `Center X and Y show ${locks} padlocks`;
        },
      },
      {
        id: "dials-motion",
        setup: (page) => scrollTo(page, ".inspector .motion-section"),
        clip: ".inspector .motion-section",
        // 1 Loop length (a square-root slider, no padlock), 2 Mode (no padlock), 3 Flow, there
        // while Edges isn't Clamp.
        markers: [
          { sel: `${dial("Loop length")} label`, at: "left", dx: 110 },
          { sel: `${dial("Mode")} label`, at: "left", dx: 64 },
          { sel: `${dial("Flow")} label`, at: "left", dx: 58 },
        ],
        check: async (page) => {
          const labels = (await motionDials(page)).join(", ");
          const locks = await page.locator(`${dial("Loop length")} button.lock, ${dial("Mode")} button.lock`).count();
          const edges = await textOf(page, `${dial("Edges")} button[aria-checked=true]`);
          return (labels === "Loop length, Mode, Flow, Evolve" && locks === 0 && edges === "Mirror") || `Motion holds ${labels}, ${locks} padlocks on Loop length and Mode, Edges ${edges}`;
        },
      },
      {
        id: "dials-when-clamp",
        setup: async (page) => {
          await page.locator(`${dial("Edges")} button[role=radio]:text-is('Clamp')`).click();
          await scrollTo(page, ".inspector .motion-section");
        },
        clip: ".inspector .motion-section",
        check: async (page) => {
          const labels = (await motionDials(page)).join(", ");
          const edges = await textOf(page, `${dial("Edges")} button[aria-checked=true]`);
          return (labels === "Loop length, Mode, Evolve" && edges === "Clamp") || `Motion holds ${labels} with Edges ${edges}`;
        },
      },
      {
        id: "dials-color",
        // Background on Solid, and a teal picked for Backdrop color (fill stands in for the
        // system's color chooser, which a screenshot can't show).
        setup: async (page) => {
          await clickTab(page, "Spheroid Forge");
          await page.locator(`${dial("Background")} button[role=radio]:text-is('Solid')`).click();
          await page.locator(`${dial("Backdrop color")} input[type=color]`).fill(TEAL);
          await scrollTo(page, dial("Background"));
        },
        clip: [dial("Background"), dial("Backdrop dim")],
        // 1 the color swatch of Backdrop color.
        markers: [{ sel: `${dial("Backdrop color")} input[type=color]`, at: "right", dx: -30 }],
        check: async (page) => {
          const color = await page.locator(`${dial("Backdrop color")} input[type=color]`).inputValue();
          const bg = await textOf(page, `${dial("Background")} button[aria-checked=true]`);
          if (color !== TEAL || bg !== "Solid") return `Backdrop color ${color}, Background ${bg}`;
          return sessionShows(page, (s, c) => s.genomes.spheroids.params.bgMode === 1 && s.genomes.spheroids.params.bgColor.map((v) => Math.round(v * 255).toString(16).padStart(2, "0")).join("") === c, TEAL.slice(1), "the look's Backdrop color isn't the teal");
        },
      },
    ],
  },
];
