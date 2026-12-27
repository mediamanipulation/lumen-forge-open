import { cyclesBy, motionDial, MOTION_PARAMS, type Clock } from "../engine/motion";
import { fromFixed, octaveOffsets, parseView, panView, toFixed, VIEW_ORIGIN, zoomView, formatView, frameTurn, type DeepView } from "../engine/deep";
import type { EffectDef, ParamValues } from "../engine/types";

/** World offsets of the four noise lookups in height(), as the shader's float constants. */
const CALLS = [[0, 0], [5.2, 1.3], [1.7, 9.2], [8.3, 2.8]].map(([x, y]) => [Math.fround(x), Math.fround(y)]);
/** Octaves per lookup: Detail goes up to 8, plus the one fading in. */
const OCTS = 9;
/** Zoom limits, in doublings. Far past anything reachable by scrolling. */
const ZOOM_MIN = -1000, ZOOM_MAX = 4096;

/** A screen offset (aspect units, height = 1) in texture units, as main() maps it. */
function toTexture(p: ParamValues, ax: number, ay: number): [number, number] {
  const a = ((p.rot as number) * Math.PI) / 180, s = p.scale as number;
  const rx = Math.cos(a) * ax - Math.sin(a) * ay, ry = Math.sin(a) * ax + Math.cos(a) * ay;
  return [rx * s, ry * (p.stretch as number) * s];
}

/** Doublings Dive has zoomed in by this moment (negative: climbed out), 0 with no clock. */
function diveBy(p: ParamValues, clock: Clock | null | undefined): number {
  const speed = p.mDive;
  return clock && typeof speed === "number" && speed !== 0 ? cyclesBy(speed, p, clock) : 0;
}

/** The view as drawn: v zoomed dz doublings into its center, held within the zoom limits. */
function dived(v: DeepView, dz: number): DeepView {
  if (!dz) return v;
  return zoomView(v, Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, v.zoom + dz)) - v.zoom, 0, 0);
}

const cache = new Map<string, Record<string, number | Float32Array>>();

// Picture modes: 0 is Warp.
const RELIEF = 1, BLEND = 2;
/** How the picture is used, or -1 without one. */
const mode = (p: ParamValues) => (p.picture ? (p.picMode as number) : -1);
/** The gradient dials color the look unless a picture's own colors do. */
const colorsApply = (p: ParamValues) => mode(p) === -1 || mode(p) === BLEND || (mode(p) === RELIEF && p.picColors === 0);

export const textures: EffectDef = {
  id: "textures",
  name: "Texture Forge",
  blurb: "Warped noise, marble, cells and wood with relief lighting",
  params: [
    { kind: "choice", key: "style", label: "Style", options: ["Clouds", "Ridged", "Billow", "Marble", "Cells", "Wood"], default: 3 },
    { kind: "range", key: "scale", label: "Scale", min: 0.5, max: 12, default: 3 },
    { kind: "range", key: "octaves", label: "Detail", min: 1, max: 8, step: 1, default: 6, still: true },
    { kind: "range", key: "warp", label: "Warp", min: 0, max: 1.5, default: 0.6 },
    { kind: "range", key: "warp2", label: "Second warp", min: 0, max: 1.5, default: 0.35 },
    { kind: "range", key: "turb", label: "Turbulence", min: 0, max: 2, default: 0.8 },
    { kind: "range", key: "contrast", label: "Contrast", min: 0.3, max: 3, default: 1.2, when: colorsApply },
    { kind: "range", key: "cycles", label: "Color cycles", min: 0.5, max: 4, default: 1, when: colorsApply },
    { kind: "range", key: "phase", label: "Color phase", min: 0, max: 1, default: 0, when: colorsApply, wraps: true },
    { kind: "choice", key: "wrap", label: "Edges", options: ["Clamp", "Repeat", "Mirror"], default: 2, when: colorsApply },
    { kind: "range", key: "rot", label: "Rotation", min: 0, max: 360, step: 1, default: 0, wraps: true },
    { kind: "range", key: "stretch", label: "Stretch", min: 0.25, max: 4, default: 1 },
    { kind: "range", key: "bump", label: "Relief", min: 0, max: 3, default: 0.8 },
    { kind: "range", key: "ox", label: "Offset X", min: -50, max: 50, default: 0, nav: true },
    { kind: "range", key: "oy", label: "Offset Y", min: -50, max: 50, default: 0, nav: true },
    { kind: "text", key: "view", label: "View", default: VIEW_ORIGIN, nav: true },
    // Another effect's picture (docs/pictures.md) and how it's used. The ring varies how the
    // picture is treated, never which picture or the mode.
    { kind: "text", key: "picture", label: "Picture", default: "", keep: true, source: true },
    { kind: "choice", key: "picMode", label: "Mode", options: ["Warp", "Relief", "Blend"], default: 0, keep: true, group: "picture", when: (p) => !!p.picture },
    { kind: "range", key: "distort", label: "Distortion", min: 0, max: 2, default: 1, group: "picture", when: (p) => !!p.picture },
    { kind: "choice", key: "picColors", label: "Colors", options: ["Gradient", "Picture"], default: 0, group: "picture", when: (p) => mode(p) === RELIEF },
    { kind: "range", key: "grain", label: "Grain", min: 0, max: 1, default: 0.25, group: "picture", when: (p) => mode(p) === RELIEF },
    { kind: "choice", key: "blend", label: "Blend", options: ["Overlay", "Multiply", "Screen", "Soft light"], default: 0, group: "picture", when: (p) => mode(p) === BLEND },
    { kind: "range", key: "amount", label: "Amount", min: 0, max: 1, default: 0.6, group: "picture", when: (p) => mode(p) === BLEND },
    ...MOTION_PARAMS,
    motionDial("mEvolve", "Evolve", 4, 0),
    motionDial("mColor", "Color flow", 4, -4, (p) => colorsApply(p) && p.wrap !== 0),
    // Dive (docs/animation.md): doublings per loop into the view's center, worked out on the CPU
    // in the exact view, so the shader never sees it.
    { ...motionDial("mDive", "Dive"), cpu: true },
  ],
  textures: (g, gpu, res): Record<string, WebGLTexture> => {
    const pic = g.params.picture ? gpu.picture(g.params.picture as string, res) : null;
    return pic ? { uPicture: pic } : {};
  },
  variant: (_, t) => ("uPicture" in t ? "PICTURE" : ""),
  // Mid-dive, gestures act on the view as drawn, and the dive's depth is taken back off: a drag
  // moves the texture as far as the pointer moves, and the zoom stays as set.
  nav: {
    hint: "Drag to slide the texture · scroll to zoom in or out forever",
    pan: (p, dx, dy, ctx) => {
      const v = parseView(p.view as string);
      const [tx, ty] = toTexture(p, dx, dy);
      return { view: formatView({ ...panView(dived(v, diveBy(p, ctx?.clock)), -tx, -ty), zoom: v.zoom }) };
    },
    zoom: (p, f, at, ctx) => {
      const v = parseView(p.view as string);
      const shown = dived(v, diveBy(p, ctx?.clock));
      const dz = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, shown.zoom + Math.log2(f))) - shown.zoom;
      const [tx, ty] = toTexture(p, at[0], at[1]);
      return { view: formatView({ ...zoomView(shown, dz, tx, ty), zoom: v.zoom + dz }) };
    },
  },
  uniforms: (g, gpu, clock) => {
    const p = g.params;
    const dz = diveBy(p, clock);
    const key = `${p.view}|${dz}|${p.ox}|${p.oy}|${g.seed}|${p.octaves}|${p.scale}`;
    const hit = cache.get(key);
    if (hit) return hit;

    const v = dived(parseView(p.view as string), dz);
    const [sx, sy] = gpu.seedOffset(g.seed);
    const bx = (p.ox as number) + sx, by = (p.oy as number) + sy;
    const count = Math.round(p.octaves as number) + 1;
    const uOct = new Float32Array(CALLS.length * OCTS * 4);
    CALLS.forEach(([kx, ky], c) => {
      octaveOffsets(v.x + toFixed(bx + kx, v.bits), v.y + toFixed(by + ky, v.bits), v.bits, v.zoom, count, uOct, c * OCTS * 4);
    });

    const n = Math.floor(v.zoom), zs = Math.min(2 ** -v.zoom, 1e30);
    const [rx, ry] = frameTurn(v.zoom);
    const wx = fromFixed(v.x, v.bits) + bx, wy = fromFixed(v.y, v.bits) + by;
    // Marble stripes and wood rings have one fixed size. Zoomed far out they'd alias, so
    // past classic's densest (Scale 12 at zoom 0) their spacing on screen stops shrinking.
    // Only the part that varies across the screen is scaled, so nothing slides at the center.
    const fade = Math.min(1, 40 / (3 * zs * (p.scale as number)));
    const out = {
      uOct,
      uZoom: new Float32Array([v.zoom - n, zs, rx, ry]),
      uWorld: new Float32Array([wx, wy, (3 * wx) % (2 * Math.PI), fade * 3 * zs]),
      uRings: fade * 3,
      uRingPhase: (3 * Math.hypot(wx, wy)) % 1,
    };
    if (cache.size > 48) cache.clear();
    cache.set(key, out);
    return out;
  },
  frag: `
#ifdef MOTION
// Color flow (docs/animation.md): the color phase runs one whole period of the edges per cycle.
float colorPhase() { return u_phase + m_mColor * (u_wrap > 1.5 ? 2.0 : 1.0); }
#define u_phase colorPhase()
#endif
uniform vec4 uOct[36];  // lattice offset of each octave: 4 lookups x 9 octaves, (whole.xy, fraction.zw)
uniform vec4 uZoom;     // x: fraction of the zoom, y: 2^-zoom, zw: (OCT/2)^floor(zoom) as a complex number
uniform vec4 uWorld;    // xy: view center in world units, z: marble phase at the center, w: stripe slope
uniform float uRings;   // wood rings per world unit
uniform float uRingPhase; // wood ring phase at the view center

// The noise lattice repeats every PERIOD cells, so the CPU can reduce any octave's
// offset to a small whole part plus a fraction. Classic textures stay inside one period.
const float PERIOD = 131072.0;
vec2 wrapLattice(vec2 i) { return i - PERIOD * floor((i + PERIOD * 0.5) / PERIOD); }

// gnoise() at whole lattice offset ci plus local point x.
float noiseAt(vec2 ci, vec2 x) {
  vec2 fl = floor(x), f = x - fl, i = ci + fl;
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  vec2 ga = hash22(wrapLattice(i)) * 2.0 - 1.0;
  vec2 gb = hash22(wrapLattice(i + vec2(1.0, 0.0))) * 2.0 - 1.0;
  vec2 gc = hash22(wrapLattice(i + vec2(0.0, 1.0))) * 2.0 - 1.0;
  vec2 gd = hash22(wrapLattice(i + vec2(1.0, 1.0))) * 2.0 - 1.0;
  float va = dot(ga, f);
  float vb = dot(gb, f - vec2(1.0, 0.0));
  float vc = dot(gc, f - vec2(0.0, 1.0));
  float vd = dot(gd, f - vec2(1.0, 1.0));
  return mix(mix(va, vb, u.x), mix(vc, vd, u.x), u.y);
}

// cells() at whole lattice offset ci plus local point p.
float cellsAt(vec2 ci, vec2 p) {
  vec2 fl = floor(p), f = p - fl, i = ci + fl;
  float d1 = 8.0, d2 = 8.0;
  for (int y = -1; y <= 1; y++)
  for (int x = -1; x <= 1; x++) {
    vec2 g = vec2(float(x), float(y));
    vec2 r = g + hash22(wrapLattice(i + g)) - f;
    float d = dot(r, r);
    if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) { d2 = d; }
  }
  return clamp((sqrt(d2) - sqrt(d1)) * 1.5, 0.0, 1.0);
}

#ifdef MOTION
// Evolve (docs/animation.md): the noise moves through a third dimension, two cells per cycle,
// wrapping after 2·p cells; its slice at depth 0 is noiseAt(). Cells' points circle instead.
float noiseSlice(vec2 i, vec2 f, vec2 u, float k, float dz) {
  vec2 o = k * vec2(37.0, 17.0), oz = k * vec2(11.0, 53.0);
  vec2 ia = wrapLattice(i), ib = wrapLattice(i + vec2(1.0, 0.0)), ic = wrapLattice(i + vec2(0.0, 1.0)), id = wrapLattice(i + vec2(1.0, 1.0));
  float va = dot(hash22(ia + o) * 2.0 - 1.0, f) + (hash12(ia + oz) * 2.0 - 1.0) * dz;
  float vb = dot(hash22(ib + o) * 2.0 - 1.0, f - vec2(1.0, 0.0)) + (hash12(ib + oz) * 2.0 - 1.0) * dz;
  float vc = dot(hash22(ic + o) * 2.0 - 1.0, f - vec2(0.0, 1.0)) + (hash12(ic + oz) * 2.0 - 1.0) * dz;
  float vd = dot(hash22(id + o) * 2.0 - 1.0, f - vec2(1.0, 1.0)) + (hash12(id + oz) * 2.0 - 1.0) * dz;
  return mix(mix(va, vb, u.x), mix(vc, vd, u.x), u.y);
}
float noiseAt3(vec2 ci, vec2 x) {
  vec2 fl = floor(x), f = x - fl, i = ci + fl;
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  float z = 2.0 * m_mEvolve, period = 2.0 * p_mEvolve;
  float k0 = mod(floor(z), period), fz = z - floor(z);
  float uz = fz * fz * fz * (fz * (fz * 6.0 - 15.0) + 10.0);
  return mix(noiseSlice(i, f, u, k0, fz), noiseSlice(i, f, u, mod(k0 + 1.0, period), fz - 1.0), uz);
}
float cellsAt3(vec2 ci, vec2 p) {
  vec2 fl = floor(p), f = p - fl, i = ci + fl;
  float d1 = 8.0, d2 = 8.0;
  for (int y = -1; y <= 1; y++)
  for (int x = -1; x <= 1; x++) {
    vec2 g = vec2(float(x), float(y));
    vec2 wl = wrapLattice(i + g);
    float h = hash12(wl);
    vec2 r = g + hash22(wl) + 0.2 * (vec2(cos(TAU * (m_mEvolve + h)), sin(TAU * (m_mEvolve + h))) - vec2(cos(TAU * h), sin(TAU * h))) - f;
    float d = dot(r, r);
    if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) { d2 = d; }
  }
  return clamp((sqrt(d2) - sqrt(d1)) * 1.5, 0.0, 1.0);
}
#define noiseAt(ci, x) noiseAt3(ci, x)
#define cellsAt(ci, p) cellsAt3(ci, p)
#endif
// A texture-space offset in units of the coarsest visible octave.
vec2 toOct0(vec2 v) { return exp2(-uZoom.x) * vec2(uZoom.z * v.x - uZoom.w * v.y, uZoom.w * v.x + uZoom.z * v.y); }

// The octave loops below (and the relief loop in main) run to a count only known at run
// time, so the shader compiler keeps them as loops instead of unrolling every copy. The
// unrolled shader took about 1.3 s to compile on Direct3D, freezing the first visit.

// Octave j's weight. As the zoom passes through each doubling the coarsest octave fades
// out and one more fine octave fades in; at a whole zoom this is the classic 0.5^(j+1).
float octWeight(int j, int oct) {
  float w = exp2(uZoom.x - float(j) - 1.0);
  if (j == 0) w *= 1.0 - uZoom.x;
  if (j == oct) w *= uZoom.x;
  return w;
}

float fbmW(int c, vec2 t, int oct) {
  float s = 0.0, v = 0.0;
  for (int j = 0; j <= oct; j++) {
    float w = octWeight(j, oct);
    vec4 o = uOct[c * 9 + j];
    s += w * noiseAt(o.xy, o.zw + t);
    v += w * w;
    t = OCT * t;
  }
  // The same contrast at every zoom, and exactly the classic sum at whole zooms.
  return s * sqrt((1.0 - pow(0.25, float(oct))) / 3.0 / v);
}
float ridgedW(int c, vec2 t, int oct) {
  float s = 0.0, norm = 0.0;
  for (int j = 0; j <= oct; j++) {
    float w = octWeight(j, oct);
    vec4 o = uOct[c * 9 + j];
    float n = 1.0 - abs(noiseAt(o.xy, o.zw + t) * 1.4);
    s += w * n * n;
    norm += w;
    t = OCT * t;
  }
  return s / max(norm, 1e-4);
}
float billowW(int c, vec2 t, int oct) {
  float s = 0.0, norm = 0.0;
  for (int j = 0; j <= oct; j++) {
    float w = octWeight(j, oct);
    vec4 o = uOct[c * 9 + j];
    s += w * abs(noiseAt(o.xy, o.zw + t)) * 1.8;
    norm += w;
    t = OCT * t;
  }
  return s / max(norm, 1e-4);
}

// sp: point on screen in texture units. Warps are measured on screen, so they look the
// same at every zoom. With a picture, dOut is the warp field there, which bends the picture.
float height(vec2 sp
#ifdef PICTURE
  , out vec2 dOut
#endif
) {
  int oct = int(u_octaves + 0.5);
  vec2 t = toOct0(sp);
  vec2 q = vec2(fbmW(0, t, oct), fbmW(1, t, oct));
  vec2 tr = t + toOct0(4.0 * q * u_warp);
  vec2 r = vec2(fbmW(2, tr, oct), fbmW(3, tr, oct));
  vec2 d = u_warp2 * 4.0 * r;
#ifdef PICTURE
  dOut = 4.0 * (u_warp * q + u_warp2 * r);
#endif
  vec2 tp = t + toOct0(d);
  if (u_style < 0.5) return fbmW(0, tp, oct) * 1.4 + 0.5;
  if (u_style < 1.5) return ridgedW(0, tp, oct);
  if (u_style < 2.5) return billowW(0, tp, oct);
  float n = fbmW(0, tp, oct);
  // Marble and wood bend a pattern of one fixed size, which is flat when zoomed far in:
  // there the turbulence carries them.
  if (u_style < 3.5) return 0.5 + 0.5 * sin(uWorld.z + uWorld.w * (sp.x + d.x) + n * u_turb * 10.0);
  if (u_style < 4.5) {
    // Cells have one size too, so crossfade them with the next octave's as the zoom goes by.
    vec2 tc = tp + toOct0(vec2(n * u_turb));
    return mix(cellsAt(uOct[0].xy, uOct[0].zw + tc), cellsAt(uOct[1].xy, uOct[1].zw + OCT * tc), uZoom.x);
  }
  // Distance from the world origin, measured from the view center's.
  vec2 w = sp + d;
  float r0 = length(uWorld.xy);
  float dr = uZoom.y <= 1.0 ? length(uWorld.xy + uZoom.y * w) - r0 : uZoom.y * length(uWorld.xy / uZoom.y + w) - r0;
  return fract(uRingPhase + dr * uRings + n * u_turb * 2.0);
}

#ifdef PICTURE
uniform sampler2D uPicture; // another effect's picture, mirrored past its edges
const float PIC_WARP = 0.25; // the warp field, in texture units, to picture displacement

// A texture-space offset back to image uv: undoes main()'s scale, stretch and rotation.
vec2 texToUv(vec2 v) {
  vec2 a = transpose(rot2(radians(u_rot))) * (v / (vec2(1.0, u_stretch) * u_scale));
  return a / vec2(uRes.x / uRes.y, 1.0);
}
float luma(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
// The pattern s laid over the picture b: Overlay, Multiply, Screen, Soft light (W3C's).
vec3 blendOp(vec3 b, vec3 s) {
  if (u_blend < 0.5) return mix(2.0 * b * s, 1.0 - 2.0 * (1.0 - b) * (1.0 - s), step(0.5, b));
  if (u_blend < 1.5) return b * s;
  if (u_blend < 2.5) return 1.0 - (1.0 - b) * (1.0 - s);
  vec3 D = mix(((16.0 * b - 12.0) * b + 4.0) * b, sqrt(b), step(0.25, b));
  return mix(b - (1.0 - 2.0 * s) * b * (1.0 - b), b + (2.0 * s - 1.0) * (D - b), step(0.5, s));
}

void main() {
  vec2 sp = aspectUv();
  sp = rot2(radians(u_rot)) * sp;
  sp = sp * vec2(1.0, u_stretch) * u_scale;
  float e = pxSize() * u_scale * 1.5;
  vec2 offs[3] = vec2[3](vec2(0.0), vec2(e, 0.0), vec2(0.0, e));
  // Each height sample also reads the picture where the warp field takes it, so Relief has
  // the picture's brightness a pixel away for its normal.
  float hs[3];
  vec3 pc[3];
  int samples = u_bump > 0.001 ? 3 : 1;
  bool relief = abs(u_picMode - 1.0) < 0.5;
  for (int i = 0; i < samples; i++) {
    vec2 d;
    float hn = height(sp + offs[i], d);
    pc[i] = texture(uPicture, fragUv() + texToUv(offs[i] + PIC_WARP * u_distort * d)).rgb;
    hs[i] = relief ? luma(pc[i]) + u_grain * (hn - 0.5) : hn;
  }
  float h = hs[0];
  vec3 c = u_picMode < 0.5 || (relief && u_picColors > 0.5)
    ? pc[0]
    : grad(wrapT(((h - 0.5) * u_contrast + 0.5) * u_cycles + u_phase, u_wrap));

  if (u_bump > 0.001) {
    float hx = hs[1] - h;
    float hy = hs[2] - h;
    vec3 N = normalize(vec3(-hx / e * u_bump * 0.05, -hy / e * u_bump * 0.05, 1.0));
    vec3 L = normalize(vec3(-0.5, 0.6, 0.65));
    float diff = max(dot(N, L), 0.0) / L.z;
    float spec = pow(max(dot(N, normalize(L + vec3(0.0, 0.0, 1.0))), 0.0), 40.0);
    c = c * mix(1.0, clamp(diff, 0.0, 1.6), clamp(u_bump, 0.0, 1.0)) + spec * 0.25 * clamp(u_bump, 0.0, 1.0);
  }
  // Blend: the classic pattern, colored and lit, over the bare picture.
  if (u_picMode > 1.5) c = mix(pc[0], blendOp(pc[0], clamp(c, 0.0, 1.0)), u_amount);
  fragColor = vec4(c, 1.0);
}
#else
void main() {
  vec2 sp = aspectUv();
  sp = rot2(radians(u_rot)) * sp;
  sp = sp * vec2(1.0, u_stretch) * u_scale;
  // Relief needs two more heights a pixel away. One call site in a loop, not three.
  float e = pxSize() * u_scale * 1.5;
  vec2 offs[3] = vec2[3](vec2(0.0), vec2(e, 0.0), vec2(0.0, e));
  float hs[3];
  int samples = u_bump > 0.001 ? 3 : 1;
  for (int i = 0; i < samples; i++) hs[i] = height(sp + offs[i]);
  float h = hs[0];
  float t = (h - 0.5) * u_contrast + 0.5;
  vec3 c = grad(wrapT(t * u_cycles + u_phase, u_wrap));

  if (u_bump > 0.001) {
    float hx = hs[1] - h;
    float hy = hs[2] - h;
    vec3 N = normalize(vec3(-hx / e * u_bump * 0.05, -hy / e * u_bump * 0.05, 1.0));
    vec3 L = normalize(vec3(-0.5, 0.6, 0.65));
    float diff = max(dot(N, L), 0.0) / L.z;
    float spec = pow(max(dot(N, normalize(L + vec3(0.0, 0.0, 1.0))), 0.0), 40.0);
    c = c * mix(1.0, clamp(diff, 0.0, 1.6), clamp(u_bump, 0.0, 1.0)) + spec * 0.25 * clamp(u_bump, 0.0, 1.0);
  }
  fragColor = vec4(c, 1.0);
}
#endif
`,
};
