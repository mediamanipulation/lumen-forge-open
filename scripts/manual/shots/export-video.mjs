// Shots for "Exporting videos and GIFs" (manual/chapters/export-video.md): the Video tab of a
// moving Gradient Lab, the same set to a GIF past its 20 s, a video being made, the tab on a still
// look, and a phone making a video. The phone's grayed Share buttons come from lock-phone-motion
// and its "ready" bar from first-share-phone. See scripts/manual-shots.mjs for the shape.
import { activeChip, activeTab, clickTab, sessionShows, textOf } from "../ui.mjs";
import { settle } from "../capture.mjs";

const POP = ".export .popover";
const STILL = "This look doesn't move. Turn up a Motion dial, or Animate it.";
/** The chosen option of each row of the Video tab: Format, Size, Frame rate (or its hint), Length. */
const chosen = (page) => page.$$eval(".export .popover .seg:not(.export-tabs) button.on", (bs) => bs.map((b) => b.textContent.trim()));
/** A row's label in the popover, as a marker at its right end. */
const row = (label) => ({ sel: `${POP} label:text-is('${label}')`, at: "right", dx: -20 });

export default [
  {
    device: "desktop",
    shots: [
      {
        id: "video-tab",
        // Gradient Lab's starting look with Flow at 1 (its slider), so it moves; Export, then the
        // Video tab, as it first opens.
        setup: async (page) => {
          const flow = page.locator(".inspector .param:has(label:text-is('Flow')) input[type=range]");
          await flow.fill("1");
          await flow.blur();
          await settle(page);
          await page.locator(".export > button.primary").click();
          await page.locator(`${POP} .export-tabs button:text-is('Video')`).click();
          await page.locator(`${POP} button:text-is('Render video')`).waitFor();
        },
        clip: [".export > button.primary", ".topbar .manual-btn", POP],
        // 1 Format, 2 Size, 3 Frame rate, 4 Length, 5 the size line, 6 Render video.
        markers: [row("Format"), row("Size"), row("Frame rate"), row("Length"), { sel: `${POP} .dims`, at: "bottom-right", dx: -20, dy: 12 }, { sel: `${POP} button:text-is('Render video')`, at: "right", dx: -24 }],
        check: async (page) => {
          const got = (await chosen(page)).join(" | ");
          const dims = await textOf(page, `${POP} .dims`);
          if (got !== "MP4 | 1080p | 30 | 1 loop" || dims !== "1920 × 1920 · 30 fps · 8 s · 240 frames · Square") return `the tab shows ${got}, "${dims}"`;
          return sessionShows(page, (s) => s.effectId === "gradient" && s.genomes.gradient.params.mFlow === 1, null, "Gradient Lab's Flow isn't 1");
        },
      },
      {
        id: "video-gif",
        // GIF, then 4 loops: 32 s of an 8 s loop, which a GIF stops at 20 s.
        setup: async (page) => {
          await page.locator(`${POP} .seg button:text-is('GIF')`).click();
          await page.locator(`${POP} .seg button:text-is('4 loops')`).click();
        },
        clip: [".export > button.primary", ".topbar .manual-btn", POP],
        // 1 the frame rate's note, 2 the size line, 3 the 20 s limit.
        markers: [
          { sel: `${POP} p.hint:has-text('frames a second')`, at: "right", dx: -20 },
          { sel: `${POP} .dims`, at: "bottom-right", dx: -20, dy: 12 },
          { sel: `${POP} p.hint:has-text('GIFs stop')`, at: "bottom-right", dx: -20, dy: 12 },
        ],
        check: async (page) => {
          const got = (await chosen(page)).join(" | ");
          const dims = await textOf(page, `${POP} .dims`);
          const hints = (await page.locator(`${POP} p.hint`).allTextContents()).join(" | ");
          const want = "GIFs play at 25 frames a second | GIFs stop at 20 s, before this loop comes round";
          return (got === "GIF | 640 | 4 loops" && dims === "640 × 640 · 25 fps · 20 s · 500 frames · Square" && hints === want) || `the tab shows ${got}, "${dims}", ${hints}`;
        },
      },
      {
        id: "video-progress",
        // MP4 at 1080p, 60 frames a second, 4 loops: 1,920 frames. Render video, and the picture
        // taken once 60 frames are made (Cancel follows in the next setup).
        setup: async (page) => {
          await page.locator(`${POP} .seg button:text-is('MP4')`).click();
          await page.locator(`${POP} .seg button:text-is('60')`).click();
          await page.locator(`${POP} button:text-is('Render video')`).click();
          await page.waitForFunction(() => {
            const m = /^Frame (\d+) of/.exec(document.querySelector(".export .popover .frames")?.textContent ?? "");
            return !!m && +m[1] >= 60;
          }, null, { timeout: 60000 });
        },
        moving: true,
        clip: [".export > button.primary", ".topbar .manual-btn", POP],
        // The bar, "Frame i of n" and Cancel, outlined (too close together for markers).
        highlight: [`${POP} .video-progress`],
        check: async (page) => {
          const frames = await textOf(page, `${POP} .frames`);
          const m = /^Frame (\d+) of 1920$/.exec(frames);
          const off = await page.$$eval(".export .popover .seg:not(.export-tabs) button", (bs) => bs.every((b) => b.disabled));
          const playing = await page.evaluate(() => window.__lumenTest.clock.playing());
          return (!!m && +m[1] < 1920 && off && !playing) || `"${frames}", choices grayed ${off}, playing ${playing}`;
        },
      },
      {
        id: "video-still",
        // Cancel; then Spheroid Forge's starting look, where nothing moves, and Export again (the
        // popover remembers the Video tab).
        setup: async (page) => {
          await page.locator(`${POP} .video-progress button:text-is('Cancel')`).click();
          await page.locator(`${POP} p.hint`, { hasText: "Cancelled" }).waitFor({ timeout: 10000 });
          await clickTab(page, "Spheroid Forge");
          await settle(page);
          await page.locator(".export > button.primary").click();
          await page.locator(POP).waitFor();
        },
        clip: [".export > button.primary", ".topbar .manual-btn", POP],
        check: async (page) => {
          const tab = await textOf(page, `${POP} .export-tabs button[aria-selected=true]`);
          const hints = await page.locator(`${POP} p.hint`).allTextContents();
          const rows = await page.locator(`${POP} label`).count();
          return (tab === "Video" && hints.join(" | ") === STILL && rows === 0 && (await activeTab(page)) === "Spheroid Forge") || `the ${tab} tab shows ${hints.join(" | ")} and ${rows} rows`;
        },
      },
    ],
  },
  {
    device: "phone",
    shots: [
      {
        id: "video-phone-making",
        // ⋯ More, Flow set to 1, Share video: the sheet closes and the message counts up, with
        // Cancel. The picture is taken at 5 % or more.
        setup: async (page) => {
          await page.locator(".bar .more").tap();
          await page.locator(".sheet[aria-label='More']").waitFor();
          await page.waitForTimeout(300);
          await page.locator(".more-sheet .param:has(label:text-is('Flow')) input[type=range]").fill("1");
          await page.locator(".more-sheet .share-video button:text-is('Share video')").tap();
          await page.waitForFunction(() => {
            const m = /^Making video… (\d+)%/.exec(document.querySelector(".toast")?.textContent ?? "");
            return !!m && +m[1] >= 5;
          }, null, { timeout: 60000 });
        },
        moving: true,
        highlight: [".toast"],
        check: async (page) => {
          const text = await textOf(page, ".toast");
          const m = /^Making video… (\d+)% · Cancel$/.exec(text);
          const sheet = await page.locator(".sheet[aria-label='More']").isVisible();
          if (!m || +m[1] >= 100 || sheet) return `the toast reads "${text}", More sheet shown ${sheet}`;
          if ((await activeChip(page)) !== "Gradient") return `the chip is ${await activeChip(page)}`;
          return sessionShows(page, (s) => s.genomes.gradient.params.mFlow === 1, null, "Flow isn't 1");
        },
      },
    ],
  },
];
