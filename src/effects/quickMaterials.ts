/** Layer Forge's quick materials (docs/alien.md): starting points for the Material job, each some of
 *  its dials. */
import { MATERIAL, slot } from "../engine/layers";
import type { Genome, ParamValues } from "../engine/types";

type Dials = Record<"Strength" | "From" | "LightHeight" | "Gloss" | "Metal" | "Mirror" | "Film" | "Keep", number>;

export const QUICK_MATERIALS = {
  oil: { label: "Oil paint", dials: { Strength: 0.5, From: 0, LightHeight: 40, Gloss: 0.62, Metal: 0, Mirror: 0.14, Film: 0, Keep: 1 } },
  emboss: { label: "Emboss", dials: { Strength: 0.6, From: 0, LightHeight: 35, Gloss: 0.15, Metal: 0, Mirror: 0, Film: 0, Keep: 1 } },
  chrome: { label: "Chrome", dials: { Strength: 0.45, From: 0, LightHeight: 45, Gloss: 0.82, Metal: 1, Mirror: 0.9, Film: 0, Keep: 0 } },
  foil: { label: "Foil", dials: { Strength: 0.7, From: 0, LightHeight: 45, Gloss: 0.8, Metal: 1, Mirror: 0.85, Film: 0.1, Keep: 1 } },
  wet: { label: "Wet stone", dials: { Strength: 0.65, From: 0, LightHeight: 45, Gloss: 0.8, Metal: 0, Mirror: 0.4, Film: 0, Keep: 0.75 } },
  slick: { label: "Oil slick", dials: { Strength: 0.45, From: 0, LightHeight: 45, Gloss: 0.85, Metal: 0.3, Mirror: 0.5, Film: 1, Keep: 0.6 } },
} satisfies Record<string, { label: string; dials: Dials }>;

export type QuickMaterial = keyof typeof QUICK_MATERIALS;
export const QUICK_NAMES = Object.keys(QUICK_MATERIALS) as QuickMaterial[];

/** g with layer k doing the Material job as this one. */
export function withQuickMaterial(g: Genome, k: number, name: QuickMaterial): Genome {
  const dials = Object.fromEntries(Object.entries(QUICK_MATERIALS[name].dials).map(([s, v]) => [slot(k, s), v]));
  return { ...g, params: { ...g.params, [slot(k, "Job")]: MATERIAL, ...dials } };
}

/** The quick material layer k's dials are, or null when they've been moved off all of them. */
export function quickMaterialOf(p: ParamValues, k: number): QuickMaterial | null {
  return QUICK_NAMES.find((n) => Object.entries(QUICK_MATERIALS[n].dials).every(([s, v]) => Math.abs((p[slot(k, s)] as number) - v) < 1e-3)) ?? null;
}
