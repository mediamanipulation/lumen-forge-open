import { hsvToRgb, randomGradient, rgbToHsv, sortedStops } from "./gradient";
import type { EffectDef, Genome, Gradient, ParamDef, ParamValues, RGB } from "./types";

function gauss() {
  // Box–Muller
  let u = 0, v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

function quantize(def: Extract<ParamDef, { kind: "range" }>, v: number) {
  v = clamp(v, def.min, def.max);
  if (def.step) v = Math.round((v - def.min) / def.step) * def.step + def.min;
  return +v.toFixed(5);
}

export function newSeed() {
  return Math.floor(Math.random() * 100000) / 10;
}

export function defaultParams(effect: EffectDef): ParamValues {
  const out: ParamValues = {};
  for (const p of effect.params) out[p.key] = p.kind === "color" ? ([...p.default] as RGB) : p.default;
  return out;
}

function mutateParam(def: ParamDef, v: ParamValues[string], s: number): ParamValues[string] {
  if (def.kind === "range") {
    const span = def.max - def.min;
    // Small chance of a big leap, so even gentle rings occasionally surprise you.
    const leap = Math.random() < s * 0.12 ? 3 : 1;
    return quantize(def, (v as number) + gauss() * s * span * 0.28 * leap);
  }
  if (def.kind === "choice") {
    if (Math.random() < s * 0.3) return Math.floor(Math.random() * def.options.length);
    return v;
  }
  const [h, sat, val] = rgbToHsv(v as RGB);
  return hsvToRgb(h + gauss() * s * 0.15, sat + gauss() * s * 0.25, val + gauss() * s * 0.25);
}

export function mutateGradient(g: Gradient, s: number): Gradient {
  if (Math.random() < s * s * 0.45) return randomGradient();
  const hueShift = gauss() * s * 0.12;
  let stops = sortedStops(g).map((st, i, arr) => {
    const [h, sat, val] = rgbToHsv(st.color);
    const edge = i === 0 || i === arr.length - 1;
    return {
      pos: edge ? st.pos : clamp(st.pos + gauss() * s * 0.08, 0.01, 0.99),
      color: hsvToRgb(h + hueShift + gauss() * s * 0.05, sat + gauss() * s * 0.18, val + gauss() * s * 0.18),
    };
  });
  if (Math.random() < s * 0.25 && stops.length < 10) {
    const a = stops[Math.floor(Math.random() * (stops.length - 1))];
    stops.push({ pos: clamp(a.pos + Math.random() * 0.15, 0, 1), color: hsvToRgb(Math.random(), Math.random(), Math.random()) });
  } else if (Math.random() < s * 0.15 && stops.length > 3) {
    stops.splice(1 + Math.floor(Math.random() * (stops.length - 2)), 1);
  }
  return { stops };
}

export interface MutateOptions {
  strength: number; // 0..1
  locked: Set<string>; // param keys, plus "gradient" and "seed"
  /** Every effect a genome can name, for effects that hold other looks (EffectDef.mutateMore). */
  effects?: Record<string, EffectDef>;
  /** Playing (docs/animation.md): only then do a forge's own motions vary, as a still tile
   *  can't show them. */
  moving?: boolean;
}

/** A forge motion's speed as the ring varies it at strength s: a still one starts moving with
 *  probability 0.3·s, at 0.5 to 2 (either way where the dial allows); a moving one drifts, and
 *  stops if it drifts under 0.5. */
export function mutateSpeed(def: Extract<ParamDef, { kind: "range" }>, v: number, s: number): number {
  const step = def.step ?? 0.25;
  const snap = (x: number) => Math.min(def.max, Math.max(def.min, Math.round(x / step) * step));
  if (v === 0) {
    if (Math.random() >= 0.3 * s) return 0;
    const sign = def.min < 0 && Math.random() < 0.5 ? -1 : 1;
    return snap(sign * (0.5 + Math.random() * 1.5));
  }
  const next = snap(v + (Math.random() * 2 - 1) * s * 1.5);
  return Math.abs(next) < 0.5 ? 0 : next;
}

/** A forge motion's speed for Randomize while playing: still half the time, otherwise 0.5 to 2
 *  (either way where the dial allows). */
function randomSpeed(def: Extract<ParamDef, { kind: "range" }>): number {
  return Math.random() < 0.5 ? 0 : mutateSpeed(def, 0, 1 / 0.3);
}

/** Whether a param applies to these params' look (see ParamDef.when). */
export function applies(def: ParamDef, params: ParamValues): boolean {
  return !def.when || def.when(params);
}

export function mutate(effect: EffectDef, g: Genome, opts: MutateOptions): Genome {
  const s = opts.strength;
  const params: ParamValues = { ...g.params };
  for (const def of effect.params) {
    if (def.nav || def.keep || opts.locked.has(def.key) || !applies(def, g.params)) continue;
    if (def.motion && !opts.moving) continue;
    // Not every gene changes each time: touch roughly half at low strength, most at high.
    if (Math.random() > 0.45 + s * 0.5) continue;
    params[def.key] = def.motion && def.kind === "range" ? mutateSpeed(def, (params[def.key] ?? def.default) as number, s) : mutateParam(def, params[def.key] ?? def.default, s);
  }
  const out: Genome = {
    effect: g.effect,
    params,
    gradient: opts.locked.has("gradient") ? g.gradient : mutateGradient(g.gradient, s),
    seed: !opts.locked.has("seed") && Math.random() < s * 0.6 ? newSeed() : g.seed,
  };
  return effect.mutateMore && opts.effects ? effect.mutateMore(out, s, opts.locked, opts.effects, !!opts.moving) : out;
}

export function randomize(effect: EffectDef, g: Genome, locked: Set<string>, effects?: Record<string, EffectDef>, moving = false): Genome {
  const params: ParamValues = { ...g.params };
  for (const def of effect.params) {
    if (def.keep || locked.has(def.key) || !applies(def, g.params)) continue;
    if (def.motion) {
      if (moving && def.kind === "range") params[def.key] = randomSpeed(def);
    } else if (def.nav) {
      params[def.key] = def.kind === "color" ? ([...def.default] as RGB) : def.default;
    } else if (def.kind === "range") {
      // Bias toward the middle of the range — the extremes are rarely the good part.
      const t = clamp(0.5 + gauss() * 0.28, 0, 1);
      params[def.key] = quantize(def, def.min + t * (def.max - def.min));
    } else if (def.kind === "choice") {
      params[def.key] = Math.floor(Math.random() * def.options.length);
    } else {
      params[def.key] = hsvToRgb(Math.random(), Math.random(), Math.random());
    }
  }
  const out: Genome = {
    effect: g.effect,
    params,
    gradient: locked.has("gradient") ? g.gradient : randomGradient(),
    seed: locked.has("seed") ? g.seed : newSeed(),
  };
  return effect.randomizeMore && effects ? effect.randomizeMore(out, locked, effects) : out;
}

/** The surround: n variants, gentlest first, growing wilder clockwise. */
export function mutationRing(effect: EffectDef, g: Genome, n: number, opts: MutateOptions): Genome[] {
  return Array.from({ length: n }, (_, i) => {
    const k = n === 1 ? 1 : i / (n - 1);
    return mutate(effect, g, { ...opts, strength: clamp(opts.strength * (0.35 + 1.3 * k), 0.02, 1) });
  });
}
