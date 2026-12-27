// Shots for the tour chapter (manual/chapters/tour.md). See scripts/manual-shots.mjs for the shape.
import { activeChip, activeTab, clickTab, textOf } from "../ui.mjs";

/** The inspector's section headings, top to bottom. */
const sections = (page) => page.$$eval(".inspector > section", (els) => els.map((e) => e.querySelector("h3")?.textContent?.trim()));
/** True when the top bar ends with Export and then ? (tooltip "Manual"); else what it ends with. */
async function endsWithHelp(page) {
  const end = await page.$$eval(".topbar .bar-end > *", (els) => els.map((e) => (e.matches(".export") ? "Export" : `${e.textContent.trim()} (${e.title})`)));
  return end.join(", ") === "Export, ? (Manual)" || `the bar ends with ${end.join(", ")}`;
}
/** True when every forge tab shows and the top bar ends inside the window; else why not. */
async function tabsFit(page, width) {
  const helpRight = await page.locator(".topbar .manual-btn").evaluate((e) => e.getBoundingClientRect().right);
  const over = await page.locator(".topbar .effects").evaluate((e) => e.scrollWidth - e.clientWidth);
  return (helpRight <= width && over <= 0) || `? ends at ${helpRight} (window ${width}), tabs over by ${over}`;
}
/** A marker just left of a heading in the inspector, in the section's padding. */
const beside = (sel) => ({ sel, at: "left", dx: -31 });

export default [
  {
    device: "desktop",
    shots: [
      {
        id: "tour-desktop",
        // 1 top bar (on its lower edge, clear of the tabs), 2 Library rail, 3 the ring, 4 main image, 5 lineage strip, 6 inspector.
        markers: [{ sel: ".topbar", at: "bottom", dy: 23 }, ".lib-rail", ".mutant", ".center", ".lineage", ".inspector"],
        check: async (page) => {
          const tab = await activeTab(page);
          return tab === "Gradient Lab" || `the active tab is ${tab}, not Gradient Lab`;
        },
      },
      {
        id: "tour-topbar-left",
        clip: [".brand", ".lib-toggle"],
        check: async (page) => {
          const badge = await textOf(page, ".brand .device");
          const title = await page.locator(".brand .device").getAttribute("title");
          return (badge === "Browser" && title === "Running as: Browser") || `the badge reads ${badge} (${title})`;
        },
      },
      {
        id: "tour-topbar-right",
        clip: [".history", ".topbar .manual-btn"],
        check: async (page) => {
          const format = await page.locator(".topbar select.aspect").evaluate((s) => s.selectedOptions[0].textContent);
          const undo = await page.locator(".history button[title='Undo (Ctrl+Z)']").isDisabled();
          const end = await endsWithHelp(page);
          return (format === "Square" && undo && end === true) || `Format ${format}, Undo disabled ${undo}; ${end}`;
        },
      },
      {
        id: "tour-inspector",
        setup: (page) => clickTab(page, "Texture Forge"),
        clip: ".inspector",
        // 1 Mutation, 2 Gradient, 3 Picture, 4 the forge's own section.
        markers: [beside(".inspector .mutation h3"), beside(".inspector .grad-editor h3"), beside(".inspector .picture h3"), beside(".inspector h3:text-is('Texture Forge')")],
        check: async (page) => {
          const s = (await sections(page)).join(", ");
          return s === "Mutation, Gradient, Picture, Texture Forge, Motion" || `the inspector's sections are ${s}`;
        },
      },
      {
        id: "tour-inspector-end",
        setup: (page) => page.locator(".inspector").evaluate((i) => (i.scrollTop = i.scrollHeight)),
        clip: ".inspector",
        markers: [beside(".inspector .motion-section h3")],
        check: async (page) => {
          const atEnd = await page.locator(".inspector").evaluate((i) => i.scrollTop > 0 && i.scrollTop + i.clientHeight >= i.scrollHeight - 1);
          return atEnd || "the inspector isn't scrolled to its end";
        },
      },
      {
        id: "tour-drawer",
        // Three saved looks, so the drawer has something in it: the main image, then two adopted tiles.
        setup: async (page) => {
          await clickTab(page, "Gradient Lab");
          await page.locator(".inspector").evaluate((i) => (i.scrollTop = 0));
          await page.locator(".lib-save").click();
          await page.locator(".mutant .adopt").nth(2).click();
          await page.waitForTimeout(300);
          await page.locator(".lib-save").click();
          await page.locator(".mutant .adopt").nth(7).click();
          await page.waitForTimeout(300);
          await page.locator(".lib-save").click();
          await page.waitForFunction(() => document.querySelector(".lib-count")?.textContent === "3");
          await page.locator(".lib-open").click();
          await page.locator(".lib-drawer .look").nth(2).waitFor();
        },
        // 1 the drawer, 2 the dimmed screen behind it.
        markers: [".lib-drawer", { sel: ".lib-dim", dx: 350 }],
        check: async (page) => {
          const names = await page.locator(".lib-drawer .look-name").allTextContents();
          return names.join(", ") === "Gradient Lab 3, Gradient Lab 2, Gradient Lab 1" || `the drawer holds ${names.join(", ")}`;
        },
      },
      {
        id: "tour-gallery",
        setup: async (page) => {
          await page.keyboard.press("Escape");
          await page.locator(".lib-toggle").click();
          await page.locator(".lib-gallery .look").nth(2).waitFor();
        },
        check: async (page) => {
          const pressed = await page.locator(".lib-toggle").getAttribute("aria-pressed");
          const drawer = await page.locator(".lib-drawer").count();
          return (pressed === "true" && drawer === 0) || `Library pressed ${pressed}, drawer open ${drawer}`;
        },
      },
    ],
  },
  {
    // A window under about 1,400 px but over 900: the forge tabs scroll sideways, Export and ? stay.
    device: "desktop",
    viewport: { width: 1060, height: 800 },
    shots: [
      {
        id: "tour-topbar-narrow",
        // The whole bar.
        clip: [".topbar .brand", ".topbar .manual-btn"],
        margin: 26,
        // 1 the last tab (the marker sits just below it).
        markers: [{ sel: ".topbar .effects button:last-child", at: "bottom", dy: 28 }],
        highlight: [".export > button.primary"],
        check: (page) => tabsFit(page, 1060),
      },
    ],
  },
  {
    // A small window: the layout stacks, the tabs get a row of their own and the rail goes.
    device: "desktop",
    viewport: { width: 900, height: 980 },
    shots: [
      {
        id: "tour-narrow",
        // 1 the top row, 2 the forge tabs on a row of their own, 3 the main image.
        markers: [{ sel: ".brand", at: "right", dx: 40 }, { sel: ".topbar .effects", at: "bottom", dy: 24 }, ".center"],
        check: async (page) => {
          const rail = await page.locator(".lib-rail").isVisible();
          const tabsTop = await page.locator(".topbar .effects").evaluate((e) => e.getBoundingClientRect().top);
          const exportTop = await page.locator(".export").evaluate((e) => e.getBoundingClientRect().top);
          return (!rail && tabsTop > exportTop + 20) || `rail shown ${rail}, tabs at ${tabsTop}, Export at ${exportTop}`;
        },
      },
    ],
  },
  {
    // A tablet on its side, 1024 × 768: the desktop layout on a touch screen.
    device: "tablet",
    shots: [
      {
        id: "tour-tablet",
        // 1 Phone layout, 2 a tile's buttons (always shown on a touch screen), 3 the forge tabs. The
        // badge is hidden at this width, so its words are checked in the page, not shown.
        markers: [
          { sel: ".brand button:text-is('Phone layout')", at: "bottom", dy: 34 },
          { sel: ".mutant .tile-actions", at: "bottom", dy: 28 },
          { sel: ".topbar .effects button:last-child", at: "bottom", dy: 34 },
        ],
        check: async (page) => {
          const badge = (await page.locator(".brand .device").textContent()).trim();
          const title = await page.locator(".brand .device").getAttribute("title");
          if (badge !== "Tablet" || title !== "Running as: Tablet · touch input") return `the badge reads ${badge} (${title})`;
          return tabsFit(page, 1024);
        },
      },
    ],
  },
  {
    device: "phone",
    shots: [
      {
        id: "tour-phone",
        // 1 forge chips, 2 the tile pager, 3 page dots, 4 main image, 5 bottom bar.
        markers: [{ sel: ".chips", at: "bottom-right", dy: 22 }, ".pager-view", { sel: ".dots", dx: 44 }, ".phone-main", { sel: ".bar", at: "top", dy: -30 }],
        check: async (page) => {
          const chip = await activeChip(page);
          const tiles = await page.locator(".pager-page").first().locator(".ptile").count();
          // The page dots are buttons; the current page's is marked aria-current.
          const dots = await page.locator(".dots button[aria-current='page']").getAttribute("aria-label");
          return (chip === "Gradient" && tiles === 4 && dots === "Page 1 of 3") || `chip ${chip}, ${tiles} tiles, dots ${dots}`;
        },
      },
      {
        id: "tour-phone-bar",
        // Undo, Save, Library, Play, Mutate, Share, More: each marker sits above its button.
        markers: ["undo", "save", "lib", "play", "mutate", "share", "more"].map((b) => ({ sel: `.bar .${b}`, at: "top", dy: -34 })),
        check: async (page) => {
          const labels = await page.$$eval(".bar button", (bs) => bs.map((b) => b.getAttribute("aria-label") ?? b.textContent.trim()));
          return labels.join(", ") === "Undo, Save to Library, Library, Play, Mutate, Share, More" || `the bar holds ${labels.join(", ")}`;
        },
      },
      {
        id: "tour-phone-more",
        setup: (page) => page.locator(".bar .more").tap(),
        // 1 the grip, 2 the main image, moved up, 3 the sheet.
        markers: [{ sel: ".sheet-grip", dx: 60 }, ".phone-main", { sel: ".more-sheet section", at: "top-right", dy: -12 }],
        check: async (page) => {
          const open = await page.locator(".sheet[aria-label='More']").isVisible();
          const pager = await page.locator(".pager").isVisible();
          return (open && !pager) || `More sheet shown ${open}, tiles shown ${pager}`;
        },
      },
      {
        id: "tour-phone-library",
        setup: async (page) => {
          await page.locator(".sheet-backdrop").tap({ position: { x: 195, y: 20 } });
          await page.locator(".bar .lib").tap();
        },
        check: async (page) => {
          const open = await page.locator(".sheet[aria-label='Library']").isVisible();
          const empty = await textOf(page, ".sheet .lib-empty");
          return (open && empty === "Saved looks appear here. Save the main image with ☆ or S, or a ring tile with its ★.") || `Library sheet ${open}, note "${empty}"`;
        },
      },
    ],
  },
];
