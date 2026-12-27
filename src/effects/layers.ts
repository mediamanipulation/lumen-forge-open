import { CHANNELS, JOBS, layerSource, MATERIAL, MAX_STACK, MODES, REFLECTS, slot, stackSize, swapLayers } from "../engine/layers";
import { MOTION_PARAMS } from "../engine/motion";
import { mutate, randomize } from "../engine/mutate";
import { stirSource } from "../engine/picture";
import { SCALES, SURFACE_GLSL } from "../engine/surface";
import type { EffectDef, Genome, ParamDef, ParamValues } from "../engine/types";

/** The jobs, as JOBS numbers them. */
const BEND = 1, MASK = 2, LIGHT = 3, RECOLOR = 4;

function slotParams(k: number): ParamDef[] {
  const filled = (p: ParamValues) => !!p[slot(k)];
  const on = (p: ParamValues) => filled(p) && p[slot(k, "Show")] !== 0;
  const job = (p: ParamValues) => p[slot(k, "Job")] as number;
  const group = `layer${k}`;
  // The eye and the drift box are drawn by the Layers section, never by ParamPanel.
  const state = `layer${k}-state`;
  // The Material job's own dials: in the shader only with MATERIAL, so other stacks keep theirs.
  const material = { group, only: "MATERIAL", when: (p: ParamValues) => on(p) && job(p) === MATERIAL };
  return [
    { kind: "text", key: slot(k), label: `Layer ${k}`, default: "", keep: true, source: true },
    { kind: "text", key: slot(k, "Name"), label: "Name", default: "", keep: true },
    { kind: "choice", key: slot(k, "Show"), label: "Show", options: ["Hidden", "Shown"], default: 1, keep: true, group: state, when: filled },
    { kind: "choice", key: slot(k, "Drift"), label: "Ring can change this layer", options: ["Off", "On"], default: 0, keep: true, group: state, when: filled },
    { kind: "choice", key: slot(k, "Mode"), label: "Blend", options: MODES, default: 0, group, when: on },
    { kind: "range", key: slot(k, "Opacity"), label: "Opacity", min: 0, max: 1, default: 1, group, when: on },
    { kind: "choice", key: slot(k, "Job"), label: "Job", options: JOBS, default: 0, group, when: on },
    { kind: "range", key: slot(k, "Strength"), label: "Strength", min: 0, max: 1, default: 0.5, group, when: (p) => on(p) && job(p) > 0 },
    { kind: "choice", key: slot(k, "Style"), label: "Style", options: ["Glass", "Flow"], default: 0, group, when: (p) => on(p) && job(p) === BEND },
    { kind: "choice", key: slot(k, "Shows"), label: "Shows", options: ["Bright", "Dark"], default: 0, group, when: (p) => on(p) && job(p) === MASK },
    { kind: "range", key: slot(k, "LightFrom"), label: "Light from", min: 0, max: 360, step: 1, default: 135, group, when: (p) => on(p) && (job(p) === LIGHT || job(p) === MATERIAL), wraps: true },
    { kind: "choice", key: slot(k, "From"), label: "Surface from", options: CHANNELS, default: 0, ...material },
    { kind: "choice", key: slot(k, "Peaks"), label: "Peaks", options: ["Raised", "Sunken"], default: 0, ...material },
    { kind: "range", key: slot(k, "LightHeight"), label: "Light height", min: 20, max: 90, step: 1, default: 45, ...material },
    { kind: "range", key: slot(k, "Gloss"), label: "Gloss", min: 0, max: 1, default: 0.6, ...material },
    { kind: "range", key: slot(k, "Metal"), label: "Metal", min: 0, max: 1, default: 0, ...material },
    { kind: "range", key: slot(k, "Mirror"), label: "Reflection", min: 0, max: 1, default: 0.2, ...material },
    { kind: "choice", key: slot(k, "Reflects"), label: "Reflects", options: REFLECTS, default: 0, ...material },
    { kind: "range", key: slot(k, "Film"), label: "Oil film", min: 0, max: 1, default: 0, ...material },
    { kind: "range", key: slot(k, "Keep"), label: "Color kept", min: 0, max: 1, default: 1, ...material },
    { kind: "range", key: slot(k, "Shift"), label: "Shift", min: 0, max: 1, default: 0.3, group, when: (p) => on(p) && job(p) === RECOLOR },
    { kind: "range", key: slot(k, "X"), label: "Position X", min: -1, max: 1, default: 0, group, when: on },
    { kind: "range", key: slot(k, "Y"), label: "Position Y", min: -1, max: 1, default: 0, group, when: on },
    { kind: "range", key: slot(k, "Scale"), label: "Scale", min: 0.25, max: 4, default: 1, group, when: on },
    { kind: "range", key: slot(k, "Rotate"), label: "Rotate", min: -180, max: 180, step: 1, default: 0, group, when: on, wraps: true },
    { kind: "choice", key: slot(k, "Edges"), label: "Edges", options: ["Mirror", "Repeat", "Clear"], default: 0, group, when: on },
  ];
}

const SLOTS = Array.from({ length: MAX_STACK }, (_, i) => i + 1);
/** Whether layer k does the Material job. */
const coats = (g: Genome, k: number) => shown(g, k) && g.params[slot(k, "Job")] === MATERIAL;
const shown = (g: Genome, k: number) => k <= stackSize(g) && g.params[slot(k, "Show")] !== 0;

/** A layer the ring may change: marked, shown, a forge's look (not an image) and not stirred. */
function drifts(g: Genome, k: number, effects: Record<string, EffectDef>): Genome | null {
  if (!shown(g, k) || g.params[slot(k, "Drift")] !== 1) return null;
  const src = layerSource(g, k, effects);
  return src && src.effect !== "image" && effects[src.effect] && !stirSource(src, effects) ? src : null;
}

/** Whether any of layer k's dials is locked. */
const lockedIn = (k: number, locked: Set<string>) => [...locked].some((key) => key.startsWith(slot(k)) && /^[A-Z]/.test(key.slice(slot(k).length)));

// ---------- the shader ----------

const u = (k: number, s: string) => `u_${slot(k, s)}`;
const is = (k: number, job: number) => `abs(${u(k, "Job")} - ${job}.0) < 0.5`;

/** Top-down, layer k: where it's sampled (moved by the Bends above), its color and brightness, the
 *  slope of its brightness when its job needs it, and its own Bend for the layers below. */
const sampleSlot = (k: number) => `
#if LAYERS >= ${k}
  bool on${k} = ${u(k, "Show")} > 0.5;
  vec2 b${k} = layerUv(a, ${u(k, "X")}, ${u(k, "Y")}, ${u(k, "Scale")}, ${u(k, "Rotate")});
  vec2 gx${k} = dFdx(b${k}), gy${k} = dFdy(b${k});
  vec2 uv${k} = layerUv(a + off, ${u(k, "X")}, ${u(k, "Y")}, ${u(k, "Scale")}, ${u(k, "Rotate")});
  vec4 c${k} = on${k} ? sampleLayer(uL${k}, uv${k}, gx${k}, gy${k}, ${u(k, "Edges")}) : vec4(0.0);
#ifdef MATERIAL
  c${k} = clamp(c${k}, 0.0, 1.0); // a fine picture isn't held to this range
#endif
  float l${k} = luma(c${k}.rgb) * c${k}.a;
  vec2 sl${k} = vec2(0.0);
  if (on${k} && ((${is(k, BEND)} && ${u(k, "Style")} < 0.5) || ${is(k, LIGHT)})) sl${k} = slopeOf(uL${k}, uv${k}, gx${k}, gy${k}, ${u(k, "Edges")});
  if (on${k} && ${is(k, BEND)}) {
    float turn = TAU * 2.0 * l${k};
    vec2 d = ${u(k, "Style")} < 0.5 ? GLASS * sl${k} : FLOW * vec2(cos(turn), sin(turn));
    off += ${u(k, "Strength")} * d * min(1.0, MAX_BEND / max(length(d), 1e-6));
  }
#endif`;

/** Bottom-up, layer k: Light or Recolor on what's below, then the layer blended on top, faded
 *  by the Mask of the layer above. */
const blendSlot = (k: number) => `
#if LAYERS >= ${k}
  if (on${k}) {
#ifdef MATERIAL
#ifdef COAT${k}
    if (${is(k, MATERIAL)}) {
      float hold = c${k}.a${k < MAX_STACK ? `;
#if LAYERS >= ${k + 1}
      if (on${k + 1} && ${is(k + 1, MASK)}) hold *= mix(1.0, ${u(k + 1, "Shows")} < 0.5 ? l${k + 1} : 1.0 - l${k + 1}, ${u(k + 1, "Strength")});
#endif` : ";"}
      vec2 v = a * 2.0;
      Surface f = coat(uL${k}, uv${k}, ${u(k, "Edges")}, ${u(k, "Scale")}, ${u(k, "Rotate")}, ${u(k, "From")}, ${u(k, "Peaks")}, ${u(k, "Strength")});
      f.eye = eyeAt(v);
      f.lamp = lampAt(v, ${u(k, "LightFrom")}, ${u(k, "LightHeight")});
      f.gloss = ${u(k, "Gloss")}; f.mirror = ${u(k, "Mirror")}; f.metal = ${u(k, "Metal")}; f.film = ${u(k, "Film")}; f.soft = 0.0;
      vec3 under = toLinear(C);
      f.color = mix(mix(vec3(0.5), vec3(0.62, 0.65, 0.7), f.metal) * (0.35 + 1.1 * luma(under)), under, ${u(k, "Keep")});
      vec3 R = reflect(-f.eye, f.normal);
      f.mirrored = room(R, 1.0 - f.gloss);${k > 1 ? `
      if (abs(${u(k, "Reflects")} - 1.0) < 0.5) f.mirrored = mirroredIn(uL${k - 1}, R, f.gloss);` : ""}${k < MAX_STACK ? `
#if LAYERS >= ${k + 1}
      if (${u(k, "Reflects")} > 1.5) f.mirrored = mirroredIn(uL${k + 1}, R, f.gloss);
#endif` : ""}
      C = mix(C, develop(lightSurface(f)), hold);
    }
#endif
#endif
    if (${is(k, LIGHT)}) {
      float ang = radians(${u(k, "LightFrom")});
      vec3 L = normalize(vec3(cos(ang), sin(ang), 1.0));
      vec3 n = normalize(vec3(-sl${k} * RELIEF * ${u(k, "Strength")}, 1.0));
      float spec = pow(max(dot(reflect(-L, n), vec3(0.0, 0.0, 1.0)), 0.0), 24.0) * 0.35 * ${u(k, "Strength")};
      C = clamp(C * max(dot(n, L), 0.0) / L.z + spec, 0.0, 1.0);
    } else if (${is(k, RECOLOR)}) {
      C = mix(C, grad(wrapT(luma(C) + ${u(k, "Shift")} * l${k}, 2.0)), ${u(k, "Strength")});
    }
    float m${k} = 1.0;${
      k < MAX_STACK
        ? `
#if LAYERS >= ${k + 1}
    if (on${k + 1} && ${is(k + 1, MASK)}) m${k} = mix(1.0, ${u(k + 1, "Shows")} < 0.5 ? l${k + 1} : 1.0 - l${k + 1}, ${u(k + 1, "Strength")});
#endif`
        : ""
    }
    C = mix(C, clamp(blendOp(${u(k, "Mode")}, C, c${k}.rgb), 0.0, 1.0), ${u(k, "Opacity")} * c${k}.a * m${k});
  }
#endif`;

const FRAG = `
${SLOTS.map((k) => `#if LAYERS >= ${k}\nuniform sampler2D uL${k};\n#endif`).join("\n")}

// Tuning constants, set by eye.
const float GLASS = 0.012;   // Glass Bend: aspect units per unit of brightness slope
const float FLOW = 0.06;     // Flow Bend: aspect units at full Strength
const float MAX_BEND = 0.35; // no one Bend moves further
const float RELIEF = 0.09;   // Light: relief height per unit of brightness slope
const float EPS = 0.004;     // the slope's step, in the layer's uv

float luma(vec3 c) { return dot(c, vec3(0.3, 0.59, 0.11)); }

// The W3C compositing spec's blend modes; b is below, s is the layer.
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

// A layer's uv at aspect position a: moved by (x, y), scaled and rotated about its center.
vec2 layerUv(vec2 a, float x, float y, float s, float r) {
  vec2 q = rot2(radians(-r)) * (a - vec2(x, y)) / s;
  return q / vec2(uRes.x / uRes.y, 1.0) + 0.5;
}
// Edges: 0 Mirror, 1 Repeat, 2 Clear. Gradients come from the undisplaced position, so mipmaps
// hold steady across Bends and wraps.
vec4 sampleLayer(sampler2D t, vec2 uv, vec2 gx, vec2 gy, float edges) {
  vec2 w = edges < 0.5 ? vec2(wrapT(uv.x, 2.0), wrapT(uv.y, 2.0)) : edges < 1.5 ? fract(uv) : clamp(uv, 0.0, 1.0);
  vec4 c = textureGrad(t, w, gx, gy);
  if (edges > 1.5 && (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0)) c.a = 0.0;
  return c;
}
float brightnessAt(sampler2D t, vec2 uv, vec2 gx, vec2 gy, float edges) {
  vec4 c = sampleLayer(t, uv, gx, gy, edges);
  return luma(c.rgb) * c.a;
}
vec2 slopeOf(sampler2D t, vec2 uv, vec2 gx, vec2 gy, float edges) {
  vec2 e = vec2(EPS, 0.0);
  return vec2(brightnessAt(t, uv + e.xy, gx, gy, edges) - brightnessAt(t, uv - e.xy, gx, gy, edges),
              brightnessAt(t, uv + e.yx, gx, gy, edges) - brightnessAt(t, uv - e.yx, gx, gy, edges)) / (2.0 * EPS);
}
#ifdef MATERIAL
${SURFACE_GLSL}
// One number from a color: 0 brightness, 1 hue, 2 saturation, 3 to 5 red, green, blue.
float channelOf(vec3 c, float from) {
  if (from < 0.5) return luma(c);
  if (from > 4.5) return c.b;
  if (from > 3.5) return c.g;
  if (from > 2.5) return c.r;
  float x = max(c.r, max(c.g, c.b)), d = x - min(c.r, min(c.g, c.b)) + 1e-5;
  if (from > 1.5) return d / (x + 1e-4);
  float h = x == c.r ? mod((c.g - c.b) / d, 6.0) : x == c.g ? (c.b - c.r) / d + 2.0 : (c.r - c.g) / d + 4.0;
  return h / 6.0;
}
float bumpAt(sampler2D t, vec2 uv, float lod, float edges, float from, float peaks) {
  vec2 w = edges < 0.5 ? vec2(wrapT(uv.x, 2.0), wrapT(uv.y, 2.0)) : edges < 1.5 ? fract(uv) : clamp(uv, 0.0, 1.0);
  vec4 c = clamp(textureLod(t, w, max(lod, 0.0)), 0.0, 1.0);
  float h = channelOf(c.rgb, from) * c.a;
  return peaks < 0.5 ? h : 1.0 - h;
}
// A layer as a bump map: the surface's shape, as the picture sees it (turned and scaled with the
// layer). All fourteen heights come from one call in a loop whose count is only known at run time:
// written out, the Direct3D compiler took over a second for each layer.
uniform float uTaps;
Surface coat(sampler2D t, vec2 uv, float edges, float scale, float turned, float from, float peaks, float depth) {
  vec2 size = vec2(textureSize(t, 0)), slope = vec2(0.0);
  // Scaled up, the layer's mipmaps stand for wider steps.
  float base = log2(size.y / 512.0) - log2(scale), h = 0.0, around = 0.0;
  for (int i = 0; i < int(uTaps); i++) {
    int k = i / 4, side = i - 4 * k;
    float lod = max(0.0, base + (k == 0 ? ${SCALES.fine} : k == 1 ? ${SCALES.middle} : k == 2 ? ${SCALES.broad} : side == 0 ? 0.0 : ${SCALES.around}));
    float e = exp2(lod);
    vec2 step = k == 3 ? vec2(0.0) : side == 0 ? vec2(1.0, 0.0) : side == 1 ? vec2(-1.0, 0.0) : side == 2 ? vec2(0.0, 1.0) : vec2(0.0, -1.0);
    float v = bumpAt(t, uv + step * e / size, lod, edges, from, peaks);
    slope += step * v * (k == 0 ? 0.30 : k == 1 ? 0.45 : 0.6) * size.y / (2.0 * e);
    if (i == 12) h = v;
    if (i == 13) around = v;
  }
  Surface f;
  f.normal = normalize(vec3(-easeSlope(rot2(radians(turned)) * slope / scale, depth), 1.0));
  f.pits = mix(1.0, clamp(0.62 + (h - around) * 1.5, 0.16, 1.25) / 0.62, min(1.0, depth * 2.0));
  f.filmAt = 0.15 + h;
  return f;
}
// Another layer as what's reflected: its middle faces you, its rim is seen at a glancing angle.
vec3 mirroredIn(sampler2D t, vec3 r, float gloss) {
  return toLinear(clamp(textureLod(t, 0.5 + 0.5 * r.xy, log2(float(textureSize(t, 0).y) / 512.0) + 6.0 * (1.0 - gloss)).rgb, 0.0, 1.0)) * 1.3;
}
#endif

void main() {
  vec2 a = aspectUv();
  vec2 off = vec2(0.0); // the Bends of the layers above, in aspect units
${[...SLOTS].reverse().map(sampleSlot).join("\n")}
  vec3 C = u_bg;
${SLOTS.map(blendSlot).join("\n")}
  fragColor = vec4(C, 1.0);
}
`;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export const layers: EffectDef = {
  id: "layers",
  name: "Layer Forge",
  blurb: "Stack looks and images that bend, mask, light, recolor and coat each other",
  params: [...SLOTS.flatMap(slotParams), { kind: "color", key: "bg", label: "Background", default: [0, 0, 0] }, ...MOTION_PARAMS],
  textures: (g, gpu, res): Record<string, WebGLTexture> => {
    const out: Record<string, WebGLTexture> = {};
    for (let k = 1; k <= stackSize(g); k++) out[`uL${k}`] = (shown(g, k) && gpu.picture(g.params[slot(k)] as string, res, null, coats(g, k))) || gpu.blank;
    return out;
  },
  variant: (g) => {
    const n = `LAYERS ${stackSize(g)}`;
    // Only the layers that do the job carry its code: it's long, and each copy takes a while to compile.
    const coated = SLOTS.filter((k) => coats(g, k)).map((k) => `COAT${k}`);
    return coated.length ? [n, "MATERIAL", ...coated] : n;
  },
  uniforms: (g): Record<string, number> => (SLOTS.some((k) => coats(g, k)) ? { uTaps: 14 } : {}),
  fine: (g, key) => SLOTS.some((k) => key === slot(k) && coats(g, k)),
  // The main image moves and scales the selected layer (docs/layers.md).
  nav: {
    hint: "Drag to move the selected layer · scroll to scale it",
    pan: (p, dx, dy, ctx) => {
      const k = ctx?.layer ?? 0;
      if (!k || !p[slot(k)]) return {};
      return { [slot(k, "X")]: clamp((p[slot(k, "X")] as number) + dx, -1, 1), [slot(k, "Y")]: clamp((p[slot(k, "Y")] as number) + dy, -1, 1) };
    },
    zoom: (p, f, at, ctx) => {
      const k = ctx?.layer ?? 0;
      if (!k || !p[slot(k)]) return {};
      const s = p[slot(k, "Scale")] as number, next = clamp(s * f, 0.25, 4), r = next / s;
      // About the pointer: the point under it stays put.
      const x = p[slot(k, "X")] as number, y = p[slot(k, "Y")] as number;
      return { [slot(k, "Scale")]: next, [slot(k, "X")]: clamp(at[0] - (at[0] - x) * r, -1, 1), [slot(k, "Y")]: clamp(at[1] - (at[1] - y) * r, -1, 1) };
    },
  },
  mutateMore: (g, strength, locked, effects, moving) => {
    let out: Genome = { ...g, params: { ...g.params } };
    for (let k = 1; k <= stackSize(g); k++) {
      const src = drifts(g, k, effects);
      if (src) out.params[slot(k)] = JSON.stringify(mutate(effects[src.effect], src, { strength: 0.6 * strength, locked: new Set(), effects, moving }));
    }
    if (Math.random() < 0.25 * strength * strength) {
      const pairs = SLOTS.slice(0, -1).filter((k) => shown(out, k) && shown(out, k + 1) && !lockedIn(k, locked) && !lockedIn(k + 1, locked));
      const k = pairs[Math.floor(Math.random() * pairs.length)];
      if (k) out = swapLayers(out, k, k + 1);
    }
    return out;
  },
  randomizeMore: (g, _locked, effects) => {
    const out: Genome = { ...g, params: { ...g.params } };
    for (let k = 1; k <= stackSize(g); k++) {
      const src = drifts(g, k, effects);
      if (src) out.params[slot(k)] = JSON.stringify(randomize(effects[src.effect], src, new Set(), effects));
    }
    return out;
  },
  frag: FRAG,
};
