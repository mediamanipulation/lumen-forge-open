// Shots for "Moving around the picture" (manual/chapters/navigating.md): the hint on the main
// image, the right-click menu, dragging Spheroid Forge's light, Texture Forge's endless zoom,
// Fractal Forge zooming into the cursor, and Layer Forge moving its selected layer. See
// scripts/manual-shots.mjs for the shape.
import { activeTab, clickTab, FIGURE, hideFigure, session, sessionShows, showFigure } from "../ui.mjs";

/** The main image's side at 1440×900 in CSS px (a square .center); the fractal marker is placed by it. */
const SIDE = 378.8;
/** A wheel step that zooms exactly one doubling: the app zooms by exp(-deltaY·0.0015), and at the
 *  manual's device scale of 2 a wheel event's deltaY arrives halved. */
const DOUBLING = (2 * Math.LN2) / 0.0015;
/** The point Fractal Forge zooms into: the "seahorse valley" between the Mandelbrot set's two
 *  largest parts, at -0.745 + 0.11i. At zoom 0 the image is 3 units high around -0.5 + 0i. */
const VALLEY = [-0.745, 0.11];
const VALLEY_AT = { dx: ((VALLEY[0] + 0.5) / 3) * SIDE, dy: (-VALLEY[1] / 3) * SIDE };

/** The middle of the main image, in page px. */
async function middle(page) {
  const b = await page.locator(".center").boundingBox();
  return { x: b.x + b.width / 2, y: b.y + b.height / 2, h: b.height };
}
/** Turns the mouse wheel over (x, y) by n doublings in (negative n: out). A wheel event's position
 *  arrives in whole px, so the pointer goes to the nearest one. */
async function zoom(page, x, y, n) {
  await page.mouse.move(Math.round(x), Math.round(y));
  for (let i = 0; i < Math.abs(n); i++) await page.mouse.wheel(0, n > 0 ? -DOUBLING : DOUBLING);
}
/** A drag on the main image from its middle by (dx, dy) px. */
async function drag(page, dx, dy) {
  const m = await middle(page);
  const [x, y] = [Math.round(m.x), Math.round(m.y)];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + dx, y + dy, { steps: 10 });
  await page.mouse.up();
}
/** A Layer Forge layer's dial row in the inspector, by its label. */
const layerDial = (label) => `.inspector .layers .layer-settings .param:has(label:text-is('${label}'))`;
const row = (name) => `.inspector .layer-row:has(.layer-name:text-is('${name}'))`;

export default [
  {
    device: "desktop",
    shots: [
      {
        id: "nav-hint",
        setup: async (page) => {
          const m = await middle(page);
          await page.mouse.move(m.x, m.y - 60);
          await page.waitForTimeout(300);
        },
        clip: ".center",
        // 1 the hint.
        markers: [{ sel: ".center .nav-hint", at: "left", dx: -20 }],
        check: async (page) => {
          const hint = page.locator(".center .nav-hint");
          const [text, opacity] = [await hint.textContent(), await hint.evaluate((e) => getComputedStyle(e).opacity)];
          return (text === "Drag to move the center · scroll to scale" && opacity === "1") || `the hint "${text}" at opacity ${opacity}`;
        },
      },
      {
        id: "nav-menu",
        setup: async (page) => {
          const m = await middle(page);
          await page.mouse.click(m.x, m.y, { button: "right" });
        },
        clip: ".picture-menu",
        check: async (page) => {
          const items = await page.$$eval(".picture-menu button", (bs) => bs.map((b) => b.textContent.trim()));
          if (items.join("|") !== "View full screen|Add to Layer Forge|Animate|Add to Studio Forge|Warp|Relief|Blend") return `the menu holds ${items.join(", ")}`;
          const s = await session(page);
          return (s.genomes.gradient.params.cx === 0 && s.genomes.gradient.params.cy === 0) || "the right button moved the center";
        },
      },
      {
        id: "nav-spheroid",
        // A drag up and to the right, a quarter of the image each way, swings the light round and
        // raises it; the look before and after, drawn side by side.
        setup: async (page) => {
          await page.keyboard.press("Escape");
          await clickTab(page, "Spheroid Forge");
          const m = await middle(page);
          await drag(page, m.h / 4, -m.h / 4);
          const ok = await sessionShows(page, (s) => Math.round(s.genomes.spheroids.params.lightAz) === 195, null, "the drag didn't turn the light");
          if (ok !== true) throw new Error(ok);
          const [before, after] = [await page.evaluate(() => window.__lumenTest.defaultLook("spheroids")), (await session(page)).genomes.spheroids];
          await showFigure(page, { looks: [before, after], labels: ["Before: Light angle 135, Light height 45", "After: Light angle 195, Light height 75"], size: 340 });
        },
        clip: FIGURE,
        margin: 0,
        format: "jpeg",
        check: async (page) => {
          const p = (await session(page)).genomes.spheroids.params;
          const shown = await page.$$eval(".inspector .param:has(label:text-is('Light angle')) .val, .inspector .param:has(label:text-is('Light height')) .val", (vs) => vs.map((v) => v.textContent));
          return (Math.round(p.lightAz) === 195 && Math.round(p.lightEl) === 75 && shown.join() === "195,75") || `light ${p.lightAz}, ${p.lightEl}; the panel shows ${shown}`;
        },
      },
      {
        id: "nav-texture-zoom",
        // The wheel turned toward the screen over the middle of the main image: 10 doublings, then
        // 20 more; the look at each depth, drawn side by side.
        setup: async (page) => {
          await hideFigure(page);
          await clickTab(page, "Texture Forge");
          const m = await middle(page);
          const looks = [await page.evaluate(() => window.__lumenTest.defaultLook("textures"))];
          for (const [n, want] of [[10, 10], [20, 30]]) {
            await zoom(page, m.x, m.y, n);
            const ok = await sessionShows(page, (s, w) => Math.abs(Number(s.genomes.textures.params.view.split(";")[0]) - w) < 0.01, want, `the view isn't ${want} doublings in`);
            if (ok !== true) throw new Error(ok);
            looks.push((await session(page)).genomes.textures);
          }
          await page.evaluate((v) => (window.__manualViews = v), looks.map((l) => l.params.view));
          await page.mouse.move(700, 880);
          await showFigure(page, { looks, labels: ["Where it starts", "10 doublings in: 1,024 times closer", "30 doublings in: a billion times closer"], size: 280 });
        },
        clip: FIGURE,
        margin: 0,
        format: "jpeg",
        check: async (page) => {
          const zooms = (await page.evaluate(() => window.__manualViews)).map((v) => Math.round(Number(v.split(";")[0]) * 100) / 100);
          const p = (await session(page)).genomes.textures.params;
          if (p.scale !== 3 || p.ox !== 0 || p.oy !== 0) return `the wheel changed Scale or Offset: ${p.scale}, ${p.ox}, ${p.oy}`;
          return zooms.join() === "0,10,30" || `the views are ${zooms.join(", ")} doublings in`;
        },
      },
      {
        id: "nav-fractal-before",
        // The pointer resting on the seahorse valley, before the wheel turns.
        setup: async (page) => {
          await hideFigure(page);
          await clickTab(page, "Fractal Forge");
          const m = await middle(page);
          await page.mouse.move(m.x + VALLEY_AT.dx, m.y + VALLEY_AT.dy);
          await page.waitForTimeout(300);
        },
        clip: ".center",
        // 1 the point under the pointer.
        markers: [{ sel: ".center", ...VALLEY_AT }],
        check: async (page) => {
          const m = await middle(page);
          const p = (await session(page)).genomes.fractals.params;
          return (Math.abs(m.h - SIDE) < 1 && p.zoom === 0 && (await activeTab(page)) === "Fractal Forge") || `main image ${m.h} px, zoom ${p.zoom}`;
        },
      },
      {
        id: "nav-fractal-after",
        // Four doublings into that point: it stays under the pointer.
        setup: async (page) => {
          const m = await middle(page);
          await zoom(page, m.x + VALLEY_AT.dx, m.y + VALLEY_AT.dy, 4);
          await page.waitForTimeout(300);
        },
        clip: ".center",
        markers: [{ sel: ".center", ...VALLEY_AT }],
        check: async (page) => {
          const ok = await sessionShows(page, (s) => Math.abs(s.genomes.fractals.params.zoom - 4) < 0.01, null, "Zoom (log₂) isn't 4");
          if (ok !== true) return ok;
          // The point under the pointer is still the valley.
          const p = (await session(page)).genomes.fractals.params;
          const s = 3 / 2 ** p.zoom;
          const at = [p.cx + (VALLEY_AT.dx / SIDE) * s, p.cy - (VALLEY_AT.dy / SIDE) * s];
          const shown = await page.locator(".inspector .param:has(label:text-is('Zoom (log₂)')) .val").textContent();
          return (Math.hypot(at[0] - VALLEY[0], at[1] - VALLEY[1]) < 1e-3 && shown === "4.00") || `the pointer is over ${at}, Zoom shows ${shown}`;
        },
      },
      {
        id: "nav-layers",
        // Layer Forge: the Gradient Lab layer chosen, the wheel turned toward you over the middle
        // (half its size), then dragged up and to the right a quarter of the image each way.
        setup: async (page) => {
          await clickTab(page, "Layer Forge");
          await page.locator(`${row("Gradient Lab")} .layer-pick`).click();
          const m = await middle(page);
          await zoom(page, m.x, m.y, -1);
          await page.waitForTimeout(1100);
          // A drag moves by the pointer's travel over the image's height in whole px.
          const h = await page.locator(".center").evaluate((e) => e.clientHeight);
          await drag(page, h / 4, -h / 4);
          await page.mouse.move(700, 880);
          await page.locator(layerDial("Position X")).evaluate((e) => e.scrollIntoView({ block: "center" }));
        },
        // 1 the chosen layer's row, 2 the main image, 3 its Position X, 4 its Scale.
        markers: [
          { sel: `${row("Gradient Lab")} .layer-pick`, at: "right", dx: -10 },
          { sel: ".center", at: "top-left" },
          { sel: `${layerDial("Position X")} label`, at: "left", dx: 90 },
          { sel: `${layerDial("Scale")} label`, at: "left", dx: 58 },
        ],
        check: async (page) => {
          const pressed = await page.locator(`${row("Gradient Lab")} .layer-pick`).getAttribute("aria-pressed");
          if (pressed !== "true") return "the Gradient Lab layer isn't chosen";
          return sessionShows(
            page,
            (s) => {
              const p = s.genomes.layers.params;
              return Math.abs(p.l1Scale - 0.5) < 0.005 && Math.abs(p.l1X - 0.25) < 0.0004 && Math.abs(p.l1Y - 0.25) < 0.0004 && p.l2X === 0 && p.l2Scale === 1;
            },
            null,
            "the Gradient Lab layer isn't at Scale 0.5, Position 0.25, 0.25 (or the other layer moved)",
          );
        },
      },
    ],
  },
];
