// Shots for "Studio Forge" (manual/chapters/studio-forge.md): the forge on arrival with its
// example; the panel for a selected clip; the third clip half way through its Wipe; the + Add clip
// menu with two saved looks; the timeline after a split and a move. See scripts/manual-shots.mjs
// for the shape.
import { activeTab, clickTab, session, textOf } from "../ui.mjs";

const clip = (id) => `.studio-timeline .clip[data-clip="${id}"]`;
const seek = (page, t) => page.evaluate((t) => window.__lumenTest.clock.seek(t), t);
const time = (page) => page.evaluate(() => window.__lumenTest.clock.time());
/** The timeline as the session holds it (written 400 ms after a change). */
async function timeline(page) {
  await page.waitForTimeout(600);
  return JSON.parse((await session(page)).genomes.studio.params.timeline);
}

export default [
  {
    device: "desktop",
    shots: [
      {
        id: "studio-start",
        // The Studio Forge tab clicked, and the playhead put 3 s in so it stands clear of the edge.
        setup: async (page) => {
          await clickTab(page, "Studio Forge");
          await page.waitForSelector(clip("c3"));
          await seek(page, 3);
          await page.mouse.move(700, 40);
        },
        // 1 the tab, 2 the picture, 3 the toolbar, 4 the ruler, 5 the tracks, 6 a clip, 7 the
        // playhead, 8 the panel's summary.
        markers: [
          { sel: ".topbar .effects button.on", dy: 34 },
          { sel: ".studio-picture", at: "top-left" },
          { sel: ".studio-bar button:has-text('Close gaps')", at: "right", dx: 44 },
          { sel: ".studio-ruler .studio-mark:nth-child(9)", dx: 34 },
          { sel: ".studio-heads", at: "left", dx: 22 },
          { sel: clip("c2"), at: "top", dy: -30 },
          { sel: ".studio-playhead", at: "right", dx: 16, dy: -40 },
          { sel: ".studio-summary", at: "right", dx: -120 },
        ],
        check: async (page) => {
          if ((await activeTab(page)) !== "Studio Forge") return `the tab is ${await activeTab(page)}`;
          const n = await page.locator(".studio-timeline .clip").count();
          const summary = await textOf(page, ".studio-summary");
          return (n === 3 && summary === "3 clips · 0:18.0 of 5:00.0" && (await time(page)) === 3) || `${n} clips, "${summary}", at ${await time(page)} s`;
        },
      },
      {
        id: "studio-clip",
        // The second clip selected: the panel shows its settings.
        setup: async (page) => {
          await page.locator(clip("c2")).click({ position: { x: 90, y: 20 } });
          await page.mouse.move(700, 40);
        },
        clip: [".inspector .studio-clip"],
        check: async (page) => {
          const name = await page.inputValue("#clip-name");
          const arrives = await page.locator("#clip-in").evaluate((s) => s.options[s.selectedIndex].text);
          const leaves = await page.locator("#clip-out").evaluate((s) => s.options[s.selectedIndex].text);
          const kinds = await page.$$eval("#clip-in option", (os) => os.map((o) => o.textContent).join(", "));
          const blends = await page.$$eval("#clip-blend option", (os) => os.map((o) => o.textContent).join(", "));
          const ok = name === "Texture Forge" && arrives === "Crossfade" && leaves === "Cut" && kinds === "Cut, Crossfade, Dip to black, Dip to white, Wipe, Push, Zoom, Iris, Blur" && blends === "Normal, Multiply, Screen, Overlay, Soft light, Difference, Add, Color";
          return ok || `${name}: arrives ${arrives}, leaves ${leaves}; ${kinds}; ${blends}`;
        },
      },
      {
        id: "studio-wipe",
        // Half way through the third clip's 1 s Wipe.
        setup: async (page) => {
          await page.keyboard.press("Escape");
          await seek(page, 12.5);
          await page.mouse.move(700, 40);
        },
        clip: [".studio-picture"],
        format: "jpeg",
        check: async (page) => {
          const tl = await timeline(page);
          const c3 = tl.clips.find((c) => c.id === "c3");
          return ((await time(page)) === 12.5 && c3.start === 12 && c3.tin.kind === 4 && c3.tin.dur === 1) || `at ${await time(page)} s; the third clip arrives by ${JSON.stringify(c3.tin)} at ${c3.start} s`;
        },
      },
      {
        id: "studio-add",
        // Two looks saved (Texture Forge's and Fractal Forge's), then the menu opened.
        setup: async (page) => {
          for (const forge of ["Texture Forge", "Fractal Forge"]) {
            await clickTab(page, forge);
            await page.waitForSelector(".mutant canvas");
            await page.keyboard.press("s");
            await page.waitForTimeout(800);
          }
          await clickTab(page, "Studio Forge");
          await page.waitForSelector(clip("c3"));
          await seek(page, 3);
          await page.locator(".add-clip > button").click();
          await page.waitForSelector(".add-clip-looks button img");
          await page.mouse.move(700, 40);
        },
        clip: [".add-clip-menu", ".studio-bar .add-clip"],
        // 1 Current look of, 2 Open file…, 3 the saved looks.
        markers: [
          { sel: ".add-clip-forges", at: "right", dx: -18 },
          { sel: ".add-clip-menu > button", at: "right", dx: -18 },
          { sel: ".add-clip-looks", at: "right", dx: -18 },
        ],
        check: async (page) => {
          const forges = await page.$$eval(".add-clip-forges button", (bs) => bs.map((b) => b.textContent).join(", "));
          const looks = await page.locator(".add-clip-looks button").count();
          return (forges === "Gradient Lab, Spheroid Forge, Texture Forge, Fractal Forge, Signal Rain, Fluid Lab, Layer Forge, Animation Forge, Alien Forge" && looks === 2) || `forges: ${forges}; ${looks} saved looks`;
        },
      },
      {
        id: "studio-edit",
        // The second clip split at 9 s with B, and its second half dragged up a track.
        setup: async (page) => {
          await page.keyboard.press("Escape");
          await page.locator(clip("c2")).click({ position: { x: 90, y: 20 } });
          await seek(page, 9);
          await page.keyboard.press("b");
          const b = await page.locator(".studio-timeline .clip.on").boundingBox();
          await page.mouse.move(b.x + b.width / 2, b.y + 20);
          await page.mouse.down();
          for (let i = 1; i <= 6; i++) await page.mouse.move(b.x + b.width / 2, b.y + 20 - (46 * i) / 6);
          await page.mouse.up();
          await page.mouse.move(700, 40);
        },
        clip: [".studio-timeline"],
        check: async (page) => {
          const tl = await timeline(page);
          const up = tl.clips.filter((c) => c.track === 1);
          return (tl.clips.length === 4 && up.length === 1 && up[0].start === 9 && up[0].dur === 3) || `${tl.clips.length} clips; on track 2: ${JSON.stringify(up.map((c) => [c.start, c.dur]))}`;
        },
      },
    ],
  },
];
