// Shots for "Lumen Forge on a phone" (manual/chapters/phone.md): More › Settings, a phone set to the
// desktop layout with its Phone layout button, the phone turned sideways (with a sheet open), and a
// narrow phone. The rest of the chapter's figures come from tour, ring, first-look and the feature
// chapters. See scripts/manual-shots.mjs for the shape.
import { activeChip, textOf } from "../ui.mjs";

/** The phone's stored settings (lumen.settings). */
const settings = (page) => page.evaluate(() => JSON.parse(localStorage.getItem("lumen.settings") || "null"));
/** A More sheet row of Settings, by its label. */
const toggle = (label) => `.more-sheet label.toggle:has-text('${label}')`;
/** An element's box, in CSS px. */
const box = (page, sel) => page.locator(sel).first().boundingBox();

export default [
  {
    device: "phone",
    shots: [
      {
        id: "phone-settings",
        // ⋯ opens the More sheet; its Settings section comes just before Manual, the last, so scroll
        // the sheet to its end.
        setup: async (page) => {
          await page.locator(".bar .more").tap();
          await page.locator(".sheet[aria-label='More']").waitFor();
          await page.locator(".sheet[aria-label='More']").evaluate((s) => (s.scrollTop = s.scrollHeight));
          await page.waitForTimeout(400);
        },
        // 1 Swipe pages, 2 Pull to refresh, 3 Mutate button, 4 Shake to mutate, 5 Layout: each in the
        // row's empty middle, between the checkbox (or the word Layout) and the label. 6 Manual, on
        // the button's left, clear of its centered label.
        markers: [
          toggle("Swipe pages"),
          toggle("Pull to refresh"),
          toggle("Mutate button"),
          toggle("Shake to mutate"),
          { sel: toggle("Layout"), dx: -20 },
          { sel: ".more-sheet .manual-btn", at: "left", dx: 40 },
        ],
        check: async (page) => {
          // The last two sections: Settings, then the Manual button alone.
          const { head, rows, last } = await page.$eval(".more-sheet", (sheet) => {
            const sections = [...sheet.querySelectorAll(":scope > section")];
            const settings = sections.at(-2);
            return {
              head: settings.querySelector(":scope > h3")?.textContent,
              rows: [...settings.querySelectorAll("label.toggle")].map((l) => {
                const box = l.querySelector("input[type=checkbox]");
                const sel = l.querySelector("select");
                return `${l.textContent.replace(/Automatic|Phone|Desktop/g, "").trim()}=${box ? box.checked : sel.selectedOptions[0].textContent}`;
              }),
              last: sections.at(-1).innerText.trim(),
            };
          });
          const atEnd = await page.locator(".sheet[aria-label='More']").evaluate((s) => s.scrollTop + s.clientHeight >= s.scrollHeight - 1);
          const want = "Swipe pages=true, Pull to refresh=true, Mutate button=true, Shake to mutate=false, Layout=Automatic";
          return (head === "Settings" && rows.join(", ") === want && last === "Manual" && atEnd) || `sections ${head} then ${last}, rows ${rows.join(", ")}, at the end ${atEnd}`;
        },
      },
      {
        id: "phone-desktop",
        // More › Settings › Layout › Desktop: the desktop layout on a phone, in its small-window form.
        setup: async (page) => {
          await page.locator(toggle("Layout")).locator("select").selectOption("desktop");
          await page.locator(".topbar").waitFor();
          await page.waitForTimeout(400);
        },
        // 1 the Phone layout button (the marker in the space to its right); the device badge beside
        // it, outlined. Below them there's no room for markers, only the next row of buttons.
        markers: [{ sel: ".brand button:text-is('Phone layout')", at: "right", dx: 34 }],
        highlight: [".brand .device"],
        check: async (page) => {
          const badge = await textOf(page, ".brand .device");
          const button = await page.locator(".brand button:text-is('Phone layout')").count();
          const phone = await page.locator(".phone-layout").count();
          const s = await settings(page);
          return (badge === "Phone" && button === 1 && phone === 0 && s?.layout === "desktop") || `badge ${badge}, Phone layout buttons ${button}, phone layout shown ${phone}, Layout ${s?.layout}`;
        },
      },
    ],
  },
  {
    // A phone on its side, 844 × 390: tiles left, image in the middle, bar down the right.
    device: "phone",
    viewport: { width: 844, height: 390 },
    shots: [
      {
        id: "phone-landscape",
        // 1 the forge chips, 2 the tiles, 3 the main image, 4 the bar (Mutate as its icon).
        markers: [{ sel: ".chips button:text-is('Animation')", at: "right", dx: 36 }, ".pager-view", ".phone-main", { sel: ".bar .mutate", at: "left", dx: -26 }],
        check: async (page) => {
          const chip = await activeChip(page);
          const [pager, main, bar, chips] = await Promise.all([".pager", ".phone-main", ".bar", ".chips"].map((s) => box(page, s)));
          const icon = await page.locator(".bar .mutate").evaluate((b) => getComputedStyle(b).fontSize);
          const sideways = pager.x + pager.width <= main.x && main.x + main.width <= bar.x && chips.y + chips.height <= pager.y && bar.height > bar.width;
          return (chip === "Gradient" && sideways && icon === "0px") || `chip ${chip}, laid out sideways ${sideways}, Mutate's text size ${icon}`;
        },
      },
      {
        id: "phone-landscape-sheet",
        // ⋯ opens the More sheet, which comes in from the left over the tiles.
        setup: async (page) => {
          await page.locator(".bar .more").tap();
          await page.locator(".sheet[aria-label='More']").waitFor();
          await page.waitForTimeout(400);
        },
        // 1 the More sheet, down the left side (the marker at the right end of its grip row, clear of
        // the dials), 2 the main image, still in view.
        markers: [{ sel: ".sheet-grip", at: "right" }, ".phone-main"],
        check: async (page) => {
          const sheet = await box(page, ".sheet[aria-label='More']");
          const main = await box(page, ".phone-main");
          const ok = sheet.x === 0 && sheet.y === 0 && sheet.height === 390 && Math.round(sheet.width) === 380 && main.x >= sheet.x + sheet.width;
          return ok || `sheet at ${JSON.stringify(sheet)}, main image from x ${main.x}`;
        },
      },
    ],
  },
  {
    // A narrow phone, 360 × 780: smaller round buttons, and Mutate as its icon alone.
    device: "phone",
    viewport: { width: 360, height: 780 },
    shots: [
      {
        id: "phone-narrow",
        // 1 Mutate, as its spark icon alone (the marker sits above it).
        markers: [{ sel: ".bar .mutate", at: "top", dy: -34 }],
        check: async (page) => {
          const mutate = await box(page, ".bar .mutate");
          const undo = await box(page, ".bar .undo");
          const text = await page.locator(".bar .mutate").evaluate((b) => getComputedStyle(b).fontSize);
          return (mutate.width === 48 && undo.width === 40 && text === "0px") || `Mutate ${mutate.width} px wide (text ${text}), Undo ${undo.width} px`;
        },
      },
    ],
  },
];
