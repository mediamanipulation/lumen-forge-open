// Shots for "Motion" (manual/chapters/motion.md): the note Play gives on a still look, the main
// image's Play button and time bar after a seek, and the same on a phone. The Motion section comes
// from looks-dials-forges' dials-motion, the phone's More › Motion from lock-phone-motion, and the
// moving examples from the clips job. See scripts/manual-shots.mjs for the shape.
import { activeChip, activeTab, sessionShows, textOf } from "../ui.mjs";

const NOTHING = "Nothing moves yet: turn up a Motion dial, or right-click and Animate";
const NOTHING_PHONE = "Nothing moves yet: turn up a Motion dial, or Animate from More";
const playing = (page) => page.evaluate(() => window.__lumenTest.clock.playing());
const clockTime = (page) => page.evaluate(() => window.__lumenTest.clock.time());

/** Presses (taps on a phone) the time bar at a share of its width. */
async function seekAt(page, share, tap = false) {
  const b = await page.locator(".center .timebar").boundingBox();
  const [x, y] = [b.x + b.width * share, b.y + b.height / 2];
  if (tap) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
}

export default [
  {
    device: "desktop",
    shots: [
      {
        id: "motion-nothing",
        // P on Gradient Lab's starting look, where nothing moves: the clock starts, with a note.
        setup: async (page) => {
          await page.locator(".lineage-label").click();
          await page.keyboard.press("p");
          await page.locator(".desk-toast").waitFor();
        },
        clip: ".desk-toast",
        check: async (page) => {
          const text = await textOf(page, ".desk-toast");
          const label = await page.locator(".center .play").getAttribute("aria-label");
          return (text === NOTHING && (await playing(page)) && label === "Pause (P)" && (await page.locator(".center .timebar").count()) === 0) || `"${text}", ${label}, time bar ${await page.locator(".center .timebar").count()}`;
        },
      },
      {
        id: "motion-controls",
        // P again pauses; Flow set to 1 with its slider; P plays; a click at 40 % along the time
        // bar pauses at 3.2 s; the pointer rests on the time bar, so its label shows.
        setup: async (page) => {
          await page.keyboard.press("p");
          const flow = page.locator(".inspector .param:has(label:text-is('Flow')) input[type=range]");
          await flow.fill("1");
          await flow.blur();
          await page.locator(".center .timebar").waitFor();
          await page.keyboard.press("p");
          await page.waitForTimeout(1000);
          await seekAt(page, 0.4);
          const b = await page.locator(".center .timebar").boundingBox();
          await page.mouse.move(b.x + b.width * 0.7, b.y + b.height / 2);
          await page.waitForTimeout(400);
        },
        clip: ".center",
        margin: 0,
        format: "jpeg",
        // 1 Play (it shows ▶ again, as the seek paused), 2 the time bar, 3 its label.
        markers: [
          { sel: ".center .play", at: "right", dx: 34 },
          { sel: ".center .timebar", at: "right", dx: -40 },
          { sel: ".center .timebar-label", at: "left", dx: -26 },
        ],
        check: async (page) => {
          const label = await page.locator(".center .play").getAttribute("aria-label");
          const text = await textOf(page, ".center .timebar-label");
          const shown = await page.locator(".center .timebar-label").evaluate((e) => getComputedStyle(e).opacity);
          if (label !== "Play (P)" || (await playing(page)) || text !== "3.2 / 8 s" || shown !== "1") return `${label}, playing ${await playing(page)}, "${text}" at opacity ${shown}`;
          if (Math.abs((await clockTime(page)) - 3.2) > 1e-6) return `the clock is at ${await clockTime(page)}`;
          if ((await activeTab(page)) !== "Gradient Lab") return `the tab is ${await activeTab(page)}`;
          return sessionShows(page, (s) => s.genomes.gradient.params.mFlow === 1, null, "Flow isn't 1");
        },
      },
    ],
  },
  {
    device: "phone",
    shots: [
      {
        id: "motion-phone",
        // ⋯ More, Flow set to 1, the sheet closed with its grip; ▶ in the bar, then a tap halfway
        // along the time bar: paused at 4.0 s, with the label showing.
        setup: async (page) => {
          await page.locator(".bar .play").tap();
          const note = await textOf(page, ".toast");
          if (note !== NOTHING_PHONE) throw new Error(`Play on the still look said "${note}"`);
          await page.locator(".bar .play").tap();
          // The note goes after 3 s; it sits over the time bar's place.
          await page.locator(".toast").waitFor({ state: "detached", timeout: 5000 });
          await page.locator(".bar .more").tap();
          await page.locator(".sheet[aria-label='More']").waitFor();
          await page.waitForTimeout(300);
          await page.locator(".more-sheet .param:has(label:text-is('Flow')) input[type=range]").fill("1");
          await page.locator(".sheet-grip").tap();
          await page.locator(".sheet[aria-label='More']").waitFor({ state: "detached" });
          await page.locator(".bar .play").tap();
          await page.waitForTimeout(1200);
          await seekAt(page, 0.5, true);
          await page.waitForTimeout(400);
        },
        // 1 ▶ in the bar, 2 the time bar, 3 its label.
        markers: [
          { sel: ".bar .play", at: "top", dy: -30 },
          { sel: ".center .timebar-fill", at: "right", dy: -24 },
          { sel: ".center .timebar-label", at: "top", dy: -28 },
        ],
        check: async (page) => {
          const label = await page.locator(".bar .play").getAttribute("aria-label");
          const text = await textOf(page, ".center .timebar-label");
          if (label !== "Play" || (await playing(page)) || text !== "4.0 / 8 s") return `${label}, playing ${await playing(page)}, "${text}"`;
          if ((await activeChip(page)) !== "Gradient") return `the chip is ${await activeChip(page)}`;
          return sessionShows(page, (s) => s.genomes.gradient.params.mFlow === 1, null, "Flow isn't 1");
        },
      },
    ],
  },
];
