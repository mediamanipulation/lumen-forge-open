// Small helpers the chapter shot modules (scripts/manual/shots/*.mjs) share: reading what the app
// shows and holds, the way the test scripts do (the session in localStorage, the #test hook).

/** The forge whose tab is pressed in the desktop top bar. */
export const activeTab = async (page) => (await page.locator(".topbar .effects button.on").textContent())?.trim();

/** The forge whose chip is lit on the phone. */
export const activeChip = async (page) => (await page.locator(".chips button.on").textContent())?.trim();

/** Clicks a forge's tab in the desktop top bar. */
export const clickTab = (page, name) => page.locator(".topbar .effects button", { hasText: name }).click();

/** The saved session (lumen.session): the current forge, every forge's look, locks, strength. */
export const session = (page) => page.evaluate(() => JSON.parse(localStorage.getItem("lumen.session") || "null"));

/** Waits (up to 3 s) until the saved session passes test(session), which runs in the page; the
 *  app writes the session 400 ms after a change. Gives true, or the reason it didn't. */
export async function sessionShows(page, test, arg, why) {
  const ok = await page
    .waitForFunction(
      ([src, a]) => {
        const s = JSON.parse(localStorage.getItem("lumen.session") || "null");
        return !!s && new Function("s", "a", `return (${src})(s, a)`)(s, a);
      },
      [test.toString(), arg],
      { timeout: 3000 },
    )
    .then(() => true, () => false);
  return ok || why;
}

/** The ring's looks as one string, to tell one ring from the next. */
export const ringKey = (page) => page.evaluate(() => JSON.stringify(window.__lumenTest.ring()));

/** Keeps the ring as it is now in the page (window.__manualRing), for a check after a change. */
export const keepRing = (page) => page.evaluate(() => (window.__manualRing = JSON.stringify(window.__lumenTest.ring())));

/** Whether the ring differs from the one keepRing kept. */
export const ringChanged = (page) => page.evaluate(() => JSON.stringify(window.__lumenTest.ring()) !== window.__manualRing);

/** The text of the first match, trimmed and with runs of white space as one space. */
export const textOf = async (page, sel) => ((await page.locator(sel).first().textContent()) ?? "").replace(/\s+/g, " ").trim();

/** The id of the element showFigure() puts over the app; a shot clips to it. */
export const FIGURE = "#manual-figure";

/**
 * Shows looks side by side over the app, each drawn as an export draws it (the #test hook's
 * renderLook, at frame 0) with a label under it, for a figure that compares looks: a shot then
 * clips to FIGURE. `size` is each picture's side in CSS px; `perRow` how many go in a row.
 * `images` (data URLs) replaces `looks` for pictures taken another way, such as a stirred Fluid Lab
 * main image, which renderLook can't draw. Resolves once every picture has loaded; hideFigure()
 * takes it away again.
 */
export async function showFigure(page, { looks, images, labels, size = 260, perRow = (images ?? looks).length }) {
  await page.evaluate(
    async ({ looks, images, labels, size, perRow }) => {
      document.getElementById("manual-figure")?.remove();
      const gap = 10, labelH = 30;
      const root = document.createElement("div");
      root.id = "manual-figure";
      root.style.cssText =
        `position:fixed;left:16px;top:16px;z-index:2147483646;display:grid;grid-template-columns:repeat(${perRow}, ${size}px);` +
        `gap:${gap}px;padding:${gap}px;background:#14141a;border-radius:8px;font:600 15px/1 system-ui,"Segoe UI",sans-serif;color:#f2efe8;`;
      for (const [i, look] of (images ?? looks).entries()) {
        const url = images ? look : await window.__lumenTest.renderLook(look, size * 2, size * 2, 0, "image/png");
        const cell = document.createElement("figure");
        cell.style.cssText = "margin:0;display:flex;flex-direction:column;align-items:center;";
        const img = new Image();
        img.src = url;
        img.style.cssText = `width:${size}px;height:${size}px;display:block;border-radius:4px;`;
        await img.decode();
        const cap = document.createElement("figcaption");
        cap.textContent = labels[i];
        cap.style.cssText = `height:${labelH}px;display:flex;align-items:center;`;
        cell.append(img, cap);
        root.appendChild(cell);
      }
      document.documentElement.appendChild(root);
    },
    { looks, images, labels, size, perRow },
  );
}

/** Takes away what showFigure() put over the app. */
export const hideFigure = (page) => page.evaluate(() => document.getElementById("manual-figure")?.remove());
