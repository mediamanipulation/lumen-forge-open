import { MOTION_PARAMS } from "../engine/motion";
import { parseSource } from "../engine/picture";
import { clipClock, FRAME_ID, frameAt, frameParams, MAX_SLOTS, SLOT_NUMBERS, slotCount, slotKey, STUDIO_ID, timeAt, timelineOf } from "../engine/studio";
import type { EffectDef, ParamDef } from "../engine/types";

/** Studio Forge (docs/studio.md): looks cut together on a timeline. It has no shader of its own:
 *  at each moment the renderer draws a frame (the hidden studioFrame effect) holding the clips on
 *  screen then, each a picture drawn on its own clock, blended bottom track first. */

type Effects = Record<string, EffectDef>;

const SLOTS = Array.from({ length: MAX_SLOTS }, (_, i) => i + 1);
const u = (k: number, s: string) => `u_${slotKey(k, s)}`;

/** Slot k, over what's below: the clip where its transition has put it, blended in as far as it has
 *  arrived, then the veil of a Dip over everything so far. */
const blendSlot = (k: number) => `
#if CLIPS >= ${k}
  {
    vec4 c = clipAt(uC${k}, a, ${u(k, "X")}, ${u(k, "Y")}, ${u(k, "S")}, ${u(k, "B")});
    float show = ${u(k, "A")} * c.a * reveal(${u(k, "W")}, ${u(k, "P")}, ${u(k, "D")});
    C = mix(C, clamp(blendOp(${u(k, "M")}, C, c.rgb), 0.0, 1.0), show);
    C = mix(C, vec3(${u(k, "VW")}), ${u(k, "V")});
  }
#endif`;

const FRAG = `
${SLOTS.map((k) => `#if CLIPS >= ${k}\nuniform sampler2D uC${k};\n#endif`).join("\n")}

const float EDGE = 0.06; // half the soft edge of a Wipe or an Iris, in frames

float luma(vec3 c) { return dot(c, vec3(0.3, 0.59, 0.11)); }

// The W3C compositing spec's blend modes, as Layer Forge's; b is below, s is the clip.
vec3 clipColor(vec3 c) {
  float l = luma(c), n = min(min(c.r, c.g), c.b), x = max(max(c.r, c.g), c.b);
  if (n < 0.0) c = l + (c - l) * l / max(l - n, 1e-5);
  if (x > 1.0) c = l + (c - l) * (1.0 - l) / max(x - l, 1e-5);
  return c;
}
vec3 setLum(vec3 c, float l) { return clipColor(c + (l - luma(c))); }
vec3 softLight(vec3 b, vec3 s) {
  vec3 d = mix(sqrt(b), ((16.0 * b - 12.0) * b + 4.0) * b, step(b, vec3(0.25)));
  return mix(b + (2.0 * s - 1.0) * (d - b), b - (1.0 - 2.0 * s) * b * (1.0 - b), step(s, vec3(0.5)));
}
vec3 blendOp(float m, vec3 b, vec3 s) {
  if (m < 0.5) return s;
  if (m < 1.5) return b * s;
  if (m < 2.5) return b + s - b * s;
  if (m < 3.5) return mix(1.0 - 2.0 * (1.0 - b) * (1.0 - s), 2.0 * b * s, step(b, vec3(0.5)));
  if (m < 4.5) return softLight(b, s);
  if (m < 5.5) return abs(b - s);
  if (m < 6.5) return min(b + s, 1.0);
  return setLum(s, luma(b));
}

// A clip's color at aspect position a: moved by (x, y) frames and scaled about its center, clear
// outside its own frame, and blurred by that many mip levels.
vec4 clipAt(sampler2D t, vec2 a, float x, float y, float s, float blur) {
  vec2 asp = vec2(uRes.x / uRes.y, 1.0);
  vec2 uv = (a - vec2(x, y) * asp) / (s * asp) + 0.5;
  vec4 c = texture(t, clamp(uv, 0.0, 1.0), blur);
  vec2 inside = step(vec2(0.0), uv) * step(uv, vec2(1.0));
  c.a *= inside.x * inside.y;
  return c;
}

// How much of a clip shows here, p of the way through a Wipe (kind 1, moving dir: 0 right, 1 left,
// 2 up, 3 down) or an Iris (kind 2, opening from the middle).
float reveal(float kind, float p, float dir) {
  if (kind < 0.5) return 1.0;
  float e = mix(-EDGE, 1.0 + EDGE, p);
  vec2 uv = fragUv();
  float along = dir < 0.5 ? uv.x : dir < 1.5 ? 1.0 - uv.x : dir < 2.5 ? uv.y : 1.0 - uv.y;
  float away = length(aspectUv()) / (0.5 * length(vec2(uRes.x / uRes.y, 1.0)));
  return 1.0 - smoothstep(e - EDGE, e + EDGE, kind < 1.5 ? along : away);
}

void main() {
  vec2 a = aspectUv();
  vec3 C = vec3(0.0);
${SLOTS.map(blendSlot).join("\n")}
  fragColor = vec4(C, 1.0);
}
`;

function slotDefs(k: number): ParamDef[] {
  const n = (suffix: string, cpu = false): ParamDef => ({
    kind: "range",
    key: slotKey(k, suffix),
    label: suffix,
    min: -1e6,
    max: 1e6,
    default: SLOT_NUMBERS[suffix],
    keep: true,
    ...(cpu ? { cpu: true } : {}),
  });
  return [{ kind: "text", key: slotKey(k), label: `Clip ${k}`, default: "", keep: true, source: true }, n("T", true), ...["A", "M", "X", "Y", "S", "W", "P", "D", "V", "VW", "B"].map((s) => n(s))];
}

/** Studio Forge and the frame it draws. effects() is the registry, read when needed (it holds both). */
export function studioEffects(effects: () => Effects): { studio: EffectDef; frame: EffectDef } {
  /** The clock of the clip in slot key. */
  const clockOf = (g: { params: Record<string, unknown> }, key: string, fx: Effects) => {
    const json = g.params[key];
    const look = typeof json === "string" ? parseSource(json, fx) : null;
    const t = g.params[`${key}T`];
    return look ? clipClock(look, typeof t === "number" ? t : 0) : null;
  };
  const frame: EffectDef = {
    id: FRAME_ID,
    name: "Studio frame",
    blurb: "One moment of a Studio Forge timeline",
    params: SLOTS.flatMap(slotDefs),
    sourceClock: (g, key, fx) => clockOf(g, key, fx),
    textures: (g, gpu, res): Record<string, WebGLTexture> => {
      const out: Record<string, WebGLTexture> = {};
      for (let k = 1; k <= slotCount(g); k++) {
        const key = slotKey(k);
        out[`uC${k}`] = gpu.picture(g.params[key] as string, res, clockOf(g, key, effects())) || gpu.blank;
      }
      return out;
    },
    variant: (g) => `CLIPS ${slotCount(g)}`,
    frag: FRAG,
  };
  const studio: EffectDef = {
    id: STUDIO_ID,
    name: "Studio Forge",
    blurb: "Cut looks together on a timeline",
    params: [
      { kind: "text", key: "timeline", label: "Timeline", default: '{"clips":[],"off":[]}', keep: true },
      // The timeline's length and Loop, which the Studio sets itself.
      ...MOTION_PARAMS,
    ],
    // Never built: the renderer draws resolve()'s frame instead.
    frag: "",
    resolve: (g, clock) => {
      const tl = timelineOf(g);
      if (!tl.clips.length) return null;
      return { effect: FRAME_ID, params: frameParams(frameAt(tl, timeAt(tl, clock))), gradient: g.gradient, seed: g.seed };
    },
    // A cut is a change too: any timeline with a clip plays.
    moving: (g) => timelineOf(g).clips.length > 0,
    sources: (g, fx) =>
      timelineOf(g).clips.flatMap((c) => {
        const genome = parseSource(c.look, fx);
        return genome ? [{ key: `clip:${c.id}`, json: c.look, genome }] : [];
      }),
  };
  return { studio, frame };
}
