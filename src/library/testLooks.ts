import type { EffectDef, Genome } from "../engine/types";
import type { Look } from "./looks";

/** Test helpers for src/library: stand-in effects, genomes and looks. */
export const fake = (id: string, stirs = false): EffectDef => ({
  id,
  name: id,
  blurb: "",
  frag: "",
  stirs,
  params: [{ kind: "text", key: "picture", label: "Picture", default: "", keep: true, source: true }],
});

export const g = (effect: string): Genome => ({
  effect,
  params: { picture: "" },
  gradient: { stops: [{ pos: 0, color: [0, 0, 0] }, { pos: 1, color: [1, 1, 1] }] },
  seed: 7,
});

let n = 0;
export const look = (over: Partial<Look>): Look => ({ id: `l${n++}`, name: "Untitled", genome: g("gradient"), fav: false, created: n, thumb: new Blob(), ...over });
