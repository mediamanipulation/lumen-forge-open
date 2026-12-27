// Shots for "The Library" (manual/chapters/library.md): the drawer with looks saved every way, a
// card's hover buttons beside a favourite, Save current's name field, the undo bar after a delete,
// the note after an import, and the phone's action sheet. The drawer and gallery as a whole come
// from tour-drawer and tour-gallery, and a look's menu from pictures-library-menu.
// See scripts/manual-shots.mjs for the shape.
import { clickTab, textOf } from "../ui.mjs";
import { settle } from "../capture.mjs";

const DRAWER = ".lib-drawer";
/** A card in the drawer, by its name. */
const card = (name) => `${DRAWER} .look:has(.look-name:text-is('${name}'))`;
/** The names of the drawer's cards, in order. */
const names = (page) => page.locator(`${DRAWER} .look-name`).allTextContents();
/** Waits until the rail's count reads n. */
const countIs = (page, n) => page.waitForFunction((n) => document.querySelector(".lib-count")?.textContent === String(n), n);

/** Phone: CDP touches, for a long press (Playwright only taps). */
const cdps = new WeakMap();
async function touch(page, type, x, y) {
  if (!cdps.has(page)) cdps.set(page, await page.context().newCDPSession(page));
  await cdps.get(page).send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y, id: 1 }] });
}

export default [
  {
    device: "desktop",
    shots: [
      {
        id: "library-drawer",
        // Six looks saved each way the chapter lists: the rail's ☆, S, and a ring tile's ★, across
        // five forges. Then the drawer, and ☆ on two cards to make them favourites.
        setup: async (page) => {
          await page.locator(".lib-save").click(); // Gradient Lab 1
          await countIs(page, 1);
          await page.locator(".mutant .adopt").nth(2).click();
          await settle(page);
          await page.keyboard.press("s"); // Gradient Lab 2
          await countIs(page, 2);
          await clickTab(page, "Spheroid Forge");
          await settle(page);
          await page.locator(".lib-save").click(); // Spheroid Forge 1
          await countIs(page, 3);
          await clickTab(page, "Texture Forge");
          await settle(page);
          await page.locator(".stage > .mutant:nth-child(3)").hover();
          await page.locator(".stage > .mutant:nth-child(3) .tile-act").first().click(); // Texture Forge 1
          await countIs(page, 4);
          await clickTab(page, "Fractal Forge");
          await settle(page);
          await page.keyboard.press("s"); // Fractal Forge 1
          await countIs(page, 5);
          await clickTab(page, "Signal Rain");
          await settle(page);
          await page.locator(".lib-save").click(); // Signal Rain 1
          await countIs(page, 6);
          await page.locator(".lib-open").click();
          await page.locator(`${DRAWER} .look`).nth(5).waitFor();
          for (const n of ["Spheroid Forge 1", "Fractal Forge 1"]) {
            await page.locator(card(n)).hover();
            await page.locator(`${card(n)} .look-fav`).click();
          }
          // A click on the drawer's empty part takes the focus off the last ☆ (a focused card shows
          // its buttons too).
          await page.locator(DRAWER).click({ position: { x: 300, y: 700 } });
        },
        clip: [`${DRAWER} .libview-head`, `${DRAWER} .look:last-child`],
        format: "jpeg",
        // 1 the header's buttons, 2 the tabs (after the last one), 3 the filter row (after its
        // chips), 4 a card's name and forge.
        markers: [
          { sel: `${DRAWER} .libview-head h3`, at: "right", dx: 150 },
          { sel: `${DRAWER} .lib-tab[data-tab='animate']`, at: "right", dx: 34 },
          { sel: `${DRAWER} .lib-chip[data-filter='notExported']`, at: "right", dx: 34 },
          { sel: `${card("Gradient Lab 1")} .look-forge`, at: "right", dx: 14, dy: -8 },
        ],
        check: async (page) => {
          const got = (await names(page)).join(", ");
          const want = "Signal Rain 1, Fractal Forge 1, Texture Forge 1, Spheroid Forge 1, Gradient Lab 2, Gradient Lab 1";
          if (got !== want) return `the drawer holds ${got}`;
          const tabs = await page.$$eval(`${DRAWER} .lib-tab`, (bs) => bs.map((b) => `${b.firstChild.textContent.trim()} ${b.querySelector(".n").textContent}${b.classList.contains("empty") ? "(dim)" : ""}`));
          const wantTabs = "All 6|★ Favourites 2|Gradient Lab 2|Spheroid Forge 1|Texture Forge 1|Fractal Forge 1|Signal Rain 1|Fluid Lab 0(dim)|Layer Forge 0(dim)|Animation Forge 0(dim)|Studio Forge 0(dim)|Alien Forge 0(dim)";
          if (tabs.join("|") !== wantTabs) return `the tabs read ${tabs.join(" | ")}`;
          const favs = await page.locator(`${DRAWER} .look.fav .look-name`).allTextContents();
          if (favs.join(", ") !== "Fractal Forge 1, Spheroid Forge 1") return `the favourites are ${favs.join(", ")}`;
          const chips = await page.$$eval(`${DRAWER} .lib-chip`, (bs) => bs.map((b) => `${b.firstChild.textContent.trim()} ${b.querySelector(".n").textContent}${b.getAttribute("aria-pressed") === "true" ? "(on)" : ""}`));
          return chips.join("|") === "To review 6|✓ Kept 0|✕ Rejected 0|Not exported 6" || `the filter chips read ${chips.join(" | ")}`;
        },
      },
      {
        id: "library-card",
        // The pointer on Texture Forge 1: its ☆, ⬇ and ⋯ show, and ✓ and ✕ along its bottom.
        // Spheroid Forge 1 beside it is a favourite, so it shows a gold ★.
        setup: (page) => page.locator(`${card("Texture Forge 1")} .look-open`).hover(),
        clip: [card("Texture Forge 1"), card("Spheroid Forge 1")],
        margin: 10,
        // 1 ☆ Favourite, 2 ⬇ Export PNG, 3 ⋯ More, 4 ✓ Keep and ✕ Reject, 5 a favourite's ★.
        markers: [
          { sel: `${card("Texture Forge 1")} .look-fav`, at: "bottom", dy: 24 },
          { sel: `${card("Texture Forge 1")} .look-export`, at: "bottom", dy: 24 },
          { sel: `${card("Texture Forge 1")} .look-more`, at: "bottom", dy: 24 },
          { sel: `${card("Texture Forge 1")} .look-judge`, at: "right" },
          { sel: `${card("Spheroid Forge 1")} .look-star`, at: "right", dx: 20 },
        ],
        check: async (page) => {
          const acts = await page.$$eval(`${card("Texture Forge 1")} .look-act`, (bs) => bs.map((b) => `${b.getAttribute("aria-label")}:${b.title}:${b.disabled ? "off" : "on"}`));
          const want = "Favourite:Favourite:on|Export PNG:Export PNG:on|More actions:More:on|Keep:Keep (K):on|Reject:Reject (X):on";
          if (acts.join("|") !== want) return `the buttons are ${acts.join(" | ")}`;
          const shown = await page.locator(`${card("Texture Forge 1")} .look-acts`).evaluate((e) => getComputedStyle(e).opacity);
          const title = await page.locator(`${card("Texture Forge 1")} .look-name`).getAttribute("title");
          return (shown === "1" && title === "Double-click to rename") || `buttons at opacity ${shown}, name title "${title}"`;
        },
      },
      {
        id: "library-rename",
        // Save current in the drawer's header: the main image (Signal Rain) is saved and its name
        // opens for editing at the top of the grid.
        setup: async (page) => {
          await page.locator(`${DRAWER} .libview-head button:has-text('Save current')`).click();
          await page.locator(`${DRAWER} .look-rename`).waitFor();
          await page.mouse.move(300, 860);
        },
        clip: `${DRAWER} .look:first-child`,
        check: async (page) => {
          const value = await page.locator(`${DRAWER} .look-rename`).inputValue();
          const focused = await page.locator(`${DRAWER} .look-rename`).evaluate((e) => e === document.activeElement && e.selectionStart === 0 && e.selectionEnd === e.value.length);
          const first = await page.locator(`${DRAWER} .look:first-child .look-rename`).count();
          return (value === "Signal Rain 2" && focused && first === 1) || `the field reads "${value}", focused and selected ${focused}, first card ${first}`;
        },
      },
      {
        id: "library-undo",
        // A name typed and Enter; then Delete from Gradient Lab 1's right-click menu: the undo bar.
        setup: async (page) => {
          await page.keyboard.type("Night static");
          await page.keyboard.press("Enter");
          await page.locator(card("Night static")).waitFor();
          await page.locator(`${card("Gradient Lab 1")} .look-open`).click({ button: "right" });
          await page.locator(".look-menu").waitFor();
          await page.locator(".look-menu button:text-is('Delete')").click();
          await page.locator(`${DRAWER} .lib-undo`).waitFor();
        },
        clip: `${DRAWER} .lib-undo`,
        margin: 8,
        check: async (page) => {
          const text = await textOf(page, `${DRAWER} .lib-undo span`);
          const gone = await page.locator(card("Gradient Lab 1")).count();
          const count = await textOf(page, ".lib-count");
          const button = await textOf(page, `${DRAWER} .lib-undo button`);
          return (text === "Deleted 'Gradient Lab 1'" && button === "Undo" && gone === 0 && count === "6") || `the bar reads "${text}" with "${button}", card shown ${gone}, count ${count}`;
        },
      },
      {
        id: "library-import",
        // Undo puts the look back. Then Import… with a library file of three looks, one of a forge
        // this version doesn't have.
        setup: async (page) => {
          await page.locator(`${DRAWER} .lib-undo button:text-is('Undo')`).click();
          await page.locator(card("Gradient Lab 1")).waitFor();
          const looks = await page.evaluate(() => {
            const t = window.__lumenTest;
            return [
              { name: "Deep sea", genome: t.defaultLook("fractals"), fav: true },
              { name: "Ember glass", genome: t.defaultLook("spheroids"), fav: false },
              { name: "From a newer version", genome: { ...t.defaultLook("gradient"), effect: "nebula" }, fav: false },
            ];
          });
          const file = JSON.stringify({ app: "lumen-forge", version: 2, looks }, null, 2);
          const chooser = page.waitForEvent("filechooser");
          await page.locator(`${DRAWER} .libview-head button:text-is('Import…')`).click();
          await (await chooser).setFiles({ name: "looks-from-a-friend.json", mimeType: "application/json", buffer: Buffer.from(file) });
          await page.locator(`${DRAWER} .lib-note`).waitFor();
          await settle(page);
        },
        clip: [`${DRAWER} .libview-head`, `${DRAWER} .lib-note`],
        highlight: [`${DRAWER} .lib-note`],
        check: async (page) => {
          const note = await textOf(page, `${DRAWER} .lib-note`);
          const got = (await names(page)).slice(0, 2).join(", ");
          const count = await textOf(page, ".lib-count");
          return (note === "Imported 2 · skipped 1 this version can't open" && got === "Deep sea, Ember glass" && count === "9") || `the note reads "${note}", first ${got}, count ${count}`;
        },
      },
    ],
  },
  {
    device: "phone",
    shots: [
      {
        id: "library-phone-actions",
        // Three looks saved with the bar's ☆ (the second after adopting a tile, the third in
        // Spheroid Forge), the Library sheet opened with ▦, and a long press on the newest card.
        setup: async (page) => {
          await page.locator(".bar .save").tap();
          await page.locator(".toast", { hasText: "Saved" }).waitFor();
          await page.locator(".ptile").first().tap();
          await settle(page);
          await page.locator(".bar .save").tap();
          await page.locator(".chips button", { hasText: "Spheroid" }).tap();
          await settle(page);
          await page.locator(".bar .save").tap();
          await page.waitForFunction(() => document.querySelectorAll(".toast").length === 1);
          await page.locator(".toast").waitFor({ state: "detached", timeout: 6000 });
          await page.locator(".bar .lib").tap();
          await page.locator(".sheet[aria-label='Library'] .look").nth(2).waitFor();
          await page.waitForTimeout(400);
          const b = await page.locator(".sheet .look-open").first().boundingBox();
          await touch(page, "touchStart", b.x + b.width / 2, b.y + b.height / 2);
          await page.waitForTimeout(650);
          await touch(page, "touchEnd");
          await page.locator(".look-actions").waitFor();
          await page.waitForTimeout(300);
        },
        check: async (page) => {
          const head = await textOf(page, ".look-actions-head");
          const items = await page.$$eval(".look-actions button", (bs) => bs.map((b) => `${b.textContent.trim()}${b.disabled ? "(off)" : ""}`));
          const want = "View full screen|✓ Keep|✕ Reject|Clear verdict|Favourite|Rename|Share image|Add to Layer Forge|Animate|Warp|Relief|Blend|Delete|Cancel";
          const sheet = await page.locator(".sheet[aria-label='Library'] .look-name").allTextContents();
          if (sheet.join(", ") !== "Spheroid Forge 1, Gradient Lab 2, Gradient Lab 1") return `the sheet holds ${sheet.join(", ")}`;
          return (head === "Spheroid Forge 1" && items.join("|") === want) || `"${head}": ${items.join(" | ")}`;
        },
      },
    ],
  },
];
