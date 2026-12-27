/**
 * Fluid Lab's materials: a thickness and four non-Newtonian dials (docs/fluid-lab.md,
 * Physics), and the physical terms the simulator (fluid.ts) takes from them.
 */

/** A fluid's five dials. Thickness ∈ [0, 1] sets the base viscosity viscosity(thickness).
 *  Stir response ∈ [−1, 1] thins it under shear (< 0) or thickens it (> 0); memory ∈ [0, 1]
 *  lets shear break a structure λ down that rest rebuilds; yield ∈ [0, 1] is a stress it
 *  resists below; spring ∈ [0, 1] pulls it back towards where it has been. */
export interface Material {
  thickness: number;
  response: number;
  memory: number;
  yield: number;
  spring: number;
}

/** Every dial at 0. */
export const WATER: Material = Object.freeze({ thickness: 0, response: 0, memory: 0, yield: 0, spring: 0 });

const RANGES: [keyof Material, number, number][] = [
  ["thickness", 0, 1],
  ["response", -1, 1],
  ["memory", 0, 1],
  ["yield", 0, 1],
  ["spring", 0, 1],
];

/** The material the simulator runs: each value non-finite → 0, then clamped to its range. */
export function sanitize(m: Material): Material {
  const out = { ...WATER };
  for (const [key, lo, hi] of RANGES) {
    const v = m?.[key];
    out[key] = Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : 0;
  }
  return out;
}

/** Stir response, memory, yield and springiness all exactly 0 (once sanitized): a tick at one
 *  uniform viscosity, as in phase 1. */
export function newtonian(m: Material): boolean {
  const c = sanitize(m);
  return c.response === 0 && c.memory === 0 && c.yield === 0 && c.spring === 0;
}

/** The five sanitized values as a string: materials with the same key step identically. */
export function materialKey(m: Material): string {
  const c = sanitize(m);
  return RANGES.map(([key]) => String(c[key])).join(",");
}

/** T_p, the time the elastic displacement e takes to relax, in seconds. */
export const SPRING_RELAX = 2;
/** G at springiness 1, in 1/s²: the spring force is −G·e. (The spec started at 40, which held
 *  the fluid all but rigid over most of the dial: from G = 8 up a stroke moves it under 5% as far
 *  as Water, at 128 or 512 cells.) */
export const SPRING_G = 8;

/** The terms a sanitized material's dials set for the viscosity, λ and force passes. Yield and
 *  Springiness act through powers of their dials, so near 0 each is a small change from
 *  Newtonian (docs/fluid-lab.md, Physics): at 0.05, a stroke moves the fluid within 4% of the
 *  Newtonian distance. */
export function dialTerms(m: Material) {
  return {
    /** n − 1, where n = 2^(1.5 s) is the power-law exponent. */
    power: 2 ** (1.5 * m.response) - 1,
    /** 1/T_r, where T_r = 0.2 + 10m seconds is λ's rebuild time. */
    invRebuild: 1 / (0.2 + 10 * m.memory),
    /** w in the viscosity factor 1 − w·(1 − λ): 0.85·min(1, 10m), exactly 0 at memory 0. */
    memoryWeight: 0.85 * Math.min(1, 10 * m.memory),
    /** τ_y = 0.5y⁴, the yield stress: 3·10⁻⁶ at 0.05, 0.005 at 0.32 (Oobleck), 0.065 at 0.6
     *  (Toothpaste), 0.5 at 1. */
    yieldStress: 0.5 * m.yield ** 4,
    /** G = SPRING_G·k², the spring constant in 1/s²: 0.02 at 0.05, 1.28 at 0.4 (Slime), 8 at 1. */
    spring: SPRING_G * m.spring ** 2,
  };
}
