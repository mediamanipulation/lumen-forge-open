/**
 * Fluid Lab's six materials: the five dials each one sets, tuned against the measured behaviours
 * in scripts/fluid-tests.mjs (docs/fluid-lab.md, Materials).
 */
import { sanitize, type Material } from "../engine/material";

export const MATERIALS: Record<"water" | "honey" | "ketchup" | "oobleck" | "toothpaste" | "slime", Material> = {
  water: { thickness: 0, response: 0, memory: 0, yield: 0, spring: 0 },
  honey: { thickness: 0.85, response: 0, memory: 0, yield: 0, spring: 0 },
  ketchup: { thickness: 0.55, response: -0.7, memory: 0.7, yield: 0.35, spring: 0 },
  oobleck: { thickness: 0.6, response: 1, memory: 0, yield: 0.32, spring: 0 },
  toothpaste: { thickness: 0.3, response: -1, memory: 0, yield: 0.6, spring: 0 },
  slime: { thickness: 0.3, response: -0.2, memory: 0.3, yield: 0, spring: 0.4 },
};

/** How far Randomize strays from its material, as a fraction of each dial's range. */
export const RANDOM_JITTER = 0.05;
const RANGE: Record<keyof Material, number> = { thickness: 1, response: 2, memory: 1, yield: 1, spring: 1 };

/** A random material for Randomize: a uniformly chosen entry of MATERIALS with each dial nudged
 *  by up to RANDOM_JITTER of its range (clamped), so it stays stirrable. A locked dial keeps its
 *  value in `current`. Drawing each dial from its whole range instead leaves Yield and
 *  Springiness near 0.5, a fluid that barely moves. */
export function randomMaterial(current: Material, locked: Set<string>): Material {
  const names = Object.keys(MATERIALS) as (keyof typeof MATERIALS)[];
  const base = MATERIALS[names[Math.floor(Math.random() * names.length)]];
  const out = { ...base };
  for (const key of Object.keys(base) as (keyof Material)[]) {
    out[key] = locked.has(key) ? current[key] : base[key] + (Math.random() * 2 - 1) * RANDOM_JITTER * RANGE[key];
  }
  return sanitize(out);
}

/** The material whose five dials are nearest m's, by Euclidean distance with Stir response
 *  halved so every axis spans 1. `exact`: within 0.02, i.e. the dials are that material's. */
export function nearestMaterial(m: Material): { name: keyof typeof MATERIALS; exact: boolean } {
  const c = sanitize(m);
  let best = { name: "water" as keyof typeof MATERIALS, d: Infinity };
  for (const [name, t] of Object.entries(MATERIALS) as [keyof typeof MATERIALS, Material][]) {
    const d = Math.hypot(c.thickness - t.thickness, (c.response - t.response) / 2, c.memory - t.memory, c.yield - t.yield, c.spring - t.spring);
    if (d < best.d) best = { name, d };
  }
  return { name: best.name, exact: best.d <= 0.02 };
}
