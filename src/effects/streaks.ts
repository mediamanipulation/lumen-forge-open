import { motionDial, MOTION_PARAMS } from "../engine/motion";
import type { EffectDef } from "../engine/types";

/**
 * Signal Rain: a smeared-video texture. Thin vertical lines sit in columns whose
 * density drifts across the frame. Each line breaks into ragged dashes, wobbles
 * sideways a little, and carries a dark halo like an oversharpened signal. Behind them
 * is a vertically stretched blotchy backdrop with optional compression blocks,
 * posterization and screen lines.
 */
export const streaks: EffectDef = {
  id: "streaks",
  name: "Signal Rain",
  blurb: "Smeared video streaks, dashes and halos",
  params: [
    { kind: "range", key: "columns", label: "Columns", min: 20, max: 400, step: 1, default: 85, still: true },
    { kind: "range", key: "density", label: "Density", min: 0, max: 1, default: 0.52 },
    { kind: "range", key: "clump", label: "Density drift", min: 0, max: 1, default: 0.7 },
    { kind: "range", key: "width", label: "Line width", min: 0.3, max: 2.5, default: 1.5 },
    { kind: "range", key: "dashFreq", label: "Dash rate", min: 0.5, max: 30, default: 3.5 },
    { kind: "range", key: "gaps", label: "Gaps", min: 0, max: 0.9, default: 0.48 },
    { kind: "range", key: "ragged", label: "Ragged edges", min: 0, max: 1, default: 0.8 },
    { kind: "range", key: "wobble", label: "Wobble", min: 0, max: 1, default: 0.5 },
    { kind: "range", key: "halo", label: "Halo size", min: 0, max: 1, default: 0.45 },
    { kind: "range", key: "haloDark", label: "Halo darkness", min: 0, max: 1, default: 0.7 },
    { kind: "range", key: "bgLevel", label: "Backdrop", min: 0, max: 1, default: 0.75 },
    { kind: "range", key: "blocks", label: "Blockiness", min: 0, max: 1, default: 0.4 },
    { kind: "range", key: "pixel", label: "Pixelate", min: 0, max: 1, default: 0.55 },
    { kind: "range", key: "levels", label: "Posterize", min: 0, max: 12, step: 1, default: 0, still: true },
    { kind: "range", key: "scan", label: "Screen lines", min: 0, max: 1, default: 0.12 },
    { kind: "range", key: "angle", label: "Angle", min: -90, max: 90, step: 1, default: 0, wraps: true },
    { kind: "range", key: "scale", label: "Scale", min: 0.5, max: 4, default: 1, nav: true },
    { kind: "range", key: "ox", label: "Offset X", min: -50, max: 50, default: 0, nav: true },
    { kind: "range", key: "oy", label: "Offset Y", min: -50, max: 50, default: 0, nav: true },
    ...MOTION_PARAMS,
    motionDial("mFall", "Fall"),
    motionDial("mFlicker", "Flicker"),
  ],
  nav: {
    hint: "Drag to slide the streaks · scroll to scale",
    pan: (p, dx, dy) => ({
      ox: Math.max(-50, Math.min(50, (p.ox as number) - dx * (p.scale as number))),
      oy: Math.max(-50, Math.min(50, (p.oy as number) - dy * (p.scale as number))),
    }),
    zoom: (p, f) => ({ scale: Math.max(0.5, Math.min(4, (p.scale as number) / f)) }),
  },
  frag: `
#ifdef MOTION
// Fall (docs/animation.md): gnoise() whose lattice repeats along x every period cells from base,
// so a column's dashes can run a whole period per cycle and come back. Inside one period it is
// gnoise() exactly.
float gnoiseWrapX(vec2 q, float base, float period) {
  vec2 i = floor(q), f = fract(q);
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  float x0 = base + mod(i.x - base, period), x1 = base + mod(i.x + 1.0 - base, period);
  float va = dot(hash22(vec2(x0, i.y)) * 2.0 - 1.0, f);
  float vb = dot(hash22(vec2(x1, i.y)) * 2.0 - 1.0, f - vec2(1.0, 0.0));
  float vc = dot(hash22(vec2(x0, i.y + 1.0)) * 2.0 - 1.0, f - vec2(0.0, 1.0));
  float vd = dot(hash22(vec2(x1, i.y + 1.0)) * 2.0 - 1.0, f - vec2(1.0, 1.0));
  return mix(mix(va, vb, u.x), mix(vc, vd, u.x), u.y);
}
#endif
void main() {
  // Pixelate first, so every layer shares one coarse grid and edges come out stepped,
  // like low-resolution video blown up. Sized against image height, so exports match.
  vec2 uv = aspectUv();
  float ps = u_pixel / 110.0;
  if (ps > 0.0005) uv = (floor(uv / ps) + 0.5) * ps;
  vec2 p = rot2(radians(u_angle)) * uv;
  p = p * u_scale + vec2(u_ox, u_oy) + seedOff();

  // Slight sideways wobble along the direction of fall.
  float wob = gnoise(vec2(p.y * 5.0, p.x * 0.7)) * u_wobble * 0.6 / u_columns;
  float x = (p.x + wob) * u_columns;
  float cid = floor(x);
  float fx = fract(x);
  float aa = max(pxSize(), ps * 0.15) * u_scale * u_columns * 1.1; // edge softness, in column units

  float line = 0.0, halo = 0.0, bright = 0.0;
  // Check neighbouring columns too, so wide lines and halos cross cell borders.
  for (int k = -2; k <= 2; k++) {
    float id = cid + float(k);
    float h1 = hash11(id * 0.371 + 1.3);
    float h2 = hash11(id * 1.713 + 7.1);
    float h3 = hash11(id * 2.917 + 3.3);
    float h4 = hash11(id * 0.613 + 9.7);
    // Density drifts slowly across the frame: sparse in places, dense in others.
    float dens = clamp(u_density + gnoise(vec2(id / u_columns * 2.5, 3.1)) * u_clump * 1.6, 0.0, 1.0);
    if (h1 > dens) continue;

    // Dashes: two octaves of noise along the column, thresholded.
    float yy = p.y * mix(0.6, 1.7, h3) * u_dashFreq + id * 13.7;
#ifndef MOTION
    float n = gnoise(vec2(yy, id * 0.73)) + 0.5 * gnoise(vec2(yy * 2.3, id * 1.91));
#endif
#ifdef MOTION
    // Fall: the column's pattern repeats every fd along it, from below the lowest part on screen
    // (fd longer than all of it, and a multiple of 10 so 2.3·fd and 7·fd are whole), and runs fk
    // whole repeats per cycle. Frame 0 sees exactly the still pattern.
    float fm = mix(0.6, 1.7, h3) * u_dashFreq;
    float fhalf = (u_scale * 0.5 * sqrt(uRes.x * uRes.x / (uRes.y * uRes.y) + 1.0) + ps + 0.05) * fm;
    float f0 = floor((u_oy + seedOff().y) * fm + id * 13.7 - fhalf - 1.0);
    float fd = 10.0 * ceil((2.0 * fhalf + 3.0) / 10.0);
    float fk = 1.0 + floor(h4 * 3.0);
    yy += fd * fract(fk * m_mFall);
    float n = gnoiseWrapX(vec2(yy, id * 0.73), f0, fd) + 0.5 * gnoiseWrapX(vec2(yy * 2.3, id * 1.91), floor(2.3 * f0), 2.3 * fd);
    // Flicker: the column's brightness and halo swell and fade, from their values as set.
    float lk = 1.0 + floor(hash11(id * 3.37 + 2.9) * 3.0);
    float lh = hash11(id * 5.11 + 0.7);
    float flick = max(0.0, 1.0 + 0.6 * (sin(TAU * (lk * m_mFlicker + lh)) - sin(TAU * lh)));
#endif
    float s = n * 0.6 + 0.5;
    float dashAa = 0.02 + aa * 0.05;
    float on = smoothstep(u_gaps - dashAa, u_gaps + dashAa, s);
    float haloOn = smoothstep(u_gaps - 0.08, u_gaps + 0.02, s);

    float w = mix(0.09, 0.3, h2) * u_width;
#ifndef MOTION
    w *= 1.0 + 0.45 * u_ragged * gnoise(vec2(yy * 7.0, id * 3.1));
#endif
#ifdef MOTION
    w *= 1.0 + 0.45 * u_ragged * gnoiseWrapX(vec2(yy * 7.0, id * 3.1), floor(7.0 * f0), 7.0 * fd);
#endif
    w = max(w, 0.0);
    float cx = float(k) + 0.5 + (h3 - 0.5) * 0.5;
    float d = abs(fx - cx);

    float l = (1.0 - smoothstep(w - aa, w + aa, d)) * on;
    float hw = w + u_halo * 0.55 + aa;
    float hl = (1.0 - smoothstep(w, hw, d)) * haloOn;
#ifdef MOTION
    hl *= flick;
#endif
#ifndef MOTION
    if (l > line) { line = l; bright = mix(0.55, 1.0, h4); }
#endif
#ifdef MOTION
    if (l > line) { line = l; bright = clamp(mix(0.55, 1.0, h4) * flick, 0.0, 1.0); }
#endif
    halo = max(halo, hl);
  }

  // Backdrop: soft blotches stretched along the fall, with optional compression blocks.
  vec2 bp = p * vec2(1.6, 0.45);
  float bg = fbm(bp * 2.0, 4) * 1.5 + 0.5;
  vec2 bq = floor(p * vec2(u_columns * 0.12, u_columns * 0.12)) / (u_columns * 0.12);
  float bgBlock = fbm(bq * vec2(1.6, 0.45) * 2.0, 4) * 1.5 + 0.5;
  bg = mix(bg, bgBlock, u_blocks);
  bg = clamp(bg, 0.0, 1.0) * u_bgLevel * 0.62;

  float t = bg * (1.0 - clamp(halo - line, 0.0, 1.0) * u_haloDark);
  t = mix(t, 0.62 + 0.38 * bright, line);

  if (u_levels > 1.5) t = floor(t * u_levels + 0.5) / u_levels;
  float scan = 0.5 + 0.5 * sin(fragUv().y * uRes.y / 3.0 * TAU);
  t *= 1.0 - u_scan * 0.35 * scan;

  fragColor = vec4(grad(t), 1.0);
}
`,
};
