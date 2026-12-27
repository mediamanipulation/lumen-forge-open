// Shots for "Reviewing and exporting stills" (manual/chapters/review-stills.md): the Library's marks
// and filter row, the full-screen viewer with its controls and with them faded, the Export stills
// popover, a batch's progress in the filter row, and the phone's chip row and Share stills.
// A look's menu with its marks comes from pictures-library-menu, a ring tile's menu from
// ring-tile-menu. See scripts/manual-shots.mjs for the shape.
//
// The desktop run loads the build over http: a batch writes into a folder of the origin-private file
// system (the #test hook's stillsFolder, held at its first write so the progress stays on screen),
// which a file:// page doesn't have.
import { clickTab, textOf } from "../ui.mjs";
import { settle } from "../capture.mjs";
import { readLooks } from "../../looks-db.mjs";

const DRAWER = ".lib-drawer";
const POP = ".export .popover";
const STILLS = ".lib-stills";
/** A card in the drawer, by its name. */
const card = (name) => `${DRAWER} .look:has(.look-name:text-is('${name}'))`;
/** A filter chip in the drawer: review, keep, reject or notExported. */
const chip = (f) => `${DRAWER} .lib-chip[data-filter='${f}']`;
/** Each chip as "label count", in order. */
const chips = (page, root) => page.$$eval(`${root} .lib-chip`, (bs) => bs.map((b) => `${b.firstChild.textContent.trim()} ${b.querySelector(".n").textContent}`).join("|"));
/** Waits until the rail's count reads n. */
const countIs = (page, n) => page.waitForFunction((n) => document.querySelector(".lib-count")?.textContent === String(n), n);
/** The stored verdicts and exported marks, by look name. */
async function marks(page) {
  const looks = await readLooks(page);
  return Object.fromEntries(looks.map((l) => [l.name, `${l.verdict ?? "-"}${l.exported ? ` ${l.exported.edge}/${l.exported.type}` : ""}`]));
}

/** Phone: the looks in the Library file the phone run imports, as "forge id, name, verdict". */
const PHONE_LOOKS = [
  ["spheroids", "Spheroid Forge 3", "keep"],
  ["gradient", "Gradient Lab 4", null],
  ["fractals", "Fractal Forge 2", "reject"],
  ["textures", "Texture Forge 3", null],
  ["streaks", "Signal Rain 2", "keep"],
  ["gradient", "Gradient Lab 3", null],
  ["spheroids", "Spheroid Forge 2", null],
  ["fractals", "Fractal Forge 1", "keep"],
  ["textures", "Texture Forge 2", null],
  ["gradient", "Gradient Lab 2", null],
  ["spheroids", "Spheroid Forge 1", null],
  ["gradient", "Gradient Lab 1", null],
];
const SHEET = ".sheet[aria-label='Library']";

export default [
  {
    device: "desktop",
    http: true,
    shots: [
      {
        id: "stills-grid",
        // Six looks saved across five forges, as in the Library chapter. In the drawer, K on Fractal
        // Forge 1 and Spheroid Forge 1 and X on Texture Forge 1; then Spheroid Forge 1 exported on its
        // own at 4K (its ⬇, Render PNG), which marks it. The drawer again, with the pointer on
        // Fractal Forge 1, so its ✓ and ✕ show (✓ lit).
        setup: async (page) => {
          await page.locator(".lib-save").click(); // Gradient Lab 1
          await countIs(page, 1);
          await page.locator(".mutant .adopt").nth(2).click();
          await settle(page);
          await page.keyboard.press("s"); // Gradient Lab 2
          await countIs(page, 2);
          let n = 2;
          for (const forge of ["Spheroid Forge", "Texture Forge", "Fractal Forge", "Signal Rain"]) {
            await clickTab(page, forge);
            await settle(page);
            await page.locator(".lib-save").click();
            await countIs(page, ++n);
          }
          await page.locator(".lib-open").click();
          await page.locator(`${DRAWER} .look`).nth(5).waitFor();
          for (const [name, key] of [["Fractal Forge 1", "k"], ["Spheroid Forge 1", "k"], ["Texture Forge 1", "x"]]) {
            await page.locator(`${card(name)} .look-open`).focus();
            await page.keyboard.press(key);
          }
          await page.locator(card("Spheroid Forge 1")).hover();
          await page.locator(`${card("Spheroid Forge 1")} .look-export`).click();
          await page.locator(`${POP} .export-target`).waitFor();
          await page.locator(`${POP} .seg:not(.export-tabs) button:text-is('4K')`).click();
          await page.locator(`${POP} button:text-is('Render PNG')`).click();
          await page.locator(`${POP} p.hint`, { hasText: "Saved 4096×4096" }).waitFor({ timeout: 60000 });
          await page.keyboard.press("Escape");
          await page.locator(".lib-open").click();
          await page.locator(`${card("Spheroid Forge 1")} .look-mark`).waitFor();
          await page.locator(`${card("Fractal Forge 1")} .look-open`).hover();
        },
        clip: [`${DRAWER} .lib-tabs`, `${DRAWER} .look:last-child`],
        // 1 the verdict chips (at To review), 2 Not exported, 3 Review and Export stills…, 4 a kept look's ✓,
        // 5 a rejected look, 6 the exported label, 7 the ✓ and ✕ under the pointer.
        markers: [
          { sel: chip("review"), at: "bottom", dy: 22 },
          { sel: chip("notExported"), at: "bottom", dy: 22 },
          { sel: `${DRAWER} .lib-filter-acts`, at: "bottom", dy: 22 },
          { sel: `${card("Spheroid Forge 1")} .look-verdict`, at: "top-right", dx: 18, dy: -18 },
          { sel: `${card("Texture Forge 1")} .look-open`, at: "center" },
          { sel: `${card("Spheroid Forge 1")} .look-mark`, at: "top", dy: -20 },
          { sel: `${card("Fractal Forge 1")} .look-judge`, at: "right" },
        ],
        check: async (page) => {
          const got = await chips(page, DRAWER);
          if (got !== "To review 3|✓ Kept 2|✕ Rejected 1|Not exported 5") return `the chips read ${got}`;
          const m = await marks(page);
          const want = { "Signal Rain 1": "-", "Fractal Forge 1": "keep", "Texture Forge 1": "reject", "Spheroid Forge 1": "keep 4096/png", "Gradient Lab 2": "-", "Gradient Lab 1": "-" };
          if (JSON.stringify(m) !== JSON.stringify(want)) return `the stored marks are ${JSON.stringify(m)}`;
          const kept = await page.locator(`${DRAWER} .look.kept .look-name`).allTextContents();
          const rejected = await page.locator(`${DRAWER} .look.rejected .look-name`).allTextContents();
          const label = await textOf(page, `${card("Spheroid Forge 1")} .look-mark`);
          const judge = await page.locator(`${card("Fractal Forge 1")} .look-judge`).evaluate((e) => getComputedStyle(e).opacity);
          const lit = await page.$$eval(`${card("Fractal Forge 1")} .look-judge button`, (bs) => bs.map((b) => `${b.title}:${b.getAttribute("aria-pressed")}`).join("|"));
          const acts = await page.$$eval(`${DRAWER} .lib-filter-acts button`, (bs) => bs.map((b) => `${b.textContent.trim()}:${b.title}`).join("|"));
          return (
            (kept.join() === "Fractal Forge 1,Spheroid Forge 1" && rejected.join() === "Texture Forge 1" && label === "4K PNG" && judge === "1" && lit === "Keep (K):true|Reject (X):false" && acts === "Review:Look through these full screen|Export stills…:Export these as stills") ||
            `kept ${kept}, rejected ${rejected}, label "${label}", buttons at opacity ${judge} (${lit}), row ${acts}`
          );
        },
      },
      {
        id: "stills-viewer",
        // To review on: three looks. Review opens the viewer on them; K keeps Signal Rain 1 and moves
        // on to Gradient Lab 2, the next to review. The browser's full screen is refused here (it
        // wouldn't change the picture: the viewer covers the window either way), so leaving it can't
        // close the viewer mid-shot. The mouse moves last, so the controls show.
        setup: async (page) => {
          await page.mouse.move(720, 880);
          await page.locator(chip("review")).click();
          await page.waitForFunction((sel) => document.querySelectorAll(sel).length === 3, `${DRAWER} .look`);
          await page.evaluate(() => (Element.prototype.requestFullscreen = () => Promise.reject(new Error("not in the capture"))));
          await page.locator(`${DRAWER} .lib-filter-acts button:text-is('Review')`).click();
          await page.locator(".viewer canvas").waitFor();
          await settle(page);
          await page.keyboard.press("k");
          await page.locator(".viewer-pos", { hasText: "2 / 3" }).waitFor();
          await page.waitForTimeout(500); // the ✓ flash goes after 400 ms
          await settle(page);
          await page.mouse.move(700, 440);
          await page.mouse.move(720, 450);
        },
        format: "jpeg",
        // 1 the position and filter, 2 ✕ (close), 3 the name and forge, 4 ✕ Reject and ✓ Keep,
        // 5 ⬇, 6 Open, 7 the strip (the kept look's green bar), 8 ›.
        markers: [
          { sel: ".viewer-pos", at: "right", dx: 50 },
          { sel: ".viewer-close", at: "left", dx: -50 },
          { sel: ".viewer-forge", at: "right", dx: 50 },
          { sel: ".viewer-reject", at: "top", dy: -40 },
          { sel: ".viewer-export", at: "top", dy: -40 },
          { sel: ".viewer-open", at: "top", dy: -40 },
          { sel: ".viewer-strip-item >> nth=2", at: "right", dx: 46 },
          { sel: ".viewer-next", at: "left", dx: -50 },
        ],
        check: async (page) => {
          const pos = await textOf(page, ".viewer-pos");
          const name = await textOf(page, ".viewer-name");
          const forge = await textOf(page, ".viewer-forge");
          const strip = await page.$$eval(".viewer-strip-item", (bs) => bs.map((b) => `${b.getAttribute("aria-label")}${b.classList.contains("keep") ? " keep" : ""}${b.classList.contains("current") ? " current" : ""}`).join("|"));
          const idle = await page.locator(".viewer").getAttribute("data-idle");
          const buttons = await page.$$eval(".viewer-row button", (bs) => bs.map((b) => `${b.textContent.trim()}:${b.title}`).join("|"));
          const m = await marks(page);
          if (m["Signal Rain 1"] !== "keep") return `Signal Rain 1 is stored as ${m["Signal Rain 1"]}`;
          const want = "Signal Rain 1, 1 of 3 keep|Gradient Lab 2, 2 of 3 current|Gradient Lab 1, 3 of 3";
          const wantButtons = "✕ Reject:Reject (X)|✓ Keep:Keep (K)|⬇:Export this one|Open:Load it in its forge";
          return (pos === "2 / 3 · To review" && name === "Gradient Lab 2" && forge === "Gradient Lab" && strip === want && idle === null && buttons === wantButtons) || `"${pos}", ${name} (${forge}), strip ${strip}, idle ${idle}, buttons ${buttons}`;
        },
      },
      {
        id: "stills-viewer-faded",
        // Two and a half seconds without the mouse moving: the controls fade, leaving the picture.
        setup: (page) => page.waitForTimeout(2500),
        format: "jpeg",
        check: async (page) => {
          const idle = await page.locator(".viewer").getAttribute("data-idle");
          const opacity = await page.locator(".viewer-controls").evaluate((e) => getComputedStyle(e).opacity);
          const pos = await textOf(page, ".viewer-pos");
          return (idle === "true" && opacity === "0" && pos === "2 / 3 · To review") || `idle ${idle}, controls at opacity ${opacity}, "${pos}"`;
        },
      },
      {
        id: "stills-panel",
        // Esc closes the viewer (the drawer stays). To review off, ✓ Kept and Not exported on: Signal
        // Rain 1 and Fractal Forge 1. A folder named "Lumen stills" is remembered from an earlier batch
        // (a folder of the origin-private file system, kept where the app keeps the one the browser's
        // folder picker gave it); then Export stills….
        setup: async (page) => {
          await page.keyboard.press("Escape");
          await page.locator(".viewer").waitFor({ state: "detached" });
          await page.waitForFunction((sel) => document.querySelectorAll(sel).length === 2, `${DRAWER} .look`);
          await page.locator(chip("review")).click();
          await page.locator(chip("keep")).click();
          await page.locator(chip("notExported")).click();
          await page.waitForFunction((sel) => document.querySelectorAll(sel).length === 2, `${DRAWER} .look`);
          await page.evaluate(async () => {
            const dir = await (await navigator.storage.getDirectory()).getDirectoryHandle("Lumen stills", { create: true });
            const db = await new Promise((ok, no) => {
              const req = indexedDB.open("lumen");
              req.onsuccess = () => ok(req.result);
              req.onerror = () => no(req.error);
            });
            await new Promise((ok, no) => {
              const tx = db.transaction("meta", "readwrite");
              tx.objectStore("meta").put({ key: "stillsFolder", value: dir });
              tx.oncomplete = ok;
              tx.onerror = () => no(tx.error);
            });
            db.close();
          });
          await page.locator(`${DRAWER} .lib-filter-acts button:text-is('Export stills…')`).click();
          await page.locator(`${STILLS} .stills-folder-name:text-is('Lumen stills')`).waitFor();
          await page.mouse.move(720, 880);
        },
        clip: [`${DRAWER} .lib-filter`, STILLS],
        // 1 the title and the filters, 2 Long edge, 3 File, 4 Shape and the size line, 5 the folder
        // and Change…, 6 the button that starts it.
        markers: [
          { sel: `${STILLS} h4`, at: "left", dx: -42 },
          { sel: `${STILLS} label:text-is('Long edge')`, at: "left", dx: -42 },
          { sel: `${STILLS} label:text-is('File')`, at: "left", dx: -42 },
          { sel: `${STILLS} .dims`, at: "left", dx: -42 },
          { sel: `${STILLS} label:text-is('Folder')`, at: "left", dx: -42 },
          { sel: `${STILLS} button.primary`, at: "right", dx: -24 },
        ],
        check: async (page) => {
          const title = await textOf(page, `${STILLS} h4`);
          const hint = await textOf(page, `${STILLS} p.hint`);
          const on = await page.$$eval(`${STILLS} .seg button[aria-pressed=true]`, (bs) => bs.map((b) => b.textContent.trim()).join("|"));
          const shape = await page.locator(`${STILLS} select`).evaluate((s) => s.selectedOptions[0].textContent);
          const dims = await textOf(page, `${STILLS} .dims`);
          const folder = `${await textOf(page, `${STILLS} .stills-folder-name`)} + ${await textOf(page, `${STILLS} .stills-folder button`)}`;
          const go = await page.locator(`${STILLS} button.primary`);
          const [goText, goOff] = [await textOf(page, `${STILLS} button.primary`), await go.isDisabled()];
          const names = await page.locator(`${DRAWER} .look-name`).allTextContents();
          return (
            (title === "Export 2 stills" && hint === "Kept · Not exported" && on === "4K|PNG" && shape === "Square" && dims === "4096 × 4096 px" && folder === "Lumen stills + Change…" && goText === "Export 2 stills" && !goOff && names.join() === "Signal Rain 1,Fractal Forge 1") ||
            `"${title}" "${hint}", ${on}, ${shape}, ${dims}, folder "${folder}", "${goText}" (off ${goOff}), grid ${names}`
          );
        },
      },
      {
        id: "stills-progress",
        // The test folder installed, holding every write until it's let go; Export 2 stills: the
        // first look is drawn and waits to be written. Not exported off and on again redraws the row,
        // so the time left (worked out when the row is drawn) is filled in.
        setup: async (page) => {
          await page.evaluate(() => window.__lumenTest.stillsFolder({ hold: true }));
          await page.locator(`${STILLS} button.primary`).click();
          await page.locator(".lib-progress-text", { hasText: "Exporting 1 of 2 · Signal Rain 1" }).waitFor({ timeout: 30000 });
          await page.waitForTimeout(1500);
          await page.locator(chip("notExported")).click();
          await page.locator(chip("notExported")).click();
          await page.locator(".lib-progress-left").waitFor();
          await page.mouse.move(720, 880);
        },
        clip: `${DRAWER} .lib-filter`,
        margin: 34,
        // 1 the look being written, 2 how far it's got and the time left, 3 Cancel.
        markers: [
          { sel: ".lib-progress img", at: "bottom", dy: 22 },
          { sel: ".lib-progress-text", at: "bottom", dy: 22 },
          { sel: ".lib-progress button:text-is('Cancel')", at: "bottom", dy: 22 },
        ],
        check: async (page) => {
          const text = await textOf(page, ".lib-progress-text");
          const stills = page.locator(`${DRAWER} .lib-filter-acts button:text-is('Export stills…')`);
          const [off, tip] = [await stills.isDisabled(), await stills.getAttribute("title")];
          const panel = await page.locator(STILLS).count();
          const cancel = await page.locator(".lib-progress button:text-is('Cancel')").count();
          return (/^Exporting 1 of 2 · Signal Rain 1 · \d+ s left$/.test(text) && off && tip === "A batch of stills is running" && panel === 0 && cancel === 1) || `"${text}", Export stills… off ${off} ("${tip}"), panel open ${panel}, Cancel ${cancel}`;
        },
      },
    ],
  },
  {
    device: "phone",
    shots: [
      {
        id: "stills-phone-chips",
        // Twelve looks brought in with the Library sheet's Import… (a Library file made from the
        // forges' starting looks, three kept and one rejected). The chip row scrolled to its end, where
        // Review and Share stills are.
        setup: async (page) => {
          await page.locator(".bar .lib").tap();
          await page.locator(SHEET).waitFor();
          const looks = await page.evaluate((list) => {
            const t = window.__lumenTest;
            return list.map(([id, name, verdict], i) => {
              const g = t.defaultLook(id);
              return { name, genome: { ...g, seed: g.seed + 7 * (i + 1) }, fav: false, ...(verdict ? { verdict } : {}) };
            });
          }, PHONE_LOOKS);
          const file = JSON.stringify({ app: "lumen-forge", version: 2, looks }, null, 2);
          const chooser = page.waitForEvent("filechooser");
          await page.locator(`${SHEET} .libview-head button:text-is('Import…')`).tap();
          await (await chooser).setFiles({ name: "twelve-looks.json", mimeType: "application/json", buffer: Buffer.from(file) });
          await page.locator(`${SHEET} .lib-note`, { hasText: "Imported 12" }).waitFor({ timeout: 20000 });
          await settle(page);
          await page.locator(`${SHEET} .lib-chips`).evaluate((e) => (e.scrollLeft = e.scrollWidth));
          await page.waitForTimeout(300);
        },
        // 1 the chips (scrolled), 2 Review, 3 Share stills, 4 a kept look, 5 a rejected look.
        markers: [
          { sel: `${SHEET} .lib-chip[data-filter='notExported']`, at: "bottom", dy: 30 },
          { sel: `${SHEET} .lib-chips button:text-is('Review')`, at: "bottom", dy: 30 },
          { sel: `${SHEET} .lib-chips button:text-is('Share stills')`, at: "bottom", dy: 30 },
          { sel: `${SHEET} .look:has(.look-name:text-is('Spheroid Forge 3')) .look-verdict`, at: "top-right", dx: 34, dy: -30 },
          { sel: `${SHEET} .look:has(.look-name:text-is('Fractal Forge 2')) .look-open`, at: "center" },
        ],
        check: async (page) => {
          const row = await page.$eval(`${SHEET} .lib-chips`, (e) => ({
            names: [...e.children].map((c) => c.textContent.trim()).join("|"),
            scrolled: e.scrollLeft > 0 && e.scrollLeft + e.clientWidth >= e.scrollWidth - 1,
          }));
          const n = await page.locator(`${SHEET} .look`).count();
          const kept = await page.locator(`${SHEET} .look.kept`).count();
          const rejected = await page.locator(`${SHEET} .look.rejected`).count();
          const want = "To review8|✓ Kept3|✕ Rejected1|Not exported12|Review|Share stills";
          return (row.names === want && row.scrolled && n === 12 && kept === 3 && rejected === 1) || `the row reads ${row.names} (scrolled to its end ${row.scrolled}), ${n} looks, ${kept} kept, ${rejected} rejected`;
        },
      },
      {
        id: "stills-phone-share",
        // A share sheet that takes files stands in for the phone's (the capture's browser has none),
        // so the stills are offered for sharing rather than downloaded. Share stills, then Render 12
        // stills at the phone's 2K JPEG: two groups to share.
        setup: async (page) => {
          await page.evaluate(() => {
            navigator.canShare = () => true;
            navigator.share = async () => {};
          });
          await page.locator(`${SHEET} .lib-chips button:text-is('Share stills')`).tap();
          const sheet = page.locator(".sheet[aria-label='Share stills']");
          await sheet.waitFor();
          await sheet.locator("button.primary", { hasText: "Render 12 stills" }).tap();
          await sheet.locator("button:text-is('Share 11–12')").waitFor({ timeout: 90000 });
          await page.waitForTimeout(400);
        },
        // 1 the first group, 2 the second, 3 Done.
        markers: [
          { sel: ".phone-stills button:text-is('Share 1–10')", at: "right", dx: -30 },
          { sel: ".phone-stills button:text-is('Share 11–12')", at: "right", dx: -30 },
          { sel: ".phone-stills button:text-is('Done')", at: "right", dx: -30 },
        ],
        check: async (page) => {
          const head = await textOf(page, ".phone-stills h3");
          const hint = await textOf(page, ".phone-stills p.hint");
          const buttons = await page.$$eval(".phone-stills button", (bs) => bs.map((b) => b.textContent.trim()).join("|"));
          const exported = (await readLooks(page)).filter((l) => l.exported).length;
          return (head === "Share 12 stills" && hint === "2048 × 2048 px · JPEG" && buttons === "Share 1–10|Share 11–12|Done" && exported === 0) || `"${head}" "${hint}", buttons ${buttons}, ${exported} marked exported`;
        },
      },
    ],
  },
];
