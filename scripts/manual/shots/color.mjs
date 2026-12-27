// Shots for "Color" (manual/chapters/color.md): the Gradient section and its tools, adding, tearing
// off and spacing color stops, Reverse, the three kinds of Random palette, each of the eight
// palettes, and the phone's Palettes buttons. See scripts/manual-shots.mjs for the shape.
import { FIGURE, hideFigure, session, sessionShows } from "../ui.mjs";

/** The eight palettes as the chapter lists them (src/engine/gradient.ts PALETTES), in swatch order. */
export const PALETTES = [
  ["Ember", ["#0b0302", "#4a0c06", "#c2330c", "#ff8a1f", "#ffe7a3"]],
  ["Lagoon", ["#020b16", "#05396b", "#0f8b8d", "#7be0c3", "#f2fff9"]],
  ["Aurora", ["#07031a", "#3b0f70", "#1ec1a4", "#f5f066", "#ff5f9e"]],
  ["Chrome", ["#0d0d10", "#d7dbe2", "#2b2e35", "#f6f7fa", "#3a3d45", "#bfc4cc"]],
  ["Gold leaf", ["#1a0f02", "#6b4410", "#e0b34a", "#fff2c2", "#8a5a12", "#f2cd6a"]],
  ["Neon", ["#05000d", "#ff2bd6", "#3a00ff", "#00e5ff", "#eaffff"]],
  ["Moss", ["#070a03", "#2c3b12", "#6f8f2a", "#c9d77e", "#f4f1d0"]],
  ["Spectrum", ["#ff2040", "#ff9a20", "#f3f020", "#30e060", "#20a0ff", "#8040ff", "#ff2040"]],
];
/** A palette's shot id: color-palette-gold-leaf. */
const paletteId = (name) => `color-palette-${name.toLowerCase().replace(/\s+/g, "-")}`;

const ED = ".grad-editor";
const tool = (title) => `${ED} .tools button[title='${title}']`;
const stop = (n) => `${ED} .stop[aria-label='Color stop ${n}']`;
const SEL = `${ED} .stop.sel`;
const POSITION = `${ED} .stop-edit input[type=number]`;

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const hex = (c) => "#" + c.map((v) => Math.round(clamp01(v) * 255).toString(16).padStart(2, "0")).join("");
/** A gradient's stops, left to right, as "hex@percent". */
const stopsOf = (g) => [...g.stops].sort((a, b) => a.pos - b.pos).map((s) => `${hex(s.color)}@${Math.round(s.pos * 100)}`);
/** Gradient Lab's gradient in the saved session. */
const gradientNow = async (page) => (await session(page)).genomes.gradient.gradient;
/** True once the saved session's Gradient Lab stops (as stopsOf gives them) read want. */
const stopsAre = (page, want, why) =>
  sessionShows(
    page,
    (s, w) => {
      const h = (c) => "#" + c.map((v) => Math.round(Math.min(1, Math.max(0, v)) * 255).toString(16).padStart(2, "0")).join("");
      const got = [...s.genomes.gradient.gradient.stops].sort((a, b) => a.pos - b.pos).map((x) => `${h(x.color)}@${Math.round(x.pos * 100)}`);
      return got.join(" ") === w.join(" ");
    },
    want,
    why,
  );

/** HSV of an RGB color in 0..1, as src/engine/gradient.ts works it out. */
function hsv([r, g, b]) {
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  let h = 0;
  if (d > 1e-6) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h /= 6;
    if (h < 0) h += 1;
  }
  return [h, max === 0 ? 0 : d / max, max];
}
/** Which of randomGradient()'s three kinds made g: "harmony" (first stop at 0, last at 1, the
 *  middle ones nudged off even spacing), "metal" (evenly spaced, one saturation, dark and light
 *  by turns) or "cosine" (evenly spaced, anything else). */
function kindOf(g) {
  const s = g.stops, n = s.length;
  const even = s.every((x, i) => Math.abs(x.pos - i / (n - 1)) < 1e-9);
  if (!even) return n >= 4 && n <= 6 && s[0].pos === 0 && s[n - 1].pos === 1 ? "harmony" : "unknown";
  const hs = s.map((x) => hsv(x.color));
  const oneSat = hs.every(([, sat]) => Math.abs(sat - hs[0][1]) < 1e-3);
  const turns = hs.every(([, , v], i) => (i % 2 === 0 ? v <= 0.3 + 1e-6 : v >= 0.75 - 1e-6));
  if (n >= 5 && n <= 7 && oneSat && turns) return "metal";
  return n >= 6 && n <= 8 ? "cosine" : "unknown";
}

/**
 * Shows columns over the app, each a gradient's bar above a look drawn in that gradient (the
 * #test hook's renderLook, at frame 0) and a label; a shot then clips to FIGURE. With `span`, one
 * bar of the first column's gradient runs across the top instead, over every look.
 */
async function showColumns(page, { columns, size = 220, bar = 34, span = false }) {
  await page.evaluate(
    async ({ columns, size, bar, span }) => {
      document.getElementById("manual-figure")?.remove();
      const gap = 10;
      const css = (g) => {
        const s = [...g.stops].sort((a, b) => a.pos - b.pos);
        const h = (c) => "#" + c.map((v) => Math.round(Math.min(1, Math.max(0, v)) * 255).toString(16).padStart(2, "0")).join("");
        return `linear-gradient(90deg, ${s.map((x) => `${h(x.color)} ${(x.pos * 100).toFixed(1)}%`).join(", ")})`;
      };
      const root = document.createElement("div");
      root.id = "manual-figure";
      root.style.cssText =
        `position:fixed;left:16px;top:16px;z-index:2147483646;display:grid;grid-template-columns:repeat(${columns.length}, ${size}px);` +
        `gap:${gap}px;padding:${gap}px;background:#14141a;border-radius:8px;font:600 15px/1 system-ui,"Segoe UI",sans-serif;color:#f2efe8;`;
      const barEl = (g, wide) => {
        const b = document.createElement("div");
        b.style.cssText = `height:${bar}px;border-radius:5px;background:${css(g)};${wide ? `grid-column:1 / -1;` : ""}`;
        return b;
      };
      if (span) root.appendChild(barEl(columns[0].gradient, true));
      for (const col of columns) {
        const url = await window.__lumenTest.renderLook({ ...col.look, gradient: col.gradient }, size * 2, size * 2, 0, "image/png");
        const cell = document.createElement("figure");
        cell.style.cssText = "margin:0;display:flex;flex-direction:column;gap:8px;align-items:stretch;";
        if (!span) cell.appendChild(barEl(col.gradient, false));
        const img = new Image();
        img.src = url;
        img.style.cssText = `width:${size}px;height:${size}px;display:block;border-radius:4px;`;
        await img.decode();
        const cap = document.createElement("figcaption");
        cap.textContent = col.label;
        cap.style.cssText = "height:22px;display:flex;align-items:center;justify-content:center;";
        cell.append(img, cap);
        root.appendChild(cell);
      }
      document.documentElement.appendChild(root);
    },
    { columns, size, bar, span },
  );
}

const startLook = (page, id) => page.evaluate((id) => window.__lumenTest.defaultLook(id), id);

export default [
  {
    device: "desktop",
    shots: [
      {
        id: "color-editor",
        // Gradient Lab's starting colors (Aurora), with the middle stop chosen by clicking it.
        setup: async (page) => {
          await page.locator(".inspector").evaluate((i) => (i.scrollTop = 0));
          await page.locator(stop(3)).click();
          await page.mouse.move(700, 880);
        },
        clip: ED,
        // 1 the bar, 2 the chosen stop, 3 its color, 4 its Position, 5 Remove, 6 the palettes.
        markers: [
          { sel: `${ED} .grad-bar`, at: "left", dx: 36 },
          { sel: SEL, dx: 26, dy: 2 },
          // 3 and 4 sit on their boxes' edges, so the color and the value "50" stay in view.
          { sel: `${ED} .stop-edit input[type=color]`, at: "left", dx: -26 },
          { sel: POSITION, at: "right", dx: 8 },
          { sel: `${ED} .stop-edit button`, at: "left", dx: -30 },
          { sel: `${ED} .palettes`, at: "left", dx: -16 },
        ],
        check: async (page) => {
          const chosen = await page.locator(SEL).getAttribute("aria-label");
          const pos = await page.locator(POSITION).inputValue();
          if (chosen !== "Color stop 3" || pos !== "50") return `chosen ${chosen} at ${pos} %`;
          const color = await page.locator(`${ED} .stop-edit input[type=color]`).inputValue();
          if (color !== "#1ec1a4") return `the stop's color box shows ${color}`;
          const hint = await page.locator(`${ED} .hint`).textContent();
          if (hint !== "Click the bar to add a stop · drag a stop down to remove it") return `the hint reads "${hint}"`;
          return stopsAre(page, PALETTES[2][1].map((h, i) => `${h}@${i * 25}`), "Gradient Lab's colors aren't Aurora's");
        },
      },
      {
        id: "color-tools",
        clip: [`${ED} .section-head`, `${ED} .grad-bar`],
        // 1 Random palette, 2 Reverse, 3 Space stops evenly, 4 the lock.
        markers: [
          { sel: tool("Random palette"), dy: 28 },
          { sel: tool("Reverse"), dy: 28 },
          { sel: tool("Space stops evenly"), dy: 28 },
          { sel: `${ED} .tools button.lock`, dy: 28 },
        ],
        check: async (page) => {
          const titles = await page.$$eval(`${ED} .tools button`, (bs) => bs.map((b) => b.title));
          const want = "Random palette|Reverse|Space stops evenly|Lock colors against mutation";
          return titles.join("|") === want || `the tools are ${titles.join(" | ")}`;
        },
      },
      {
        id: "color-add",
        // A click on the bar 38 % of the way along adds a stop there, already chosen.
        setup: async (page) => {
          const bar = await page.locator(`${ED} .grad-bar`).boundingBox();
          await page.mouse.click(bar.x + bar.width * 0.38, bar.y + bar.height / 2);
          await page.mouse.move(700, 880);
        },
        // Down to the hint: a wider margin would show the palettes' edge, a narrower one cut the end tabs.
        clip: [`${ED} .grad-bar-wrap`, `${ED} .hint`],
        margin: 9,
        // 1 the new stop, chosen; 2 its Position.
        markers: [
          { sel: SEL, dx: -24, dy: 2 },
          { sel: POSITION, at: "right", dx: 8 },
        ],
        check: async (page) => {
          const n = await page.locator(`${ED} .stop`).count();
          const chosen = await page.locator(SEL).getAttribute("aria-label");
          const pos = await page.locator(POSITION).inputValue();
          if (n !== 6 || chosen !== "Color stop 6" || pos !== "38") return `${n} stops, chosen ${chosen} at ${pos} %`;
          const g = await gradientNow(page);
          return (g.stops.length === 6) || `the session holds ${g.stops.length} stops`;
        },
      },
      {
        id: "color-tear",
        // The stop at 75 % pressed and dragged 76 px below the bar (past the hint), the button
        // still held.
        setup: async (page) => {
          const s = await page.locator(stop(4)).boundingBox();
          const bar = await page.locator(`${ED} .grad-bar`).boundingBox();
          await page.mouse.move(s.x + s.width / 2, s.y + s.height / 2);
          await page.mouse.down();
          await page.mouse.move(s.x + s.width / 2, bar.y + bar.height + 76, { steps: 6 });
        },
        // Down to the hint: a wider margin would show the palettes' edge, a narrower one cut the end tabs.
        clip: [`${ED} .grad-bar-wrap`, `${ED} .hint`],
        margin: 9,
        // 1 the stop being torn off, faded.
        markers: [{ sel: `${ED} .stop.tear`, dx: 26, dy: 2 }],
        check: async (page) => {
          const tear = await page.locator(`${ED} .stop.tear`).getAttribute("aria-label").catch(() => null);
          const n = await page.locator(`${ED} .stop`).count();
          return (tear === "Color stop 4" && n === 6) || `tearing ${tear}, ${n} stops`;
        },
      },
      {
        id: "color-torn",
        // Let go: the stop is gone; four colors stay where they were, unevenly spaced.
        setup: async (page) => {
          await page.mouse.up();
          await page.mouse.move(700, 880);
        },
        clip: `${ED} .grad-bar-wrap`,
        check: async (page) => {
          const n = await page.locator(`${ED} .stop`).count();
          if (n !== 5) return `${n} stops after letting go`;
          return sessionShows(
            page,
            (s) => s.genomes.gradient.gradient.stops.map((x) => Math.round(x.pos * 100)).sort((a, b) => a - b).join() === "0,25,38,50,100",
            null,
            "the session's stops don't sit at 0, 25, 38, 50 and 100 %",
          );
        },
      },
      {
        id: "color-spread",
        setup: (page) => page.locator(tool("Space stops evenly")).click(),
        clip: `${ED} .grad-bar-wrap`,
        check: async (page) => {
          const ok = await sessionShows(page, (s) => s.genomes.gradient.gradient.stops.map((x) => Math.round(x.pos * 100)).join() === "0,25,50,75,100", null, "the stops aren't evenly spaced");
          if (ok !== true) return ok;
          const kept = stopsOf(await gradientNow(page)).map((s) => s.split("@")[0]);
          return (kept[0] === "#07031a" && kept[1] === "#3b0f70" && kept[3] === "#1ec1a4" && kept[4] === "#ff5f9e") || `the colors are ${kept.join(", ")}`;
        },
      },
      {
        id: "color-reverse",
        // Aurora, then Reverse: drawn side by side, each with its bar.
        setup: async (page) => {
          await page.locator(`${ED} .palette[aria-label='Palette: Aurora']`).click();
          const before = await stopsAre(page, PALETTES[2][1].map((h, i) => `${h}@${i * 25}`), "Aurora didn't take");
          if (before !== true) throw new Error(before);
          const a = await gradientNow(page);
          await page.locator(tool("Reverse")).click();
          await sessionShows(page, (s, a) => JSON.stringify(s.genomes.gradient.gradient) !== JSON.stringify(a), a, "");
          const b = await gradientNow(page);
          await page.evaluate(([a, b]) => (window.__manualPair = [a, b]), [a, b]);
          const look = await startLook(page, "gradient");
          await showColumns(page, { columns: [{ gradient: a, look, label: "Aurora" }, { gradient: b, look, label: "Aurora, reversed" }], size: 260 });
        },
        clip: FIGURE,
        margin: 0,
        format: "jpeg",
        check: async (page) => {
          const [a, b] = await page.evaluate(() => window.__manualPair);
          const flipped = a.stops.every((s, i) => Math.abs(1 - s.pos - b.stops[i].pos) < 1e-9 && hex(s.color) === hex(b.stops[i].color));
          return (flipped && (await page.locator(`${FIGURE} img`).count()) === 2) || "the second gradient isn't the first reversed";
        },
      },
      {
        id: "color-kinds",
        // Random palette clicked until it has made one palette of each kind; each kind shown with
        // Gradient Lab's starting look drawn in it.
        setup: async (page) => {
          await hideFigure(page);
          const found = {};
          for (let i = 0; i < 80 && Object.keys(found).length < 3; i++) {
            const prev = await gradientNow(page);
            await page.locator(tool("Random palette")).click();
            const ok = await sessionShows(page, (s, p) => JSON.stringify(s.genomes.gradient.gradient) !== JSON.stringify(p), prev, "Random palette changed nothing");
            if (ok !== true) throw new Error(ok);
            const g = await gradientNow(page);
            const k = kindOf(g);
            if (k === "unknown") throw new Error(`Random palette made a palette of no known kind: ${JSON.stringify(g)}`);
            found[k] ??= g;
          }
          if (Object.keys(found).length < 3) throw new Error(`only ${Object.keys(found).join(", ")} after 80 clicks`);
          await page.evaluate((f) => (window.__manualKinds = f), found);
          const look = await startLook(page, "gradient");
          await showColumns(page, {
            columns: [
              { gradient: found.cosine, look, label: "Cosine" },
              { gradient: found.harmony, look, label: "Hue harmony" },
              { gradient: found.metal, look, label: "Metal" },
            ],
            size: 240,
          });
        },
        clip: FIGURE,
        margin: 0,
        format: "jpeg",
        check: async (page) => {
          const f = await page.evaluate(() => window.__manualKinds);
          const kinds = ["cosine", "harmony", "metal"].map((k) => f[k] && kindOf(f[k]));
          return kinds.join() === "cosine,harmony,metal" || `kinds ${kinds.join(", ")}`;
        },
      },
      ...PALETTES.map(([name, colors]) => ({
        id: paletteId(name),
        // The palette's swatch clicked; its bar, and three forges' starting looks drawn in it.
        setup: async (page) => {
          await hideFigure(page);
          await page.locator(`${ED} .palette[aria-label='Palette: ${name}']`).click();
          const ok = await stopsAre(page, colors.map((h, i) => `${h}@${Math.round((i / (colors.length - 1)) * 100)}`), `${name}'s swatch didn't set its colors`);
          if (ok !== true) throw new Error(ok);
          const g = await gradientNow(page);
          const looks = await Promise.all(["gradient", "textures", "fractals"].map((id) => startLook(page, id)));
          await showColumns(page, {
            columns: [
              { gradient: g, look: looks[0], label: "Gradient Lab" },
              { gradient: g, look: looks[1], label: "Texture Forge" },
              { gradient: g, look: looks[2], label: "Fractal Forge" },
            ],
            size: 200,
            bar: 40,
            span: true,
          });
        },
        clip: FIGURE,
        margin: 0,
        format: "jpeg",
        check: async (page) => {
          const title = await page.locator(`${ED} .palette[aria-label='Palette: ${name}']`).getAttribute("title");
          if (title !== name) return `the swatch's tooltip is "${title}"`;
          const got = stopsOf(await gradientNow(page)).map((s) => s.split("@")[0]);
          return got.join(" ") === colors.join(" ") || `the colors are ${got.join(" ")}`;
        },
      })),
    ],
  },
  {
    device: "phone",
    shots: [
      {
        id: "color-phone",
        // More › Palettes, Ember tapped (Gradient Lab starts in Aurora).
        setup: async (page) => {
          await page.locator(".bar .more").tap();
          await page.locator(".sheet[aria-label='More']").waitFor();
          const sec = page.locator(".more-sheet section:has(h3:text-is('Palettes'))");
          await sec.evaluate((e) => e.scrollIntoView({ block: "center" }));
          await page.waitForTimeout(300);
          await sec.locator(".swatch[aria-label='Ember']").tap();
          await page.waitForTimeout(400);
        },
        // 1 the Palettes buttons (Ember first), 2 the main image, now in Ember.
        markers: [
          { sel: ".more-sheet .swatches .swatch[aria-label='Ember']", at: "left", dx: -14 },
          { sel: ".center", at: "bottom-left" },
        ],
        check: async (page) => {
          const names = await page.$$eval(".more-sheet .swatches .swatch", (bs) => bs.map((b) => b.title));
          if (names.join("|") !== PALETTES.map(([n]) => n).join("|")) return `the swatches are ${names.join(", ")}`;
          return stopsAre(page, PALETTES[0][1].map((h, i) => `${h}@${i * 25}`), "Gradient Lab isn't in Ember");
        },
      },
    ],
  },
];
