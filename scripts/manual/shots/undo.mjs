// Shots for "Undo and redo" (manual/chapters/undo.md): the top bar's Undo and Redo, both
// available, and the phone's Undo. See scripts/manual-shots.mjs for the shape.
import { keepRing } from "../ui.mjs";

/** Clicks (or taps) the tile sel and waits for the new ring. */
async function adopt(page, sel, tap = false) {
  await keepRing(page);
  const tile = page.locator(sel);
  await (tap ? tile.tap() : tile.click());
  await page.waitForFunction(() => JSON.stringify(window.__lumenTest.ring()) !== window.__manualRing);
}

export default [
  {
    device: "desktop",
    shots: [
      {
        id: "undo-buttons",
        // Two tiles adopted, then Undo clicked once: one step back, one step forward.
        setup: async (page) => {
          await adopt(page, ".stage > .mutant:nth-child(2) .adopt");
          await adopt(page, ".stage > .mutant:nth-child(5) .adopt");
          await page.locator(".history button[title='Undo (Ctrl+Z)']").click();
          await page.mouse.move(700, 880);
        },
        clip: [".history", ".topbar .manual-btn"],
        highlight: [".history"],
        check: async (page) => {
          const undo = await page.locator(".history button[title='Undo (Ctrl+Z)']").isEnabled();
          const redo = await page.locator(".history button[title='Redo (Ctrl+Y)']").isEnabled();
          const lineage = await page.locator(".lineage .ancestor").count();
          return (undo && redo && lineage === 2) || `Undo enabled ${undo}, Redo enabled ${redo}, ${lineage} ancestors`;
        },
      },
    ],
  },
  {
    device: "phone",
    shots: [
      {
        id: "undo-phone",
        setup: (page) => adopt(page, ".ptile[data-i='1']", true),
        // 1 Undo, at the left end of the bottom bar.
        markers: [{ sel: ".bar .undo", at: "top", dy: -34 }],
        check: async (page) => {
          const undo = await page.locator(".bar .undo").isEnabled();
          const redo = await page.locator(".bar [aria-label='Redo']").count();
          return (undo && redo === 0) || `Undo enabled ${undo}, ${redo} Redo buttons`;
        },
      },
    ],
  },
];
