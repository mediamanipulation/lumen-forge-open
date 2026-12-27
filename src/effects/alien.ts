import { motionDial, MOTION_PARAMS } from "../engine/motion";
import { parseSource, type Source } from "../engine/picture";
import { HEIGHT_GLSL, SCALES, SURFACE_GLSL } from "../engine/surface";
import type { EffectDef, Genome, ParamDef, ParamValues } from "../engine/types";
import { randomSkin } from "./skins";

/** Alien Forge (docs/alien.md): surfaces from unusual mathematics, lit as relief. The hidden effect
 *  `alienRelief` draws the height; `alien` lights it. */

export const ALIEN_ID = "alien";
export const RELIEF_ID = "alienRelief";

/** GLSL for surf(p) = (height about 0..1, pattern about 0..1), p spanning -1..1 in height at Zoom 0.
 *  wob(k, i) swings between -1 and 1, k times a cycle of Drift, from where the seed starts it;
 *  turn(k, i) goes k whole turns. Loops run to a count known only at run time (uLoops), or the
 *  Direct3D compiler unrolls them. */
const SURFACES: { name: string; note: string; glsl: string }[] = [
  {
    name: "Zircon",
    note: "Lyapunov exponents: peaks where a population settles down, flats where it's chaos",
    glsl: `
vec2 surf(vec2 p) {
  float a = clamp(3.68 + 0.2 * (u_strange - 0.5) + 0.30 * p.x + 0.03 * wob(1.0, 1.0), 2.0, 3.9999);
  float b = clamp(2.95 + 0.42 * p.y + 0.05 * wob(1.0, 2.0), 2.0, 3.9999);
  float x = 0.5, l = 0.0;
  for (int i = 0; i < N * 16; i++) {
    float r = (i % 12) < 6 ? b : a, d = abs(r * (1.0 - 2.0 * x));
    x = r * x * (1.0 - x);
    if (i > 23) l += log2(max(d, 1e-6));
  }
  l /= float(N * 16 - 24);
  float h = l < 0.0 ? pow(clamp(-l * 0.55, 0.0, 1.0), 0.42) : 0.0;
  return vec2(h, l < 0.0 ? h : 0.12 * clamp(1.0 - l, 0.0, 1.0));
}`,
  },
  {
    name: "Seven-sided space",
    note: "Seven-sided plates, three at every corner: flat space has no room for it",
    glsl: `
vec2 ctanh(vec2 z) { float d = cosh(2.0 * z.x) + cos(2.0 * z.y); return vec2(sinh(2.0 * z.x), sin(2.0 * z.y)) / d; }
vec2 surf(vec2 p) {
  p = p.yx;
  p.x = clamp(p.x + 1.1 * wob(1.0, 1.0), -8.0, 8.0);
  p.y = clamp(p.y, -0.995, 0.995);
  vec2 z = ctanh(p * 0.7853982);
  float n = 7.0 + floor(u_strange * 4.99), q = cos(PI / 3.0), s = sin(PI / n), k = 1.0 / sqrt(q * q - s * s);
  float c = q * k, r = s * k, e = 0.0, f = 0.0, w = TAU / n;
  for (int i = 0; i < N * 6; i++) {
    float a = abs(mod(atan(z.y, z.x) + w * 0.5, w) - w * 0.5);
    z = length(z) * vec2(cos(a), sin(a));
    vec2 d = z - vec2(c, 0.0);
    e = dot(d, d);
    if (e >= r * r) break;
    z = vec2(c, 0.0) + d * r * r / e;
    f += 1.0;
  }
  float edge = length(z - vec2(c, 0.0)) - r, mid = length(z);
  float h = smoothstep(0.0, 0.045, edge) * (0.62 + 0.38 * cos(mid * 26.0)) + 0.5 * exp(-mid * mid * 160.0);
  return vec2(h * 0.8, fract(f * 0.31 + mid * 1.2));
}`,
  },
  {
    name: "Impossible crystal",
    note: "A quasicrystal: perfectly ordered, and it never repeats",
    glsl: `
vec2 surf(vec2 p) {
  float n = 5.0 + 2.0 * floor(u_strange * 3.99), v = 0.0, w = 0.0, go = turn(1.0, 1.0), back = turn(1.0, 2.0);
  for (int i = 0; i < N * 2; i++) {
    if (float(i) >= n) break;
    float a = PI * float(i) / n;
    vec2 d = vec2(cos(a), sin(a));
    v += cos(dot(p, d) * 17.0 + go * ((i % 2) == 0 ? -1.0 : 1.0));
    w += cos(dot(p, d) * 6.5 - back);
  }
  v /= n; w /= n;
  return vec2(0.5 + 0.5 * cos(v * 8.0 + w * 3.0), 0.5 + 0.9 * v + 0.4 * w);
}`,
  },
  {
    name: "Braided roots",
    note: "Newton's hunt for an equation's answers: where two pull equally hard, the border braids forever",
    glsl: `
vec2 cmul(vec2 a, vec2 b) { return vec2(a.x * b.x - a.y * b.y, a.x * b.y + a.y * b.x); }
vec2 cdiv(vec2 a, vec2 b) { return vec2(a.x * b.x + a.y * b.y, a.y * b.x - a.x * b.y) / max(dot(b, b), 1e-9); }
vec2 surf(vec2 p) {
  vec2 z = p * 1.15 + vec2(0.34 + 0.05 * wob(1.0, 1.0), 0.2);
  vec2 a = vec2(1.0 + 0.25 * u_strange, 0.95 * u_strange + 0.12 * wob(1.0, 2.0));
  float n = 3.0 + floor(u_strange * 2.99), g = 0.0, sm = 0.0;
  for (int i = 0; i < N * 5; i++) {
    vec2 w = vec2(1.0, 0.0);
    for (int k = 1; k < N; k++) { if (float(k) >= n) break; w = cmul(w, z); }
    vec2 dz = cmul(a, cdiv(cmul(w, z) - vec2(1.0, 0.0), w * n));
    z -= dz;
    float l = max(length(dz), 1e-4);
    sm += exp(-length(z) - 0.5 / l);
    g += exp(-0.35 / l);
  }
  float h = 0.5 + 0.5 * cos(g * 1.15);
  return vec2(h * 0.72 + 0.28 * exp(-sm * 0.9), fract(atan(z.y, z.x) / TAU + 0.12) * 0.75 + 0.25 * h);
}`,
  },
  {
    name: "Innards",
    note: "Slices through nested gyroids, surfaces that split space into two tangled halves",
    glsl: `
vec2 surf(vec2 p) {
  vec3 q = vec3(p * 3.1, start(1.0) * 12.0 + u_strange * 6.0) + drifted();
  float f = 0.0, a = 0.56, t = 0.0;
  mat3 m = mat3(0.36, 0.48, -0.8, -0.8, 0.6, 0.0, 0.48, 0.64, 0.6);
  for (int i = 0; i < N / 2; i++) {
    float g = dot(sin(q), cos(q.yzx)), k = 1.0 - min(abs(g) * 0.95, 1.0);
    f += a * k * k;
    if (i == 0) t = g;
    q = m * q * 1.93 + vec3(f * 1.3);
    a *= 0.52;
  }
  return vec2(clamp(f, 0.0, 1.2), 0.5 + 0.33 * t);
}`,
  },
  {
    name: "Twin spiral",
    note: "The Weierstrass function: it repeats in two directions, a whirlpool to infinity in each cell",
    glsl: `
vec2 cinv(vec2 z) { return vec2(z.x, -z.y) / max(dot(z, z), 1e-7); }
vec2 csq(vec2 z) { return vec2(z.x * z.x - z.y * z.y, 2.0 * z.x * z.y); }
vec2 surf(vec2 p) {
  vec2 tau = vec2(0.5 * u_strange + 0.06 * wob(1.0, 1.0), 1.06);
  p = p * 1.05 + vec2(0.21, 0.17);
  p -= floor(p.y / tau.y + 0.5) * tau;
  p.x -= floor(p.x + 0.5);
  vec2 f = csq(cinv(p));
  int r = N / 3;
  for (int m = -r; m <= r; m++)
  for (int n = -r; n <= r; n++) {
    if (m == 0 && n == 0) continue;
    vec2 w = float(m) * vec2(1.0, 0.0) + float(n) * tau;
    f += csq(cinv(p - w)) - csq(cinv(w));
  }
  float v = log2(length(f) + 1e-5), a = atan(f.y, f.x);
  float h = 0.5 + 0.5 * cos(2.2 * PI * v + 2.0 * a - turn(1.0, 2.0));
  return vec2(h * 0.75 + 0.25 * (0.5 + 0.5 * cos(6.0 * a + PI * v)), 0.5 + 0.5 * cos(a + v * 0.8));
}`,
  },
  {
    name: "Singing plate",
    note: "Sand on a plate ringing at several notes: the ridges are the places that don't move",
    glsl: `
float mode(vec2 p, float n, float m) { return cos(n * PI * p.x) * cos(m * PI * p.y) - cos(m * PI * p.x) * cos(n * PI * p.y); }
vec2 surf(vec2 p) {
  p *= 0.92;
  float s = u_strange * 4.0;
  float v = mode(p, 1.5 + s * 0.5, 4.0 + s) + 0.6 * mode(p, 3.0 + s, 6.5 + 0.4 * wob(1.0, 1.0)) + 0.4 * mode(p.yx, 7.0 + 0.5 * wob(1.0, 2.0), 2.0 + s * 1.5);
  float a = abs(v), k = abs(fract(a * 2.2 + 0.5) - 0.5) * 5.0;
  return vec2(min(exp(-a * a * 26.0) + 0.34 * exp(-k * k), 1.0), 0.5 + 0.3 * v);
}`,
  },
  {
    name: "Bubble lace",
    note: "An Apollonian packing: in every gap between three touching bubbles, one more that touches them all",
    glsl: `
vec2 surf(vec2 p) {
  vec2 e = vec2(0.09 + 0.25 * u_strange, 0.16), z = p * 0.62 + vec2(0.12, -0.1) - e;
  z = rot2(turn(1.0, 1.0)) * (e * 2.2 + z * (0.34 + 0.2 * u_strange) / max(dot(z, z), 1e-5));
  float n = 0.0;
  for (int i = 0; i < N * 6; i++) {
    float r = dot(z, z);
    if (r < 0.0717968) { z *= 0.0717968 / max(r, 1e-9); n += 1.0; continue; }
    bool hit = false;
    for (int j = 0; j < 3; j++) {
      float a = PI * (1.0 / 6.0 + 2.0 / 3.0 * float(j));
      vec2 c = 2.0 * vec2(cos(a), sin(a)), d = z - c;
      float q = dot(d, d);
      if (q < 3.0) { z = c + d * 3.0 / q; n += 1.0; hit = true; break; }
    }
    if (!hit) break;
  }
  float b = 1.0 / max(dot(z, z), 1e-6);
  for (int j = 0; j < 3; j++) {
    float a = PI * (0.5 + 2.0 / 3.0 * float(j));
    vec2 d = z - 0.5358984 * vec2(cos(a), sin(a));
    b = min(b, dot(d, d) / 0.2153903);
  }
  float h = sqrt(max(1.0 - b, 0.0));
  return vec2(h * 0.85 + 0.12 * cos(h * 16.0), fract(n * 0.377 + 0.1));
}`,
  },
];

export const SURFACE_NAMES = SURFACES.map((s) => s.name);
export const SURFACE_NOTES = SURFACES.map((s) => s.note);

const ZOOM_MIN = -1, ZOOM_MAX = 4, REACH = 3;

/** What changes the height, in both effects. */
const SHAPE: ParamDef[] = [
  { kind: "choice", key: "surface", label: "Surface", options: SURFACE_NAMES, default: 2, group: "surface" },
  { kind: "range", key: "strange", label: "Strangeness", min: 0, max: 1, default: 0.45 },
  { kind: "range", key: "zoom", label: "Zoom", min: ZOOM_MIN, max: ZOOM_MAX, default: 0.25 },
  { kind: "range", key: "rot", label: "Rotation", min: 0, max: 360, step: 1, default: 0, wraps: true },
  { kind: "range", key: "x", label: "Position X", min: -REACH, max: REACH, default: 0, nav: true },
  { kind: "range", key: "y", label: "Position Y", min: -REACH, max: REACH, default: 0, nav: true },
];
const SHAPE_KEYS = [...SHAPE.map((p) => p.key), "loop", "loopMode", "mDrift"];
const surfaceVariant = (g: Genome) => `SURFACE ${Math.min(SURFACES.length - 1, Math.max(0, Math.round(g.params.surface as number)))}`;

/** Draws a surface's height (packed, in red) and pattern (green). Never in EFFECT_LIST. */
export const alienRelief: EffectDef = {
  id: RELIEF_ID,
  name: "Alien relief",
  blurb: "The height under Alien Forge",
  params: [...SHAPE, ...MOTION_PARAMS, motionDial("mDrift", "Drift")],
  uniforms: () => ({ uLoops: 9 }),
  variant: surfaceVariant,
  frag: `
uniform float uLoops;
#define N int(uLoops)
const float PI = 3.14159265359;
${HEIGHT_GLSL}
// Where the seed starts wobble i, in turns.
float start(float i) { return hash11(uSeed * 0.917 + i * 7.31); }
#ifdef MOTION
float cycles(float k) { return fract(k * m_mDrift); }
// A loop through space that starts and ends where it began.
vec3 drifted() { float a = TAU * cycles(1.0); return vec3(0.35 * sin(a), 0.35 * (cos(a) - 1.0), 0.7 * sin(a)); }
#else
float cycles(float k) { return 0.0; }
vec3 drifted() { return vec3(0.0); }
#endif
float turn(float k, float i) { return TAU * fract(cycles(k) + start(i)); }
float wob(float k, float i) { return sin(turn(k, i)); }
${SURFACES.map((s, i) => `#${i ? "elif" : "if"} SURFACE == ${i}${s.glsl}\n`).join("")}#endif

void main() {
  vec2 s = surf(rot2(radians(u_rot)) * aspectUv() * 2.0 * exp2(-u_zoom) + vec2(u_x, u_y));
  // A division by nothing somewhere on the plane is a flat spot, not a hole in every mipmap above it.
  if (any(isnan(s)) || any(isinf(s))) s = vec2(0.0);
  fragColor = vec4(packHeight(s.x), clamp(s.y, 0.0, 1.0), 0.0, 1.0);
}
`,
};

// No colors in it, so a change of palette redraws no height.
const NO_COLORS = { stops: [{ pos: 0, color: [0, 0, 0] }] };
const reliefs = new WeakMap<Genome, string>();
/** The relief under g, as a source: only what changes the height. */
export function reliefJson(g: Genome): string {
  let json = reliefs.get(g);
  if (!json) {
    const params: ParamValues = Object.fromEntries(SHAPE_KEYS.filter((k) => g.params[k] !== undefined).map((k) => [k, g.params[k]]));
    reliefs.set(g, (json = JSON.stringify({ effect: RELIEF_ID, params, gradient: NO_COLORS, seed: g.seed })));
  }
  return json;
}

// The light as a point over the picture (1 is its edge, up and down), which is how it's dragged.
const REACH_OF_LIGHT = 1.4;
export function lightToPoint(az: number, el: number): [number, number] {
  const r = 0.72 / Math.tan((Math.min(90, Math.max(5, el)) * Math.PI) / 180) / 1.25, a = (az * Math.PI) / 180;
  return [r * Math.cos(a), r * Math.sin(a)];
}
export function pointToLight(x: number, y: number): { lightAz: number; lightEl: number } {
  const r = Math.hypot(x, y), k = r > REACH_OF_LIGHT ? REACH_OF_LIGHT / r : 1;
  return {
    lightAz: (((Math.atan2(y, x) * 180) / Math.PI) % 360 + 360) % 360,
    lightEl: r < 1e-6 ? 90 : (Math.atan(0.72 / (1.25 * r * k)) * 180) / Math.PI,
  };
}

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

export const alien: EffectDef = {
  id: ALIEN_ID,
  name: "Alien Forge",
  blurb: "Surfaces from stranger math, in chrome, oil, bone and living skin",
  params: [
    ...SHAPE,
    { kind: "choice", key: "peaks", label: "Peaks", options: ["Raised", "Sunken"], default: 0 },
    { kind: "range", key: "depth", label: "Depth", min: 0, max: 1, default: 0.5 },
    { kind: "range", key: "gloss", label: "Gloss", min: 0, max: 1, default: 0.6 },
    { kind: "range", key: "mirror", label: "Reflection", min: 0, max: 1, default: 0.18 },
    { kind: "range", key: "metal", label: "Metal", min: 0, max: 1, default: 0 },
    { kind: "range", key: "film", label: "Oil film", min: 0, max: 1, default: 0 },
    { kind: "range", key: "soft", label: "Translucency", min: 0, max: 1, default: 0.25 },
    { kind: "range", key: "glow", label: "Pit glow", min: 0, max: 1, default: 0 },
    { kind: "color", key: "glowColor", label: "Glow color", default: [0.24, 1, 0.9], when: (p) => (p.glow as number) > 0 },
    { kind: "choice", key: "colorBy", label: "Color by", options: ["Pattern", "Height"], default: 0 },
    { kind: "range", key: "lightAz", label: "Light angle", min: 0, max: 360, step: 1, default: 130, wraps: true },
    { kind: "range", key: "lightEl", label: "Light height", min: 20, max: 90, step: 1, default: 45 },
    ...MOTION_PARAMS,
    motionDial("mDrift", "Drift"),
    motionDial("mLight", "Light circles"),
  ],
  nav: {
    hint: "Drag to move the light · scroll to zoom",
    pan: (p, dx, dy) => {
      const [x, y] = lightToPoint(p.lightAz as number, p.lightEl as number);
      return pointToLight(x + dx * 2, y + dy * 2);
    },
    zoom: (p, f, at) => {
      const z = p.zoom as number, next = clamp(z + Math.log2(f), ZOOM_MIN, ZOOM_MAX), k = 2 * (2 ** -z - 2 ** -next);
      // About the pointer: the point under it stays put.
      const a = ((p.rot as number) * Math.PI) / 180, [dx, dy] = [at[0] * k, at[1] * k];
      return {
        zoom: next,
        x: clamp((p.x as number) + Math.cos(a) * dx - Math.sin(a) * dy, -REACH, REACH),
        y: clamp((p.y as number) + Math.sin(a) * dx + Math.cos(a) * dy, -REACH, REACH),
      };
    },
  },
  sources: (g, effects): Source[] => {
    const json = reliefJson(g), genome = parseSource(json, effects);
    return genome ? [{ key: "relief", json, genome }] : [];
  },
  fine: () => true,
  textures: (g, gpu, res): Record<string, WebGLTexture> => {
    const tex = gpu.picture(reliefJson(g), res, null, true);
    return tex ? { uRelief: tex } : {};
  },
  // Without its relief (too deep in other pictures, or out of memory) it's a flat sweep of its colors.
  variant: (_, t) => ("uRelief" in t ? "RELIEF" : ""),
  randomizeMore: (g, locked) => {
    const out = randomSkin(g, locked), p = out.params;
    const set = (key: string, v: number) => {
      if (!locked.has(key)) p[key] = v;
    };
    // The middle of Depth and Zoom, where the surfaces are at their best.
    set("depth", 0.3 + 0.5 * Math.random());
    set("zoom", -0.4 + 2 * Math.random());
    set("lightEl", 30 + 40 * Math.random());
    return out;
  },
  frag: `
#ifdef MOTION
// Light circles: one turn per cycle.
float lightAzNow() { return u_lightAz + 360.0 * m_mLight; }
#define u_lightAz lightAzNow()
#endif
${HEIGHT_GLSL}
${SURFACE_GLSL}
#ifdef RELIEF
uniform sampler2D uRelief;
float raised(float h) { return u_peaks < 0.5 ? h : 1.0 - h; }
float heightAt(vec2 uv, float lod) { return raised(unpackHeight(textureLod(uRelief, uv, lod).r)); }
// Per unit of picture height, over steps as wide as that mipmap's texels.
vec2 slopeAt(vec2 uv, float lod, vec2 size) {
  float e = exp2(lod);
  vec2 d = e / size;
  return vec2(heightAt(uv + vec2(d.x, 0.0), lod) - heightAt(uv - vec2(d.x, 0.0), lod),
              heightAt(uv + vec2(0.0, d.y), lod) - heightAt(uv - vec2(0.0, d.y), lod)) * size.y / (2.0 * e);
}
#endif

void main() {
  vec2 v = aspectUv() * 2.0;
#ifdef RELIEF
  vec2 uv = fragUv(), size = vec2(textureSize(uRelief, 0));
  float base = log2(size.y / 512.0);
  vec4 t = texture(uRelief, uv);
  float h = raised(unpackHeight(t.r)), tone = t.g;
  vec2 s = slopeAt(uv, max(0.0, base + ${SCALES.fine}), size) * 0.30 + slopeAt(uv, max(0.0, base + ${SCALES.middle}), size) * 0.45 + slopeAt(uv, max(0.0, base + ${SCALES.broad}), size) * 0.6;
  s = easeSlope(s, u_depth);
  Surface f;
  f.color = toLinear(grad(u_colorBy < 0.5 ? tone : clamp(tone * 0.45 + h * 0.6, 0.0, 1.0)));
  f.normal = normalize(vec3(-s, 1.0));
  f.eye = eyeAt(v);
  f.lamp = lampAt(v, u_lightAz, u_lightEl);
  f.mirrored = room(reflect(-f.eye, f.normal), 1.0 - u_gloss);
  f.pits = clamp(0.62 + (h - heightAt(uv, base + ${SCALES.around})) * 1.5, 0.16, 1.25);
  f.filmAt = tone * 0.55 + h * 0.5;
  f.gloss = u_gloss; f.mirror = u_mirror; f.metal = u_metal; f.film = u_film; f.soft = u_soft;
  vec3 c = lightSurface(f);
  // Light from inside, where it's deep compared with what's round it.
  float deep = heightAt(uv, base + 4.2) - h, pit = smoothstep(0.02, 0.34, deep) + 0.55 * (1.0 - smoothstep(0.0, 0.3, h));
  c += toLinear(u_glowColor) * u_glow * (pit * pit * 1.1 + 0.05 * max(heightAt(uv, base + 3.0) - h + 0.25, 0.0));
  fragColor = vec4(develop(c), 1.0);
#else
  fragColor = vec4(grad(clamp(v.y * 0.5 + 0.5, 0.0, 1.0)), 1.0);
#endif
}
`,
};
