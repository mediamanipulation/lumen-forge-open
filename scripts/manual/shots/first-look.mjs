// Shots for "Your first look in ten minutes" (manual/chapters/first-look.md): each step of the
// walk-through, done through the app the way the chapter tells the reader to, on a desktop and on
// a phone. See scripts/manual-shots.mjs for the shape.
import { activeChip, activeTab, clickTab, keepRing, ringChanged, sessionShows, textOf } from "../ui.mjs";

/** The Layout dial in the inspector (Spheroid Forge). */
const LAYOUT = ".inspector .param:has(label:text-is('Layout'))";
/** Neon's first color stop (src/engine/gradient.ts PALETTES), as the app stores it. */
const NEON_FIRST = [5 / 255, 0, 13 / 255];

export default [
  {
    device: "desktop",
    shots: [
      {
        id: "first-forge",
        setup: (page) => clickTab(page, "Spheroid Forge"),
        highlight: [".topbar .effects button.on"],
        check: async (page) => {
          const tab = await activeTab(page);
          return tab === "Spheroid Forge" || `the active tab is ${tab}, not Spheroid Forge`;
        },
      },
      {
        id: "first-ring",
        setup: async (page) => {
          await keepRing(page);
          await page.locator(".mut-actions button", { hasText: "Mutate again" }).click();
        },
        highlight: [".mut-actions button:has-text('Mutate again')"],
        check: async (page) => (await ringChanged(page)) || "the ring didn't change",
      },
      {
        id: "first-adopt",
        setup: async (page) => {
          await page.evaluate(() => (window.__manualTile = JSON.stringify(window.__lumenTest.ring()[2])));
          await page.getByRole("button", { name: "Mutation 3", exact: true }).click();
          await page.mouse.move(1000, 880); // off the ring, so no tile shows its buttons
          // The click leaves the keyboard focus on the tile, which would show its ★ and ⬇ too.
          await page.evaluate(() => document.activeElement?.blur());
        },
        // The ring, main image and lineage strip, without the inspector: the figure sits in the
        // narrower Desktop half of a Desktop/Phone pair.
        clip: ".workspace",
        format: "jpeg",
        // 1 the tile, now the main image, 2 the look it replaced, in the lineage strip.
        markers: [".center", { sel: ".lineage .ancestor", at: "right", dx: 34 }],
        check: async (page) => {
          const ancestors = await page.locator(".lineage .ancestor").count();
          if (ancestors !== 1) return `the lineage holds ${ancestors} looks, not 1`;
          const tile = JSON.parse(await page.evaluate(() => window.__manualTile));
          return sessionShows(page, (s, t) => JSON.stringify(s.genomes.spheroids) === t, JSON.stringify(tile), "the main image isn't the third tile's look");
        },
      },
      {
        id: "first-dial",
        setup: (page) => page.locator(`${LAYOUT} button[role=radio]:text-is('Grid')`).click(),
        highlight: [`${LAYOUT} .seg`],
        check: async (page) => {
          const on = await textOf(page, `${LAYOUT} button[aria-checked=true]`);
          if (on !== "Grid") return `Layout shows ${on}, not Grid`;
          return sessionShows(page, (s) => s.genomes.spheroids.params.layout === 1, null, "the saved look's Layout isn't Grid");
        },
      },
      {
        id: "first-lock",
        setup: (page) => page.locator(`${LAYOUT} button.lock`).click(),
        clip: LAYOUT,
        margin: 16,
        highlight: [`${LAYOUT} button.lock`],
        check: async (page) => {
          const lock = page.locator(`${LAYOUT} button.lock`);
          const [pressed, title] = [await lock.getAttribute("aria-pressed"), await lock.getAttribute("title")];
          return (pressed === "true" && title === "Locked: mutations leave this alone") || `the lock is pressed ${pressed}, title "${title}"`;
        },
      },
      {
        id: "first-again",
        setup: async (page) => {
          await keepRing(page);
          await page.locator(".mut-actions button", { hasText: "Mutate again" }).click();
        },
        highlight: [".mut-actions button:has-text('Mutate again')"],
        check: async (page) => {
          if (!(await ringChanged(page))) return "the ring didn't change";
          const layouts = await page.evaluate(() => window.__lumenTest.ring().map((g) => g.params.layout));
          return layouts.every((l) => l === 1) || `the tiles' Layouts are ${layouts.join(", ")}, not all Grid`;
        },
      },
      {
        id: "first-save",
        setup: async (page) => {
          await page.locator(".lib-save").click();
          await page.waitForFunction(() => document.querySelector(".lib-count")?.textContent === "1");
          await page.locator(".lib-open").click();
          await page.locator(".lib-drawer .look").first().waitFor();
        },
        // The rail and the drawer: the figure sits in the narrower Desktop half of a pair.
        clip: [".lib-open", ".lib-drawer .libview-head", ".lib-drawer .look"],
        margin: 16,
        format: "jpeg",
        highlight: [".lib-count", ".lib-drawer .look"],
        check: async (page) => {
          const names = await page.locator(".lib-drawer .look-name").allTextContents();
          const count = await textOf(page, ".lib-count");
          return (names.join(", ") === "Spheroid Forge 1" && count === "1") || `the drawer holds ${names.join(", ")}, the count reads ${count}`;
        },
      },
      {
        id: "first-export",
        setup: async (page) => {
          await page.keyboard.press("Escape");
          await page.locator(".export > button.primary").click();
          await page.locator(".popover button", { hasText: "Render PNG" }).click();
          await page.locator(".popover .hint", { hasText: "Saved 4096×4096" }).waitFor({ timeout: 60000 });
        },
        clip: [".export > button.primary", ".topbar .manual-btn", ".export .popover"],
        highlight: [".popover .seg:not(.export-tabs) button.on", ".popover button:has-text('Render PNG')"],
        check: async (page) => {
          const tab = await textOf(page, ".popover .export-tabs button[aria-selected=true]");
          const edge = await textOf(page, ".popover .seg:not(.export-tabs) button.on");
          const dims = await textOf(page, ".popover .dims");
          const msg = await textOf(page, ".popover p.hint:last-child");
          const want = ["Image", "4K", "4096 × 4096 px · Square", "Saved 4096×4096"];
          const got = [tab, edge, dims, msg];
          return got.join(" | ") === want.join(" | ") || `the popover shows ${got.join(" | ")}`;
        },
      },
    ],
  },
  {
    device: "phone",
    shots: [
      {
        id: "first-forge-phone",
        setup: (page) => page.locator(".chips button", { hasText: "Spheroid" }).tap(),
        highlight: [".chips button.on"],
        check: async (page) => {
          const chip = await activeChip(page);
          return chip === "Spheroid" || `the lit chip is ${chip}, not Spheroid`;
        },
      },
      {
        id: "first-ring-phone",
        setup: async (page) => {
          await keepRing(page);
          await page.locator(".bar .mutate").tap();
        },
        highlight: [".bar .mutate"],
        check: async (page) => (await ringChanged(page)) || "the ring didn't change",
      },
      {
        id: "first-adopt-phone",
        setup: async (page) => {
          await page.evaluate(() => (window.__manualTile = JSON.stringify(window.__lumenTest.ring()[2])));
          await page.locator(".ptile[data-i='2']").tap();
        },
        markers: [".phone-main"],
        check: async (page) => {
          const tile = JSON.parse(await page.evaluate(() => window.__manualTile));
          return sessionShows(page, (s, t) => JSON.stringify(s.genomes.spheroids) === t, JSON.stringify(tile), "the main image isn't the third tile's look");
        },
      },
      {
        id: "first-palette-phone",
        setup: async (page) => {
          await page.locator(".bar .more").tap();
          await page.locator(".swatch[aria-label='Neon']").tap();
        },
        highlight: [".swatch[aria-label='Neon']"],
        check: async (page) =>
          sessionShows(
            page,
            (s, c) => s.genomes.spheroids.gradient.stops[0].color.every((v, i) => Math.abs(v - c[i]) < 1e-6),
            NEON_FIRST,
            "the look's colors aren't Neon",
          ),
      },
      {
        id: "first-save-phone",
        setup: async (page) => {
          await page.locator(".sheet-backdrop").tap({ position: { x: 195, y: 20 } });
          await page.locator(".bar .save").tap();
          await page.locator(".toast", { hasText: "Saved" }).waitFor();
        },
        highlight: [".toast"],
        check: async (page) => {
          const toast = await textOf(page, ".toast");
          return toast === "Saved · Rename" || `the toast reads "${toast}"`;
        },
      },
      {
        id: "first-share-phone",
        setup: async (page) => {
          // Edge on Windows can hand files to the share sheet; a phone browser that can't saves
          // the image instead ("Image saved"). Pinned so the picture is the phone's.
          await page.evaluate(() => (navigator.canShare = () => true));
          await page.locator(".bar .share").tap();
          await page.locator(".share-ready").waitFor({ timeout: 30000 });
        },
        highlight: [".share-ready"],
        check: async (page) => {
          const label = await page.locator(".share-ready").getAttribute("aria-label");
          const button = await textOf(page, ".share-ready button.primary");
          return (label === "Image ready" && button === "Share image") || `the bar is "${label}" with "${button}"`;
        },
      },
    ],
  },
];
