import { motionDial, MOTION_PARAMS } from "../engine/motion";
import type { EffectDef } from "../engine/types";

export const gradientLab: EffectDef = {
  id: "gradient",
  name: "Gradient Lab",
  blurb: "Shaped, swirled and distorted color sweeps",
  params: [
    { kind: "choice", key: "shape", label: "Shape", options: ["Linear", "Radial", "Angular", "Diamond", "Square", "Wave", "Star"], default: 2 },
    { kind: "range", key: "angle", label: "Angle", min: 0, max: 360, step: 1, default: 30, wraps: true },
    { kind: "range", key: "scale", label: "Scale", min: 0.2, max: 3, default: 1 },
    { kind: "range", key: "twist", label: "Twist", min: -12, max: 12, default: 2.5 },
    { kind: "range", key: "repeats", label: "Repeats", min: 0.25, max: 8, default: 2 },
    { kind: "range", key: "offset", label: "Offset", min: 0, max: 1, default: 0, wraps: true },
    { kind: "choice", key: "wrap", label: "Edges", options: ["Clamp", "Repeat", "Mirror"], default: 2 },
    { kind: "range", key: "distort", label: "Distort", min: 0, max: 1.5, default: 0.25 },
    { kind: "range", key: "freq", label: "Frequency", min: 1, max: 16, step: 1, default: 5, still: true },
    { kind: "range", key: "cx", label: "Center X", min: -1, max: 1, default: 0, nav: true },
    { kind: "range", key: "cy", label: "Center Y", min: -0.5, max: 0.5, default: 0, nav: true },
    ...MOTION_PARAMS,
    motionDial("mFlow", "Flow", 4, -4, (p) => p.wrap !== 0),
    motionDial("mEvolve", "Evolve", 4, 0),
  ],
  nav: {
    hint: "Drag to move the center · scroll to scale",
    pan: (p, dx, dy) => ({
      cx: Math.max(-1, Math.min(1, (p.cx as number) + dx)),
      cy: Math.max(-0.5, Math.min(0.5, (p.cy as number) + dy)),
    }),
    zoom: (p, f) => ({ scale: Math.max(0.2, Math.min(3, (p.scale as number) / f)) }),
  },
  frag: `
#ifdef MOTION
// Flow and Evolve (docs/animation.md): the bands travel one whole period of the edges per cycle,
// and the distortion moves through a third dimension of its noise.
float flowOffset() { return u_offset + m_mFlow * (u_wrap > 1.5 ? 2.0 : 1.0); }
#define u_offset flowOffset()
#define fbm(p, oct) fbm3(p, oct, 2.0 * m_mEvolve, 2.0 * p_mEvolve)
#endif
void main() {
  vec2 p = aspectUv() - vec2(u_cx, u_cy);
  p = rot2(radians(u_angle)) * p;
  p /= u_scale;
  float r = length(p);
  p = rot2(r * u_twist) * p;
  float ang = atan(p.y, p.x) / TAU + 0.5;
  float t;
  if (u_shape < 0.5)      t = p.x + 0.5;
  else if (u_shape < 1.5) t = r * 2.0;
  else if (u_shape < 2.5) t = ang;
  else if (u_shape < 3.5) t = (abs(p.x) + abs(p.y)) * 2.0;
  else if (u_shape < 4.5) t = max(abs(p.x), abs(p.y)) * 2.0;
  else if (u_shape < 5.5) t = p.x + 0.5 + sin(p.y * u_freq * 3.0) * 0.12;
  else                    t = r * 2.0 * (1.0 + 0.25 * sin(atan(p.y, p.x) * u_freq));
  t += fbm(p * 3.0 + seedOff(), 5) * u_distort;
  t = wrapT(t * u_repeats + u_offset, u_wrap);
  fragColor = vec4(grad(t), 1.0);
}
`,
};
