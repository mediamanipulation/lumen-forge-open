// Shots for "Alien Forge" (manual/chapters/alien-forge.md): its eight surfaces, each in a different
// skin, and the forge's section of the inspector (in a taller window). Its dial strips and clips come
// from the strips and clips jobs. See scripts/manual-shots.mjs for the shape.
import { activeTab, clickTab, FIGURE, session, showFigure } from "../ui.mjs";

const FORGE = ".inspector > section:has(> .section-head > h3:text-is('Alien Forge'))";
/** A dial's row in the inspector, by its label. */
const dial = (label) => `.inspector .param:has(label:text-is('${label}'))`;
const rowMarker = (label) => ({ sel: `${dial(label)} .param-head`, at: "right", dx: -80 });
/** Surface, skin, and the dials changed from the starting look. */
const GALLERY = [
  ["Zircon", "Oil slick", { strange: 0.45, zoom: 0.2, depth: 0.5, lightEl: 45 }],
  ["Seven-sided space", "Gold", { strange: 0.2, zoom: 0, depth: 0.5, lightEl: 45 }],
  ["Impossible crystal", "Deep glow", { strange: 0.4, zoom: 0, depth: 0.55 }],
  ["Braided roots", "Chrome", { strange: 0.45, zoom: 0.25, depth: 0.5, lightEl: 45 }],
  ["Innards", "Living skin", { strange: 0.45, zoom: 0.5, depth: 0.6, lightEl: 50 }],
  ["Twin spiral", "Painted", { strange: 0.5, zoom: 0, depth: 0.5 }],
  ["Singing plate", "Beetle", { strange: 0.45, zoom: 0, depth: 0.5 }],
  ["Bubble lace", "Bone", { strange: 0.45, zoom: 0.25, depth: 0.5 }],
];

export default [
  {
    device: "desktop",
    shots: [
      {
        id: "alien-gallery",
        // Each surface and skin chosen in the panel, as a reader would; the figure draws the looks.
        setup: async (page) => {
          await clickTab(page, "Alien Forge");
          const looks = [];
          for (const [surface, skin, dials] of GALLERY) {
            await page.locator(".surface-grid button", { hasText: surface }).click();
            await page.locator(".inspector .materials button", { hasText: skin }).click();
            await page.waitForTimeout(600);
            const look = (await session(page)).genomes.alien;
            looks.push({ ...look, params: { ...look.params, peaks: 0, ...dials } });
          }
          await showFigure(page, { looks, labels: GALLERY.map(([surface, skin]) => `${surface}; ${skin}`), size: 230, perRow: 4 });
        },
        clip: FIGURE,
        margin: 0,
        format: "jpeg",
        check: async (page) => {
          const n = await page.locator(`${FIGURE} img`).count();
          return (n === 8 && (await activeTab(page)).startsWith("Alien")) || `${n} pictures in ${await activeTab(page)}`;
        },
      },
    ],
  },
  {
    // The section is about 1,500 px tall: a 1,900 px window shows all of it.
    device: "desktop",
    viewport: { width: 1440, height: 1900 },
    shots: [
      {
        id: "alien-panel",
        setup: async (page) => {
          await clickTab(page, "Alien Forge");
          await page.mouse.move(700, 880);
          await page.locator(FORGE).evaluate((e) => e.scrollIntoView({ block: "start" }));
          await page.waitForTimeout(800);
        },
        clip: FORGE,
        margin: 0,
        // 1 the surfaces, 2 the skins, 3 Strangeness (to Position Y), 4 Peaks (to Color by), 5 Light angle.
        markers: [
          { sel: ".surface-grid button:nth-child(1)", at: "top-left", dx: 14, dy: 14 },
          { sel: ".inspector .materials button:nth-child(1)", at: "left", dx: 14 },
          ...["Strangeness", "Peaks", "Light angle"].map(rowMarker),
        ],
        check: async (page) => {
          const labels = await page.$$eval(`${FORGE} .param label`, (ls) => ls.map((l) => l.textContent).join(", "));
          const want = "Surface, Strangeness, Zoom, Rotation, Position X, Position Y, Peaks, Depth, Gloss, Reflection, Metal, Oil film, Translucency, Pit glow, Color by, Light angle, Light height";
          return labels === want || `the section holds ${labels}`;
        },
      },
    ],
  },
];
