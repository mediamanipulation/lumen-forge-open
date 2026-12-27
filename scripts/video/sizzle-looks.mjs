// The looks in the 20-second sizzle reel (scripts/video/sizzle.mjs), as changes to each forge's
// starting look, in the 4:5 frame LinkedIn gives the most room.
export const W = 1080, H = 1350, FPS = 30;

const PALETTES = {
  ember: ["#0b0302", "#4a0c06", "#c2330c", "#ff8a1f", "#ffe7a3"],
  ketchup: ["#3d0007", "#8f0510", "#d3121a", "#ff3b22", "#ff8a4a", "#ffe0b0"],
  lagoon: ["#020b16", "#05396b", "#0f8b8d", "#7be0c3", "#f2fff9"],
  aurora: ["#07031a", "#3b0f70", "#1ec1a4", "#f5f066", "#ff5f9e"],
  chrome: ["#0d0d10", "#d7dbe2", "#2b2e35", "#f6f7fa", "#3a3d45", "#bfc4cc"],
  gold: ["#1a0f02", "#6b4410", "#e0b34a", "#fff2c2", "#8a5a12", "#f2cd6a"],
  neon: ["#05000d", "#ff2bd6", "#3a00ff", "#00e5ff", "#eaffff"],
  slime: ["#03280f", "#0b6b22", "#2fc92a", "#8cf53a", "#e9ff7a", "#fdffe0"],
  honey: ["#4a1a00", "#a34c00", "#ec8f08", "#ffbe2e", "#ffe27a", "#fffadf"],
  spectrum: ["#ff2040", "#ff9a20", "#f3f020", "#30e060", "#20a0ff", "#8040ff", "#ff2040"],
};
export const palette = (name) => {
  const hexes = PALETTES[name];
  return { stops: hexes.map((h, i) => ({ pos: i / (hexes.length - 1), color: [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16) / 255) })) };
};

/** forge, params, palette (null keeps the forge's own). */
export const LOOKS = {
  title: ["fractals", { julia: 1, jr: -0.4, ji: 0.6, cx: 0, cy: 0, mOrbit: 1, mColor: 1, loop: 10, zoom: -0.2, cycles: 2 }, "neon"],
  ring: ["gradient", { shape: 6, twist: 3, repeats: 2, distort: 0.35, mFlow: 2, mEvolve: 1, loop: 18 }, "neon"],
  swirl: ["gradient", { shape: 2, twist: 6, repeats: 3, distort: 0.4, mFlow: 3, mEvolve: 2, loop: 6 }, "aurora"],
  julia: ["fractals", { julia: 1, cx: 0, cy: 0, mOrbit: 2, mColor: 2, loop: 8, zoom: -0.25 }, "ember"],
  orbs: ["spheroids", { count: 34, size: 1.3, colorMode: 2, layout: 3, mFloat: 3, mLight: 2, loop: 8, spec: 1.4 }, "neon"],
  cells: ["textures", { style: 4, scale: 4, bump: 1.6, warp: 0.5, mEvolve: 3, mColor: 2, loop: 8 }, "gold"],
  lava: ["textures", { style: 5, scale: 2.2, bump: 1.4, warp: 0.5, cycles: 2, mEvolve: 3, mColor: 1, loop: 8 }, "ember"],
  glass: ["textures", { style: 4, scale: 3, bump: 1.8, warp: 0.15, warp2: 0, turb: 0.2, mEvolve: 3, mColor: 2, loop: 8 }, "neon"],
  dive: ["textures", { style: 3, mDive: 4, mEvolve: 1, loop: 2.4, loopMode: 1, bump: 1.2 }, "lagoon"],
  end: ["fractals", { julia: 1, cx: 0, cy: 0, mOrbit: 1, mColor: 1, loop: 10, zoom: -0.25 }, "ember"],
};

/** The opening: one picture through four forges. Gradient Lab twists a star, Texture Forge carves it
 *  (as a picture, in Relief, in its own colors), Layer Forge slides glass orbs over that, and
 *  Animation Forge turns the carved star under them. */
export const HOOK = {
  star: ["gradient", { shape: 6, twist: 0, repeats: 2, distort: 0.12, loop: 8 }, "aurora"],
  twist: 3.2,
  carve: ["textures", { picMode: 1, picColors: 1, bump: 2.4, grain: 0.35, distort: 0.3, style: 3, loop: 8 }, "gold"],
  orbs: ["spheroids", { count: 14, size: 1.5, sizeVar: 0.55, bgMode: 2, mFloat: 2, mLight: 1, loop: 8 }, "gold"],
  glass: { l2Job: 1, l2Style: 0, l2Strength: 0.9, l2Opacity: 0, l2Mode: 0 },
  move: { loop: 3, moves: { l1Rotate: { shape: 2, amount: 0, speed: 1, offset: 0 } } },
  frames: { twist: 30, carve: 15, stack: 15, move: 30 },
};

/** Layer Forge's scene: a gradient under orbs, and the four jobs the orbs can do to it. */
export const LAYERS = {
  base: ["gradient", { shape: 2, twist: 5, repeats: 2, distort: 0.35, mFlow: 1, mEvolve: 1, loop: 8 }, "aurora"],
  orbs: ["spheroids", { count: 16, size: 1.5, sizeVar: 0.55, bgMode: 2, mFloat: 2, mLight: 1, loop: 8 }, "gold"],
  colors: "ember", // what Recolor colors with: Layer Forge's own gradient
  jobs: {
    bend: { Job: 1, Style: 0, Strength: 0.9, Opacity: 0 },
    mask: { Job: 2, Strength: 1, Opacity: 0, Mode: 0 },
    light: { Job: 3, Strength: 1, Opacity: 0, Mode: 0 },
    recolor: { Job: 4, Strength: 1, Shift: 0.3, Opacity: 0, Mode: 0 },
  },
};

/** Alien Forge's looks, in skins the app's own buttons set: [skin, dials]. `sweep` is how far the
 *  light goes round during the shot, in degrees. Two are looks Pat saved in the prototype. */
const LIT = { peaks: 0, depth: 0.5, lightAz: 130, lightEl: 45, mDrift: 1, loop: 6 };
/** The opening: the crystal at a moment Pat picked (the seed was matched to a screenshot), drifting
 *  on from there, its petals closing as its middle opens. */
export const CRYSTAL = {
  skin: "Painted", seed: 4424.4, sweep: 0, frames: 60,
  dials: { surface: 2, strange: 0.385, zoom: 0.0655, peaks: 1, depth: 0.41, gloss: 0.6, mirror: 0.535, lightAz: 197, lightEl: 68, mDrift: 1, loop: 8 },
};
export const ALIENS = [
  ["Zircon.", "Oil slick", { surface: 0, strange: 0.45, zoom: 0.1 }],
  ["Seven-sided space.", "Deep glow", { surface: 1, strange: 0.1, zoom: -0.2 }],
  // The middle of the reel, for two beats.
  ["Braided roots.", "Gold", { surface: 3, strange: 0.5, zoom: 0.25, lightAz: 80 }, undefined, 30, 65],
  ["Innards.", "Bone", { surface: 4, strange: 0.451, zoom: 0.87, depth: 0.586, lightAz: 63, lightEl: 52 }, 2931.7],
  ["Twin spiral.", "Painted", { surface: 5, strange: 0.5, zoom: -0.2 }],
  ["Singing plate.", "Beetle", { surface: 6, strange: 0.4, zoom: -0.2 }],
  ["Bubble lace.", "Chrome", { surface: 7, strange: 0.45, zoom: 0.1 }],
].map(([name, skin, dials, seed, frames = 15, sweep = 40]) => ({ name, skin, dials: { ...LIT, ...dials }, seed, frames, sweep }));

/** Layer Forge's Material job on the twisted star, with the carved star as its bump map. */
export const COATS = {
  plain: null,
  paint: { l2Strength: 0.6, l2LightHeight: 40, l2Gloss: 0.62, l2Metal: 0, l2Mirror: 0.14 },
  chrome: { l2Strength: 0.5, l2Gloss: 0.82, l2Metal: 1, l2Mirror: 0.9, l2Keep: 0 },
  foil: { l2Strength: 0.7, l2Gloss: 0.8, l2Metal: 1, l2Mirror: 0.85, l2Film: 0.1 },
};

/** Animation Forge's scene: an alien surface, and its dials set moving one after another, `at`
 *  seconds in. A sway that joins late starts where it crosses the dial's own value, going up, so
 *  nothing jumps. */
export const ANIMATE = {
  effect: "alien", skin: "Painted", dials: { ...LIT, surface: 5, strange: 0.5, zoom: 0, mDrift: 0 },
  loop: 6, frames: 90,
  moves: [
    { key: "lightAz", at: 0, shape: 2, amount: 0, speed: 1 },
    { key: "strange", at: 0.5, shape: 1, amount: 0.52, speed: 1 },
    { key: "zoom", at: 1, shape: 1, amount: 0.16, speed: 1 },
  ],
};
for (const m of ANIMATE.moves) m.offset = m.at ? (0.5 - (m.speed * m.at) / ANIMATE.loop) / 2 + 0.5 : 0;

/** The fluids: material dials (src/effects/materials.ts), colors, and how long each is on screen.
 *  Each is one stroke along a path, `pre` ticks of it (60 a second) already stirred at its start. */
export const FLUIDS = {
  ketchup: { frames: 30, pre: 70, radius: 0.085, palette: "ketchup", dials: { thickness: 0.55, response: -0.7, memory: 0.7, yield: 0.35, spring: 0, contrast: 0.85, softness: 0.3, blobSize: 3 }, speed: 1.15 },
  honey: { frames: 15, pre: 110, radius: 0.1, palette: "honey", dials: { thickness: 0.85, response: 0, memory: 0, yield: 0, spring: 0, contrast: 0.85, softness: 0.3, blobSize: 4 }, speed: 0.95 },
  slime: { frames: 15, pre: 110, radius: 0.09, palette: "slime", dials: { thickness: 0.3, response: -0.2, memory: 0.3, yield: 0, spring: 0.4, contrast: 0.85, softness: 0.25, blobSize: 3 }, speed: 1.2 },
};
/** Where the brush is at tick k, in 0..1 from the top left. */
export function stirPoint(name, k) {
  const a = (k / 60) * 2 * Math.PI * 0.5 * FLUIDS[name].speed;
  const ph = { ketchup: 0.4, honey: 1.3, slime: 2.2 }[name];
  return [0.5 + 0.36 * Math.sin(a * 1.5 + ph), 0.47 + 0.33 * Math.sin(a + ph * 0.7)];
}

/** The mutation the reel picks from each ring, 0 to 11 clockwise from the top left. */
export const PICKS = [9, 8];

/** A look as the app holds it, built in the page from the forge's starting look. */
export const buildLook = (page, spec) =>
  page.evaluate(([id, params, gradient]) => {
    const l = window.__lumenTest.defaultLook(id);
    for (const k of Object.keys(params)) if (!(k in l.params)) throw new Error(`${id} has no dial ${k}`);
    return { ...l, params: { ...l.params, ...params }, ...(gradient ? { gradient } : {}) };
  }, [spec[0], spec[1], spec[2] ? palette(spec[2]) : null]);
