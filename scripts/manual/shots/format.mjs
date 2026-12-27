// Shots for "Format" (manual/chapters/format.md): the Format menu, the desktop screen in a wide and
// a tall Format, one look in all six, the export size it sets, Fluid Lab's stir replayed in a new
// shape, and the phone's Format buttons. See scripts/manual-shots.mjs for the shape.
import { clickTab, session, sessionShows } from "../ui.mjs";

/** The Formats in menu order (src/state.ts ASPECTS). */
export const FORMATS = [
  ["Square", 1, 1],
  ["16:9", 16, 9],
  ["3:2", 3, 2],
  ["4:3", 4, 3],
  ["4:5", 4, 5],
  ["9:16", 9, 16],
];
const SELECT = ".topbar select.aspect";
/** The Format menu's choice, as shown. */
const shownFormat = (page) => page.locator(SELECT).evaluate((s) => s.options[s.selectedIndex].text);

/** Chooses a Format from the top bar's menu and waits until the session holds it. */
async function choose(page, label) {
  await page.locator(SELECT).selectOption({ label });
  const i = FORMATS.findIndex(([l]) => l === label);
  const ok = await sessionShows(page, (s, i) => s.aspect === i, i, `the session's Format isn't ${label}`);
  if (ok !== true) throw new Error(ok);
}
/** True once the session holds the Format labelled label, else why not. */
const formatIs = async (page, label) => {
  const i = FORMATS.findIndex(([l]) => l === label);
  const ok = await sessionShows(page, (s, i) => s.aspect === i, i, `the session's Format isn't ${label}`);
  if (ok !== true) return ok;
  const shown = await shownFormat(page);
  return shown === label || `the Format menu shows ${shown}`;
};

const FIG = "#manual-formats";
/** Shows one look in each Format over the app, all the same height, in two rows of three. */
async function showFormats(page, look, height = 200) {
  await page.evaluate(
    async ({ look, formats, height }) => {
      document.getElementById("manual-formats")?.remove();
      const gap = 12;
      const root = document.createElement("div");
      root.id = "manual-formats";
      root.style.cssText = `position:fixed;left:16px;top:16px;z-index:2147483646;display:flex;flex-direction:column;gap:${gap}px;padding:${gap}px;background:#14141a;border-radius:8px;font:600 15px/1 system-ui,"Segoe UI",sans-serif;color:#f2efe8;`;
      for (const rowFormats of [formats.slice(0, 3), formats.slice(3)]) {
        const row = document.createElement("div");
        row.style.cssText = `display:flex;gap:${gap}px;align-items:flex-end;`;
        for (const [label, w, h] of rowFormats) {
          const width = Math.round((height * w) / h);
          const url = await window.__lumenTest.renderLook(look, width * 2, height * 2, 0, "image/png");
          const cell = document.createElement("figure");
          cell.style.cssText = "margin:0;display:flex;flex-direction:column;align-items:center;gap:8px;";
          const img = new Image();
          img.src = url;
          img.style.cssText = `width:${width}px;height:${height}px;display:block;border-radius:4px;`;
          await img.decode();
          const cap = document.createElement("figcaption");
          cap.textContent = label;
          cap.style.cssText = "height:20px;display:flex;align-items:center;";
          cell.append(img, cap);
          row.appendChild(cell);
        }
        root.appendChild(row);
      }
      document.documentElement.appendChild(root);
    },
    { look, formats: FORMATS, height },
  );
}

/** Stirs Fluid Lab's main image with one slow wave from left to right across its middle. */
async function stirWave(page, seconds = 1.6) {
  const b = await page.locator(".center").boundingBox();
  const at = (u) => [b.x + b.width * (0.15 + 0.7 * u), b.y + b.height * (0.5 - 0.18 * Math.sin(2 * Math.PI * u))];
  await page.mouse.move(...at(0));
  await page.mouse.down();
  const t0 = Date.now();
  for (;;) {
    const u = (Date.now() - t0) / (seconds * 1000);
    if (u >= 1) break;
    await page.mouse.move(...at(u));
    await page.waitForTimeout(12);
  }
  await page.mouse.move(...at(1));
  await page.mouse.up();
  await page.mouse.move(700, 880);
}

export default [
  {
    device: "desktop",
    shots: [
      {
        id: "format-menu",
        setup: async (page) => {
          await choose(page, "16:9");
          await page.mouse.move(700, 880);
        },
        clip: [".topbar .history", ".topbar .manual-btn"],
        // 1 the Format menu, showing 16:9.
        markers: [{ sel: SELECT, at: "bottom", dy: 22 }],
        margin: 24,
        check: async (page) => {
          const options = await page.locator(SELECT).evaluate((s) => [...s.options].map((o) => o.text));
          if (options.join("|") !== FORMATS.map(([l]) => l).join("|")) return `the menu offers ${options.join(", ")}`;
          const label = await page.locator(SELECT).getAttribute("aria-label");
          if (label !== "Image format") return `the menu's label is ${label}`;
          // Choosing a Format isn't an undo step: Undo is still grayed out on a fresh start.
          if (await page.locator(".topbar .history button").first().isEnabled()) return "Undo is available after choosing a Format";
          return formatIs(page, "16:9");
        },
      },
      {
        id: "format-wide",
        check: (page) => formatIs(page, "16:9"),
      },
      {
        id: "format-tall",
        setup: async (page) => {
          await choose(page, "9:16");
          await page.mouse.move(700, 880);
        },
        check: (page) => formatIs(page, "9:16"),
      },
      {
        id: "format-six",
        // Each Format chosen from the menu in turn; Gradient Lab's starting look drawn in each,
        // all the same height.
        setup: async (page) => {
          const seen = [];
          for (const [label] of FORMATS) {
            await choose(page, label);
            seen.push(await shownFormat(page));
          }
          await page.evaluate((s) => (window.__manualSeen = s), seen);
          const look = (await session(page)).genomes.gradient;
          await page.evaluate((l) => (window.__manualLook = l), look);
          await showFormats(page, look);
        },
        clip: FIG,
        margin: 0,
        format: "jpeg",
        check: async (page) => {
          const seen = await page.evaluate(() => window.__manualSeen);
          if (seen.join("|") !== FORMATS.map(([l]) => l).join("|")) return `the menu showed ${seen.join(", ")}`;
          const same = await page.evaluate(() => JSON.stringify(window.__manualLook) === JSON.stringify(window.__lumenTest.defaultLook("gradient")));
          const n = await page.locator(`${FIG} img`).count();
          return (same && n === 6) || `${n} pictures; the look is Gradient Lab's starting look: ${same}`;
        },
      },
      {
        id: "format-export",
        setup: async (page) => {
          await page.evaluate(() => document.getElementById("manual-formats")?.remove());
          await choose(page, "16:9");
          await page.locator(".topbar .export > button.primary").click();
        },
        clip: ".topbar .export .popover",
        // 1 the size line.
        markers: [{ sel: ".topbar .export .popover .dims", at: "right", dx: 10 }],
        check: async (page) => {
          const dims = (await page.locator(".topbar .export .popover .dims").textContent()).replace(/\s+/g, " ").trim();
          const edge = await page.locator(".topbar .export .popover .seg:not(.export-tabs) button.on").textContent();
          return (dims === "4096 × 2304 px · 16:9" && edge === "4K") || `the size line reads "${dims}" at ${edge}`;
        },
      },
      {
        id: "format-fluid-square",
        // Fluid Lab in Square, stirred with one wave across the middle.
        setup: async (page) => {
          await page.keyboard.press("Escape");
          await clickTab(page, "Fluid Lab");
          await choose(page, "Square");
          await stirWave(page);
        },
        clip: ".center",
        check: async (page) => {
          const ok = await sessionShows(page, (s) => !!s.genomes.fluid.params.stir, null, "nothing was stirred");
          if (ok !== true) return ok;
          await page.evaluate(async () => (window.__manualStir = JSON.parse(localStorage.getItem("lumen.session")).genomes.fluid.params.stir));
          return formatIs(page, "Square");
        },
      },
      {
        id: "format-fluid-wide",
        // The same stir after choosing 16:9: the fluid is worked out again in the new shape.
        setup: (page) => choose(page, "16:9"),
        clip: ".center",
        check: async (page) => {
          const before = await page.evaluate(() => window.__manualStir);
          const now = (await session(page)).genomes.fluid.params.stir;
          if (!before || now !== before) return "the stir changed with the Format";
          return formatIs(page, "16:9");
        },
      },
    ],
  },
  {
    device: "phone",
    shots: [
      {
        id: "format-phone",
        // More › Format, 16:9 tapped.
        setup: async (page) => {
          await page.locator(".bar .more").tap();
          await page.locator(".sheet[aria-label='More']").waitFor();
          const sec = page.locator(".more-sheet section:has(h3:text-is('Format'))");
          await sec.evaluate((e) => e.scrollIntoView({ block: "center" }));
          await page.waitForTimeout(300);
          await sec.locator("button:text-is('16:9')").tap();
          await page.waitForTimeout(400);
        },
        // 1 the Format buttons, 16:9 lit; 2 the main image, now wide.
        markers: [
          { sel: ".more-sheet section:has(h3:text-is('Format')) .seg", at: "left", dx: -14 },
          { sel: ".center", at: "bottom-left" },
        ],
        check: async (page) => {
          const buttons = await page.$$eval(".more-sheet section:has(h3:text-is('Format')) button", (bs) => bs.map((b) => b.textContent + (b.classList.contains("on") ? "*" : "")));
          if (buttons.join("|") !== "Square|16:9*|3:2|4:3|4:5|9:16") return `the Format buttons are ${buttons.join(", ")}`;
          const ok = await sessionShows(page, (s) => s.aspect === 1, null, "the session's Format isn't 16:9");
          if (ok !== true) return ok;
          const b = await page.locator(".center").boundingBox();
          return Math.abs(b.width / b.height - 16 / 9) < 0.02 || `the main image is ${b.width}×${b.height}`;
        },
      },
    ],
  },
];
