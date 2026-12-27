/**
 * GPU fluid simulation for Fluid Lab.
 *
 * Incompressible 2D flow in a closed box with free-slip walls, on a w x h grid of
 * square cells. The image's long edge is 1, so a cell is 1 / max(w, h) wide, and
 * velocity is in long edges per second. Alongside the velocity the simulation carries
 * a flow map: for every cell, the image uv the fluid there came from. Drawing a
 * picture through the flow map shows it stirred, at any resolution.
 *
 * The fluid is a Material (material.ts): a thickness and four non-Newtonian dials. Those need a
 * per-cell viscosity, a structure field λ and an elastic displacement e, which move with
 * the fluid too; with the four dials at 0 a tick is phase 1's, at one uniform viscosity.
 *
 * Every field is a float texture read with texelFetch (float filtering is optional in
 * WebGL2), and every pass is a full-screen triangle on the renderer's context, with its
 * shader in fluidShaders.ts. A tick
 * contains no time, randomness or data-dependent iteration counts, so the same inputs
 * give the same bits on the same GPU: replays and snapshots rely on that.
 */
import {
  ADVECT, COPY, DIFFUSE, DIFFUSE_VAR, DIVERGENCE, ELASTIC, FORCE, GRADIENT, HEAD, IDENTITY, LAMBDA, PRESSURE, VISCOSITY,
  VISCOUS_DRAG, VISCOUS_DRAG_VAR,
} from "./fluidShaders";
import { VERT } from "./glsl";
import { dialTerms, newtonian, sanitize, SPRING_RELAX } from "./material";
import type { Material } from "./material";

export const TICK = 1 / 60;
/** S in the stir force. Under a medium brush (radius 0.06, 0.6 long edges per second)
 *  Water reaches about the pointer's speed and, with DRAG at 18, carries dye about 1.2–1.4
 *  stroke lengths, while the rest of the image stays fairly calm. */
export const STIR_STRENGTH = 4;
export const MAX_STIR_SPEED = 8; // long edges per second
/** Viscous drag constant D in u ← u / (1 + D·ν·dt): Water loses almost none of its speed
 *  per tick, Honey (thickness 0.85) about 1% and thickness 1 about 1.5%. After the same
 *  stroke Water then carries dye about 5× as far as Honey on a 128 grid and 3.3× on 512:
 *  Honey is slower and smoother but still flows. Jacobi-20 diffusion alone barely damps
 *  large scales at 512 cells, so without it thickness would hardly show (docs/fluid-lab.md). */
export const DRAG = 18;

const DIFFUSE_ITERATIONS = 20;
const PRESSURE_ITERATIONS = 30;
/** κ: each tick's pressure solve starts from κ times the last tick's pressure. Carried over in
 *  full, its slowly converging large-scale part kept pushing fluid the drag was stopping, so
 *  near-rigid fluid crept for seconds at 512 cells; at 0.97 it comes to rest, and the divergence
 *  left after projection is no larger (docs/fluid-lab.md, Physics). */
const PRESSURE_KEEP = 0.97;

/** Rendering to float textures needs EXT_color_buffer_float; this also enables it. */
export function supportsFluid(gl: WebGL2RenderingContext): boolean {
  return !!gl.getExtension("EXT_color_buffer_float");
}

/** [w, h] cells for an image of this aspect (width / height), longEdge on the long side. */
export function gridFor(aspect: number, longEdge: number): [number, number] {
  const a = Number.isFinite(aspect) && aspect > 0 ? aspect : 1;
  const short = Math.max(8, Math.round(a >= 1 ? longEdge / a : longEdge * a));
  return a >= 1 ? [longEdge, short] : [short, longEdge];
}

/** Kinematic viscosity ν₀ in long edges² per second: 10⁻⁴ + 0.05·t², water at 0 and honey at
 *  0.85, with thickness t sanitized as in step() (non-finite → 0, clamped to [0, 1]). After the
 *  same stroke, displacement then falls almost linearly with t at 512 cells, to 0.71 of Water's
 *  at 0.3, 0.47 at 0.6, 0.30 at 0.85 and 0.23 at 1 (docs/fluid-lab.md, Physics). */
export function viscosity(thickness: number): number {
  const t = Number.isFinite(thickness) ? Math.min(1, Math.max(0, thickness)) : 0;
  return 1e-4 + 0.05 * t * t;
}

/** The brush during one tick: position in uv, velocity in uv per second, radius in long edges. */
export interface StirInput {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
}

export interface FluidSnapshot {
  dispose(): void;
}

// ---------- GL plumbing ----------

interface Pass {
  prog: WebGLProgram;
  u: Record<string, WebGLUniformLocation | null>;
}

/** Programs and the triangle, shared by every simulator on a context. */
interface Kit {
  vao: WebGLVertexArrayObject;
  identity: Pass;
  copy: Pass;
  force: Pass;
  diffuse: Pass;
  drag: Pass;
  divergence: Pass;
  pressure: Pass;
  gradient: Pass;
  advect: Pass;
  lambda: Pass;
  elastic: Pass;
  viscosity: Pass;
  diffuseVar: Pass;
  dragVar: Pass;
}

const kits = new WeakMap<WebGL2RenderingContext, Kit>();

function compile(gl: WebGL2RenderingContext, type: number, src: string): WebGLShader {
  const sh = gl.createShader(type)!;
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(`Fluid shader: ${gl.getShaderInfoLog(sh)}`);
  return sh;
}

/** Samplers are tied to texture units 0, 1, … in the order given. */
function makePass(gl: WebGL2RenderingContext, frag: string, samplers: string[], uniforms: string[] = []): Pass {
  const prog = gl.createProgram()!;
  gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, VERT));
  gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, HEAD + frag));
  gl.bindAttribLocation(prog, 0, "aPos");
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(`Fluid program: ${gl.getProgramInfoLog(prog)}`);
  gl.useProgram(prog);
  samplers.forEach((s, i) => gl.uniform1i(gl.getUniformLocation(prog, s), i));
  return { prog, u: Object.fromEntries(uniforms.map((n) => [n, gl.getUniformLocation(prog, n)])) };
}

function kitFor(gl: WebGL2RenderingContext): Kit {
  let kit = kits.get(gl);
  if (kit) return kit;
  // Bind our own VAO before describing the attribute, so the renderer's stays untouched.
  const vao = gl.createVertexArray()!;
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindVertexArray(null);
  kit = {
    vao,
    identity: makePass(gl, IDENTITY, [], ["uSize"]),
    copy: makePass(gl, COPY, ["uSrc"]),
    force: makePass(gl, FORCE, ["uVel", "uE"], ["uPos", "uKick", "uInvR2", "uG"]),
    diffuse: makePass(gl, DIFFUSE, ["uB", "uX"], ["uAlpha", "uInvDiag"]),
    drag: makePass(gl, VISCOUS_DRAG, ["uVel"], ["uNu", "uDragDt"]),
    divergence: makePass(gl, DIVERGENCE, ["uVel"]),
    pressure: makePass(gl, PRESSURE, ["uP", "uDiv"], ["uKeep"]),
    gradient: makePass(gl, GRADIENT, ["uVel", "uP"]),
    advect: makePass(gl, ADVECT, ["uVel", "uSrc"], ["uStep"]),
    lambda: makePass(gl, LAMBDA, ["uVel", "uLambda"], ["uHalfN", "uInvTr", "uDt"]),
    elastic: makePass(gl, ELASTIC, ["uVel", "uE"], ["uDt", "uRelax"]),
    viscosity: makePass(gl, VISCOSITY, ["uVel", "uLambda"], ["uHalfN", "uNu0", "uPower", "uMem", "uTauY"]),
    diffuseVar: makePass(gl, DIFFUSE_VAR, ["uB", "uX", "uNu"], ["uHalfScale"]),
    dragVar: makePass(gl, VISCOUS_DRAG_VAR, ["uVel", "uNu"], ["uDragDt"]),
  };
  kits.set(gl, kit);
  return kit;
}

/** A float texture with its own framebuffer, so passes never re-attach. */
interface Target {
  tex: WebGLTexture;
  fb: WebGLFramebuffer;
  format: number;
}

function makeTarget(gl: WebGL2RenderingContext, format: number, w: number, h: number): Target {
  const tex = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texStorage2D(gl.TEXTURE_2D, 1, format, w, h);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const fb = gl.createFramebuffer()!;
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  return { tex, fb, format };
}

function deleteTarget(gl: WebGL2RenderingContext, t: Target) {
  gl.deleteFramebuffer(t.fb);
  gl.deleteTexture(t.tex);
}

/** Two targets: passes read `read` and write `write`, then swap. */
class Pair {
  constructor(public read: Target, public write: Target) {}
  swap() {
    [this.read, this.write] = [this.write, this.read];
  }
}

class Snapshot implements FluidSnapshot {
  disposed = false;
  constructor(readonly gl: WebGL2RenderingContext, readonly w: number, readonly h: number, readonly fields: Target[]) {}
  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    for (const t of this.fields) deleteTarget(this.gl, t);
  }
}

// ---------- the simulator ----------

export class FluidSim {
  readonly w: number;
  readonly h: number;
  private kit: Kit;
  private vel: Pair; // RG32F, long edges per second
  private rhs: Target; // RG32F, the velocity after forces: diffusion's right-hand side
  private prs: Pair; // R32F, kept between ticks as the next solve's first guess
  private div: Target; // R32F
  private flowMap: Pair; // RG32F, source uv
  private nu: Target; // R32F, the per-cell viscosity of a non-Newtonian tick, long edges² per second
  private lambda: Pair; // R32F, the structure: 1 at rest, lower where shear broke it down
  private elastic: Pair; // RG32F, the elastic displacement e, long edges
  // λ or e may differ from its rest value (1 or 0): its pass ran, or a snapshot was restored.
  private lambdaLive = false;
  private elasticLive = false;
  private passes = 0; // full-screen passes run, see passCount
  private lastPasses = 0;

  constructor(private gl: WebGL2RenderingContext, w: number, h: number) {
    if (!supportsFluid(gl)) throw new Error("Fluid Lab needs float render targets (EXT_color_buffer_float).");
    if (!(Number.isInteger(w) && Number.isInteger(h) && w > 0 && h > 0)) throw new RangeError(`Bad fluid grid ${w} x ${h}`);
    this.w = w;
    this.h = h;
    this.kit = kitFor(gl);
    const rg = () => makeTarget(gl, gl.RG32F, w, h);
    const r = () => makeTarget(gl, gl.R32F, w, h);
    this.vel = new Pair(rg(), rg());
    this.rhs = rg();
    this.prs = new Pair(r(), r());
    this.div = r();
    this.flowMap = new Pair(rg(), rg());
    this.nu = r();
    this.lambda = new Pair(r(), r());
    this.elastic = new Pair(rg(), rg());
    for (const t of [this.vel.read, this.prs.read]) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
        this.dispose();
        throw new Error("Fluid Lab can't render to float textures here.");
      }
    }
    this.reset();
  }

  /** The current flow map: RG32F, w x h, the source uv of each cell. It changes every tick. */
  get flow(): WebGLTexture {
    return this.flowMap.read.tex;
  }

  /** Full-screen passes the last tick ran, for tests: 56 for a Newtonian material. */
  get passCount(): number {
    return this.lastPasses;
  }

  /** Still fluid, unstirred flow map, λ at 1 and e at 0. */
  reset(): void {
    const gl = this.gl;
    for (const t of [this.vel.read, this.prs.read]) this.fill(t, 0);
    this.restLambda();
    this.restElastic();
    this.begin();
    gl.useProgram(this.kit.identity.prog);
    gl.uniform2f(this.kit.identity.u.uSize, this.w, this.h);
    this.pass(this.flowMap.read);
    this.end();
  }

  /** One tick of a material, each value sanitized: non-finite → 0, then clamped to its range.
   *  A Newtonian material runs stepUniform() at viscosity(thickness). Otherwise: forces (stir
   *  and spring) → λ and e from the velocity after the forces → per-cell ν, with the new λ →
   *  diffusion and drag with that ν → pressure projection → advect velocity, flow map, λ and e.
   *  With Memory 0, λ is held at 1 and not advected, and with Springiness 0 e is held at 0, so a
   *  dial turned back on starts from rest and a material steps the same whatever came before. With
   *  Springiness the only dial on, ν is uniform and diffusion and drag are phase 1's. */
  step(material: Material, stir: StirInput | null): void {
    const m = sanitize(material), nu0 = viscosity(m.thickness);
    const memory = m.memory > 0, spring = m.spring > 0;
    // Clears, not passes: passCount and every other field are as if the field had been at rest.
    if (!memory && this.lambdaLive) this.restLambda();
    if (!spring && this.elasticLive) this.restElastic();
    if (newtonian(m)) return this.stepUniform(nu0, stir);
    const gl = this.gl, k = this.kit, n = Math.max(this.w, this.h), terms = dialTerms(m);
    this.passes = 0;
    this.begin();
    this.force(stir, TICK * terms.spring);

    if (memory) {
      gl.useProgram(k.lambda.prog);
      gl.uniform1f(k.lambda.u.uHalfN, n / 2);
      gl.uniform1f(k.lambda.u.uInvTr, terms.invRebuild);
      gl.uniform1f(k.lambda.u.uDt, TICK);
      this.pass(this.lambda.write, this.rhs.tex, this.lambda.read.tex);
      this.lambda.swap();
      this.lambdaLive = true;
    }
    if (spring) {
      gl.useProgram(k.elastic.prog);
      gl.uniform1f(k.elastic.u.uDt, TICK);
      gl.uniform1f(k.elastic.u.uRelax, TICK / SPRING_RELAX);
      this.pass(this.elastic.write, this.rhs.tex, this.elastic.read.tex);
      this.elastic.swap();
      this.elasticLive = true;
    }

    if (m.response !== 0 || memory || m.yield > 0) this.diffuseVariable(m, nu0);
    else this.diffuse(nu0);
    this.project();
    this.advect(memory, spring);
    this.end();
    this.lastPasses = this.passes;
  }

  /** Phase 1's tick at one uniform viscosity nu: force → diffusion and drag → projection →
   *  advection of the flow map and velocity, with λ and e untouched (step() has put them at
   *  rest first). step() runs it for
   *  Newtonian materials. TypeScript-private: tests call it to check step() still runs exactly
   *  this, whatever viscosity() becomes. */
  private stepUniform(nu: number, stir: StirInput | null): void {
    nu = Number.isFinite(nu) ? Math.max(0, nu) : 0;
    this.passes = 0;
    this.begin();
    this.force(stir, 0);
    this.diffuse(nu);
    this.project();
    this.advect(false, false);
    this.end();
    this.lastPasses = this.passes;
  }

  /** Forces into rhs: the stir (with none, the kick is zero) and the spring, −g·e with
   *  g = dt·G. At g = 0 the pass computes the stir alone, exactly as phase 1's did. */
  private force(stir: StirInput | null, g: number) {
    const gl = this.gl, k = this.kit, s = this.stirUniforms(stir);
    gl.useProgram(k.force.prog);
    gl.uniform2f(k.force.u.uPos, s.x, s.y);
    gl.uniform2f(k.force.u.uKick, s.kx, s.ky);
    gl.uniform1f(k.force.u.uInvR2, s.invR2);
    gl.uniform1f(k.force.u.uG, g);
    this.pass(this.rhs, this.vel.read.tex, this.elastic.read.tex);
  }

  /** Implicit viscous diffusion from u = rhs, then drag, at one viscosity nu. */
  private diffuse(nu: number) {
    const gl = this.gl, k = this.kit, n = Math.max(this.w, this.h);
    const alpha = nu * TICK * n * n;
    gl.useProgram(k.diffuse.prog);
    gl.uniform1f(k.diffuse.u.uAlpha, alpha);
    gl.uniform1f(k.diffuse.u.uInvDiag, 1 / (1 + 4 * alpha));
    for (let i = 0; i < DIFFUSE_ITERATIONS; i++) {
      this.pass(this.vel.write, this.rhs.tex, i ? this.vel.read.tex : this.rhs.tex);
      this.vel.swap();
    }
    // Viscous drag with the same ν: what makes thick fluids sluggish on large scales.
    gl.useProgram(k.drag.prog);
    gl.uniform1f(k.drag.u.uNu, nu);
    gl.uniform1f(k.drag.u.uDragDt, DRAG * TICK);
    this.pass(this.vel.write, this.vel.read.tex);
    this.vel.swap();
  }

  /** As diffuse(), with a per-cell ν: first computed from the velocity after the forces, λ and
   *  material m, whose base viscosity is nu0. */
  private diffuseVariable(m: Material, nu0: number) {
    const gl = this.gl, k = this.kit, n = Math.max(this.w, this.h);
    gl.useProgram(k.viscosity.prog);
    gl.uniform1f(k.viscosity.u.uHalfN, n / 2);
    gl.uniform1f(k.viscosity.u.uNu0, nu0);
    const t = dialTerms(m);
    gl.uniform1f(k.viscosity.u.uPower, t.power);
    gl.uniform1f(k.viscosity.u.uMem, t.memoryWeight);
    gl.uniform1f(k.viscosity.u.uTauY, t.yieldStress);
    this.pass(this.nu, this.rhs.tex, this.lambda.read.tex);
    gl.useProgram(k.diffuseVar.prog);
    gl.uniform1f(k.diffuseVar.u.uHalfScale, 0.5 * TICK * n * n);
    for (let i = 0; i < DIFFUSE_ITERATIONS; i++) {
      this.pass(this.vel.write, this.rhs.tex, i ? this.vel.read.tex : this.rhs.tex, this.nu.tex);
      this.vel.swap();
    }
    gl.useProgram(k.dragVar.prog);
    gl.uniform1f(k.dragVar.u.uDragDt, DRAG * TICK);
    this.pass(this.vel.write, this.vel.read.tex, this.nu.tex);
    this.vel.swap();
  }

  /** Pressure projection, warm-started from κ times the last tick's pressure. */
  private project() {
    const gl = this.gl, k = this.kit;
    gl.useProgram(k.divergence.prog);
    this.pass(this.div, this.vel.read.tex);
    gl.useProgram(k.pressure.prog);
    for (let i = 0; i < PRESSURE_ITERATIONS; i++) {
      if (i < 2) gl.uniform1f(k.pressure.u.uKeep, i ? 1 : PRESSURE_KEEP);
      this.pass(this.prs.write, this.prs.read.tex, this.div.tex);
      this.prs.swap();
    }
    gl.useProgram(k.gradient.prog);
    this.pass(this.vel.write, this.vel.read.tex, this.prs.read.tex);
    this.vel.swap();
  }

  /** Advection: the flow map, then λ and e if asked, and last the velocity itself, all moved
   *  by the same velocity. */
  private advect(lambda: boolean, elastic: boolean) {
    const gl = this.gl, k = this.kit;
    gl.useProgram(k.advect.prog);
    gl.uniform1f(k.advect.u.uStep, TICK * Math.max(this.w, this.h));
    const fields = [this.flowMap, lambda ? this.lambda : null, elastic ? this.elastic : null, this.vel];
    for (const f of fields) {
      if (!f) continue;
      this.pass(f.write, this.vel.read.tex, f.read.tex);
      f.swap();
    }
  }

  /** A copy of the state that determines the next ticks: velocity, pressure, flow map, λ and e. */
  snapshot(): FluidSnapshot {
    const gl = this.gl;
    const src = this.state();
    const fields = src.map((t) => makeTarget(gl, t.format, this.w, this.h));
    this.begin();
    src.forEach((t, i) => this.copy(t, fields[i]));
    this.end();
    return new Snapshot(gl, this.w, this.h, fields);
  }

  restore(s: FluidSnapshot): void {
    if (!(s instanceof Snapshot) || s.disposed || s.gl !== this.gl || s.w !== this.w || s.h !== this.h) {
      throw new Error("This fluid snapshot can't be restored here.");
    }
    this.begin();
    this.state().forEach((t, i) => this.copy(s.fields[i], t));
    this.end();
    this.lambdaLive = this.elasticLive = true;
  }

  /** The flow map as w * h (x, y) pairs, row by row from the bottom row. */
  readFlow(): Float32Array {
    return this.read(this.flowMap.read, 2);
  }

  /** A field's raw floats, for tests, row by row from the bottom row: the velocity and e as
   *  w * h (x, y) pairs, λ as w * h values. */
  readField(name: "velocity" | "lambda" | "elastic"): Float32Array {
    if (name === "velocity") return this.read(this.vel.read, 2);
    if (name === "lambda") return this.read(this.lambda.read, 1);
    if (name === "elastic") return this.read(this.elastic.read, 2);
    throw new Error(`No fluid field ${String(name)}`);
  }

  dispose(): void {
    const pairs = [this.vel, this.prs, this.flowMap, this.lambda, this.elastic];
    for (const t of [...pairs.flatMap((p) => [p.read, p.write]), this.rhs, this.div, this.nu]) deleteTarget(this.gl, t);
  }

  private state(): Target[] {
    return [this.vel.read, this.prs.read, this.flowMap.read, this.lambda.read, this.elastic.read];
  }

  private restLambda() {
    this.fill(this.lambda.read, 1);
    this.lambdaLive = false;
  }

  private restElastic() {
    this.fill(this.elastic.read, 0);
    this.elasticLive = false;
  }

  /** Sets every cell of a target to (v, 0, 0, 0) with a clear, which is not a pass. */
  private fill(t: Target, v: number) {
    const gl = this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb);
    gl.clearBufferfv(gl.COLOR, 0, [v, 0, 0, 0]);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  /** The first `channels` channels of a target, cell by cell. */
  private read(t: Target, channels: number): Float32Array {
    const gl = this.gl, n = this.w * this.h;
    // RGBA / FLOAT is the read format WebGL2 guarantees for float color buffers.
    const rgba = new Float32Array(n * 4);
    gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb);
    gl.readPixels(0, 0, this.w, this.h, gl.RGBA, gl.FLOAT, rgba);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    const out = new Float32Array(n * channels);
    for (let i = 0; i < n; i++) for (let c = 0; c < channels; c++) out[channels * i + c] = rgba[4 * i + c];
    return out;
  }

  /** The brush in the force pass's units: position in cells, kick in long edges per second. */
  private stirUniforms(stir: StirInput | null) {
    if (!stir) return { x: 0, y: 0, kx: 0, ky: 0, invR2: 0 };
    const { w, h } = this, n = Math.max(w, h);
    const fin = (v: number) => (Number.isFinite(v) ? v : 0);
    // uv per second → long edges per second, clamped to MAX_STIR_SPEED.
    let vx = (fin(stir.vx) * w) / n, vy = (fin(stir.vy) * h) / n;
    const speed = Math.hypot(vx, vy);
    if (speed > MAX_STIR_SPEED) {
      vx *= MAX_STIR_SPEED / speed;
      vy *= MAX_STIR_SPEED / speed;
    }
    const r = Math.max(fin(stir.radius) * n, 1e-3);
    const gain = TICK * STIR_STRENGTH;
    return { x: fin(stir.x) * w, y: fin(stir.y) * h, kx: gain * vx, ky: gain * vy, invR2: 1 / (r * r) };
  }

  private copy(from: Target, to: Target) {
    const gl = this.gl;
    gl.useProgram(this.kit.copy.prog);
    this.pass(to, from.tex);
  }

  private begin() {
    const gl = this.gl;
    gl.viewport(0, 0, this.w, this.h);
    gl.bindVertexArray(this.kit.vao);
  }

  /** Runs the current program into `out`, reading `inputs` on texture units 0, 1, … */
  private pass(out: Target, ...inputs: WebGLTexture[]) {
    const gl = this.gl;
    inputs.forEach((t, i) => {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, t);
    });
    gl.bindFramebuffer(gl.FRAMEBUFFER, out.fb);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    this.passes++;
  }

  /** Leave the default framebuffer bound; the renderer re-binds everything else per draw. */
  private end() {
    const gl = this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.bindVertexArray(null);
    gl.activeTexture(gl.TEXTURE0);
  }
}
