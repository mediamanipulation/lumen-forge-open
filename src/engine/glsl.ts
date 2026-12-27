import type { EffectDef } from "./types";

export const VERT = `#version 300 es
in vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`;

/** Shared prelude for every effect. Coordinates come from gl_FragCoord + uTileOff so
 *  large exports can be rendered tile by tile without seams. */
const PRELUDE = `#version 300 es
precision highp float;
precision highp int;
out vec4 fragColor;
uniform vec2 uRes;      // full image size in pixels
uniform vec2 uTileOff;  // pixel offset of the current tile
uniform float uSeed;
uniform sampler2D uGrad;
`;

const COMMON = `
const float TAU = 6.28318530718;

vec2 fragUv() { return (gl_FragCoord.xy + uTileOff) / uRes; }
// Centered, aspect-corrected coordinates: y spans -0.5..0.5.
vec2 aspectUv() { return (fragUv() - 0.5) * vec2(uRes.x / uRes.y, 1.0); }
float pxSize() { return 1.0 / uRes.y; }

vec3 grad(float t) { return texture(uGrad, vec2(clamp(t, 0.0, 1.0) * 0.996 + 0.002, 0.5)).rgb; }

// 0 = clamp, 1 = repeat, 2 = mirror
float wrapT(float t, float m) {
  if (m < 0.5) return clamp(t, 0.0, 1.0);
  if (m < 1.5) return fract(t);
  return 1.0 - abs(fract(t * 0.5) * 2.0 - 1.0);
}

mat2 rot2(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }

float hash11(float p) { p = fract(p * 0.1031); p *= p + 33.33; p *= p + p; return fract(p); }
float hash12(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
vec2 hash22(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.xx + p3.yz) * p3.zy); }

vec2 seedOff() { return vec2(hash11(uSeed * 0.731 + 0.13), hash11(uSeed * 1.37 + 0.71)) * 173.0; }

// Quintic gradient noise, roughly -0.7..0.7
float gnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  vec2 ga = hash22(i) * 2.0 - 1.0;
  vec2 gb = hash22(i + vec2(1.0, 0.0)) * 2.0 - 1.0;
  vec2 gc = hash22(i + vec2(0.0, 1.0)) * 2.0 - 1.0;
  vec2 gd = hash22(i + vec2(1.0, 1.0)) * 2.0 - 1.0;
  float va = dot(ga, f);
  float vb = dot(gb, f - vec2(1.0, 0.0));
  float vc = dot(gc, f - vec2(0.0, 1.0));
  float vd = dot(gd, f - vec2(1.0, 1.0));
  return mix(mix(va, vb, u.x), mix(vc, vd, u.x), u.y);
}

const mat2 OCT = mat2(1.6, 1.2, -1.2, 1.6);

float fbm(vec2 p, int oct) {
  float s = 0.0, a = 0.5;
  for (int i = 0; i < 8; i++) { if (i >= oct) break; s += a * gnoise(p); p = OCT * p; a *= 0.5; }
  return s;
}
float ridgedFbm(vec2 p, int oct) {
  float s = 0.0, a = 0.5, norm = 0.0;
  for (int i = 0; i < 8; i++) { if (i >= oct) break; float n = 1.0 - abs(gnoise(p) * 1.4); s += a * n * n; norm += a; p = OCT * p; a *= 0.5; }
  return s / max(norm, 1e-4);
}
float billowFbm(vec2 p, int oct) {
  float s = 0.0, a = 0.5, norm = 0.0;
  for (int i = 0; i < 8; i++) { if (i >= oct) break; s += a * abs(gnoise(p)) * 1.8; norm += a; p = OCT * p; a *= 0.5; }
  return s / max(norm, 1e-4);
}
float cells(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  float d1 = 8.0, d2 = 8.0;
  for (int y = -1; y <= 1; y++)
  for (int x = -1; x <= 1; x++) {
    vec2 g = vec2(float(x), float(y));
    vec2 r = g + hash22(i + g) - f;
    float d = dot(r, r);
    if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) { d2 = d; }
  }
  return clamp((sqrt(d2) - sqrt(d1)) * 1.5, 0.0, 1.0);
}
`;

/** Shared GLSL for the MOTION variant only (docs/animation.md), so plain shaders keep their
 *  source. */
const MOTION_COMMON = `
// One z slice of gnoise3: layer k of the lattice, dz from that layer. Layer 0 is gnoise's lattice.
float gslice(vec2 i, vec2 f, vec2 u, float k, float dz) {
  vec2 o = k * vec2(37.0, 17.0), oz = k * vec2(11.0, 53.0);
  float va = dot(hash22(i + o) * 2.0 - 1.0, f) + (hash12(i + oz) * 2.0 - 1.0) * dz;
  float vb = dot(hash22(i + vec2(1.0, 0.0) + o) * 2.0 - 1.0, f - vec2(1.0, 0.0)) + (hash12(i + vec2(1.0, 0.0) + oz) * 2.0 - 1.0) * dz;
  float vc = dot(hash22(i + vec2(0.0, 1.0) + o) * 2.0 - 1.0, f - vec2(0.0, 1.0)) + (hash12(i + vec2(0.0, 1.0) + oz) * 2.0 - 1.0) * dz;
  float vd = dot(hash22(i + vec2(1.0, 1.0) + o) * 2.0 - 1.0, f - vec2(1.0, 1.0)) + (hash12(i + vec2(1.0, 1.0) + oz) * 2.0 - 1.0) * dz;
  return mix(mix(va, vb, u.x), mix(vc, vd, u.x), u.y);
}
// gnoise with a third dimension that wraps after period cells: its z = 0 slice is gnoise().
float gnoise3(vec2 p, float z, float period) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  float k0 = mod(floor(z), period), fz = fract(z);
  float uz = fz * fz * fz * (fz * (fz * 6.0 - 15.0) + 10.0);
  return mix(gslice(i, f, u, k0, fz), gslice(i, f, u, mod(k0 + 1.0, period), fz - 1.0), uz);
}
float fbm3(vec2 p, int oct, float z, float period) {
  float s = 0.0, a = 0.5;
  for (int i = 0; i < oct; i++) { s += a * gnoise3(p, z, period); p = OCT * p; a *= 0.5; }
  return s;
}
`;

export function uniformName(key: string) {
  return `u_${key}`;
}

/** An effect's fragment source; its variants are #defined on the lines after #version. MOTION
 *  adds each motion's m_<key> (cycles elapsed) and p_<key> (the period they repeat after), and
 *  MOTION_COMMON. */
export function buildFragment(effect: EffectDef, variant: string | string[] = ""): string {
  const defines = (Array.isArray(variant) ? variant : [variant]).filter(Boolean);
  const decls = effect.params
    .filter((p) => p.kind !== "text" && !p.cpu && !p.motion && (!p.only || defines.includes(p.only)))
    .map((p) => `uniform ${p.kind === "color" ? "vec3" : "float"} ${uniformName(p.key)};`)
    .join("\n");
  if (!defines.includes("MOTION")) {
    const src = `${PRELUDE}${decls}\n${COMMON}\n${effect.frag}`;
    return defines.length ? src.replace("#version 300 es\n", `#version 300 es\n${defines.map((d) => `#define ${d}\n`).join("")}`) : src;
  }
  const motion = effect.params
    .filter((p) => p.motion && !p.cpu)
    .map((p) => `uniform float m_${p.key};\nuniform float p_${p.key};\n`)
    .join("");
  const src = `${PRELUDE}${decls}\n${motion}${COMMON}\n${MOTION_COMMON}\n${effect.frag}`;
  return src.replace("#version 300 es\n", `#version 300 es\n${defines.map((d) => `#define ${d}\n`).join("")}`);
}

/** Writes seedOff() as raw float bits, one byte per pixel in red (pixels 0-3: x, 4-7: y),
 *  so the CPU can read back exactly what this GPU computes. */
export const SEED_PROBE = `${PRELUDE}${COMMON}
void main() {
  int i = int(gl_FragCoord.x);
  vec2 s = seedOff();
  uint b = floatBitsToUint(i < 4 ? s.x : s.y) >> uint(8 * (i % 4));
  fragColor = vec4(float(b & 255u) / 255.0, 0.0, 0.0, 1.0);
}`;
