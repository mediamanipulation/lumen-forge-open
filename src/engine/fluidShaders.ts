/**
 * Fragment shaders for the fluid simulation (src/engine/fluid.ts). Each one is a pass
 * over the full-screen triangle that writes one cell per fragment: gl_FragCoord.xy is
 * the cell centre, i + 0.5, in cells. Fields are float textures read with texelFetch,
 * because float filtering (OES_texture_float_linear) is optional in WebGL2.
 */

/** Shared by every pass: precision, bilinear sampling, and the wall rules. */
export const HEAD = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
out vec4 fragColor;
const ivec2 DX = ivec2(1, 0), DY = ivec2(0, 1);

// Bilinear sample at p in cells (cell centres at i + 0.5), clamped to the outermost
// cell centres, so the result is a convex mix of stored values.
vec4 bilerp(sampler2D t, vec2 p) {
  ivec2 n = textureSize(t, 0);
  vec2 s = clamp(p - 0.5, vec2(0.0), vec2(n - 1));
  vec2 i = floor(s), f = s - i;
  ivec2 a = ivec2(i), b = min(a + 1, n - 1);
  return mix(mix(texelFetch(t, a, 0), texelFetch(t, ivec2(b.x, a.y), 0), f.x),
             mix(texelFetch(t, ivec2(a.x, b.y), 0), texelFetch(t, b, 0), f.x), f.y);
}

// Velocity at cell c. One cell past a wall it is the mirror image of the cell inside,
// with the normal component negated: nothing flows through the wall (the two cancel on
// it) and nothing holds the fluid back along it (free slip).
vec2 vel(sampler2D t, ivec2 c) {
  ivec2 m = clamp(c, ivec2(0), textureSize(t, 0) - 1);
  vec2 v = texelFetch(t, m, 0).xy;
  return vec2(m.x == c.x ? v.x : -v.x, m.y == c.y ? v.y : -v.y);
}

// Pressure has zero normal gradient at the walls: past one, repeat the cell inside.
float prs(sampler2D t, ivec2 c) {
  return texelFetch(t, clamp(c, ivec2(0), textureSize(t, 0) - 1), 0).x;
}
`;

/** Flow map reset: each cell's own centre, in uv. */
export const IDENTITY = `
uniform vec2 uSize;
void main() { fragColor = vec4(gl_FragCoord.xy / uSize, 0.0, 1.0); }
`;

export const COPY = `
uniform sampler2D uSrc;
void main() { fragColor = texelFetch(uSrc, ivec2(gl_FragCoord.xy), 0); }
`;

/** The stir, u += dt · S · v_pointer · exp(−|x − p|² / r²) in cells, with uKick = dt · S ·
 *  v_pointer; then the spring, u −= dt · G · e, with uG = dt · G. At uG = 0 e plays no part
 *  and the result is phase 1's stir alone, bit for bit. */
export const FORCE = `
uniform sampler2D uVel;
uniform sampler2D uE;
uniform vec2 uPos;
uniform vec2 uKick;
uniform float uInvR2;
uniform float uG;
void main() {
  vec2 d = gl_FragCoord.xy - uPos;
  vec2 u = texelFetch(uVel, ivec2(gl_FragCoord.xy), 0).xy;
  u += uKick * exp(-dot(d, d) * uInvR2);
  if (uG != 0.0) u -= uG * texelFetch(uE, ivec2(gl_FragCoord.xy), 0).xy;
  fragColor = vec4(u, 0.0, 1.0);
}
`;

/** One Jacobi iteration of implicit diffusion, (1 − α∇²)u = b with α = ν·dt/dx²:
 *  u ← (b + α·Σneighbours) / (1 + 4α). */
export const DIFFUSE = `
uniform sampler2D uB;
uniform sampler2D uX;
uniform float uAlpha;
uniform float uInvDiag;
void main() {
  ivec2 c = ivec2(gl_FragCoord.xy);
  vec2 s = vel(uX, c - DX) + vel(uX, c + DX) + vel(uX, c - DY) + vel(uX, c + DY);
  fragColor = vec4((texelFetch(uB, c, 0).xy + uAlpha * s) * uInvDiag, 0.0, 1.0);
}
`;

/** Viscous drag, u ← u / (1 + D·ν·dt), with uDragDt = D·dt. Twenty Jacobi sweeps only
 *  smooth locally, so this is what makes a thick fluid sluggish on large scales. ν is
 *  one value per tick here; VISCOUS_DRAG_VAR reads it per cell. */
export const VISCOUS_DRAG = `
uniform sampler2D uVel;
uniform float uNu;
uniform float uDragDt;
void main() {
  vec2 u = texelFetch(uVel, ivec2(gl_FragCoord.xy), 0).xy;
  fragColor = vec4(u / (1.0 + uDragDt * uNu), 0.0, 1.0);
}
`;

// ---------- the non-Newtonian passes (docs/fluid-lab.md, Physics) ----------

/** Shear rate γ̇ = √(2 D:D) = √(2u_x² + 2v_y² + (u_y + v_x)²) at cell c, in 1/s: central
 *  differences over vel()'s wall ghost cells, in long-edge units (uHalfN = cells per long
 *  edge / 2). */
const SHEAR = `
uniform float uHalfN;
float shear(sampler2D t, ivec2 c) {
  vec2 ddx = (vel(t, c + DX) - vel(t, c - DX)) * uHalfN;
  vec2 ddy = (vel(t, c + DY) - vel(t, c - DY)) * uHalfN;
  float s = ddy.x + ddx.y;
  return sqrt(2.0 * ddx.x * ddx.x + 2.0 * ddy.y * ddy.y + s * s);
}
`;

/** The structure λ after one tick of dλ/dt = (1 − λ)/T_r − λ·γ̇/γ_b (γ_b = 20 s⁻¹, uInvTr =
 *  1/T_r), with γ̇ from uVel held for the tick. Solved exactly rather than by an Euler step, so
 *  λ stays in [0, 1] at any shear: it relaxes towards λ∞ = (1/T_r) / b at rate b = 1/T_r + γ̇/γ_b. */
export const LAMBDA = SHEAR + `
uniform sampler2D uVel;
uniform sampler2D uLambda;
uniform float uInvTr;
uniform float uDt;
void main() {
  ivec2 c = ivec2(gl_FragCoord.xy);
  float b = uInvTr + shear(uVel, c) / 20.0;
  float eq = uInvTr / b;
  float l = texelFetch(uLambda, c, 0).x;
  fragColor = vec4(clamp(eq + (l - eq) * exp(-b * uDt), 0.0, 1.0), 0.0, 0.0, 1.0);
}
`;

/** The elastic displacement after one explicit tick of de/dt = u − e/T_p: e += dt·u − (dt/T_p)·e,
 *  with uRelax = dt/T_p. */
export const ELASTIC = `
uniform sampler2D uVel;
uniform sampler2D uE;
uniform float uDt;
uniform float uRelax;
void main() {
  ivec2 c = ivec2(gl_FragCoord.xy);
  vec2 e = texelFetch(uE, c, 0).xy;
  fragColor = vec4(e + uDt * texelFetch(uVel, c, 0).xy - uRelax * e, 0.0, 1.0);
}
`;

/** Per-cell kinematic viscosity from uVel's shear rate, the structure λ and the material:
 *  - stir response, ν₀·(max(γ̇, ε) / γ₀)^(n−1) with ε = 10⁻³ s⁻¹, γ₀ = 0.3 s⁻¹ and uPower = n − 1,
 *    clamped to [ν₀/100, 100·ν₀]. Strokes shear the fluid at about 0.5–8 s⁻¹ on the main 512 grid;
 *    γ₀ was chosen by sweep, and strokes shear above it, so under them Oobleck is thicker than ν₀
 *    and Ketchup thinner;
 *  - memory, times 1 − uMem·(1 − λ), with uMem = 0.85·min(1, 10m);
 *  - yield, plus τ_y·(1 − e^(−M·max(γ̇, ε))) / max(γ̇, ε), with M = 100 s and uTauY = τ_y: at
 *    rest that is about M·τ_y, Papanastasiou's limit, so a yield-stress fluid stays stiff there;
 *  - at most 1. */
export const VISCOSITY = SHEAR + `
uniform sampler2D uVel;
uniform sampler2D uLambda;
uniform float uNu0;
uniform float uPower;
uniform float uMem;
uniform float uTauY;
void main() {
  ivec2 c = ivec2(gl_FragCoord.xy);
  float g = shear(uVel, c), ge = max(g, 1e-3);
  float nu = clamp(uNu0 * pow(ge / 0.3, uPower), 0.01 * uNu0, 100.0 * uNu0);
  nu *= 1.0 - uMem * (1.0 - texelFetch(uLambda, c, 0).x);
  nu += uTauY * (1.0 - exp(-100.0 * ge)) / ge;
  fragColor = vec4(min(nu, 1.0), 0.0, 0.0, 1.0);
}
`;

/** One Jacobi iteration of implicit diffusion with a per-cell ν, (1 − ∇·(α∇))u = b: each face's
 *  α is the mean of its two cells' ν times dt/dx² (uHalfScale = dt/dx² / 2), and
 *  u ← (b + Σ α_f·u_f) / (1 + Σ α_f). Past a wall the ghost cell repeats the inside cell's ν (the
 *  scalar rule, prs()) and mirrors its velocity (vel()). With ν uniform this is DIFFUSE. */
export const DIFFUSE_VAR = `
uniform sampler2D uB;
uniform sampler2D uX;
uniform sampler2D uNu;
uniform float uHalfScale;
void main() {
  ivec2 c = ivec2(gl_FragCoord.xy);
  float n = prs(uNu, c);
  float aL = (n + prs(uNu, c - DX)) * uHalfScale, aR = (n + prs(uNu, c + DX)) * uHalfScale;
  float aD = (n + prs(uNu, c - DY)) * uHalfScale, aU = (n + prs(uNu, c + DY)) * uHalfScale;
  vec2 s = aL * vel(uX, c - DX) + aR * vel(uX, c + DX) + aD * vel(uX, c - DY) + aU * vel(uX, c + DY);
  fragColor = vec4((texelFetch(uB, c, 0).xy + s) / (1.0 + aL + aR + aD + aU), 0.0, 1.0);
}
`;

/** VISCOUS_DRAG with the per-cell ν. */
export const VISCOUS_DRAG_VAR = `
uniform sampler2D uVel;
uniform sampler2D uNu;
uniform float uDragDt;
void main() {
  ivec2 c = ivec2(gl_FragCoord.xy);
  fragColor = vec4(texelFetch(uVel, c, 0).xy / (1.0 + uDragDt * texelFetch(uNu, c, 0).x), 0.0, 1.0);
}
`;

// ---------- projection and advection ----------

/** Central-difference divergence, times dx (the grid spacing cancels in the projection). */
export const DIVERGENCE = `
uniform sampler2D uVel;
void main() {
  ivec2 c = ivec2(gl_FragCoord.xy);
  float d = vel(uVel, c + DX).x - vel(uVel, c - DX).x + vel(uVel, c + DY).y - vel(uVel, c - DY).y;
  fragColor = vec4(0.5 * d, 0.0, 0.0, 1.0);
}
`;

/** One Jacobi iteration of ∇²p = ∇·u (p scaled by 1/dx, so no spacing appears), from the guess
 *  uKeep·p: the first iteration of a tick passes uKeep = κ, so the warm start decays, and the
 *  others pass 1. */
export const PRESSURE = `
uniform sampler2D uP;
uniform sampler2D uDiv;
uniform float uKeep;
void main() {
  ivec2 c = ivec2(gl_FragCoord.xy);
  float s = prs(uP, c - DX) + prs(uP, c + DX) + prs(uP, c - DY) + prs(uP, c + DY);
  fragColor = vec4(0.25 * (uKeep * s - texelFetch(uDiv, c, 0).x), 0.0, 0.0, 1.0);
}
`;

/** u −= ∇p: removes the divergent part of the velocity. */
export const GRADIENT = `
uniform sampler2D uVel;
uniform sampler2D uP;
void main() {
  ivec2 c = ivec2(gl_FragCoord.xy);
  vec2 g = 0.5 * vec2(prs(uP, c + DX) - prs(uP, c - DX), prs(uP, c + DY) - prs(uP, c - DY));
  fragColor = vec4(texelFetch(uVel, c, 0).xy - g, 0.0, 1.0);
}
`;

/** Semi-Lagrangian advection of uSrc (the flow map, λ, e or the velocity itself): trace each
 *  cell back along the velocity with a midpoint step and read uSrc where it came from.
 *  uStep = dt · cells per long edge turns a velocity into cells moved in one tick. */
export const ADVECT = `
uniform sampler2D uVel;
uniform sampler2D uSrc;
uniform float uStep;
void main() {
  vec2 x = gl_FragCoord.xy;
  vec2 mid = x - 0.5 * uStep * texelFetch(uVel, ivec2(x), 0).xy;
  vec2 from = x - uStep * bilerp(uVel, mid).xy;
  fragColor = vec4(bilerp(uSrc, from).xy, 0.0, 1.0);
}
`;
