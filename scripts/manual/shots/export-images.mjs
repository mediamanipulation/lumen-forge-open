// Shots for "Exporting pictures" (manual/chapters/export-images.md): an 8K PNG being made, and a
// Layer Forge stack too big for the graphics memory at 8K. The popover after a PNG is saved comes
// from first-export, a tile's export from ring-export-tile, the 16:9 sizes from format-export and
// the phone's Image ready bar from first-share-phone. See scripts/manual-shots.mjs for the shape.
import { activeTab, clickTab, session, textOf } from "../ui.mjs";
import { settle } from "../capture.mjs";

const POP = ".export .popover";
/** The progress bar's fill, as a share of its width (0 to 1), or null when there's none. */
const progress = (page) =>
  page.evaluate(() => {
    const bar = document.querySelector(".export .popover .progress");
    return bar ? bar.firstElementChild.getBoundingClientRect().width / bar.getBoundingClientRect().width : null;
  });

/** Right-clicks the middle of the main image and waits for the menu. */
async function rightClick(page) {
  const b = await page.locator(".center").boundingBox();
  await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2, { button: "right" });
  await page.locator(".picture-menu").waitFor();
}

export default [
  {
    device: "desktop",
    shots: [
      {
        id: "export-progress",
        // Texture Forge's starting look; Export, 8K, Render PNG. Its tiles take well under a second
        // on a fast graphics card, so the picture is taken while the file is made: "Encoding PNG…"
        // under the full bar (a 8K PNG of Texture Forge takes about 2.5 s to encode here).
        setup: async (page) => {
          await clickTab(page, "Texture Forge");
          await settle(page);
          await page.locator(".export > button.primary").click();
          await page.locator(`${POP} .seg:not(.export-tabs) button:text-is('8K')`).click();
          await page.locator(`${POP} button:text-is('Render PNG')`).click();
          await page.locator(`${POP} p.hint`, { hasText: "Encoding PNG…" }).waitFor({ timeout: 30000 });
        },
        moving: true,
        clip: [".export > button.primary", ".topbar .manual-btn", POP],
        // 1 Long edge at 8K, 2 the size line, 3 the progress bar, 4 the message.
        markers: [
          { sel: `${POP} label:text-is('Long edge')`, at: "right", dx: -20 },
          { sel: `${POP} .dims`, at: "right", dx: -20 },
          { sel: `${POP} .progress`, at: "center" },
          { sel: `${POP} p.hint`, at: "right", dx: -20 },
        ],
        check: async (page) => {
          const p = await progress(page);
          const dims = await textOf(page, `${POP} .dims`);
          const tab = await textOf(page, `${POP} .export-tabs button[aria-selected=true]`);
          const msg = await textOf(page, `${POP} p.hint`);
          const button = await page.locator(`${POP} button:text-is('Render PNG')`).count();
          return (p === 1 && dims === "8192 × 8192 px · Square" && tab === "Image" && msg === "Encoding PNG…" && button === 0 && (await activeTab(page)) === "Texture Forge") || `progress ${p}, "${dims}", tab ${tab}, "${msg}", Render PNG shown ${button}`;
        },
      },
      {
        id: "export-layers-fit",
        // The 8K PNG saved; then four forges' looks added to Layer Forge's starting stack of two with
        // the right-click menu, and Export opened again (it keeps 8K): six layers, drawn smaller.
        setup: async (page) => {
          await page.locator(`${POP} p.hint`, { hasText: "Saved 8192×8192" }).waitFor({ timeout: 120000 });
          await page.keyboard.press("Escape");
          for (const forge of ["Gradient Lab", "Spheroid Forge", "Texture Forge", "Fractal Forge"]) {
            await clickTab(page, forge);
            await settle(page);
            await rightClick(page);
            await page.locator(".picture-menu button:text-is('Add to Layer Forge')").click();
            await page.waitForFunction(() => document.querySelector(".topbar .effects button.on")?.textContent === "Layer Forge");
            await settle(page);
          }
          await page.locator(".export > button.primary").click();
          await page.locator(POP).waitFor();
        },
        clip: [".export > button.primary", ".topbar .manual-btn", POP],
        highlight: [`${POP} p.hint`],
        check: async (page) => {
          const hint = await textOf(page, `${POP} p.hint`);
          const edge = await textOf(page, `${POP} .seg:not(.export-tabs) button.on`);
          const layers = (await session(page)).genomes.layers.params;
          const n = [1, 2, 3, 4, 5, 6].filter((k) => layers[`l${k}`]).length;
          return (/^Layers are drawn at \d+ px to fit in GPU memory$/.test(hint) && edge === "8K" && n === 6 && (await activeTab(page)) === "Layer Forge") || `"${hint}" at ${edge}, ${n} layers`;
        },
      },
    ],
  },
];
