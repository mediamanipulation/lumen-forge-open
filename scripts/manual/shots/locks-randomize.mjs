// Shots for "Locks and Randomize" (manual/chapters/locks-randomize.md): what a pattern is, each
// kind of lock, Randomize before and after, and the phone's padlocks. See scripts/manual-shots.mjs
// for the shape.
import { clickTab, FIGURE, hideFigure, session, sessionShows, showFigure } from "../ui.mjs";

/** A dial's row in the inspector (or the phone's More sheet), by its label. */
const dial = (label, where = ".inspector") => `${where} .param:has(label:text-is('${label}'))`;
/** Another random pattern for Spheroid Forge's starting look (one the ring once drew). */
const OTHER_SEED = 4462.2;

export default [
  {
    device: "desktop",
    shots: [
      {
        id: "pattern-two",
        // Spheroid Forge's starting look with its own pattern and with another one: nothing
        // else differs.
        setup: async (page) => {
          const look = await page.evaluate(() => window.__lumenTest.defaultLook("spheroids"));
          await showFigure(page, { looks: [look, { ...look, seed: OTHER_SEED }], labels: ["Its starting pattern", "Another pattern"], size: 300 });
        },
        clip: FIGURE,
        margin: 0,
        format: "jpeg",
        check: async (page) => {
          const n = await page.locator(`${FIGURE} img`).count();
          const start = await page.evaluate(() => window.__lumenTest.defaultLook("spheroids").seed);
          return (n === 2 && start !== OTHER_SEED) || `${n} pictures, starting pattern ${start}`;
        },
      },
      {
        id: "lock-dial",
        // Spheroid Forge with Layout on Grid, locked; Count left unlocked.
        setup: async (page) => {
          await hideFigure(page);
          await clickTab(page, "Spheroid Forge");
          await page.locator(`${dial("Layout")} button[role=radio]:text-is('Grid')`).click();
          await page.locator(`${dial("Layout")} button.lock`).click();
          await page.mouse.move(700, 880);
        },
        clip: [dial("Count"), dial("Layout")],
        // 1 Count's open padlock, 2 Layout's closed padlock, 3 Layout's name in amber.
        markers: [
          { sel: `${dial("Count")} button.lock`, at: "left", dx: -54 },
          { sel: `${dial("Layout")} button.lock`, at: "left", dx: -24 },
          { sel: `${dial("Layout")} label`, at: "left", dx: 64 },
        ],
        check: async (page) => {
          const locks = await page.$$eval(`${dial("Count")} button.lock, ${dial("Layout")} button.lock`, (bs) => bs.map((b) => `${b.getAttribute("aria-pressed")}/${b.title}`));
          const want = "false/Lock against mutation|true/Locked: mutations leave this alone";
          if (locks.join("|") !== want) return `the padlocks are ${locks.join(" | ")}`;
          return sessionShows(page, (s) => s.locks.spheroids.join() === "layout" && s.genomes.spheroids.params.layout === 1, null, "the session doesn't hold Layout on Grid, locked");
        },
      },
      {
        id: "lock-gradient",
        setup: (page) => page.locator(".grad-editor .tools button.lock").click(),
        clip: [".grad-editor .section-head", ".grad-editor .grad-bar-wrap"],
        // 1 the colors' padlock, closed.
        markers: [{ sel: ".grad-editor .tools button.lock", at: "left", dx: -30, dy: 30 }],
        check: async (page) => {
          const lock = page.locator(".grad-editor .tools button.lock");
          const [pressed, title] = [await lock.getAttribute("aria-pressed"), await lock.getAttribute("title")];
          return (pressed === "true" && title === "Colors locked against mutation") || `the colors' padlock: pressed ${pressed}, "${title}"`;
        },
      },
      {
        id: "randomize-before",
        setup: (page) => page.locator(".inspector").evaluate((i) => (i.scrollTop = 0)),
        highlight: [".mut-actions button:has-text('Randomize')"],
        check: async (page) => {
          const s = await session(page);
          await page.evaluate((g) => (window.__manualBefore = JSON.stringify(g)), s.genomes.spheroids);
          const lineage = await page.locator(".lineage .ancestor").count();
          return (s.locks.spheroids.sort().join() === "gradient,layout" && lineage === 0) || `locks ${s.locks.spheroids}, ${lineage} ancestors`;
        },
      },
      {
        id: "randomize-after",
        setup: async (page) => {
          await page.locator(".mut-actions button", { hasText: "Randomize" }).click();
          await page.mouse.move(700, 880);
        },
        // 1 Layout, still Grid; 2 the colors' padlock (the colors are unchanged); 3 the look before,
        // in the lineage.
        markers: [
          { sel: `${dial("Layout")} .seg`, at: "bottom", dy: 26 },
          { sel: ".grad-editor .tools", at: "left", dx: -40 },
          { sel: ".lineage .ancestor", at: "right", dx: 30 },
        ],
        check: async (page) => {
          const before = JSON.parse(await page.evaluate(() => window.__manualBefore));
          const ok = await sessionShows(page, (s, b) => JSON.stringify(s.genomes.spheroids) !== JSON.stringify(b), before, "Randomize didn't change the look");
          if (ok !== true) return ok;
          const after = (await session(page)).genomes.spheroids;
          const changed = Object.keys(after.params).filter((k) => JSON.stringify(after.params[k]) !== JSON.stringify(before.params[k]));
          const lineage = await page.locator(".lineage .ancestor").count();
          if (after.params.layout !== 1 || JSON.stringify(after.gradient) !== JSON.stringify(before.gradient)) return "Layout or the colors changed";
          return (after.seed !== before.seed && changed.length >= 10 && lineage === 1) || `seed ${before.seed} -> ${after.seed}, ${changed.length} dials changed, ${lineage} ancestors`;
        },
      },
      {
        id: "lock-pattern",
        setup: (page) => page.locator(".mut-actions .lock-pill").click(),
        clip: ".inspector .mutation",
        // 1 Pattern, locked.
        markers: [{ sel: ".mut-actions .lock-pill", at: "right", dx: 28 }],
        check: async (page) => {
          const pill = page.locator(".mut-actions .lock-pill");
          const pressed = await pill.getAttribute("aria-pressed");
          if (pressed !== "true") return `Pattern is pressed ${pressed}`;
          const seeds = await page.evaluate(() => window.__lumenTest.ring().map((g) => g.seed));
          const s = await session(page);
          return seeds.every((x) => x === s.genomes.spheroids.seed) || `the ring's patterns are ${seeds.join(", ")}`;
        },
      },
    ],
  },
  {
    device: "phone",
    shots: [
      {
        id: "lock-phone-motion",
        // More › Motion: Flow's padlock tapped.
        setup: async (page) => {
          await page.locator(".bar .more").tap();
          await page.locator(".sheet[aria-label='More']").waitFor();
          await page.locator(`${dial("Flow", ".more-sheet")} button.lock`).tap();
          await page.waitForTimeout(400);
        },
        // 1 Flow's padlock, closed; 2 Evolve's, open.
        markers: [
          { sel: `${dial("Flow", ".more-sheet")} button.lock`, at: "left", dx: -70 },
          { sel: `${dial("Evolve", ".more-sheet")} button.lock`, at: "left", dx: -70 },
        ],
        check: async (page) => {
          const locks = await page.$$eval(".more-sheet button.lock", (bs) => bs.map((b) => `${b.getAttribute("aria-pressed")}/${b.title}`));
          const want = "true/Locked: mutations leave this alone|false/Lock against mutation";
          if (locks.join("|") !== want) return `the sheet's padlocks are ${locks.join(" | ")}`;
          return sessionShows(page, (s) => s.locks.gradient.join() === "mFlow", null, "the session doesn't hold Flow locked");
        },
      },
    ],
  },
];
