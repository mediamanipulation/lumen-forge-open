import { canMove, clockFor, CYCLE, dialAt, MOTION_PARAMS, PULSE, saltFor, STILL, SWAY, WANDER, type Motion } from "../engine/motion";
import { applies, mutateSpeed } from "../engine/mutate";
import { parseSource } from "../engine/picture";
import type { EffectDef, Genome, ParamDef, ParamValues } from "../engine/types";

/** Animation Forge (docs/animation.md): a look, and how each of its dials moves. It has no shader
 *  of its own: the renderer draws the look as it is at each moment (resolve). */

export const ANIMATE_ID = "animate";

type Effects = Record<string, EffectDef>;
type Range = Extract<ParamDef, { kind: "range" }>;

const finite = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const pick = <T,>(xs: T[]): T => xs[Math.floor(Math.random() * xs.length)];

const parsedMoves = new Map<string, Record<string, Motion>>();

/** Each moving dial's motion, by key. Corrupt JSON, or an entry that isn't a motion, reads as none. */
export function readMoves(g: Genome): Record<string, Motion> {
  const json = g.params.moves;
  if (typeof json !== "string" || !json) return {};
  let out = parsedMoves.get(json);
  if (out) return out;
  out = {};
  try {
    const o = JSON.parse(json);
    if (o && typeof o === "object" && !Array.isArray(o)) {
      for (const [key, m] of Object.entries(o as Record<string, Partial<Motion>>)) {
        if (!m || !finite(m.shape) || !finite(m.amount) || !finite(m.speed) || !finite(m.offset)) continue;
        out[key] = { shape: clamp(Math.round(m.shape), STILL, WANDER), amount: clamp(m.amount, 0, 1), speed: clamp(m.speed, -4, 4), offset: m.offset - Math.floor(m.offset) };
      }
    }
  } catch {
    /* corrupt: none */
  }
  if (parsedMoves.size >= 64) parsedMoves.clear();
  parsedMoves.set(json, out);
  return out;
}

const writeMoves = (g: Genome, moves: Record<string, Motion>): Genome => ({ ...g, params: { ...g.params, moves: JSON.stringify(moves) } });

/** g with one dial's motion set; null or Still takes the dial's motion away. */
export function withMove(g: Genome, key: string, mv: Motion | null): Genome {
  const moves = { ...readMoves(g) };
  if (!mv || mv.shape === STILL) delete moves[key];
  else moves[key] = mv;
  return writeMoves(g, moves);
}

/** The look Animation Forge holds, or null for none or one that can't be read. */
export function animateLook(g: Genome, effects: Effects): Genome | null {
  const json = g.params.look;
  return typeof json === "string" ? parseSource(json, effects) : null;
}

/** The dials of a look that can move, as its forge shows them. */
export function movableDials(look: Genome, effects: Effects): Range[] {
  const e = effects[look.effect];
  return e ? (e.params.filter((d) => canMove(d) && applies(d, look.params)) as Range[]) : [];
}

/** animate holding look, named name: it takes the look's Loop length and Mode, and drops the
 *  moves of dials the look doesn't have. */
export function animated(look: Genome, name: string, animate: Genome, effects: Effects): Genome {
  const keys = new Set(movableDials(look, effects).map((d) => d.key));
  const moves = Object.fromEntries(Object.entries(readMoves(animate)).filter(([k]) => keys.has(k)));
  return {
    ...animate,
    params: {
      ...animate.params,
      look: JSON.stringify(look),
      name,
      loop: look.params.loop ?? MOTION_PARAMS[0].default,
      loopMode: look.params.loopMode ?? 0,
      moves: JSON.stringify(moves),
    },
  };
}

/** The shapes a dial can take: Cycle only for one that goes round. */
export const shapesFor = (def: ParamDef) => (def.wraps ? [SWAY, CYCLE, PULSE, WANDER] : [SWAY, PULSE, WANDER]);

/** look's own motion dials (a forge's speeds), varied as the ring does, unless locked. */
function varySpeeds(look: Genome, s: number, locked: Set<string>, effects: Effects): Genome {
  const e = effects[look.effect];
  if (!e) return look;
  const params = { ...look.params };
  for (const def of e.params) {
    if (!def.motion || def.kind !== "range" || locked.has(`move:${def.key}`) || !applies(def, look.params)) continue;
    if (Math.random() > 0.45 + s * 0.5) continue;
    params[def.key] = mutateSpeed(def, (params[def.key] ?? def.default) as number, s);
  }
  return { ...look, params };
}

/** Animation Forge's effect. effects() is the registry, read when needed (it holds this effect). */
export function animateEffect(effects: () => Effects): EffectDef {
  /** The look's own nav, applied to the look inside. It sees the look on this forge's loop and
   *  mode, as resolve() draws it, so Dive's depth matches what's on screen. */
  const through = (p: Genome["params"], patch: (e: EffectDef, look: Genome) => Partial<Genome["params"]>) => {
    const look = typeof p.look === "string" ? parseSource(p.look, effects()) : null;
    const e = look && effects()[look.effect];
    if (!look || !e?.nav) return {};
    const changed = patch(e, { ...look, params: { ...look.params, loop: p.loop, loopMode: p.loopMode } });
    return Object.keys(changed).length ? { look: JSON.stringify({ ...look, params: { ...look.params, ...changed } }) } : {};
  };
  return {
    id: ANIMATE_ID,
    name: "Animation Forge",
    blurb: "Set any look's dials in motion",
    params: [
      { kind: "text", key: "look", label: "Look", default: "", keep: true, source: true },
      { kind: "text", key: "name", label: "Name", default: "", keep: true },
      ...MOTION_PARAMS,
      // keep, so the generic pass never takes it for a color.
      { kind: "text", key: "moves", label: "Moves", default: "{}", keep: true },
    ],
    // Never built: the renderer draws resolve()'s look instead.
    frag: "",
    resolve: (g, clock, fx) => {
      const look = animateLook(g, fx);
      if (!look) return null;
      const own = clockFor(g, 0).loop;
      const params: ParamValues = { ...look.params, loop: own, loopMode: clockFor(g, 0).mode };
      const dials = new Map(movableDials(look, fx).map((d) => [d.key, d]));
      for (const [key, mv] of Object.entries(readMoves(g))) {
        const def = dials.get(key);
        if (!def) continue;
        params[key] = dialAt(def, (look.params[key] ?? def.default) as number, mv, own, clock, saltFor(key, look.seed));
      }
      return { ...look, params };
    },
    moving: (g) => Object.values(readMoves(g)).some((m) => m.shape !== STILL),
    nav: {
      hint: "Drag to move the look · scroll to zoom",
      pan: (p, dx, dy, ctx) => through(p, (e, look) => e.nav?.pan?.(look.params, dx, dy, ctx) ?? {}),
      zoom: (p, f, at, ctx) => through(p, (e, look) => e.nav?.zoom?.(look.params, f, at, ctx) ?? {}),
    },
    mutateMore: (g, s, locked, fx) => {
      const look = animateLook(g, fx);
      if (!look) return g;
      const dials = movableDials(look, fx);
      const byKey = new Map(dials.map((d) => [d.key, d]));
      const moves: Record<string, Motion> = {};
      for (const [key, mv] of Object.entries(readMoves(g))) {
        const def = byKey.get(key);
        if (!def) continue;
        if (locked.has(`move:${key}`)) {
          moves[key] = mv;
          continue;
        }
        const speed = clamp(mv.speed + Math.round((Math.random() * 2 - 1) * s * 2) / 2, -4, 4);
        moves[key] = {
          shape: Math.random() < 0.2 * s ? pick(shapesFor(def)) : mv.shape,
          amount: clamp(mv.amount + (Math.random() * 2 - 1) * 0.2 * s, 0.02, 1),
          speed: speed === 0 ? Math.sign(mv.speed) * 0.5 || 0.5 : speed,
          offset: (((mv.offset + (Math.random() * 2 - 1) * 0.15 * s) % 1) + 1) % 1,
        };
      }
      const still = dials.filter((d) => !moves[d.key] && !locked.has(`move:${d.key}`));
      if (still.length && Math.random() < 0.3 * s) {
        moves[pick(still).key] = { shape: pick([SWAY, WANDER]), amount: 0.15 + Math.random() * 0.25, speed: 1 + Math.floor(Math.random() * 2), offset: Math.random() };
      }
      const unlocked = Object.keys(moves).filter((k) => !locked.has(`move:${k}`));
      if (Object.keys(moves).length > 1 && unlocked.length && Math.random() < 0.15 * s) delete moves[pick(unlocked)];
      return writeMoves({ ...g, params: { ...g.params, look: JSON.stringify(varySpeeds(look, s, locked, fx)) } }, moves);
    },
    randomizeMore: (g, locked, fx) => {
      const look = animateLook(g, fx);
      if (!look) return g;
      const moves = Object.fromEntries(Object.entries(readMoves(g)).filter(([k]) => locked.has(`move:${k}`)));
      const free = movableDials(look, fx).filter((d) => !locked.has(`move:${d.key}`));
      const n = Math.min(free.length, 2 + Math.floor(Math.random() * 3));
      for (let i = 0; i < n; i++) {
        const def = free.splice(Math.floor(Math.random() * free.length), 1)[0];
        moves[def.key] = { shape: pick(shapesFor(def)), amount: 0.1 + Math.random() * 0.4, speed: 1 + Math.floor(Math.random() * 3), offset: Math.random() };
      }
      return writeMoves(g, moves);
    },
  };
}
