import { canSend, parseSource, stirSource } from "./picture";
import type { EffectDef, Genome, ParamValue, ParamValues } from "./types";

/** Layer Forge's stack (docs/layers.md): six slots of params, always packed from slot 1. */

export const LAYERS_ID = "layers";
export const MAX_STACK = 6;
export const MODES = ["Normal", "Multiply", "Screen", "Overlay", "Soft light", "Difference", "Add", "Color"];
export const JOBS = ["None", "Bend", "Mask", "Light", "Recolor", "Material"];
/** The Material job (docs/alien.md). */
export const MATERIAL = 5;
/** What the Material job takes as height, and what it can reflect. */
export const CHANNELS = ["Brightness", "Hue", "Saturation", "Red", "Green", "Blue"];
export const REFLECTS = ["Room", "Layer below", "Layer above"];
export const SOFT_LIGHT = 4;
export const BEND = 1;
export const FLOW = 1;

/** Every key of a slot, by suffix; "" is the layer's source. */
export const SLOT_DEFAULTS: Record<string, ParamValue> = {
  "": "",
  Name: "",
  Show: 1,
  Drift: 0,
  Mode: 0,
  Opacity: 1,
  Job: 0,
  Strength: 0.5,
  Style: 0,
  Shows: 0,
  LightFrom: 135,
  Shift: 0.3,
  From: 0,
  Peaks: 0,
  LightHeight: 45,
  Gloss: 0.6,
  Metal: 0,
  Mirror: 0.2,
  Reflects: 0,
  Film: 0,
  Keep: 1,
  X: 0,
  Y: 0,
  Scale: 1,
  Rotate: 0,
  Edges: 0,
};
export const SUFFIXES = Object.keys(SLOT_DEFAULTS);

/** A slot's key: slot(2, "Mode") is "l2Mode". */
export const slot = (k: number, suffix = "") => `l${k}${suffix}`;

export const REFUSALS = {
  full: "Layer Forge holds 6 layers at most",
  layers: "A Layer Forge look can't be a layer",
  stir: "Only one layer can hold a stir",
  deep: "Three layers of pictures is the most",
};

/** How many layers the stack holds. */
export function stackSize(g: Genome): number {
  let n = 0;
  while (n < MAX_STACK && g.params[slot(n + 1)]) n++;
  return n;
}

/** Layer k's look, or null for an empty slot or one that can't be read. */
export function layerSource(g: Genome, k: number, effects: Record<string, EffectDef>): Genome | null {
  const json = g.params[slot(k)];
  return typeof json === "string" ? parseSource(json, effects) : null;
}

/** A new layer's settings, for slot k: the first comes in Normal at 1, later ones Soft light at
 *  0.7 so what's below stays visible. */
export function newLayerParams(k: number, first: boolean): ParamValues {
  const out: ParamValues = {};
  for (const [s, v] of Object.entries(SLOT_DEFAULTS)) out[slot(k, s)] = v;
  out[slot(k, "Mode")] = first ? 0 : SOFT_LIGHT;
  out[slot(k, "Opacity")] = first ? 1 : 0.7;
  return out;
}

/** Why source can't go on top of g's stack, or null if it can. */
export function addRefusal(g: Genome, source: Genome, effects: Record<string, EffectDef>): string | null {
  if (stackSize(g) >= MAX_STACK) return REFUSALS.full;
  if (source.effect === LAYERS_ID) return REFUSALS.layers;
  // A layer is one level of pictures itself.
  if (!canSend(source, effects)) return REFUSALS.deep;
  // The one live simulation shows one stir at a time.
  if (stirSource(source, effects) && stirSource(g, effects)) return REFUSALS.stir;
  return null;
}

/** g with source on top of its stack, named name; null if it can't go there. */
export function addLayer(g: Genome, source: Genome, name: string, effects: Record<string, EffectDef>): Genome | null {
  if (addRefusal(g, source, effects)) return null;
  const k = stackSize(g) + 1;
  return { ...g, params: { ...g.params, ...newLayerParams(k, k === 1), [slot(k)]: JSON.stringify(source), [slot(k, "Name")]: name } };
}

const slotValues = (p: ParamValues, k: number) => SUFFIXES.map((s) => p[slot(k, s)] ?? SLOT_DEFAULTS[s]);
const putSlot = (p: ParamValues, k: number, values: ParamValue[]) => SUFFIXES.forEach((s, i) => (p[slot(k, s)] = values[i]));

/** g without layer k; the layers above move down a slot. */
export function removeLayer(g: Genome, k: number): Genome {
  const n = stackSize(g);
  if (k < 1 || k > n) return g;
  const p = { ...g.params };
  for (let i = k; i < n; i++) putSlot(p, i, slotValues(g.params, i + 1));
  putSlot(p, n, Object.values(SLOT_DEFAULTS));
  return { ...g, params: p };
}

/** g with layer from moved to slot to, carrying all its settings; the others close up. */
export function moveLayer(g: Genome, from: number, to: number): Genome {
  const n = stackSize(g);
  if (from < 1 || from > n || to < 1 || to > n || from === to) return g;
  const order = Array.from({ length: n }, (_, i) => i + 1);
  order.splice(to - 1, 0, ...order.splice(from - 1, 1));
  const p = { ...g.params };
  order.forEach((src, i) => putSlot(p, i + 1, slotValues(g.params, src)));
  return { ...g, params: p };
}

/** A layer dial's lock key ("l2Mode") split into its slot and suffix; null for other keys. */
function lockSlot(key: string): [number, string] | null {
  const m = /^l([1-6])([A-Z]\w*)$/.exec(key);
  return m ? [Number(m[1]), m[2]] : null;
}
const relock = (locks: string[], to: (k: number) => number | null) =>
  locks.flatMap((key) => {
    const at = lockSlot(key);
    if (!at) return [key];
    const k = to(at[0]);
    return k === null ? [] : [slot(k, at[1])];
  });

/** Locks after moveLayer(g, from, to) on a stack of n: each layer's locks go with it. */
export function moveLocks(locks: string[], n: number, from: number, to: number): string[] {
  const order = Array.from({ length: n }, (_, i) => i + 1);
  order.splice(to - 1, 0, ...order.splice(from - 1, 1));
  return relock(locks, (k) => order.indexOf(k) + 1 || null);
}

/** Locks after removeLayer(g, k) on a stack of n: the removed layer's go, those above move down. */
export function removeLocks(locks: string[], n: number, k: number): string[] {
  return relock(locks, (i) => (i === k ? null : i > k && i <= n ? i - 1 : i));
}

/** g with layers a and b trading places. */
export function swapLayers(g: Genome, a: number, b: number): Genome {
  const p = { ...g.params };
  putSlot(p, a, slotValues(g.params, b));
  putSlot(p, b, slotValues(g.params, a));
  return { ...g, params: p };
}
