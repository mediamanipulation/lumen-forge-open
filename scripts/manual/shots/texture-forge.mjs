// Shots for "Texture Forge" (manual/chapters/texture-forge.md): a gallery of looks, the forge's
// section of the inspector (in a taller window, as it doesn't fit in 900 px), the empty Picture
// section, a picture sent from Gradient Lab through the right-click menu (the menu, the window after,
// and the Picture section holding it), and the Motion section with Evolve set. Its dial strips and
// clips come from the strips and clips jobs. See scripts/manual-shots.mjs for the shape.
import { activeTab, clickTab, FIGURE, hideFigure, session, sessionShows, showFigure, textOf } from "../ui.mjs";
import { PALETTES } from "./color.mjs";

/** A dial's row in the inspector, by its label. */
const dial = (label) => `.inspector .param:has(label:text-is('${label}'))`;
/** The inspector's section with this heading. */
const section = (heading) => `.inspector > section:has(> .section-head > h3:text-is('${heading}'))`;
const FORGE = section("Texture Forge");
const PICTURE = ".inspector section.picture";
/** A dial's row in the Picture section, by its label. */
const picDial = (label) => `${PICTURE} .param:has(label:text-is('${label}'))`;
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
  ["The starting look", {}, "Lagoon"],
  ["Cells, Relief 1.5", { style: 4, bump: 1.5, scale: 4 }, "Gold leaf"],
  ["Wood, Stretch 3", { style: 5, stretch: 3, warp2: 0.2, turb: 0.5 }, "Ember"],
  ["Ridged, Color cycles 2", { style: 1, cycles: 2, bump: 1.2 }, "Chrome"],
  ["Clouds, Relief 0", { style: 0, bump: 0, warp2: 0.9, scale: 2 }, "Aurora"],
  ["Billow, Relief 1", { style: 2, cycles: 1.2, bump: 1, scale: 2 }, "Neon"],
];

/** The middle of the main image, in page px. */
async function middle(page) {
  const b = await page.locator(".center").boundingBox();
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
}

export default [
  {
    device: "desktop",
    shots: [
      {
        id: "textures-gallery",
        setup: async (page) => {
          await clickTab(page, "Texture Forge");
          const start = await page.evaluate(() => window.__lumenTest.defaultLook("textures"));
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
          return (n === 6 && (await activeTab(page)) === "Texture Forge") || `${n} pictures in ${await activeTab(page)}`;
        },
      },
      {
        id: "textures-picture-empty",
        // The Picture section before anything is sent: its hint and Open image….
        setup: async (page) => {
          await hideFigure(page);
          await scrollTo(page, PICTURE);
        },
        clip: PICTURE,
        margin: 0,
        check: async (page) => {
          const [head, hint, button] = [await textOf(page, `${PICTURE} h3`), await textOf(page, `${PICTURE} .hint`), await textOf(page, `${PICTURE} button`)];
          const ok = head === "Picture" && hint === "Right-click any forge's image to bring it here, or open an image." && button === "Open image…";
          return ok || `the section reads "${head}", "${hint}", "${button}"`;
        },
      },
      {
        id: "textures-motion",
        // Evolve set to 1 with its slider, the way the chapter says.
        setup: async (page) => {
          const evolve = page.locator(`${dial("Evolve")} input[type=range]`);
          await evolve.fill("1");
          await evolve.blur();
          await scrollTo(page, ".inspector .motion-section");
        },
        clip: ".inspector .motion-section",
        margin: 0,
        // 1 Evolve, 2 Color flow, 3 Dive.
        markers: ["Evolve", "Color flow", "Dive"].map(rowMarker),
        check: async (page) => {
          const labels = await labelsIn(page, ".inspector .motion-section");
          const evolve = await textOf(page, `${dial("Evolve")} .val`);
          if (labels !== "Loop length, Mode, Evolve, Color flow, Dive" || evolve !== "1.00") return `Motion holds ${labels}, Evolve ${evolve}`;
          return sessionShows(page, (s) => s.genomes.textures.params.mEvolve === 1, null, "the look's Evolve isn't 1");
        },
      },
    ],
  },
  {
    // A picture sent from Gradient Lab: right-click its main image, then Warp.
    device: "desktop",
    shots: [
      {
        id: "textures-send-menu",
        setup: async (page) => {
          const m = await middle(page);
          await page.mouse.click(m.x, m.y, { button: "right" });
          // The menu focuses its first item; the focus goes to Warp instead, the item the step names.
          await page.locator(".picture-menu button:text-is('Warp')").focus();
        },
        clip: ".picture-menu",
        highlight: [".picture-menu button:text-is('Warp')"],
        check: async (page) => {
          const items = await page.$$eval(".picture-menu button", (bs) => bs.map((b) => b.textContent.trim()));
          const head = await textOf(page, ".picture-menu .menu-head");
          return (items.join("|") === "View full screen|Add to Layer Forge|Animate|Add to Studio Forge|Warp|Relief|Blend" && head === "Open in Texture Forge" && (await activeTab(page)) === "Gradient Lab") || `the menu holds ${head}, ${items.join(", ")}`;
        },
      },
      {
        id: "textures-picture",
        // Warp clicked: the app switches to Texture Forge, holding Gradient Lab's look.
        setup: async (page) => {
          await page.locator(".picture-menu button:text-is('Warp')").click();
          await page.mouse.move(700, 880);
        },
        // 1 Texture Forge's tab, 2 the main image, 3 the Picture section.
        markers: [
          { sel: ".topbar .effects button.on", dy: 34 },
          { sel: ".center", at: "top-left" },
          { sel: PICTURE, at: "top-right" },
        ],
        check: async (page) => {
          if ((await activeTab(page)) !== "Texture Forge") return `the tab is ${await activeTab(page)}`;
          const from = await textOf(page, `${PICTURE} .picture-source .hint`);
          if (from !== "From Gradient Lab") return `the section says "${from}"`;
          return sessionShows(
            page,
            (s) => {
              const p = s.genomes.textures.params;
              return s.effectId === "textures" && p.picMode === 0 && JSON.parse(p.picture).effect === "gradient" && s.genomes.gradient.params.picture === undefined;
            },
            null,
            "Texture Forge doesn't hold Gradient Lab's look in Warp",
          );
        },
      },
      {
        id: "textures-picture-section",
        setup: async (page) => {
          await scrollTo(page, PICTURE);
        },
        clip: PICTURE,
        margin: 0,
        // 1 the thumbnail, 2 where it came from, 3 Mode, 4 Distortion, 5 Replace with image…,
        // 6 Remove picture.
        markers: [
          { sel: `${PICTURE} .picture-thumb`, at: "right", dx: -14 },
          { sel: `${PICTURE} .picture-source .hint`, at: "right", dx: 34 },
          { sel: `${picDial("Mode")} .param-head`, at: "right", dx: -20 },
          { sel: `${picDial("Distortion")} .param-head`, at: "right", dx: -80 },
          // On each button's top right corner, clear of its words.
          { sel: `${PICTURE} .open-image`, at: "top-right", dx: 8, dy: -20 },
          { sel: `${PICTURE} .remove-picture`, at: "top-right", dx: 8, dy: -20 },
        ],
        check: async (page) => {
          const labels = await labelsIn(page, PICTURE);
          if (labels !== "Mode, Distortion") return `the section holds ${labels}`;
          const on = await textOf(page, `${picDial("Mode")} .seg button.on`);
          const buttons = await page.$$eval(`${PICTURE} .picture-actions button`, (bs) => bs.map((b) => b.textContent.trim()).join("|"));
          const locks = await page.locator(`${PICTURE} .param button.lock`).count();
          return (on === "Warp" && buttons === "Replace with image…|Remove picture" && locks === 1) || `Mode ${on}, buttons ${buttons}, ${locks} padlocks`;
        },
      },
      {
        id: "textures-picture-relief",
        // Mode switched to Relief: Colors and Grain appear, and the color dials come back.
        setup: async (page) => {
          await page.locator(`${picDial("Mode")} .seg button:text-is('Relief')`).click();
          await scrollTo(page, PICTURE);
        },
        clip: PICTURE,
        margin: 0,
        // 1 Colors, 2 Grain.
        markers: [
          { sel: `${picDial("Colors")} .param-head`, at: "right", dx: -20 },
          { sel: `${picDial("Grain")} .param-head`, at: "right", dx: -80 },
        ],
        check: async (page) => {
          const labels = await labelsIn(page, PICTURE);
          if (labels !== "Mode, Distortion, Colors, Grain") return `the section holds ${labels}`;
          const forge = await labelsIn(page, FORGE);
          if (!forge.includes("Contrast, Color cycles, Color phase, Edges")) return `the forge's section holds ${forge}`;
          return sessionShows(page, (s) => s.genomes.textures.params.picMode === 1, null, "the Mode isn't Relief");
        },
      },
      {
        id: "textures-picture-blend",
        // Mode switched to Blend: Blend and Amount instead.
        setup: async (page) => {
          await page.locator(`${picDial("Mode")} .seg button:text-is('Blend')`).click();
          await scrollTo(page, PICTURE);
        },
        clip: PICTURE,
        margin: 0,
        // 1 Blend, 2 Amount.
        markers: [
          { sel: `${picDial("Blend")} .param-head`, at: "right", dx: -20 },
          { sel: `${picDial("Amount")} .param-head`, at: "right", dx: -80 },
        ],
        check: async (page) => {
          const labels = await labelsIn(page, PICTURE);
          if (labels !== "Mode, Distortion, Blend, Amount") return `the section holds ${labels}`;
          const s = await session(page);
          return s.genomes.textures.params.picMode === 2 || "the Mode isn't Blend";
        },
      },
    ],
  },
  {
    // The section is about 925 px tall: a 1,100 px window shows all of it.
    device: "desktop",
    viewport: { width: 1440, height: 1100 },
    shots: [
      {
        id: "textures-panel",
        setup: async (page) => {
          await clickTab(page, "Texture Forge");
          await scrollTo(page, FORGE);
        },
        clip: FORGE,
        margin: 0,
        // 1 Style (the pattern: Style, Scale, Detail), 2 Warp (Warp, Second warp, Turbulence),
        // 3 Contrast (the colors: Contrast, Color cycles, Color phase, Edges), 4 Rotation
        // (Rotation, Stretch), 5 Relief, 6 Offset X (Offset X, Offset Y, no padlocks).
        markers: ["Style", "Warp", "Contrast", "Rotation", "Relief", "Offset X"].map(rowMarker),
        check: async (page) => {
          const labels = await labelsIn(page, FORGE);
          const want = "Style, Scale, Detail, Warp, Second warp, Turbulence, Contrast, Color cycles, Color phase, Edges, Rotation, Stretch, Relief, Offset X, Offset Y";
          if (labels !== want) return `the section holds ${labels}`;
          const locks = await page.locator(`${FORGE} .param button.lock`).count();
          return locks === 13 || `${locks} padlocks, not 13`;
        },
      },
    ],
  },
];
