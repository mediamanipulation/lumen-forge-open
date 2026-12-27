import { applies } from "./mutate";
import { sourcesOf } from "./picture";
import type { EffectDef, Genome, ParamDef, ParamValues } from "./types";

/** Motion (docs/animation.md): how a look's speeds and moving dials turn into values at a moment.
 *  Pure maths, so Vitest covers it. */

export const SHAPES = ["Still", "Sway", "Cycle", "Pulse", "Wander"];
export const STILL = 0, SWAY = 1, CYCLE = 2, PULSE = 3, WANDER = 4;
export const LOOP_DEFAULT = 8;
/** Runs free reduces a motion's cycles into this many before they reach a shader: Evolve's noise
 *  repeats after twice as many cells, and every other motion after one cycle. */
export const FREE_PERIOD = 2048;
const LOOP_MIN = 2, LOOP_MAX = 300;

/** Every look's Loop length and Mode. The ring never changes them, and the shader never sees them. */
export const MOTION_PARAMS: ParamDef[] = [
  { kind: "range", key: "loop", label: "Loop length", min: LOOP_MIN, max: LOOP_MAX, step: 0.5, default: LOOP_DEFAULT, keep: true, cpu: true, group: "motion", curve: "sqrt" },
  { kind: "choice", key: "loopMode", label: "Mode", options: ["Loop", "Runs free"], default: 0, keep: true, cpu: true, group: "motion" },
];

/** One of a forge's own motions: a speed in cycles per loop, 0 for still. */
export function motionDial(key: string, label: string, max = 4, min = -4, when?: (p: ParamValues) => boolean): ParamDef {
  return { kind: "range", key, label, min, max, step: 0.25, default: 0, motion: true, group: "motion", ...(when ? { when } : {}) };
}

/** A moment: the clock's time, and the outermost look's Loop length and Mode (0 Loop, 1 Runs free). */
export interface Clock {
  t: number;
  loop: number;
  mode: number;
}

/** How one of Animation Forge's dials moves. */
export interface Motion {
  shape: number;
  amount: number;
  speed: number;
  offset: number;
}

/** a mod b, in [0, b). */
const mod = (a: number, b: number) => {
  const r = a % b;
  return r < 0 ? r + b : r;
};

/** A look's own Loop length, within its range. */
const loopOf = (p: ParamValues) => {
  const v = p.loop;
  return typeof v === "number" && Number.isFinite(v) ? Math.min(LOOP_MAX, Math.max(LOOP_MIN, v)) : LOOP_DEFAULT;
};

/** The clock for g drawn as the outermost look at time t. */
export function clockFor(g: Genome, t: number): Clock {
  return { t, loop: loopOf(g.params), mode: g.params.loopMode === 1 ? 1 : 0 };
}

/** Cycles made since 0, not reduced: whole cycles per (outer) loop in Loop mode, never 0 for a
 *  motion that moves; the speed as set when running free. own is the look's own Loop length. */
function cyclesAt(speed: number, own: number, clock: Clock): number {
  if (speed === 0) return 0;
  if (clock.mode === 1) return (speed * clock.t) / own;
  const k = (speed * clock.loop) / own;
  const n = Math.sign(k) * Math.max(1, Math.round(Math.abs(k)));
  return (n * mod(clock.t, clock.loop)) / clock.loop;
}

/** Cycles a motion of this speed has made by this moment on a look with params p, signed and not
 *  reduced: Texture Forge's Dive, in doublings. In Loop mode they start again at each loop's end. */
export function cyclesBy(speed: number, p: ParamValues, clock: Clock): number {
  return cyclesAt(speed, loopOf(p), clock);
}

/** A motion's cycles elapsed, reduced into [0, p), and the period p it repeats after: the whole
 *  cycles per loop in Loop mode, FREE_PERIOD when running free. */
export function elapsed(speed: number, own: number, clock: Clock): { m: number; p: number } {
  if (speed === 0) return { m: 0, p: 1 };
  if (clock.mode === 1) return { m: mod((speed * clock.t) / own, FREE_PERIOD), p: FREE_PERIOD };
  const k = (speed * clock.loop) / own;
  const n = Math.sign(k) * Math.max(1, Math.round(Math.abs(k)));
  return { m: mod((n * mod(clock.t, clock.loop)) / clock.loop, Math.abs(n)), p: Math.abs(n) };
}

/** 0..1 from a salt and an index. */
function hash(salt: number, i: number): number {
  const h = Math.sin(salt * 12.9898 + i * 78.233) * 43758.5453;
  return h - Math.floor(h);
}

/** A number for a dial's Wander, from its key and the look's seed. */
export function saltFor(key: string, seed: number): number {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619);
  return ((h >>> 0) % 10007) + seed;
}

// The peak of u·(1−u)^4, at u = 1/5.
const PULSE_PEAK = 0.2 * 0.8 ** 4;

/** A shape's value at x cycles, in −1…1; with period 1 in x, except Wander running free. */
export function shapeAt(shape: number, x: number, salt: number, free: boolean): number {
  const u = x - Math.floor(x);
  switch (shape) {
    case SWAY:
      return Math.sin(2 * Math.PI * x);
    case CYCLE:
      return 2 * u - 1;
    case PULSE:
      return (2 * u * (1 - u) ** 4) / PULSE_PEAK - 1;
    case WANDER: {
      // Three harmonics; running free they never line up again.
      const h = free ? [1, 1.618, 2.414] : [1, 2, 3];
      let s = 0, w = 0;
      for (let i = 0; i < 3; i++) {
        const wi = 0.5 + hash(salt, i);
        s += wi * Math.sin(2 * Math.PI * (h[i] * x + hash(salt, i + 3)));
        w += wi;
      }
      return s / w;
    }
    default:
      return 0;
  }
}

/** A moving dial's value at a moment: it starts from base and moves away from it, held at the
 *  dial's ends (or going round, for a dial that wraps). Cycle always goes all the way round. */
export function dialAt(def: Extract<ParamDef, { kind: "range" }>, base: number, mv: Motion, own: number, clock: Clock, salt: number): number {
  if (mv.shape === STILL) return base;
  const c = cyclesAt(mv.speed, own, clock);
  const range = def.max - def.min;
  let v: number;
  if (mv.shape === CYCLE) {
    if (c === 0) return base;
    v = base + range * c;
  } else {
    const free = clock.mode === 1;
    const w = shapeAt(mv.shape, c + mv.offset, salt, free) - shapeAt(mv.shape, mv.offset, salt, free);
    if (w === 0) return base;
    v = base + ((mv.amount * range) / 2) * w;
  }
  if (def.wraps || mv.shape === CYCLE) return def.min + mod(v - def.min, range);
  return Math.min(def.max, Math.max(def.min, v));
}

/** m_<key> and p_<key> for each of a forge's own motions at this moment, or null when every one
 *  is at its start, which draws with the plain shader. A motion marked cpu (Dive) isn't the
 *  shader's: the effect's uniforms hook carries it out. */
export function motionUniforms(effect: EffectDef, g: Genome, clock: Clock): Record<string, number> | null {
  const own = loopOf(g.params);
  const out: Record<string, number> = {};
  let away = false;
  for (const def of effect.params) {
    if (!def.motion || def.cpu) continue;
    const speed = applies(def, g.params) ? ((g.params[def.key] ?? def.default) as number) : 0;
    const { m, p } = elapsed(speed, own, clock);
    out[`m_${def.key}`] = m;
    out[`p_${def.key}`] = p;
    if (m !== 0) away = true;
  }
  return away ? out : null;
}

const memo = new WeakMap<Genome, boolean>();

/** Whether anything in g's tree moves: one of its forge's motions, motion its effect holds
 *  (Animation Forge), or a look it draws from. */
export function moves(g: Genome, effects: Record<string, EffectDef>, depth = 0): boolean {
  const hit = memo.get(g);
  if (hit !== undefined) return hit;
  const effect = effects[g.effect];
  const out =
    !!effect &&
    (effect.params.some((d) => d.motion && applies(d, g.params) && (g.params[d.key] ?? d.default) !== 0) ||
      !!effect.moving?.(g) ||
      (depth < 8 && sourcesOf(g, effects).some((s) => moves(s.genome, effects, depth + 1))));
  memo.set(g, out);
  return out;
}

/** Whether Animation Forge can set this dial in motion. */
export function canMove(def: ParamDef): boolean {
  return def.kind === "range" && !def.still && !def.motion && !def.cpu;
}
