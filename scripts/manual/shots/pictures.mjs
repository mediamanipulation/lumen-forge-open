// Shots for "Pictures" (manual/chapters/pictures.md): a picture sent on three times through the
// right-click menu (the four levels side by side), the menu once three levels are reached, a saved
// look's menu in the Library drawer, a picture whose image is missing, and the phone's More sheet
// after a picture is sent from it. The menu, the window after a send and the three modes come from
// Texture Forge's shots (textures-send-menu, textures-picture, strip-textures-picMode).
// See scripts/manual-shots.mjs for the shape.
import { activeChip, activeTab, clickTab, FIGURE, hideFigure, session, sessionShows, showFigure, textOf } from "../ui.mjs";
import { settle } from "../capture.mjs";

const PICTURE = ".inspector section.picture";
const LIMIT = "Three layers of pictures is the most";
/** Scrolls the inspector so the first match of sel is at the top of it. */
const scrollTo = (page, sel) => page.locator(sel).first().evaluate((e) => e.scrollIntoView({ block: "start" }));

/** Right-clicks the middle of the main image and waits for the menu. */
async function rightClick(page) {
  const b = await page.locator(".center").boundingBox();
  await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2, { button: "right" });
  await page.locator(".picture-menu").waitFor();
}

/** How many levels of pictures a look holds, following each picture's own picture. */
function depthOf(look) {
  let n = 0;
  for (let g = look; g?.params?.picture; g = JSON.parse(g.params.picture)) n++;
  return n;
}

/** The modes sent at each level, through the menu. */
const SENDS = ["Warp", "Relief", "Blend"];

/** An image look whose file isn't kept on this device. */
const MISSING = {
  effect: "image",
  params: { image: "img-00000000000000000000000000000000", name: "beach.jpg", w: 1600, h: 1200 },
  gradient: { stops: [{ pos: 0, color: [0, 0, 0] }, { pos: 1, color: [1, 1, 1] }] },
  seed: 0,
};

export default [
  {
    device: "desktop",
    shots: [
      {
        id: "pictures-nested",
        // Gradient Lab's look sent to Texture Forge in Warp, then Texture Forge's look (picture and
        // all) sent on in Relief, then again in Blend: each level as the session holds it.
        setup: async (page) => {
          const looks = [await page.evaluate(() => window.__lumenTest.defaultLook("gradient"))];
          for (const mode of SENDS) {
            await rightClick(page);
            await page.locator(`.picture-menu button:text-is('${mode}')`).click();
            await settle(page);
            const ok = await sessionShows(page, (s, n) => {
              let d = 0;
              for (let g = s.genomes.textures; g?.params?.picture; g = JSON.parse(g.params.picture)) d++;
              return s.effectId === "textures" && d === n;
            }, looks.length, "no");
            if (ok !== true) throw new Error(`Texture Forge doesn't hold ${looks.length} levels after ${mode}`);
            looks.push((await session(page)).genomes.textures);
          }
          await showFigure(page, {
            looks,
            labels: ["Gradient Lab's look", "1 level: in Warp", "2 levels: that, in Relief", "3 levels: that, in Blend"],
            size: 230,
            perRow: 4,
          });
        },
        clip: FIGURE,
        margin: 0,
        format: "jpeg",
        check: async (page) => {
          const n = await page.locator(`${FIGURE} img`).count();
          const s = await session(page);
          const modes = [];
          for (let g = s.genomes.textures; g?.params?.picture; g = JSON.parse(g.params.picture)) modes.push(g.params.picMode);
          const from = await textOf(page, `${PICTURE} .picture-source .hint`);
          return (n === 4 && (await activeTab(page)) === "Texture Forge" && modes.join() === "2,1,0" && from === "From Texture Forge") || `${n} pictures, modes ${modes}, "${from}"`;
        },
      },
      {
        id: "pictures-limit",
        // Three levels: the right-click menu's picture items are grayed out.
        setup: async (page) => {
          await hideFigure(page);
          await rightClick(page);
        },
        clip: ".picture-menu",
        check: async (page) => {
          const items = await page.$$eval(".picture-menu button", (bs) => bs.map((b) => `${b.textContent.trim()}:${b.disabled ? b.title : "on"}`));
          const want = ["View full screen:on", `Add to Layer Forge:${LIMIT}`, "Animate:on", `Add to Studio Forge:${LIMIT}`, `Warp:${LIMIT}`, `Relief:${LIMIT}`, `Blend:${LIMIT}`];
          if (items.join("|") !== want.join("|")) return `the menu holds ${items.join(" | ")}`;
          return depthOf((await session(page)).genomes.textures) === 3 || "Texture Forge doesn't hold three levels";
        },
      },
      {
        id: "pictures-library-menu",
        // Gradient Lab's look saved with S, the Library drawer opened, and the card's ⋯ clicked.
        setup: async (page) => {
          await page.keyboard.press("Escape");
          await clickTab(page, "Gradient Lab");
          await settle(page);
          await page.keyboard.press("s");
          await page.locator(".lib-count").filter({ hasText: "1" }).waitFor();
          await page.locator(".lib-open").click();
          const card = page.locator(".lib-drawer .look").first();
          await card.waitFor();
          await card.hover();
          await card.locator(".look-more").click();
          await page.locator(".look-menu").waitFor();
          await page.locator(".look-menu button:text-is('Warp')").focus();
        },
        clip: ".look-menu",
        highlight: [".look-menu .look-menu-modes"],
        check: async (page) => {
          const head = await page.locator(".look-menu .menu-head").allInnerTexts();
          const items = await page.$$eval(".look-menu button", (bs) => bs.map((b) => `${b.textContent.trim()}${b.disabled ? "(off)" : ""}`));
          const name = await textOf(page, ".lib-drawer .look .look-name");
          const want = "View full screen|Keep|Reject|Clear verdict|Rename|Export PNG…|Add to Layer Forge|Animate|Add to Studio Forge|Warp|Relief|Blend|Delete";
          return (head.join() === "Send to Texture Forge" && items.join("|") === want && name === "Gradient Lab 1") || `menu ${head} ${items.join("|")}, card ${name}`;
        },
      },
      {
        id: "pictures-missing",
        // Relief clicked in that menu: the drawer closes and Texture Forge holds the saved look
        // (checked). Then a Texture Forge look whose picture is an image this device doesn't have,
        // opened through the hook.
        setup: async (page) => {
          await page.locator(".look-menu button:text-is('Relief')").click();
          await settle(page);
          const sent = await sessionShows(page, (s) => s.effectId === "textures" && s.genomes.textures.params.picMode === 1 && JSON.parse(s.genomes.textures.params.picture).effect === "gradient", null, "no");
          if (sent !== true || (await page.locator(".lib-drawer").count()) > 0) throw new Error("Relief from the Library menu didn't send the saved look, or the drawer stayed open");
          const start = await page.evaluate(() => window.__lumenTest.defaultLook("textures"));
          const look = { ...start, params: { ...start.params, picture: JSON.stringify(MISSING), picMode: 0 } };
          await page.evaluate((look) => window.__lumenTest.open(look), look);
          await page.locator(`${PICTURE} .picture-source .hint:text-is('Image missing')`).waitFor();
          await settle(page);
          await scrollTo(page, PICTURE);
        },
        clip: PICTURE,
        margin: 0,
        // 1 the checkerboard that stands in for the image, 2 "Image missing".
        markers: [
          { sel: `${PICTURE} .picture-thumb`, at: "right", dx: -14 },
          { sel: `${PICTURE} .picture-source .hint`, at: "right", dx: 34 },
        ],
        check: async (page) => {
          const hint = await textOf(page, `${PICTURE} .picture-source .hint`);
          const buttons = await page.$$eval(`${PICTURE} .picture-actions button`, (bs) => bs.map((b) => b.textContent.trim()).join("|"));
          return (hint === "Image missing" && buttons === "Replace with image…|Remove picture" && (await activeTab(page)) === "Texture Forge") || `"${hint}", ${buttons}`;
        },
      },
    ],
  },
  {
    device: "phone",
    shots: [
      {
        id: "pictures-phone",
        // In Gradient Lab, More › Picture › Warp: the app switches to Texture Forge with the sheet
        // still open, now showing Texture Forge's Picture section.
        setup: async (page) => {
          await page.locator(".bar .more").tap();
          await page.locator(".sheet[aria-label='More']").waitFor();
          const sec = page.locator(".more-sheet section:has(h3:text-is('Picture'))");
          await sec.evaluate((e) => e.scrollIntoView({ block: "end" }));
          await page.waitForTimeout(300);
          await sec.locator(".send-picture button:text-is('Warp')").tap();
          await page.locator(".more-sheet .picture-mode").waitFor();
          await settle(page);
          await sec.evaluate((e) => e.scrollIntoView({ block: "end" }));
          await page.waitForTimeout(300);
        },
        // 1 Send to Texture Forge, 2 Mode, 3 Replace with image…, 4 Remove picture.
        markers: [
          { sel: ".more-sheet p.hint:text-is('Send to Texture Forge')", at: "left", dx: 210 },
          { sel: ".more-sheet p.hint:text-is('Mode')", at: "left", dx: 210 },
          { sel: ".more-sheet button:text-is('Replace with image…')", at: "right" },
          { sel: ".more-sheet button:text-is('Remove picture')", at: "right" },
        ],
        check: async (page) => {
          if ((await activeChip(page)) !== "Texture") return `the chip is ${await activeChip(page)}`;
          const on = await textOf(page, ".more-sheet .picture-mode button.on");
          if (on !== "Warp") return `Mode shows ${on}`;
          return sessionShows(page, (s) => s.effectId === "textures" && s.genomes.textures.params.picMode === 0 && JSON.parse(s.genomes.textures.params.picture).effect === "gradient", null, "Texture Forge doesn't hold Gradient Lab's look in Warp");
        },
      },
    ],
  },
];
