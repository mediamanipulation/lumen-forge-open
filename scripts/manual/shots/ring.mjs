// Shots for "The ring of 12" (manual/chapters/ring.md): the tiles in order, the heat bar, the
// Mutation section, Gentle and Wild rings, a tile's buttons, its export, the lineage strip, a tile's
// right-click menu, and the phone's pager. See scripts/manual-shots.mjs for the shape.
import { keepRing, ringChanged, sessionShows, textOf } from "../ui.mjs";

/** The n-th ring tile on the desktop (1 to 12, clockwise from the top left). */
const tile = (n) => `.stage > .mutant:nth-child(${n})`;
/** Each tile's tooltip, in ring order. */
const titles = (page) => page.$$eval(".stage > .mutant .adopt", (bs) => bs.map((b) => b.title));
/** The tooltips the ring shows at strength s (Stage.tsx: min(1, s·(0.35 + 1.3k)), k = i/11). */
const expected = (s) => Array.from({ length: 12 }, (_, i) => `Adopt this mutation (intensity ${Math.round(Math.min(1, s * (0.35 + (1.3 * i) / 11)) * 100)}%)`);
/** True when the tiles' tooltips are those of strength s; else why not. */
async function tooltipsAt(page, s) {
  const got = await titles(page);
  const want = expected(s);
  return got.join("|") === want.join("|") || `the tooltips read ${got.map((t) => t.match(/\d+%/)?.[0]).join(", ")}`;
}
/** Sets the Gentle–Wild slider, as a drag would, and waits for the ring to regrow. */
async function strength(page, v) {
  await keepRing(page);
  await page.locator(".inspector .strength input").fill(String(v));
  await page.waitForFunction(() => JSON.stringify(window.__lumenTest.ring()) !== window.__manualRing);
  await page.mouse.move(700, 880); // off the ring, so no tile is hovered
}

/** Phone: CDP touches, for a pull held mid-way and a long press (Playwright only taps). */
const cdps = new WeakMap();
async function touch(page, type, x, y) {
  if (!cdps.has(page)) cdps.set(page, await page.context().newCDPSession(page));
  await cdps.get(page).send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y, id: 1 }] });
}
async function swipe(page, x1, y1, x2, y2) {
  await touch(page, "touchStart", x1, y1);
  for (let i = 1; i <= 10; i++) {
    await touch(page, "touchMove", x1 + ((x2 - x1) * i) / 10, y1 + ((y2 - y1) * i) / 10);
    await page.waitForTimeout(16);
  }
  await touch(page, "touchEnd");
  await page.waitForTimeout(500);
}
const pageNumber = (page) => page.locator(".dots button[aria-current='page']").getAttribute("aria-label");

export default [
  {
    device: "desktop",
    shots: [
      {
        id: "ring-order",
        clip: ".stage",
        format: "jpeg",
        // 1 to 12: the tiles in ring order, each marked at its top left corner.
        markers: Array.from({ length: 12 }, (_, i) => ({ sel: tile(i + 1), at: "top-left", dx: 4, dy: 4 })),
        check: (page) => tooltipsAt(page, 0.45),
      },
      {
        id: "ring-heat",
        clip: [tile(1), tile(12)],
        format: "jpeg",
        // 1 tile 1's heat bar (16 %), 2 tile 12's (74 %).
        markers: [
          { sel: `${tile(1)} .heat`, dy: -20 },
          { sel: `${tile(12)} .heat`, at: "right", dy: -20 },
        ],
        check: async (page) => {
          const heat = await page.$$eval(".stage > .mutant", (ms) => ms.map((m) => +m.style.getPropertyValue("--heat")));
          return (Math.abs(heat[0] - 0.1575) < 1e-9 && Math.abs(heat[11] - 0.7425) < 1e-9) || `the heat bars are ${heat[0]} and ${heat[11]}`;
        },
      },
      {
        id: "ring-mutation",
        clip: ".inspector .mutation",
        // 1 the Gentle–Wild slider, 2 Mutate again, 3 Randomize, 4 Pattern.
        markers: [
          { sel: ".inspector .strength input", at: "right", dx: -50 },
          { sel: ".mut-actions button:has-text('Mutate again')", at: "left", dx: -30 },
          { sel: ".mut-actions button:has-text('Randomize')", at: "right", dx: 28 },
          { sel: ".mut-actions .lock-pill", at: "right", dx: 28 },
        ],
        check: async (page) => {
          const v = await page.locator(".inspector .strength input").inputValue();
          const tips = await page.$$eval(".mut-actions button", (bs) => bs.map((b) => b.title));
          const want = ["Grow a fresh ring (Space)", "Start over with a random look (R)", "Keep the same random pattern while mutating"];
          return (v === "0.45" && tips.join("|") === want.join("|")) || `strength ${v}, tooltips ${tips.join(" | ")}`;
        },
      },
      {
        id: "ring-tile-actions",
        // Tile 2 saved with its ★ (which stays lit), then the pointer on tile 3.
        setup: async (page) => {
          await page.locator(`${tile(2)} .tile-act`).first().click();
          await page.waitForFunction(() => document.querySelector(".lib-count")?.textContent === "1");
          await page.locator(tile(3)).hover();
        },
        clip: [tile(2), tile(3)],
        margin: 16,
        format: "jpeg",
        // 1 tile 3's ★, 2 its ⬇, 3 tile 2's ★, lit once saved.
        markers: [
          { sel: `${tile(3)} .tile-act >> nth=0`, at: "bottom", dy: 28 },
          { sel: `${tile(3)} .tile-act >> nth=1`, at: "bottom", dy: 28 },
          { sel: `${tile(2)} .tile-act >> nth=0`, at: "bottom", dy: 28 },
        ],
        check: async (page) => {
          const star2 = page.locator(`${tile(2)} .tile-act`).first();
          const [pressed, title2] = [await star2.getAttribute("aria-pressed"), await star2.getAttribute("title")];
          const tips3 = await page.$$eval(`${tile(3)} .tile-act`, (bs) => bs.map((b) => `${b.title}/${b.getAttribute("aria-label")}`));
          const want3 = "Save to Library (keeps the main image)/Save mutation 3 to Library|Export this mutation…/Export mutation 3";
          if (pressed !== "true" || title2 !== "Saved to Library") return `tile 2's star: pressed ${pressed}, "${title2}"`;
          return tips3.join("|") === want3 || `tile 3's buttons: ${tips3.join(" | ")}`;
        },
      },
      {
        id: "ring-export-tile",
        setup: async (page) => {
          await page.locator(`${tile(3)} .tile-act`).nth(1).click();
          await page.locator(".export .popover .export-target").waitFor();
          await page.mouse.move(700, 880);
        },
        clip: [".export > button.primary", ".topbar .manual-btn", ".export .popover"],
        // 1 the tile being exported, 2 the note, 3 Use main image.
        markers: [
          { sel: ".export-target .preview", at: "top-left", dx: 4, dy: 4 },
          { sel: ".export-target .hint", at: "bottom-right", dy: 14 },
          { sel: ".export-target button:has-text('Use main image')", at: "right", dx: 26 },
        ],
        check: async (page) => {
          const hint = await textOf(page, ".export-target .hint");
          const tab = await textOf(page, ".popover .export-tabs button[aria-selected=true]");
          return (hint === "Exporting this look. The main image stays as it is." && tab === "Image") || `the popover says "${hint}" on the ${tab} tab`;
        },
      },
      {
        id: "ring-lineage",
        // Esc closes the popover; then five tiles adopted one after another.
        setup: async (page) => {
          await page.keyboard.press("Escape");
          for (const n of [6, 9, 3, 11, 5]) {
            await keepRing(page);
            await page.locator(`${tile(n)} .adopt`).click();
            await page.waitForFunction(() => JSON.stringify(window.__lumenTest.ring()) !== window.__manualRing);
          }
          await page.mouse.move(700, 880);
        },
        clip: [".lineage .lineage-label", ".lineage .ancestor >> nth=4"],
        margin: 34,
        format: "jpeg",
        // 1 the first look adopted from (the oldest), 2 the last (the newest).
        markers: [
          { sel: ".lineage .ancestor >> nth=0", at: "top", dy: -24 },
          { sel: ".lineage .ancestor >> nth=4", at: "top", dy: -24 },
        ],
        check: async (page) => {
          const n = await page.locator(".lineage .ancestor").count();
          const tip = await page.locator(".lineage .ancestor").first().getAttribute("title");
          const popover = await page.locator(".export .popover").count();
          return (n === 5 && tip === "Return to this ancestor" && popover === 0) || `${n} ancestors, tooltip "${tip}", popover open ${popover}`;
        },
      },
      {
        id: "ring-tile-menu",
        // A right-click on tile 4: its menu opens where the pointer is.
        setup: async (page) => {
          const b = await page.locator(tile(4)).boundingBox();
          await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2, { button: "right" });
          await page.locator(".tile-menu").waitFor();
        },
        clip: [tile(4), ".tile-menu"],
        margin: 10,
        format: "jpeg",
        check: async (page) => {
          const items = await page.$$eval(".tile-menu button", (bs) => bs.map((b) => b.textContent.trim()).join("|"));
          const label = await page.locator(".tile-menu").getAttribute("aria-label");
          const picture = await page.locator(".picture-menu:not(.tile-menu)").count();
          return (items === "View full screen|Save to Library|Export PNG…" && label === "Mutation" && picture === 0) || `the menu "${label}" holds ${items} (main image's menu open ${picture})`;
        },
      },
    ],
  },
  {
    // The Windows app's smallest window, so the two rings show at a size that fits the page.
    device: "desktop",
    viewport: { width: 1000, height: 640 },
    shots: [
      {
        id: "ring-gentle",
        setup: (page) => strength(page, 0.05),
        clip: ".stage",
        format: "jpeg",
        check: (page) => tooltipsAt(page, 0.05),
      },
      {
        id: "ring-wild",
        setup: (page) => strength(page, 1),
        clip: ".stage",
        format: "jpeg",
        check: async (page) => {
          const tips = await tooltipsAt(page, 1);
          if (tips !== true) return tips;
          return sessionShows(page, (s) => s.strength === 1, null, "the saved strength isn't 1");
        },
      },
    ],
  },
  {
    device: "phone",
    shots: [
      {
        id: "ring-phone-pull",
        // A finger pulled down the tiles and held there, past the point where letting go grows
        // fresh mutations.
        setup: async (page) => {
          const g = await page.locator(".pager").boundingBox();
          await keepRing(page);
          await touch(page, "touchStart", g.x + g.width / 2, g.y + 30);
          for (let i = 1; i <= 8; i++) {
            await touch(page, "touchMove", g.x + g.width / 2, g.y + 30 + i * 12);
            await page.waitForTimeout(16);
          }
        },
        // 1 the words above the tiles (the marker sits just left of them).
        markers: [{ sel: ".pull", dx: -100 }],
        check: async (page) => {
          const text = await textOf(page, ".pull");
          return text === "Release for new mutations" || `the pull says "${text}"`;
        },
      },
      {
        id: "ring-phone-wild",
        // Letting go grows a fresh ring; two swipes to the left reach the third page.
        setup: async (page) => {
          await touch(page, "touchEnd");
          await page.waitForFunction(() => JSON.stringify(window.__lumenTest.ring()) !== window.__manualRing);
          const g = await page.locator(".pager").boundingBox();
          const y = g.y + g.height / 2;
          await swipe(page, g.x + g.width * 0.8, y, g.x + g.width * 0.2, y);
          await swipe(page, g.x + g.width * 0.8, y, g.x + g.width * 0.2, y);
        },
        // 1 the third page's dot.
        markers: [{ sel: ".dots button:nth-child(3)", dx: 30 }],
        check: async (page) => {
          if (!(await ringChanged(page))) return "letting go didn't grow a fresh ring";
          const p = await pageNumber(page);
          const first = await page.locator(".pager-page").nth(2).locator(".ptile").first().getAttribute("aria-label");
          return (p === "Page 3 of 3" && first === "Mutation 9") || `${p}, its first tile is ${first}`;
        },
      },
      {
        id: "ring-phone-menu",
        // A long press (450 ms or more) on the third page's first tile.
        setup: async (page) => {
          const b = await page.locator(".ptile[data-i='8']").boundingBox();
          await touch(page, "touchStart", b.x + b.width / 2, b.y + b.height / 2);
          await page.waitForTimeout(650);
          await touch(page, "touchEnd");
          await page.waitForTimeout(300);
        },
        // 1 Save to Library, 2 Share, 3 Adopt.
        markers: ["Save to Library", "Share", "Adopt"].map((t) => ({ sel: `.tile-menu button:text-is('${t}')`, at: "right", dx: 24 })),
        check: async (page) => {
          const items = await page.$$eval(".tile-menu button", (bs) => bs.map((b) => b.textContent));
          return items.join(", ") === "Save to Library, Share, Adopt" || `the menu holds ${items.join(", ")}`;
        },
      },
      {
        id: "ring-phone-mutation",
        // A fresh press on the dimmed screen closes the menu; then ⋯ opens the More sheet.
        setup: async (page) => {
          await page.locator(".tile-menu-backdrop").tap({ position: { x: 20, y: 20 } });
          await page.locator(".bar .more").tap();
          await page.locator(".sheet[aria-label='More']").waitFor();
          await page.waitForTimeout(400);
        },
        // 1 the Gentle–Wild slider, 2 Randomize.
        markers: [
          { sel: ".more-sheet .strength input", at: "right", dx: -50, dy: -26 },
          { sel: ".more-sheet button:has-text('Randomize')", at: "right", dx: -30 },
        ],
        check: async (page) => {
          const menu = await page.locator(".tile-menu").count();
          const v = await page.locator(".more-sheet .strength input").inputValue();
          const head = await textOf(page, ".more-sheet section h3");
          return (menu === 0 && v === "0.45" && head === "Mutation") || `menu open ${menu}, strength ${v}, first section ${head}`;
        },
      },
    ],
  },
];
