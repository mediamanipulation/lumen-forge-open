import { hexToRgb, PALETTES } from "../engine/gradient";
import { CYCLE, SWAY } from "../engine/motion";
import { defaultParams } from "../engine/mutate";
import type { EffectDef, Genome, Gradient, ParamValues } from "../engine/types";
import { alien, ALIEN_ID, alienRelief } from "./alien";
import { animateEffect, ANIMATE_ID } from "./animate";
import { fluid } from "./fluid";
import { fractals } from "./fractals";
import { gradientLab } from "./gradientLab";
import { image } from "./image";
import { layers } from "./layers";
import { withSkin } from "./skins";
import { BEND, FLOW, newLayerParams, slot, SOFT_LIGHT } from "../engine/layers";
import { spheroids } from "./spheroids";
import { streaks } from "./streaks";
import { studioEffects } from "./studio";
import { textures } from "./textures";
import { addClip, CROSSFADE, EMPTY, loopFor, STUDIO_ID, writeTimeline, type Timeline } from "../engine/studio";

/** Animation Forge (docs/animation.md), which reads the registry it's in when it draws. */
const animate = animateEffect(() => EFFECTS);
/** Studio Forge (docs/studio.md) and the frame it draws, which read the registry too. */
const { studio, frame } = studioEffects(() => EFFECTS);
/** The forges, in tab and key order. */
export const EFFECT_LIST: EffectDef[] = [gradientLab, spheroids, textures, fractals, streaks, fluid, layers, animate, studio, alien];
/** Every effect a genome can name: the forges, the hidden image effect that pictures and layers
 *  draw imported images with, the frame Studio Forge draws and the height under Alien Forge. Where
 *  "the forges" is meant, use EFFECT_LIST. */
export const EFFECTS: Record<string, EffectDef> = Object.fromEntries([...EFFECT_LIST, image, frame, alienRelief].map((e) => [e.id, e]));

const startPalette: Record<string, number> = { gradient: 2, spheroids: 4, textures: 1, fractals: 0, fluid: 1, layers: 0, animate: 1, studio: 0 };

const even = (...hex: string[]): Gradient => ({ stops: hex.map((h, i) => ({ pos: i / (hex.length - 1), color: hexToRgb(h) })) });
/** Effects whose look depends on a palette that isn't in the shared set. */
const startGradient: Record<string, Gradient> = {
  streaks: even("#02030c", "#0b1238", "#1c2a72", "#53609e", "#aab3f5", "#e4e7ff"),
};

/** Layer Forge opens on an example (docs/layers.md): Gradient Lab, bent by Texture Forge in Soft
 *  light at half strength. */
function layersExample(): ParamValues {
  return {
    ...newLayerParams(1, true),
    [slot(1)]: JSON.stringify(defaultGenome("gradient")),
    [slot(1, "Name")]: "Gradient Lab",
    ...newLayerParams(2, false),
    [slot(2)]: JSON.stringify(defaultGenome("textures")),
    [slot(2, "Name")]: "Texture Forge",
    [slot(2, "Opacity")]: 0.5,
    [slot(2, "Mode")]: SOFT_LIGHT,
    [slot(2, "Job")]: BEND,
    [slot(2, "Style")]: FLOW,
    [slot(2, "Strength")]: 0.5,
  };
}

/** Animation Forge opens on an example (docs/animation.md): Texture Forge, its Rotation going round
 *  once and its Warp swaying twice per loop. */
function animateExample(): ParamValues {
  return {
    look: JSON.stringify(defaultGenome("textures")),
    name: "Texture Forge",
    moves: JSON.stringify({ rot: { shape: CYCLE, amount: 0, speed: 1, offset: 0 }, warp: { shape: SWAY, amount: 0.3, speed: 2, offset: 0 } }),
  };
}

/** Studio Forge opens on an example (docs/studio.md): three moving looks, 6 s each, the second
 *  arriving by a Crossfade and the third by a Wipe. */
function studioExample(): ParamValues {
  const moving = (id: string, patch: ParamValues): Genome => {
    const g = defaultGenome(id);
    return { ...g, params: { ...g.params, ...patch } };
  };
  const clips: [Genome, string, number][] = [
    [moving("gradient", { mFlow: 1 }), "Gradient Lab", CROSSFADE],
    [moving("textures", { mEvolve: 1 }), "Texture Forge", CROSSFADE],
    [moving("spheroids", { mFloat: 1 }), "Spheroid Forge", 4],
  ];
  let tl: Timeline = EMPTY;
  for (const [look, name, kind] of clips) {
    const r = addClip(tl, look, name, 6, { tin: { kind, dur: 1, dir: 0 } });
    if ("tl" in r) tl = r.tl;
  }
  return { timeline: writeTimeline(tl), loop: loopFor(tl), loopMode: 0 };
}

/** Alien Forge opens on a look Pat saved in its prototype (docs/alien.md): the quasicrystal with its
 *  peaks sunken. Its seed starts the waves where they were. */
function alienExample(g: Genome): Genome {
  const look = withSkin(g, "painted");
  return { ...look, params: { ...look.params, surface: 2, strange: 0.385, zoom: 0.0655, peaks: 1, depth: 0.41, gloss: 0.6, mirror: 0.535, lightAz: 197, lightEl: 68 }, seed: 2898.1 };
}

export function defaultGenome(id: string): Genome {
  const e = EFFECTS[id];
  const pal = startGradient[id] ?? PALETTES[startPalette[id] ?? 0].gradient;
  const example = id === "layers" ? layersExample() : id === ANIMATE_ID ? animateExample() : id === STUDIO_ID ? studioExample() : {};
  const g: Genome = {
    effect: id,
    params: { ...defaultParams(e), ...example },
    gradient: { stops: pal.stops.map((s) => ({ pos: s.pos, color: [...s.color] as [number, number, number] })) },
    seed: 12.3,
  };
  return id === ALIEN_ID ? alienExample(g) : g;
}
