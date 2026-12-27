import { motionDial, MOTION_PARAMS } from "../engine/motion";
import type { EffectDef } from "../engine/types";

export const spheroids: EffectDef = {
  id: "spheroids",
  name: "Spheroid Forge",
  blurb: "Lit, glassy, gradient-mapped orbs",
  params: [
    { kind: "range", key: "count", label: "Count", min: 1, max: 48, step: 1, default: 14, still: true },
    { kind: "choice", key: "layout", label: "Layout", options: ["Scatter", "Grid", "Orbit", "Cluster"], default: 0 },
    { kind: "range", key: "size", label: "Size", min: 0.2, max: 2.5, default: 1 },
    { kind: "range", key: "sizeVar", label: "Size variance", min: 0, max: 0.9, default: 0.5 },
    { kind: "range", key: "spin", label: "Orbit spin", min: 0, max: 360, step: 1, default: 0, wraps: true },
    { kind: "choice", key: "colorMode", label: "Coloring", options: ["Per orb", "Shade map", "Iridescent", "Sequence"], default: 0 },
    { kind: "range", key: "lightAz", label: "Light angle", min: 0, max: 360, step: 1, default: 135, wraps: true },
    { kind: "range", key: "lightEl", label: "Light height", min: 5, max: 85, step: 1, default: 45 },
    { kind: "range", key: "ambient", label: "Ambient", min: 0, max: 0.8, default: 0.18 },
    { kind: "range", key: "spec", label: "Highlight", min: 0, max: 2, default: 0.9 },
    { kind: "range", key: "shine", label: "Gloss", min: 2, max: 200, default: 48 },
    { kind: "range", key: "rim", label: "Rim glow", min: 0, max: 1.5, default: 0.35 },
    { kind: "range", key: "glass", label: "Glass", min: 0, max: 1, default: 0 },
    { kind: "range", key: "refract", label: "Refraction", min: 0, max: 1.5, default: 0.6 },
    { kind: "range", key: "shadow", label: "Shadow", min: 0, max: 1, default: 0.6 },
    { kind: "choice", key: "bgMode", label: "Background", options: ["Gradient", "Solid", "Black"], default: 0 },
    { kind: "color", key: "bgColor", label: "Backdrop color", default: [0.07, 0.07, 0.1] },
    { kind: "range", key: "bgDim", label: "Backdrop dim", min: 0, max: 1, default: 0.65 },
    ...MOTION_PARAMS,
    motionDial("mFloat", "Float"),
    motionDial("mLight", "Light circles"),
  ],
  nav: {
    hint: "Drag to move the light · scroll to resize orbs",
    pan: (p, dx, dy) => ({
      lightAz: (((p.lightAz as number) + dx * 240) % 360 + 360) % 360,
      lightEl: Math.max(5, Math.min(85, (p.lightEl as number) + dy * 120)),
    }),
    zoom: (p, f) => ({ size: Math.max(0.2, Math.min(2.5, (p.size as number) * f)) }),
  },
  frag: `
#ifdef MOTION
// Light circles (docs/animation.md): the light goes round, one turn per cycle.
float lightAzNow() { return u_lightAz + 360.0 * m_mLight; }
#define u_lightAz lightAzNow()
#endif
const int MAXS = 48;

vec3 bgAt(vec2 p) {
  if (u_bgMode < 0.5) return grad(clamp(p.y + 0.5, 0.0, 1.0) * 0.8 + 0.1) * (1.0 - u_bgDim);
  if (u_bgMode < 1.5) return u_bgColor;
  return vec3(0.0);
}

// Placement of orb i: center, radius, depth (higher = nearer).
void orb(int i, int n, float aspect, out vec2 c, out float rad, out float hz) {
  float fi = float(i);
  float g = ceil(sqrt(float(n)));
  vec2 h = hash22(vec2(fi * 7.13 + uSeed, fi * 3.71 - uSeed * 1.3));
  float h3 = hash12(vec2(fi + uSeed * 0.37, 9.1));
  hz = hash12(vec2(fi * 1.9, uSeed + 5.3));
  float base;
  if (u_layout < 0.5) {
    c = (h - 0.5) * vec2(aspect, 1.0) * 0.9;
    base = 0.13;
  } else if (u_layout < 1.5) {
    vec2 cell = vec2(mod(fi, g), floor(fi / g));
    c = ((cell + 0.5) / g - 0.5) * 0.9;
    base = 0.42 / g;
    hz = fi / float(n);
  } else if (u_layout < 2.5) {
    float a = fi / float(n) * TAU + radians(u_spin);
    c = vec2(cos(a), sin(a)) * 0.3;
    base = clamp(0.9 / float(n), 0.03, 0.16);
    hz = sin(a) * 0.5 + 0.5;
  } else {
    float a = h.y * TAU;
    c = vec2(cos(a), sin(a)) * sqrt(h.x) * 0.28;
    base = 0.1;
    hz = 1.0 - length(c);
  }
#ifdef MOTION
  // Float: each orb drifts round a small path of its own, at 1 or 2 times the speed, starting
  // where it sits.
  float fk = 1.0 + floor(hash11(fi * 5.3 + uSeed) * 2.0);
  float fh = hash11(fi * 2.1 + uSeed);
  float fr = 0.04 * (0.5 + hash11(fi * 8.7 + 1.3));
  c += fr * (vec2(cos(TAU * (fk * m_mFloat + fh)), sin(TAU * (fk * m_mFloat + fh))) - vec2(cos(TAU * fh), sin(TAU * fh)));
#endif
  rad = base * u_size * (1.0 - u_sizeVar * h3);
}

void main() {
  vec2 p = aspectUv();
  float aspect = uRes.x / uRes.y;
  float az = radians(u_lightAz), el = radians(u_lightEl);
  vec3 L = normalize(vec3(cos(az) * cos(el), sin(az) * cos(el), sin(el)));
  vec3 H = normalize(L + vec3(0.0, 0.0, 1.0));
  int n = int(u_count + 0.5);
  vec2 c; float rad; float hz;

  // Pass 1: soft drop shadows cast away from the light onto the backdrop.
  float shade = 0.0;
  for (int i = 0; i < MAXS; i++) {
    if (i >= n) break;
    orb(i, n, aspect, c, rad, hz);
    vec2 so = -L.xy * rad * 0.7 * (1.0 - L.z * 0.5);
    float sd = length(p - c - so) / rad;
    shade = max(shade, (1.0 - smoothstep(0.6, 1.25, sd)) * u_shadow);
  }
  vec3 col = bgAt(p) * (1.0 - shade * 0.75);

  // Pass 2: nearest orb wins; edges are antialiased against what's behind.
  float bestZ = -1.0;
  for (int i = 0; i < MAXS; i++) {
    if (i >= n) break;
    orb(i, n, aspect, c, rad, hz);
    vec2 d = (p - c) / rad;
    float q = dot(d, d);
    if (q < 1.0 && hz > bestZ) {
      bestZ = hz;
      float fi = float(i);
      vec3 N = vec3(d, sqrt(max(0.0, 1.0 - q)));
      float diff = max(dot(N, L), 0.0);
      float spec = pow(max(dot(N, H), 0.0), u_shine) * u_spec;
      float rim = pow(1.0 - N.z, 3.0) * u_rim;
      vec3 base3;
      if (u_colorMode < 0.5)      base3 = grad(hash12(vec2(fi, uSeed + 2.0)));
      else if (u_colorMode < 1.5) base3 = grad(diff * 0.9 + 0.05);
      else if (u_colorMode < 2.5) base3 = grad(fract(atan(N.y, N.x) / TAU + 0.5 + N.z * 0.5));
      else                        base3 = grad(fi / max(1.0, float(n - 1)));
      vec3 sc = base3 * (u_ambient + diff * (1.0 - u_ambient)) + rim * grad(1.0 - N.z);
      vec3 glassy = bgAt(p - N.xy * rad * u_refract) * mix(vec3(1.0), base3, 0.6) + rim * 0.5;
      sc = mix(sc, glassy, u_glass) + vec3(spec);
      float edge = 1.0 - smoothstep(1.0 - 2.5 * pxSize() / rad, 1.0, sqrt(q));
      col = mix(col, sc, edge);
    }
  }
  fragColor = vec4(col, 1.0);
}
`,
};
