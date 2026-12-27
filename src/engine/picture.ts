import { defaultParams } from "./mutate";
import type { EffectDef, Genome } from "./types";

/** Pictures can hold pictures, this many deep. */
export const MAX_LAYERS = 3;
/** The effect that accepts a picture. */
export const PICTURE_TARGET = "textures";
/** A live draw is at most one tile; its pictures are drawn this long by default. */
const TILE = 1024;

type Effects = Record<string, EffectDef>;

// Parsing a source (which may hold a whole stir log) on every draw would be wasteful.
const parsed = new WeakMap<Effects, Map<string, Genome | null>>();

const finite = (v: unknown) => typeof v === "number" && Number.isFinite(v);
/** A gradient stop the renderer can draw: a position and three channels, all numbers. */
const stopOk = (s: { pos?: unknown; color?: unknown } | null) =>
  !!s && finite(s.pos) && Array.isArray(s.color) && s.color.length === 3 && s.color.every(finite);

function parse(json: string, effects: Effects): Genome | null {
  try {
    const g = JSON.parse(json);
    const effect = g && typeof g === "object" ? effects[g.effect] : undefined;
    if (!effect || !g.params || typeof g.params !== "object" || typeof g.seed !== "number") return null;
    if (!Array.isArray(g.gradient?.stops) || !g.gradient.stops.length || !g.gradient.stops.every(stopOk)) return null;
    return { ...g, params: { ...defaultParams(effect), ...g.params } };
  } catch {
    return null;
  }
}

/** The picture a genome holds: its source genome, or null for none or one that can't be read. */
export function sourceOf(g: Genome, effects: Effects): Genome | null {
  const json = g.params.picture;
  return typeof json === "string" ? parseSource(json, effects) : null;
}

/** A picture param's source genome, or null for "" or one that can't be read. */
export function parseSource(json: string, effects: Effects): Genome | null {
  if (!json) return null;
  let memo = parsed.get(effects);
  if (!memo) parsed.set(effects, (memo = new Map()));
  // Least recently used first: playing, every view looks its sources up every frame, and a ring of
  // six-layer stacks holds about 80 of them (docs/animation.md).
  let g = memo.get(json);
  if (g === undefined) {
    g = parse(json, effects);
    if (memo.size >= 256) memo.delete(memo.keys().next().value!);
  } else memo.delete(json);
  memo.set(json, g);
  return g;
}

const keysOf = new WeakMap<EffectDef, string[]>();
/** The params of an effect that hold sources (ParamDef.source). */
export function sourceKeys(effect: EffectDef): string[] {
  let keys = keysOf.get(effect);
  if (!keys) keysOf.set(effect, (keys = effect.params.filter((p) => p.source).map((p) => p.key)));
  return keys;
}

export interface Source {
  key: string;
  json: string;
  genome: Genome;
}

/** The sources g draws from (its picture, its layers), in param order; empty and unreadable
 *  ones are left out. */
export function sourcesOf(g: Genome, effects: Effects): Source[] {
  const effect = effects[g.effect];
  if (!effect) return [];
  if (effect.sources) return effect.sources(g, effects);
  const out: Source[] = [];
  for (const key of sourceKeys(effect)) {
    const json = g.params[key];
    const genome = typeof json === "string" ? parseSource(json, effects) : null;
    if (genome) out.push({ key, json: json as string, genome });
  }
  return out;
}

/** A level of pictures under g: 0 through an effect that draws another look instead (Animation
 *  Forge), which isn't a picture. Studio Forge's clips (EffectDef.sources) are pictures. */
const step = (g: Genome, effects: Effects) => (effects[g.effect]?.resolve && !effects[g.effect]?.sources ? 0 : 1);

/** How deep g's sources nest along its deepest branch, counting at most one past MAX_LAYERS. */
export function layers(g: Genome, effects: Effects, depth = 0): number {
  if (depth > MAX_LAYERS) return 0;
  const k = step(g, effects);
  let n = 0;
  for (const s of sourcesOf(g, effects)) n = Math.max(n, k + layers(s.genome, effects, depth + k));
  return n;
}

/** The genome of an effect that stirs, among g and the sources it draws from; null if none. */
export function stirSource(g: Genome, effects: Effects, depth = 0): Genome | null {
  if (effects[g.effect]?.stirs) return g;
  if (depth >= MAX_LAYERS) return null;
  for (const s of sourcesOf(g, effects)) {
    const hit = stirSource(s.genome, effects, depth + step(g, effects));
    if (hit) return hit;
  }
  return null;
}

// An image's id under the key "image", at any depth of nesting: each level of JSON in a string
// escapes the quotes once more.
const IMAGE_ID = /\\*"image\\*"\s*:\s*\\*"(img-[0-9a-z]+(?:-[0-9a-z]+)*)/g;
/** Every image id a genome's JSON names, once each (docs/layers.md). */
export function imageIds(json: string): string[] {
  return [...new Set(Array.from(json.matchAll(IMAGE_ID), (m) => m[1]))];
}

/** Whether g's picture can be sent on without passing MAX_LAYERS. */
export function canSend(g: Genome, effects: Effects): boolean {
  return layers(g, effects) < MAX_LAYERS;
}

/** target holding source as its picture, used in mode (0 Warp, 1 Relief, 2 Blend). */
export function withPicture(target: Genome, source: Genome, mode: number): Genome {
  return { ...target, params: { ...target.params, picture: JSON.stringify(source), picMode: mode } };
}

/** The largest factor (at most 1) that pictures of these sizes can all be drawn at and fit in budget
 *  bytes, mipmaps counted (docs/layers.md: big Layer Forge exports). */
export function budgetScale(sizes: [number, number][], budget: number): number {
  const bytes = sizes.reduce((n, [w, h]) => n + (w * h * 16) / 3, 0);
  if (bytes <= budget) return 1;
  // A little under, so rounding each side to whole pixels can't tip it over.
  return Math.sqrt(budget / bytes) * 0.995;
}

/** The size to draw a picture at, for a draw of size res. A live draw (one tile or less) gets
 *  liveEdge on the long edge (1024 for the main view, less for ring tiles and thumbnails), with
 *  the short edge rounded to 16 px so views of one Format share a texture; an export gets its
 *  own size, within the GPU's texture limit. */
export function pictureSize(res: [number, number], maxTexture: number, liveEdge = TILE): [number, number] {
  const [w, h] = res;
  const long = Math.max(w, h);
  if (long <= TILE) {
    const short = Math.max(16, Math.round((liveEdge * Math.min(w, h)) / long / 16) * 16);
    return w >= h ? [liveEdge, short] : [short, liveEdge];
  }
  const k = Math.min(1, maxTexture / long);
  return [Math.round(w * k), Math.round(h * k)];
}
