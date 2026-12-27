import { motionDial, MOTION_PARAMS } from "../engine/motion";
import type { EffectDef } from "../engine/types";

export const fractals: EffectDef = {
  id: "fractals",
  name: "Fractal Forge",
  blurb: "Mandelbrot, Julia, Burning Ship and Tricorn sets",
  params: [
    { kind: "choice", key: "type", label: "Set", options: ["Mandelbrot", "Burning Ship", "Tricorn"], default: 0 },
    { kind: "choice", key: "julia", label: "Julia mode", options: ["Off", "On"], default: 0 },
    { kind: "range", key: "power", label: "Power", min: 2, max: 6, step: 1, default: 2, still: true },
    { kind: "range", key: "iter", label: "Iterations", min: 50, max: 1500, step: 1, default: 300, still: true },
    { kind: "range", key: "jr", label: "Julia real", min: -1.5, max: 1.5, default: -0.8 },
    { kind: "range", key: "ji", label: "Julia imag", min: -1.5, max: 1.5, default: 0.156 },
    { kind: "range", key: "cycles", label: "Color cycles", min: 0.2, max: 8, default: 1.5 },
    { kind: "range", key: "phase", label: "Color phase", min: 0, max: 1, default: 0, wraps: true },
    { kind: "choice", key: "wrap", label: "Bands", options: ["Clamp", "Repeat", "Mirror"], default: 2 },
    { kind: "choice", key: "inside", label: "Interior", options: ["Black", "Trap glow", "Palette"], default: 1 },
    { kind: "range", key: "trapMix", label: "Orbit trap", min: 0, max: 1, default: 0.2 },
    { kind: "range", key: "rot", label: "Rotation", min: 0, max: 360, step: 1, default: 0, wraps: true },
    { kind: "range", key: "cx", label: "Center X", min: -2.5, max: 2.5, default: -0.5, nav: true },
    { kind: "range", key: "cy", label: "Center Y", min: -2.5, max: 2.5, default: 0, nav: true },
    { kind: "range", key: "zoom", label: "Zoom (log₂)", min: -1, max: 17, default: 0, nav: true },
    ...MOTION_PARAMS,
    motionDial("mColor", "Color flow", 4, -4, (p) => p.wrap !== 0),
    motionDial("mOrbit", "Orbit", 4, -4, (p) => p.julia === 1),
  ],
  nav: {
    hint: "Drag to pan · scroll to zoom into the cursor",
    pan: (p, dx, dy) => {
      const s = 3 / Math.pow(2, p.zoom as number);
      const a = ((p.rot as number) * Math.PI) / 180;
      const rx = dx * Math.cos(a) - dy * Math.sin(a);
      const ry = dx * Math.sin(a) + dy * Math.cos(a);
      return { cx: (p.cx as number) - rx * s, cy: (p.cy as number) - ry * s };
    },
    zoom: (p, f, at) => {
      const z = Math.max(-1, Math.min(17, (p.zoom as number) + Math.log2(f)));
      const real = Math.pow(2, z - (p.zoom as number)); // clamped factor actually applied
      const s = 3 / Math.pow(2, p.zoom as number);
      const a = ((p.rot as number) * Math.PI) / 180;
      const ax = at[0] * Math.cos(a) - at[1] * Math.sin(a);
      const ay = at[0] * Math.sin(a) + at[1] * Math.cos(a);
      // Keep the point under the cursor fixed while zooming.
      const k = s * (1 - 1 / real);
      return { zoom: z, cx: (p.cx as number) + ax * k, cy: (p.cy as number) + ay * k };
    },
  },
  frag: `
#ifdef MOTION
// Color flow and Orbit (docs/animation.md): the colors run one whole period of the bands per
// cycle, and the Julia point goes round a small circle that starts where it's set.
float phaseNow() { return u_phase + m_mColor * (u_wrap > 1.5 ? 2.0 : 1.0); }
float jrNow() { return u_jr + 0.03 * (cos(TAU * m_mOrbit) - 1.0); }
float jiNow() { return u_ji + 0.03 * sin(TAU * m_mOrbit); }
#define u_phase phaseNow()
#define u_jr jrNow()
#define u_ji jiNow()
#endif
vec2 cmul(vec2 a, vec2 b) { return vec2(a.x * b.x - a.y * b.y, a.x * b.y + a.y * b.x); }

void main() {
  vec2 p = rot2(radians(u_rot)) * aspectUv();
  vec2 pos = vec2(u_cx, u_cy) + p * 3.0 / exp2(u_zoom);
  vec2 z, c;
  if (u_julia > 0.5) { z = pos; c = vec2(u_jr, u_ji); } else { z = vec2(0.0); c = pos; }
  int maxIt = int(u_iter + 0.5);
  int pw = int(u_power + 0.5);
  float trap = 1e9;
  float m2 = 0.0;
  int i;
  for (i = 0; i < 1500; i++) {
    if (i >= maxIt) break;
    if (u_type > 0.5 && u_type < 1.5) z = abs(z);
    else if (u_type > 1.5) z.y = -z.y;
    vec2 zp = z;
    for (int k = 1; k < 6; k++) { if (k >= pw) break; zp = cmul(zp, z); }
    z = zp + c;
    m2 = dot(z, z);
    trap = min(trap, min(abs(z.x), abs(z.y)) + abs(length(z) - 0.5) * 0.25);
    if (m2 > 256.0) break;
  }
  vec3 col;
  float trapT = clamp(1.0 - pow(trap, 0.35), 0.0, 1.0);
  if (i >= maxIt) {
    if (u_inside < 0.5)      col = vec3(0.0);
    else if (u_inside < 1.5) col = grad(wrapT(trapT * u_cycles + u_phase, u_wrap)) * trapT;
#ifndef MOTION
    else                     col = grad(u_phase);
#endif
#ifdef MOTION
    else                     col = grad(wrapT(u_phase, u_wrap));
#endif
  } else {
    float sn = float(i) + 1.0 - log(log(sqrt(m2))) / log(float(pw));
    float t = sqrt(max(sn, 0.0)) / 8.0;
    t = mix(t, trapT, u_trapMix);
    col = grad(wrapT(t * u_cycles + u_phase, u_wrap));
  }
  fragColor = vec4(col, 1.0);
}
`,
};
