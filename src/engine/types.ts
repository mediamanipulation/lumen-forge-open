import type { FluidHost } from "./fluidHost";
import type { Clock } from "./motion";

export type RGB = [number, number, number]; // 0..1 sRGB

interface ParamCommon {
  /** Navigation params (pan/zoom) are skipped by mutation; Randomize resets them. */
  nav?: boolean;
  /** Part of the input, not the look (a picture and how it's used): mutation and Randomize
   *  leave it alone, and it has no lock. */
  keep?: boolean;
  /** The param applies only when this holds; otherwise it's hidden in the panel and
   *  neither mutated nor randomized. */
  when?: (p: ParamValues) => boolean;
  /** Shown in a section of its own (such as "picture") instead of the main param list. */
  group?: string;
  /** A text param holding another look (a genome as JSON) that this one draws from: a picture
   *  or a layer. Sources form a tree (docs/layers.md). */
  source?: boolean;
  /** One of a forge's own motions (docs/animation.md): its value is a speed in cycles per loop.
   *  Not uploaded as u_<key>; the MOTION shader gets m_<key> (cycles elapsed) and p_<key>. */
  motion?: boolean;
  /** Read on the CPU only, never declared or uploaded to the shader (Loop length, Mode). */
  cpu?: boolean;
  /** The dial goes round (angles, color phase): motion wraps past its ends instead of stopping. */
  wraps?: boolean;
  /** The dial can't move: the shader uses it as a whole number. */
  still?: boolean;
  /** Declared in the shader only for the variant with this #define (docs/alien.md: the Material job's
   *  dials), so the other variants keep their source. */
  only?: string;
  /** The slider is finer at the low end. */
  curve?: "sqrt";
}

export type ParamDef = ParamCommon &
  (
    | { kind: "range"; key: string; label: string; min: number; max: number; step?: number; default: number }
    | { kind: "choice"; key: string; label: string; options: string[]; default: number }
    | { kind: "color"; key: string; label: string; default: RGB }
    /** Hidden state that doesn't fit in a float, such as an exact deep-zoom position.
     *  Not shown in the panel and not uploaded as a uniform. */
    | { kind: "text"; key: string; label: string; default: string }
  );

export type ParamValue = number | RGB | string;
export type ParamValues = Record<string, ParamValue>;

export interface GradientStop {
  pos: number; // 0..1
  color: RGB;
}
export interface Gradient {
  stops: GradientStop[];
}

export interface Genome {
  effect: string;
  params: ParamValues;
  gradient: Gradient;
  seed: number;
}

/** What the main image's gestures act on besides the look itself: Layer Forge's selected layer,
 *  and the moment the main image shows (for Texture Forge's Dive). */
export interface NavContext {
  layer?: number;
  clock?: Clock;
}

/** Direct manipulation on the main preview. dx/dy are in aspect-corrected units
 *  (the preview's height spans 1.0). */
export interface Nav {
  pan?: (p: ParamValues, dx: number, dy: number, ctx?: NavContext) => Partial<ParamValues>;
  zoom?: (p: ParamValues, factor: number, at: [number, number], ctx?: NavContext) => Partial<ParamValues>;
  hint: string;
}

export interface EffectDef {
  id: string;
  name: string;
  blurb: string;
  params: ParamDef[];
  /** GLSL body: helper functions + main(). Uniforms u_<key> are declared automatically. */
  frag: string;
  nav?: Nav;
  /** Extra uniforms worked out on the CPU for each draw, for values that need more than
   *  32-bit precision to derive. Numbers upload as float, Float32Arrays as vec4 arrays.
   *  Declare them in `frag`. clock is the moment drawn, or null for a view that doesn't follow
   *  the clock (frame 0). */
  uniforms?: (g: Genome, gpu: GpuInfo, clock: Clock | null) => Record<string, number | Float32Array>;
  /** Extra textures for each draw, bound to units 1, 2, … in order with their sampler
   *  uniforms set. Declare the samplers in `frag`. res is the draw's full image size. */
  textures?: (g: Genome, gpu: GpuInfo, res: [number, number]) => Record<string, WebGLTexture>;
  /** The shader variant for a draw, chosen once its textures are known: "" is the plain
   *  shader; anything else (one or several) is #defined at the top of the fragment source. */
  variant?: (g: Genome, textures: Record<string, WebGLTexture>) => string | string[];
  /** Dragging the main view stirs the fluid instead of panning. */
  stirs?: boolean;
  /** More mutation after the generic pass, for what params alone can't express (Layer Forge's
   *  swaps and the looks of its layers). effects resolves the looks it holds. */
  mutateMore?: (g: Genome, strength: number, locked: Set<string>, effects: Record<string, EffectDef>, moving: boolean) => Genome;
  /** The same for Randomize. */
  randomizeMore?: (g: Genome, locked: Set<string>, effects: Record<string, EffectDef>) => Genome;
  /** Motion the look holds beyond its params (Animation Forge's moving dials). */
  moving?: (g: Genome) => boolean;
  /** Draws another look instead, at this moment (Animation Forge: its look with the moving dials
   *  set); null when there's none to draw. Not a level of pictures. */
  resolve?: (g: Genome, clock: Clock, effects: Record<string, EffectDef>) => Genome | null;
  /** The looks this one draws from when they aren't each a param of their own (Studio Forge's
   *  clips, docs/studio.md): what sourcesOf returns. With resolve, they count as a level of pictures. */
  sources?: (g: Genome, effects: Record<string, EffectDef>) => { key: string; json: string; genome: Genome }[];
  /** Whether the source in param key is drawn in 16-bit float: its brightness is lit as a height,
   *  and 8 bits show as steps (docs/alien.md). What the textures hook asks picture() for. */
  fine?: (g: Genome, key: string) => boolean;
  /** The moment the source in param key is drawn at, when it isn't the moment of the look that holds
   *  it (a clip of a timeline plays on its own clock); null for the holder's. */
  sourceClock?: (g: Genome, key: string, effects: Record<string, EffectDef>) => Clock | null;
}

/** What the renderer can tell an effect about how this GPU evaluates shared GLSL. */
export interface GpuInfo {
  /** seedOff() for this seed, exactly as this GPU computes it. */
  seedOffset: (seed: number) => [number, number];
  /** The live Fluid Lab simulation, or null without float render targets. */
  fluid: FluidHost | null;
  /** A picture (a source genome as JSON) drawn into a texture for a draw of size res, or null
   *  if it can't be read or made. clock is the moment to draw it at, when not the draw's own
   *  (EffectDef.sourceClock); fine draws it in 16-bit float where the GPU can (EffectDef.fine). */
  picture: (json: string, res: [number, number], clock?: Clock | null, fine?: boolean) => WebGLTexture | null;
  /** An imported image (docs/layers.md), size [w, h], cropped to fill a draw of size res; null
   *  until it's loaded, or if it can't be. Rows run top to bottom. */
  image: (id: string, res: [number, number], size: [number, number]) => WebGLTexture | null;
  /** 0 while an image loads, 1 once it has, 2 if it can't be found or read. */
  imageState: (id: string) => number;
  /** A 1×1 transparent texture, for a texture that can't be made yet. */
  blank: WebGLTexture;
}
