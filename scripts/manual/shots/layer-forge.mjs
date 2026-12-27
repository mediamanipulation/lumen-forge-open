// Shots for "Layer Forge" (manual/chapters/layer-forge.md): the + Add menu after an image is opened,
// the stack with that image on top, a gallery of stacks, each Job shown on its own, a missing image
// and a hidden layer, the Layers section (in a taller window), a layer's own dials, and the phone's
// Layers section. Its dial strips come from the strips job. See scripts/manual-shots.mjs for the shape.
//
// The image is drawn here on a canvas in the page (a sunset over the sea) and handed to the app's own
// file picker, so no file from the disk is used.
import { activeChip, activeTab, clickTab, FIGURE, hideFigure, session, sessionShows, showFigure, textOf } from "../ui.mjs";
import { settle } from "../capture.mjs";

const LAYERS = ".inspector section.layers";
/** A layer's row in the desktop Layers section, by its name. */
const row = (name) => `${LAYERS} .layer-row:has(.layer-name:text-is('${name}'))`;
/** A dial of the selected layer, by its label. */
const layerDial = (label) => `${LAYERS} .layer-settings > .params .param:has(label:text-is('${label}'))`;
const ADD_MENU = ".add-layer-menu";
/** The stack's layer names, bottom first, from the saved session. */
const stackNames = (s) => [1, 2, 3, 4, 5, 6].filter((k) => s.genomes.layers.params[`l${k}`]).map((k) => s.genomes.layers.params[`l${k}Name`]);
/** The row names as the section lists them, top first. */
const rowNames = (page, sel = LAYERS) => page.locator(`${sel} .layer-row .layer-name`).allInnerTexts();

/** The test image's file name. */
export const IMAGE = "sunset.png";

/** A 1200×800 PNG drawn in the page: a sunset sky, the sun, dark hills and the sea with the sun's
 *  reflection. Returns { name, mimeType, buffer } for a file chooser. */
export async function sunsetFile(page) {
  const bytes = await page.evaluate(async () => {
    const c = document.createElement("canvas");
    c.width = 1200;
    c.height = 800;
    const g = c.getContext("2d");
    const sky = g.createLinearGradient(0, 0, 0, 500);
    sky.addColorStop(0, "#1b1f5c");
    sky.addColorStop(0.55, "#c2477a");
    sky.addColorStop(1, "#ffb347");
    g.fillStyle = sky;
    g.fillRect(0, 0, 1200, 500);
    const sun = g.createRadialGradient(780, 420, 10, 780, 420, 120);
    sun.addColorStop(0, "#fff6d5");
    sun.addColorStop(0.6, "#ffd36b");
    sun.addColorStop(1, "rgba(255,180,80,0)");
    g.fillStyle = sun;
    g.beginPath();
    g.arc(780, 420, 120, 0, 2 * Math.PI);
    g.fill();
    const sea = g.createLinearGradient(0, 500, 0, 800);
    sea.addColorStop(0, "#e07a5f");
    sea.addColorStop(1, "#14183a");
    g.fillStyle = sea;
    g.fillRect(0, 500, 1200, 300);
    g.fillStyle = "rgba(255,230,170,0.75)";
    for (let i = 0; i < 14; i++) {
      const y = 515 + i * 20, w = 150 - i * 8;
      g.fillRect(780 - w / 2 + ((i * 37) % 23) - 11, y, w, 5);
    }
    g.fillStyle = "#1a0f2e";
    g.beginPath();
    g.moveTo(0, 500);
    for (const [x, y] of [[0, 380], [120, 330], [260, 410], [400, 300], [560, 440], [640, 470], [700, 500]]) g.lineTo(x, y);
    g.closePath();
    g.fill();
    g.beginPath();
    g.moveTo(1200, 500);
    for (const [x, y] of [[1200, 400], [1080, 450], [980, 430], [900, 500]]) g.lineTo(x, y);
    g.closePath();
    g.fill();
    const blob = await new Promise((r) => c.toBlob(r, "image/png"));
    return [...new Uint8Array(await blob.arrayBuffer())];
  });
  return { name: IMAGE, mimeType: "image/png", buffer: Buffer.from(bytes) };
}

/** Opens + Add's menu. */
async function openAdd(page) {
  await page.locator(`${LAYERS} .add-layer > button`).click();
  await page.locator(ADD_MENU).waitFor();
}

/** A Layer Forge look made from layers, bottom first: each { look, name, ...slot settings } (Mode,
 *  Opacity, Job, Strength, Style, Shows, LightFrom, Shift, X, Y, Scale, Rotate, Edges). */
export function stackLook(base, layers) {
  const params = { ...base.params };
  for (let k = 1; k <= 6; k++) for (const key of Object.keys(params)) if (key.startsWith(`l${k}`)) delete params[key];
  const DEFAULTS = { Show: 1, Drift: 0, Mode: 0, Opacity: 1, Job: 0, Strength: 0.5, Style: 0, Shows: 0, LightFrom: 135, Shift: 0.3, X: 0, Y: 0, Scale: 1, Rotate: 0, Edges: 0 };
  for (let k = 1; k <= 6; k++) {
    const l = layers[k - 1];
    params[`l${k}`] = l ? JSON.stringify(l.look) : "";
    params[`l${k}Name`] = l ? l.name : "";
    for (const [s, v] of Object.entries(DEFAULTS)) params[`l${k}${s}`] = l && s in l ? l[s] : v;
  }
  return { ...base, params };
}

const set = (look, params) => ({ ...look, params: { ...look.params, ...params } });

/** The gallery: [label, layers bottom first]. `img` is the opened image's look; `d(id)` a forge's
 *  starting look. */
export const GALLERY = (img, d) => [
  ["The starting look", null],
  ["An image bent by Glass", [{ look: img, name: IMAGE }, { look: d("textures"), name: "Texture Forge", Opacity: 0, Job: 1, Style: 0, Strength: 0.3 }]],
  ["Texture Forge masks an image", [{ look: d("gradient"), name: "Gradient Lab" }, { look: img, name: IMAGE }, { look: d("textures"), name: "Texture Forge", Opacity: 0, Job: 2, Strength: 1 }]],
  ["Signal Rain lights an image", [{ look: img, name: IMAGE }, { look: d("streaks"), name: "Signal Rain", Opacity: 0, Job: 3, Strength: 1 }]],
  ["Fractal Forge recolors an image", [{ look: img, name: IMAGE }, { look: d("fractals"), name: "Fractal Forge", Opacity: 0, Job: 4, Strength: 1, Shift: 0.6 }]],
  ["Signal Rain in Difference", [{ look: d("spheroids"), name: "Spheroid Forge" }, { look: d("streaks"), name: "Signal Rain", Mode: 5 }]],
];

/** Each Job on its own: Gradient Lab under Spheroid Forge's orbs (on black), the orbs' layer at
 *  Opacity 0 and Strength 1, so only its job shows. [label, layer 2's settings or a single look]. */
export const JOB_CASES = [
  ["Layer 1: Gradient Lab", "gradient"],
  ["Layer 2: the orbs", "spheroids"],
  ["Bend, Glass", { Job: 1, Style: 0 }],
  ["Bend, Flow", { Job: 1, Style: 1 }],
  ["Mask, Bright", { Job: 2, Shows: 0 }],
  ["Mask, Dark", { Job: 2, Shows: 1 }],
  ["Light", { Job: 3 }],
  ["Recolor", { Job: 4 }],
];

/** The look of a layer for the figures: Spheroid Forge's starting look on black. */
const orbs = (d) => set(d("spheroids"), { bgMode: 2 });

/** The forges + Add offers, in order (every forge but Layer Forge). */
const ADDABLE = ["Gradient Lab", "Spheroid Forge", "Texture Forge", "Fractal Forge", "Signal Rain", "Fluid Lab", "Animation Forge", "Alien Forge"];

/** Each forge's starting look, from the hook, by id. */
async function starts(page) {
  const out = {};
  for (const id of ["gradient", "spheroids", "textures", "fractals", "streaks", "layers", "alien"]) out[id] = await page.evaluate((id) => window.__lumenTest.defaultLook(id), id);
  return (id) => out[id];
}

/** An image look whose file isn't kept on this device. */
const MISSING = {
  effect: "image",
  params: { image: "img-00000000000000000000000000000000", name: "beach.jpg", w: 1600, h: 1200 },
  gradient: { stops: [{ pos: 0, color: [0, 0, 0] }, { pos: 1, color: [1, 1, 1] }] },
  seed: 0,
};

export default [
  {
    device: "desktop",
    shots: [
      {
        id: "layers-add-menu",
        // Layer Forge, + Add › Open file… with the drawn image, then + Add opened again: the image
        // is now among the recent ones.
        setup: async (page) => {
          await clickTab(page, "Layer Forge");
          await openAdd(page);
          const [chooser] = await Promise.all([page.waitForEvent("filechooser"), page.locator(`${ADD_MENU} button:text-is('Open file…')`).click()]);
          await chooser.setFiles(await sunsetFile(page));
          await page.locator(row(IMAGE)).waitFor();
          await settle(page);
          await openAdd(page);
          await page.locator(`${ADD_MENU} .recent-images img`).first().evaluate((img) => img.decode());
        },
        clip: ADD_MENU,
        // 1 Open file…, 2 the recent image, 3 the first forge under "Current look of".
        markers: [
          { sel: `${ADD_MENU} button:text-is('Open file…')`, at: "right" },
          { sel: `${ADD_MENU} .recent-images button`, at: "right", dx: 22 },
          { sel: `${ADD_MENU} button:text-is('Gradient Lab')`, at: "right" },
        ],
        check: async (page) => {
          const heads = await page.locator(`${ADD_MENU} .menu-head`).allInnerTexts();
          const recent = await page.locator(`${ADD_MENU} .recent-images button`).getAttribute("aria-label");
          const forges = await page.$$eval(`${ADD_MENU} > button`, (bs) => bs.map((b) => b.textContent.trim()));
          // The desktop layout has Studio Forge too (docs/studio.md).
          const want = ["Open file…", ...ADDABLE.slice(0, -1), "Studio Forge", "Alien Forge"].join(", ");
          if (heads.join("|") !== "Image…|Current look of" || recent !== `Add ${IMAGE}` || forges.join(", ") !== want) return `the menu has ${heads}, ${recent}, ${forges}`;
          return sessionShows(page, (s, name) => s.genomes.layers.params.l3Name === name && s.genomes.layers.params.l3Mode === 4 && s.genomes.layers.params.l3Opacity === 0.7, IMAGE, "the image isn't layer 3 in Soft light at 0.7");
        },
      },
      {
        id: "layers-image",
        // The menu closed with Esc: the image on top of the starting look, selected.
        setup: async (page) => {
          await page.keyboard.press("Escape");
          // Out of the button Esc left the focus on, so it isn't outlined.
          await page.locator(".lineage-label").click();
          await page.mouse.move(700, 880);
        },
        // 1 the image's row, 2 the main image, 3 its Blend, 4 its Opacity.
        markers: [
          { sel: `${row(IMAGE)} .layer-text`, at: "right", dx: 32 },
          { sel: ".center", at: "top-left" },
          { sel: `${layerDial("Blend")} label`, at: "left", dx: 70 },
          { sel: `${layerDial("Opacity")} label`, at: "left", dx: 90 },
        ],
        check: async (page) => {
          if ((await page.locator(ADD_MENU).count()) > 0) return "the + Add menu is still open";
          const names = (await rowNames(page)).join(", ");
          const on = await textOf(page, `${LAYERS} .layer-row.on .layer-name`);
          const meta = await textOf(page, `${row(IMAGE)} .layer-meta`);
          const blend = await page.locator(`${layerDial("Blend")} select`).evaluate((s) => s.options[s.selectedIndex].text);
          const opacity = await textOf(page, `${layerDial("Opacity")} .val`);
          return (names === `${IMAGE}, Texture Forge, Gradient Lab` && on === IMAGE && meta === "Soft light" && blend === "Soft light" && opacity === "0.700") || `rows ${names}, selected ${on}, meta ${meta}, ${blend} at ${opacity}`;
        },
      },
      {
        id: "layers-gallery",
        setup: async (page) => {
          const d = await starts(page);
          const img = JSON.parse((await session(page)).genomes.layers.params.l3);
          const items = GALLERY(img, d);
          const looks = items.map(([, layers]) => (layers ? stackLook(d("layers"), layers) : d("layers")));
          await showFigure(page, { looks, labels: items.map(([label]) => label), size: 270, perRow: 3 });
        },
        clip: FIGURE,
        margin: 0,
        format: "jpeg",
        check: async (page) => {
          const n = await page.locator(`${FIGURE} img`).count();
          return (n === 6 && (await activeTab(page)) === "Layer Forge") || `${n} pictures in ${await activeTab(page)}`;
        },
      },
      {
        id: "layers-jobs",
        setup: async (page) => {
          const d = await starts(page);
          const looks = JOB_CASES.map(([, c]) =>
            c === "gradient" ? d("gradient") : c === "spheroids" ? orbs(d) : stackLook(d("layers"), [{ look: d("gradient"), name: "Gradient Lab" }, { look: orbs(d), name: "Spheroid Forge", Opacity: 0, Strength: 1, ...c }]),
          );
          await showFigure(page, { looks, labels: JOB_CASES.map(([label]) => label), size: 210, perRow: 4 });
        },
        clip: FIGURE,
        margin: 0,
        format: "jpeg",
        check: async (page) => {
          const n = await page.locator(`${FIGURE} img`).count();
          return n === JOB_CASES.length || `${n} pictures, not ${JOB_CASES.length}`;
        },
      },
      {
        // Each quick material (src/effects/quickMaterials.ts), pressed in the app on a stack of
        // Gradient Lab under an Alien Forge surface; the figure draws what it made.
        id: "layers-materials",
        setup: async (page) => {
          await hideFigure(page);
          const d = await starts(page);
          await page.evaluate((look) => window.__lumenTest.open(look), stackLook(d("layers"), [{ look: d("gradient"), name: "Gradient Lab" }, { look: d("alien"), name: "Alien Forge", Opacity: 0, Mode: 0, Job: 5 }]));
          await page.locator(`${row("Alien Forge")} .layer-pick`).click();
          const looks = [], names = await page.locator(".quick-materials button").allTextContents();
          for (const name of names) {
            await page.locator(".quick-materials button", { hasText: name }).click();
            await page.waitForTimeout(600);
            looks.push((await session(page)).genomes.layers);
          }
          await showFigure(page, { looks, labels: names, size: 270, perRow: 3 });
        },
        clip: FIGURE,
        margin: 0,
        format: "jpeg",
        check: async (page) => {
          const n = await page.locator(`${FIGURE} img`).count();
          return n === 6 || `${n} pictures, not 6`;
        },
      },
      {
        id: "layers-missing",
        // A stack whose top layer is an image this device doesn't have (opened through the hook),
        // then Texture Forge's layer hidden with its eye and selected.
        setup: async (page) => {
          await hideFigure(page);
          const d = await starts(page);
          const look = stackLook(d("layers"), [
            { look: d("gradient"), name: "Gradient Lab" },
            { look: d("textures"), name: "Texture Forge", Mode: 4, Opacity: 0.5, Job: 1, Style: 1 },
            { look: MISSING, name: "beach.jpg", Mode: 4, Opacity: 0.7 },
          ]);
          await page.evaluate((look) => window.__lumenTest.open(look), look);
          await page.locator(row("beach.jpg")).waitFor();
          await page.locator(`${row("Texture Forge")} button[aria-label='Hide Texture Forge']`).click();
          await page.locator(`${row("Texture Forge")} .layer-pick`).click();
          await page.mouse.move(700, 880);
          await page.locator(LAYERS).evaluate((e) => e.scrollIntoView({ block: "start" }));
        },
        clip: LAYERS,
        margin: 0,
        // 1 "Image missing", 2 Replace…, 3 Texture Forge's row, dimmed (its eye is closed), 4 the
        // hidden layer's note.
        markers: [
          { sel: `${row("beach.jpg")} .layer-meta`, at: "right", dx: 34 },
          { sel: `${row("beach.jpg")} button:text-is('Replace…')`, at: "left", dx: -30 },
          { sel: `${row("Texture Forge")} .layer-text`, at: "right", dx: 32 },
          { sel: `${LAYERS} .layer-settings > .hint`, at: "right", dx: 14 },
        ],
        check: async (page) => {
          const meta = await textOf(page, `${row("beach.jpg")} .layer-meta`);
          const eye = await page.locator(`${row("Texture Forge")} .layer-eye`).getAttribute("title");
          const note = await textOf(page, `${LAYERS} .layer-settings > .hint`);
          const head = await textOf(page, `${LAYERS} .layer-settings-head`);
          return (meta === "Image missing" && eye === "Show this layer" && note === "Hidden: it neither shows nor does its job." && head === "Texture Forge") || `"${meta}", eye "${eye}", "${note}" under ${head}`;
        },
      },
    ],
  },
  {
    // The Layers section is taller than a 900 px window: a 1,500 px window shows all of it.
    device: "desktop",
    viewport: { width: 1440, height: 1500 },
    shots: [
      {
        id: "layers-panel",
        setup: async (page) => {
          await clickTab(page, "Layer Forge");
          await page.locator(LAYERS).evaluate((e) => e.scrollIntoView({ block: "start" }));
        },
        clip: LAYERS,
        margin: 0,
        // 1 + Add, 2 the selected (top) layer, 3 ↑ and ↓, 4 its eye, 5 the layer below, 6 the selected
        // layer's dials, 7 Ring can change this layer, 8 Texture Forge dials, 9 Remove layer.
        markers: [
          { sel: `${LAYERS} .add-layer > button`, at: "left", dx: -30 },
          { sel: `${row("Texture Forge")} .layer-text`, at: "right", dx: 32 },
          { sel: `${row("Texture Forge")} .layer-order`, at: "bottom", dy: 26 },
          { sel: `${row("Texture Forge")} .layer-eye`, at: "bottom", dy: 26 },
          { sel: `${row("Gradient Lab")} .layer-text`, at: "right", dx: 32 },
          { sel: `${layerDial("Blend")} label`, at: "left", dx: 70 },
          { sel: `${LAYERS} label.toggle`, at: "left", dx: 60 },
          { sel: `${LAYERS} .layer-dials summary`, at: "left", dx: 150 },
          { sel: `${LAYERS} .remove-layer`, at: "right", dx: 32 },
        ],
        check: async (page) => {
          const names = (await rowNames(page)).join(", ");
          const metas = (await page.locator(`${LAYERS} .layer-meta`).allInnerTexts()).join(", ");
          const on = await textOf(page, `${LAYERS} .layer-row.on .layer-name`);
          const labels = await page.$$eval(`${LAYERS} .layer-settings > .params .param label`, (ls) => ls.map((l) => l.textContent).join(", "));
          const locks = await page.locator(`${LAYERS} .layer-settings > .params button.lock`).count();
          const summary = await textOf(page, `${LAYERS} .layer-dials summary`);
          const want = "Blend, Opacity, Job, Strength, Style, Position X, Position Y, Scale, Rotate, Edges";
          return (names === "Texture Forge, Gradient Lab" && metas === "Soft light · Bend, Normal" && on === "Texture Forge" && labels === want && locks === 10 && summary === "Texture Forge dials") ||
            `rows ${names} (${metas}), selected ${on}, dials ${labels}, ${locks} padlocks, ${summary}`;
        },
      },
      {
        id: "layers-dials",
        // Texture Forge dials opened, for the selected Texture Forge layer.
        setup: async (page) => {
          await page.locator(`${LAYERS} .layer-dials summary`).click();
          await page.mouse.move(700, 1480);
        },
        clip: [`${LAYERS} .layer-dials summary`, `${LAYERS} .layer-dials .param:has(label:text-is('Second warp'))`],
        // 1 the heading, open, 2 a dial with no padlock.
        markers: [
          { sel: `${LAYERS} .layer-dials summary`, at: "left", dx: 150 },
          { sel: `${LAYERS} .layer-dials .param:has(label:text-is('Style')) .param-head`, at: "right", dx: -14 },
        ],
        check: async (page) => {
          const open = await page.locator(`${LAYERS} .layer-dials`).evaluate((e) => e.open);
          const labels = await page.$$eval(`${LAYERS} .layer-dials .param label`, (ls) => ls.map((l) => l.textContent).join(", "));
          const locks = await page.locator(`${LAYERS} .layer-dials button.lock`).count();
          const want = "Style, Scale, Detail, Warp, Second warp, Turbulence, Contrast, Color cycles, Color phase, Edges, Rotation, Stretch, Relief, Offset X, Offset Y";
          return (open && labels === want && locks === 0) || `open ${open}: ${labels}, ${locks} padlocks`;
        },
      },
    ],
  },
  {
    device: "phone",
    shots: [
      {
        id: "layers-phone",
        // The Layer chip, then ⋯ More, scrolled to Layers.
        setup: async (page) => {
          await page.locator(".chips button", { hasText: "Layer" }).tap();
          await settle(page);
          await page.locator(".bar .more").tap();
          await page.locator(".sheet[aria-label='More']").waitFor();
          await page.locator(".more-sheet section.phone-layers").evaluate((e) => e.scrollIntoView({ block: "center" }));
          await page.waitForTimeout(400);
        },
        // 1 the selected (top) layer, 2 ↓, 3 its eye, 4 ✕, 5 Add image, 6 Add look….
        markers: [
          { sel: ".phone-layers .layer-row.on .layer-text", at: "right", dx: 50 },
          { sel: ".phone-layers button[aria-label='Move down']", at: "bottom", dy: 34 },
          { sel: ".phone-layers .layer-row.on .layer-eye", at: "bottom", dy: 34 },
          { sel: ".phone-layers button[aria-label='Remove Texture Forge']", at: "bottom", dy: 34 },
          { sel: ".phone-layer-add button", at: "left" },
          { sel: ".phone-layer-add select", at: "right", dx: -40 },
        ],
        check: async (page) => {
          if ((await activeChip(page)) !== "Layer") return `the lit chip is ${await activeChip(page)}`;
          const names = (await rowNames(page, ".phone-layers")).join(", ");
          const opts = await page.$$eval(".phone-layer-add select option", (os) => os.map((o) => o.textContent).join(", "));
          return (names === "Texture Forge, Gradient Lab" && opts === ["Add look…", ...ADDABLE].join(", ")) || `rows ${names}; Add look holds ${opts}`;
        },
      },
    ],
  },
];
