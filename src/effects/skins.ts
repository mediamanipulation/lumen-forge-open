/** Alien Forge's skins (docs/alien.md): each is some of the forge's dials and a gradient, nothing more,
 *  so any palette works on any skin and the ring can wander between them. */
import { hexToRgb } from "../engine/gradient";
import type { Genome, Gradient, ParamValues, RGB } from "../engine/types";

export interface Skin {
  label: string;
  dials: { gloss: number; mirror: number; metal: number; film: number; soft: number; glow: number; colorBy: number };
  glowColor?: RGB;
  gradient: Gradient;
}

const even = (...hex: string[]): Gradient => ({ stops: hex.map((h, i) => ({ pos: i / (hex.length - 1), color: hexToRgb(h) })) });
/** Color by: the pattern's own value, or mostly how high the surface is. */
const PATTERN = 0, HEIGHT = 1;

export const SKINS = {
  chrome: { label: "Chrome", dials: { gloss: 0.8, mirror: 0.9, metal: 1, film: 0, soft: 0, glow: 0, colorBy: HEIGHT }, gradient: even("#989ca4", "#f3f7ff") },
  oil: { label: "Oil slick", dials: { gloss: 0.85, mirror: 0.55, metal: 0.25, film: 1, soft: 0, glow: 0, colorBy: HEIGHT }, gradient: even("#1f222b", "#41414c") },
  living: { label: "Living skin", dials: { gloss: 0.72, mirror: 0.22, metal: 0, film: 0.06, soft: 0.75, glow: 0.15, colorBy: HEIGHT }, glowColor: [1, 0, 0.28], gradient: even("#7b1529", "#e68373") },
  gold: { label: "Gold", dials: { gloss: 0.7, mirror: 0.85, metal: 1, film: 0, soft: 0, glow: 0, colorBy: HEIGHT }, gradient: even("#ba7834", "#ffde8f") },
  glow: { label: "Deep glow", dials: { gloss: 0.75, mirror: 0.35, metal: 0.15, film: 0.05, soft: 0, glow: 1, colorBy: HEIGHT }, glowColor: [0.24, 1, 0.9], gradient: even("#0f1f29", "#344149") },
  bone: { label: "Bone", dials: { gloss: 0.3, mirror: 0.08, metal: 0, film: 0, soft: 0.35, glow: 0, colorBy: HEIGHT }, gradient: even("#947b61", "#f7eedc") },
  beetle: { label: "Beetle", dials: { gloss: 0.78, mirror: 0.7, metal: 0.7, film: 0.5, soft: 0, glow: 0, colorBy: HEIGHT }, gradient: even("#004134", "#3b9c6f") },
  painted: { label: "Painted", dials: { gloss: 0.6, mirror: 0.18, metal: 0, film: 0, soft: 0.25, glow: 0, colorBy: PATTERN }, gradient: even("#341f61", "#8034a1", "#2bbaa8", "#f9e96f", "#ff6898") },
} satisfies Record<string, Skin>;

export type SkinName = keyof typeof SKINS;
export const SKIN_NAMES = Object.keys(SKINS) as SkinName[];
const skinOf = (name: SkinName): Skin => SKINS[name];
type Dial = keyof Skin["dials"];
const DIALS = Object.keys(SKINS.chrome.dials) as Dial[];

/** g in this skin. Its colors stay when the gradient is locked. */
export function withSkin(g: Genome, name: SkinName, gradientLocked = false): Genome {
  const s = skinOf(name);
  return {
    ...g,
    params: { ...g.params, ...s.dials, ...(s.glowColor ? { glowColor: [...s.glowColor] as RGB } : {}) },
    gradient: gradientLocked ? g.gradient : { stops: s.gradient.stops.map((x) => ({ pos: x.pos, color: [...x.color] as RGB })) },
  };
}

/** The skin whose dials are nearest these, and whether they're its own. */
export function nearestSkin(p: ParamValues): { name: SkinName; exact: boolean } {
  let best: { name: SkinName; d: number } = { name: "painted", d: Infinity };
  for (const name of SKIN_NAMES) {
    const d = Math.hypot(...DIALS.map((k) => (p[k] as number) - skinOf(name).dials[k]));
    if (d < best.d) best = { name, d };
  }
  return { name: best.name, exact: best.d <= 0.02 };
}

/** A skin for Randomize: one of them, each unlocked dial nudged, and half the time its own colors
 *  instead of the random ones g brings. */
export function randomSkin(g: Genome, locked: Set<string>): Genome {
  const s = skinOf(SKIN_NAMES[Math.floor(Math.random() * SKIN_NAMES.length)]);
  const params: ParamValues = { ...g.params };
  for (const k of DIALS) {
    if (locked.has(k)) continue;
    const v = s.dials[k];
    params[k] = k === "colorBy" ? v : v === 0 ? 0 : Math.min(1, Math.max(0, v + (Math.random() - 0.5) * 0.2));
  }
  if (s.glowColor && !locked.has("glowColor")) params.glowColor = [...s.glowColor] as RGB;
  const own = !locked.has("gradient") && Math.random() < 0.5;
  return { ...g, params, gradient: own ? { stops: s.gradient.stops.map((x) => ({ ...x })) } : g.gradient };
}
