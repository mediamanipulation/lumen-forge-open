// Shots for "Animation Forge" (manual/chapters/animation-forge.md): the forge on arrival, playing
// its opening example; its section, paused; the Replace… menu; Animate in Spheroid Forge's
// right-click menu; Light angle set to Cycle; the held look's own motions; a look that can't be read.
// The shape clips come from the clips job. See scripts/manual-shots.mjs for the shape.
import { activeTab, clickTab, sessionShows, textOf } from "../ui.mjs";
import { settle } from "../capture.mjs";

const SECTION = ".inspector section.animate-section";
/** One of the held look's dials in Animation Forge's section, by its label. */
const dial = (label) => `${SECTION} .animate-dial:has(.param label:text-is('${label}'))`;
const MENU = ".picture-menu";
/** Whether the one clock is running. */
const playing = (page) => page.evaluate(() => window.__lumenTest.clock.playing());
/** Animation Forge's moves, from the saved session. */
const movesOf = (s) => JSON.parse(s.genomes.animate.params.moves);

export default [
  {
    device: "desktop",
    shots: [
      {
        id: "animate-start",
        // The Animation Forge tab clicked: it plays its opening example at once.
        setup: async (page) => {
          await clickTab(page, "Animation Forge");
          await page.mouse.move(700, 880);
          await page.waitForTimeout(1500);
        },
        moving: true,
        // 1 the tab, 2 the main image, playing, 3 the time bar, 4 the held look, 5 Warp, swaying.
        markers: [
          { sel: ".topbar .effects button.on", dy: 34 },
          { sel: ".center", at: "top-left" },
          { sel: ".center .timebar", at: "right", dx: -40, dy: -18 },
          { sel: `${SECTION} .animate-look .name`, at: "right", dx: -10 },
          { sel: `${dial("Warp")} .param-head`, at: "left", dx: 70 },
        ],
        check: async (page) => {
          if ((await activeTab(page)) !== "Animation Forge") return `the tab is ${await activeTab(page)}`;
          if (!(await playing(page))) return "it isn't playing";
          const name = await textOf(page, `${SECTION} .animate-look .name`);
          const warp = await page.locator(`${dial("Warp")} select`).evaluate((s) => s.options[s.selectedIndex].text);
          return (name === "Texture Forge" && warp === "Sway") || `it holds ${name}, Warp on ${warp}`;
        },
      },
      {
        id: "animate-panel",
        // Paused with P, so the panel holds still.
        setup: async (page) => {
          await page.keyboard.press("p");
          await page.locator(SECTION).evaluate((e) => e.scrollIntoView({ block: "start" }));
          await page.mouse.move(700, 880);
        },
        clip: [`${SECTION} .section-head`, dial("Warp")],
        // 1 the thumbnail, 2 the name, 3 Replace…, 4 Scale's Shape (Still), 5 Detail (no Shape),
        // 6 Warp's Shape (Sway), 7 Warp's padlock, 8 Amount, 9 Speed, 10 Offset.
        markers: [
          { sel: `${SECTION} .animate-look .thumb`, at: "bottom-right", dx: 8, dy: 8 },
          { sel: `${SECTION} .animate-look .name`, at: "right", dx: -10 },
          { sel: `${SECTION} .animate-look button`, at: "top", dy: -24 },
          { sel: `${dial("Scale")} select`, at: "right", dx: -60 },
          { sel: `${dial("Detail")} .param-head`, at: "left", dx: 70 },
          { sel: `${dial("Warp")} select`, at: "right", dx: -60 },
          { sel: `${dial("Warp")} button.lock`, at: "top", dy: -22 },
          // 8–10 staggered along their tracks, clear of the thumbs, so they don't touch.
          { sel: `${SECTION} input[aria-label='Amount of Warp']`, at: "right", dx: -40 },
          { sel: `${SECTION} input[aria-label='Speed of Warp']`, at: "right", dx: -100 },
          { sel: `${SECTION} input[aria-label='Offset of Warp']`, at: "right", dx: -6 },
        ],
        check: async (page) => {
          if (await playing(page)) return "it's still playing";
          const vals = await page.$$eval(`${dial("Warp")} .motion-slider .val`, (vs) => vs.map((v) => v.textContent).join(" "));
          const scale = await page.locator(`${dial("Scale")} select`).evaluate((s) => s.options[s.selectedIndex].text);
          const detailShape = await page.locator(`${dial("Detail")} select`).count();
          const options = await page.$$eval(`${dial("Warp")} select option`, (os) => os.map((o) => o.textContent).join(", "));
          return (vals === "0.30 ×2 0.00" && scale === "Still" && detailShape === 0 && options === "Still, Sway, Pulse, Wander") || `Warp ${vals} (${options}), Scale ${scale}, Detail has ${detailShape} Shape lists`;
        },
      },
      {
        id: "animate-replace",
        setup: async (page) => {
          const b = await page.locator(`${SECTION} .animate-look button`).boundingBox();
          await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
          await page.locator(MENU).waitFor();
        },
        clip: MENU,
        check: async (page) => {
          const head = await textOf(page, `${MENU} .menu-head`);
          const items = await page.$$eval(`${MENU} button`, (bs) => bs.map((b) => b.textContent.trim()).join(", "));
          const want = "Gradient Lab, Spheroid Forge, Texture Forge, Fractal Forge, Signal Rain, Fluid Lab, Layer Forge, Alien Forge";
          return (head === "Animate the look of" && items === want) || `the menu holds ${head}: ${items}`;
        },
      },
      {
        id: "animate-menu",
        // Esc, then Spheroid Forge's right-click menu, with Animate the step names.
        setup: async (page) => {
          await page.keyboard.press("Escape");
          await clickTab(page, "Spheroid Forge");
          await settle(page);
          const b = await page.locator(".center").boundingBox();
          await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2, { button: "right" });
          await page.locator(`${MENU} button:text-is('Animate')`).focus();
        },
        clip: MENU,
        highlight: [`${MENU} button:text-is('Animate')`],
        check: async (page) => {
          const items = await page.$$eval(`${MENU} button`, (bs) => bs.map((b) => b.textContent.trim()).join("|"));
          const off = await page.locator(`${MENU} button:text-is('Animate')`).isDisabled();
          return (items === "View full screen|Add to Layer Forge|Animate|Add to Studio Forge|Warp|Relief|Blend" && !off && (await activeTab(page)) === "Spheroid Forge") || `the menu holds ${items} (Animate grayed: ${off})`;
        },
      },
      {
        id: "animate-cycle",
        // Animate clicked: Animation Forge holds Spheroid Forge's look and plays. Light angle's
        // Shape set to Cycle, then paused with P.
        setup: async (page) => {
          await page.locator(`${MENU} button:text-is('Animate')`).click();
          await page.locator(`${dial("Light angle")} select`).selectOption({ label: "Cycle" });
          await page.locator(`${dial("Light angle")} select`).blur();
          await page.keyboard.press("p");
          await page.locator(dial("Light angle")).evaluate((e) => e.scrollIntoView({ block: "center" }));
          await page.mouse.move(700, 880);
        },
        clip: dial("Light angle"),
        // 1 the Shape, Cycle, 2 Speed, the one setting Cycle has.
        markers: [
          { sel: `${dial("Light angle")} select`, at: "right", dx: -60 },
          { sel: `${SECTION} input[aria-label='Speed of Light angle']`, at: "right", dx: -6 },
        ],
        check: async (page) => {
          if ((await activeTab(page)) !== "Animation Forge") return `the tab is ${await activeTab(page)}`;
          const name = await textOf(page, `${SECTION} .animate-look .name`);
          const sliders = await page.$$eval(`${dial("Light angle")} .motion-slider > span:first-child`, (ss) => ss.map((s) => s.textContent).join(", "));
          if (name !== "Spheroid Forge" || sliders !== "Speed") return `it holds ${name}; Light angle has ${sliders}`;
          return sessionShows(page, (s) => { const m = JSON.parse(s.genomes.animate.params.moves).lightAz; return !!m && m.shape === 2 && m.speed === 1; }, null, "Light angle isn't on Cycle at speed 1");
        },
      },
      {
        id: "animate-motions",
        // The end of the list: the held look's own motions, with padlocks and no Shape.
        setup: async (page) => {
          await page.locator(`${SECTION} .animate-group:has(h4)`).last().evaluate((e) => e.scrollIntoView({ block: "center" }));
        },
        clip: `${SECTION} .animate-group:has(h4)`,
        // 1 the heading, 2 Float's padlock.
        markers: [
          { sel: `${SECTION} .animate-group h4`, at: "right", dx: -40 },
          { sel: `${dial("Float")} button.lock`, at: "right", dx: 24 },
        ],
        check: async (page) => {
          const head = await textOf(page, `${SECTION} .animate-group h4`);
          const labels = await page.$$eval(`${SECTION} .animate-group:has(h4) .param label`, (ls) => ls.map((l) => l.textContent).join(", "));
          const shapes = await page.locator(`${SECTION} .animate-group:has(h4) select`).count();
          const locks = await page.locator(`${SECTION} .animate-group:has(h4) button.lock`).count();
          return (head === "Spheroid Forge's motions" && labels === "Float, Light circles" && shapes === 0 && locks === 2) || `${head}: ${labels}, ${shapes} Shape lists, ${locks} padlocks`;
        },
      },
      {
        id: "animate-unreadable",
        // A look that can't be read, opened through the hook.
        setup: async (page) => {
          await page.evaluate(() => {
            const a = window.__lumenTest.defaultLook("animate");
            window.__lumenTest.open({ ...a, params: { ...a.params, look: "{not a look" } });
          });
          await page.locator(`${SECTION} .animate-look .name:text-is("This look can't be read")`).waitFor();
          await page.locator(SECTION).evaluate((e) => e.scrollIntoView({ block: "start" }));
        },
        clip: SECTION,
        check: async (page) => {
          const parts = await page.$$eval(`${SECTION} h3, ${SECTION} .animate-look > *`, (es) => es.map((e) => e.textContent.trim()).join(" | "));
          const dials = await page.locator(`${SECTION} .animate-dial`).count();
          return (parts === "Animation Forge | This look can't be read | Replace…" && dials === 0) || `the section holds ${parts} and ${dials} dials`;
        },
      },
    ],
  },
];
