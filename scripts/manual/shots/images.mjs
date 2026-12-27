// Shots for "Your own images" (manual/chapters/images.md): the menu an image file dropped on
// Gradient Lab opens, and that image in each of Texture Forge's modes after Relief is chosen in it.
// The + Add menu and the image as a layer come from Layer Forge's shots (layers-add-menu,
// layers-image). See scripts/manual-shots.mjs for the shape.
//
// The image is the sunset Layer Forge's shots draw on a canvas in the page, so no file from the disk
// is used. A drop is an HTML drop event carrying the file, as the browser sends when a file is
// dragged from the desktop and let go over the window.
import { activeTab, FIGURE, session, sessionShows, showFigure, textOf } from "../ui.mjs";
import { settle } from "../capture.mjs";
import { IMAGE, sunsetFile } from "./layer-forge.mjs";

const PICTURE = ".inspector section.picture";
const DROP = ".picture-menu[aria-label='Dropped image']";

/** Drops the file ({ name, mimeType, buffer }) on the window at x, y. */
async function dropFile(page, file, x, y) {
  await page.evaluate(
    ({ name, type, bytes, x, y }) => {
      const dt = new DataTransfer();
      dt.items.add(new File([new Uint8Array(bytes)], name, { type }));
      document.elementFromPoint(x, y).dispatchEvent(new DragEvent("drop", { dataTransfer: dt, clientX: x, clientY: y, bubbles: true, cancelable: true }));
    },
    { name: file.name, type: file.mimeType, bytes: [...file.buffer], x, y },
  );
}

/** The figure: the image as opened, then Texture Forge holding it in each mode. [label, params]. */
const MODES = [
  ["Warp", { picMode: 0 }],
  ["Relief", { picMode: 1, picColors: 0 }],
  ["Relief, Colors: Picture", { picMode: 1, picColors: 1 }],
  ["Blend", { picMode: 2 }],
];

export default [
  {
    device: "desktop",
    shots: [
      {
        id: "images-drop-menu",
        // The sunset dropped on Gradient Lab's main image, a little left of its middle.
        setup: async (page) => {
          const b = await page.locator(".center").boundingBox();
          await dropFile(page, await sunsetFile(page), Math.round(b.x + b.width * 0.35), Math.round(b.y + b.height * 0.4));
          await page.locator(DROP).waitFor();
          await page.locator(`${DROP} button:text-is('Relief')`).focus();
        },
        clip: DROP,
        highlight: [`${DROP} button:text-is('Relief')`],
        check: async (page) => {
          const heads = await page.locator(`${DROP} .menu-head`).allInnerTexts();
          const items = await page.$$eval(`${DROP} button`, (bs) => bs.map((b) => `${b.textContent.trim()}${b.disabled ? "(off)" : ""}`));
          return (heads.join("|") === "Layer Forge|Open in Texture Forge" && items.join("|") === "Add to Layer Forge|Warp|Relief|Blend" && (await activeTab(page)) === "Gradient Lab") || `the menu holds ${heads} ${items}`;
        },
      },
      {
        id: "images-modes",
        // Relief clicked: Texture Forge holds the image in Relief. The figure then draws the image as
        // a look of its own, and Texture Forge's look with it in each mode.
        setup: async (page) => {
          await page.locator(`${DROP} button:text-is('Relief')`).click();
          await page.locator(`${PICTURE} .picture-source .hint:text-is('From ${IMAGE}')`).waitFor();
          await settle(page);
          const tex = (await session(page)).genomes.textures;
          const img = JSON.parse(tex.params.picture);
          const looks = [img, ...MODES.map(([, p]) => ({ ...tex, params: { ...tex.params, ...p } }))];
          await showFigure(page, { looks, labels: [`${IMAGE}, as opened`, ...MODES.map(([l]) => l)], size: 200, perRow: 5 });
        },
        clip: FIGURE,
        margin: 0,
        format: "jpeg",
        check: async (page) => {
          const n = await page.locator(`${FIGURE} img`).count();
          const from = await textOf(page, `${PICTURE} .picture-source .hint`);
          const mode = await textOf(page, `${PICTURE} .param:has(label:text-is('Mode')) .seg button.on`);
          if (n !== 5 || (await activeTab(page)) !== "Texture Forge" || from !== `From ${IMAGE}` || mode !== "Relief") return `${n} pictures, ${await activeTab(page)}, "${from}", Mode ${mode}`;
          return sessionShows(
            page,
            (s, name) => {
              const p = JSON.parse(s.genomes.textures.params.picture);
              return s.genomes.textures.params.picMode === 1 && p.effect === "image" && p.params.name === name && s.genomes.gradient.params.picture === undefined;
            },
            IMAGE,
            "Texture Forge doesn't hold the image in Relief",
          );
        },
      },
    ],
  },
];
