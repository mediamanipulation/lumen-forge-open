/**
 * The live Fluid Lab simulation: one FluidSim playing a stir log.
 *
 * A log's timeline is, for each stroke, `gap` idle ticks and then one tick per point,
 * and finally SETTLE_TICKS idle ticks. The host plays the target log's timeline to its
 * end, records new strokes onto it, and keeps snapshots of the fields along the way so
 * undo and redo resume from the nearest one instead of from a still fluid. Every tick's
 * input comes from the log, never from the clock: a live stroke records the pointer
 * once per tick, quantized, so replaying the string endStroke() returns runs the same
 * ticks bit for bit. The clock only decides how many ticks run in a frame. Idle ticks on
 * fields untouched since a reset would leave them as they are, so they are skipped, live
 * and in replays alike.
 */
import { FluidSim, gridFor, TICK } from "./fluid";
import type { FluidSnapshot, StirInput } from "./fluid";
import { materialKey, sanitize } from "./material";
import type { Material } from "./material";
import { appendStroke, decodeStir, encodeStir, MAX_STROKE_TICKS, quantize, SETTLE_TICKS, strokeTicks } from "./stir";
import type { Stroke } from "./stir";

/** The most ticks a replay steps in one frame. It starts at FIRST_REPLAY_TICKS and takes a
 *  quarter more after each frame quicker than QUICK_FRAME_MS, half as many after one slower
 *  than SLOW_FRAME_MS: a tick is 56 passes over the grid for a Newtonian material and up to 61
 *  otherwise, too many for a weak GPU at 120. */
export const REPLAY_TICKS_PER_FRAME = 120;
const FIRST_REPLAY_TICKS = 8;
const QUICK_FRAME_MS = 20;
const SLOW_FRAME_MS = 40;
/** Live stirring runs on the clock, catching up at most this many ticks in one frame. */
const LIVE_TICKS_PER_FRAME = 4;
const SNAPSHOT_EVERY = 300;
const KEEP_SNAPSHOTS = 8;
const TICK_MS = TICK * 1000;

/** A place in a timeline: k strokes done, then `idle` idle ticks and `pt` points of stroke k. */
interface Cursor {
  k: number;
  idle: number;
  pt: number;
}

/** A log's timeline in a material. The fields are continued, or restored from a snapshot, only
 *  under the same key: fields stepped in another material, their structure and elastic
 *  displacement included, would replay to another flow. */
interface Plan {
  key: string; // materialKey(material)
  material: Material; // sanitized
  strokes: Stroke[];
  points: number;
}

/** The fields after `tick` ticks of the timeline of `strokes` in the material whose
 *  materialKey is `key`, on the current grid. */
interface Snap {
  fields: FluidSnapshot;
  key: string;
  strokes: Stroke[];
  tick: number;
}

/** Decoded, re-encoded and decoded again, so a corrupt or hand-edited string is clamped the
 *  way saving it would store it, and the host plays exactly what a save would replay. */
function parse(stir: string): Stroke[] {
  return decodeStir(encodeStir(decodeStir(stir))).strokes;
}

function duration(strokes: Stroke[]): number {
  return strokes.reduce((n, s) => n + s.gap + s.pts.length, SETTLE_TICKS);
}

/** How many ticks two logs' timelines share from the start, comparing gaps, radii and points. */
function commonTicks(a: Stroke[], b: Stroke[]): number {
  let t = 0;
  for (let k = 0; ; k++) {
    const sa = a[k], sb = b[k];
    const ga = sa ? sa.gap : SETTLE_TICKS, gb = sb ? sb.gap : SETTLE_TICKS;
    if (!sa || !sb || ga !== gb || sa.radius !== sb.radius) return t + Math.min(ga, gb);
    const n = Math.min(sa.pts.length, sb.pts.length);
    let i = 0;
    while (i < n && sa.pts[i][0] === sb.pts[i][0] && sa.pts[i][1] === sb.pts[i][1]) i++;
    t += ga + i;
    if (i < sa.pts.length || i < sb.pts.length) return t;
  }
}

function sameLog(a: Stroke[], b: Stroke[]): boolean {
  return a.length === b.length && commonTicks(a, b) === duration(a);
}

/** The cursor after t ticks of a log's timeline. */
function locate(strokes: Stroke[], t: number): Cursor {
  for (let k = 0; k < strokes.length; k++) {
    const { gap, pts } = strokes[k];
    if (t < gap + pts.length) return { k, idle: Math.min(t, gap), pt: Math.max(0, t - gap) };
    t -= gap + pts.length;
  }
  return { k: strokes.length, idle: t, pt: 0 };
}

/** The brush at point k of a stroke; its velocity is the step from the previous point. */
function stirAt(s: Stroke, k: number): StirInput {
  const [x, y] = s.pts[k], [px, py] = s.pts[Math.max(0, k - 1)];
  return { x, y, vx: (x - px) / TICK, vy: (y - py) / TICK, radius: s.radius };
}

export class FluidHost {
  private sim: FluidSim;
  private plan: Plan | null = null; // null until the first setTarget
  private at: Cursor = { k: 0, idle: 0, pt: 0 };
  private played = 0; // ticks of the plan's timeline in the fields
  private stroke: Stroke | null = null; // the live stroke; its gap is set by its first tick
  private pointer: [number, number] = [0, 0];
  private waiting: [string, Material, number] | null = null; // a target set during a stroke or hold
  private holds = 0;
  private snaps: Snap[] = [];
  private sinceSnap = 0;
  private realtime = false; // a live stroke and its settle follow the clock; replays don't
  private clock = 0; // performance.now() when the next live tick is due
  private budget = FIRST_REPLAY_TICKS; // steps a replay frame may run
  private replayedAt = 0; // the time of the last frame that left a replay to finish, or 0
  private stepped = 0; // steps run on the simulation, for the budget
  private still = true; // the fields are as reset() left them, so an idle tick changes nothing
  private raf = 0;
  private changed = false;
  private failed = false; // stopped for good: the context was lost, or a grid couldn't be built
  private disposed = false;
  private listeners = new Set<() => void>();

  /** Throws like FluidSim without float render targets: check supportsFluid() first. */
  constructor(private gl: WebGL2RenderingContext, private longEdge = 512) {
    const [w, h] = gridFor(1, longEdge);
    this.sim = new FluidSim(gl, w, h);
    gl.canvas.addEventListener("webglcontextlost", this.lost);
  }

  /** The live flow map. The texture alternates every tick, so read this each time. */
  get flow(): WebGLTexture {
    return this.sim.flow;
  }

  /** A stroke is being recorded. */
  get stroking(): boolean {
    return !!this.stroke;
  }

  /** Replaying, stirring or settling. */
  get busy(): boolean {
    return !this.failed && (!!this.stroke || this.pending());
  }

  /** The log, live stroke included, holds MAX_STROKE_TICKS points. */
  get full(): boolean {
    return !!this.plan && this.plan.points + (this.stroke?.pts.length ?? 0) >= MAX_STROKE_TICKS;
  }

  /** Shows a stir log in a material and aspect. If the live timeline is already this log's in
   *  this material (the same materialKey), nothing changes; otherwise the fields resume from
   *  the furthest point on its timeline they can (where they are or a snapshot, in this
   *  material only, or else a still fluid) and replay to its end. A target set during a stroke
   *  waits for endStroke(), and one set during a hold for its release. Does nothing once the
   *  host has stopped (see fail()). */
  setTarget(stir: string, material: Material, aspect: number): void {
    if (this.disposed || this.failed) return;
    const m = sanitize(material);
    if (this.stroke || this.holds) {
      this.waiting = [stir, m, aspect];
      return;
    }
    const key = materialKey(m), [w, h] = gridFor(aspect, this.longEdge), strokes = parse(stir);
    let plan = this.plan;
    if (w !== this.sim.w || h !== this.sim.h) {
      let sim: FluidSim;
      try {
        sim = new FluidSim(this.gl, w, h);
      } catch (e) {
        // Most likely the context was lost before its event arrived. Keep the old grid and stop.
        this.gl.bindFramebuffer(this.gl.FRAMEBUFFER, null);
        this.gl.activeTexture(this.gl.TEXTURE0);
        this.fail(e);
        return;
      }
      this.dropSnapshots();
      this.sim.dispose();
      this.sim = sim;
      plan = null;
    } else if (plan && plan.key === key && sameLog(plan.strokes, strokes)) {
      return;
    }

    // Resume from the furthest tick of the new timeline the fields already hold in this
    // material, now or in a snapshot; -1 means start from a still fluid.
    let tick = plan && plan.key === key && commonTicks(plan.strokes, strokes) >= this.played ? this.played : -1;
    let from: Snap | null = null;
    for (const s of this.snaps) {
      if (s.key === key && s.tick > tick && commonTicks(s.strokes, strokes) >= s.tick) {
        from = s;
        tick = s.tick;
      }
    }
    if (from) this.sim.restore(from.fields);
    else if (tick < 0) this.sim.reset();
    if (from || tick < 0) {
      // The flow jumped without a tick: listeners still need to hear of it. Snapshots are only
      // taken of stirred fields, so only a reset leaves them still.
      this.still = !from;
      tick = Math.max(0, tick);
      this.sinceSnap = 0;
      this.changed = true;
    }
    this.plan = { key, material: m, strokes, points: strokeTicks({ strokes }) };
    this.played = tick;
    this.at = locate(strokes, tick);
    this.realtime = false;
    this.schedule();
  }

  /** Starts recording a stroke at uv (x, y); ignored when full, held or stopped. It begins once
   *  a replay has played the log's strokes, and the idle ticks run since then become its gap. */
  beginStroke(x: number, y: number, radius: number): void {
    if (!this.plan || this.stroke || this.full || this.holds || this.failed) return;
    this.stroke = { gap: 0, radius: quantize(radius), pts: [] };
    this.movePointer(x, y);
    this.schedule();
  }

  movePointer(x: number, y: number): void {
    if (this.stroke) this.pointer = [quantize(x), quantize(y)];
  }

  /** The log with the stroke added, or null if no tick ran. The live timeline becomes
   *  exactly what that string decodes to. */
  endStroke(): string | null {
    const stroke = this.stroke, plan = this.plan;
    if (!stroke || !plan) return null;
    this.stroke = null;
    let log: string | null = null;
    if (stroke.pts.length > 0) {
      log = encodeStir(appendStroke({ strokes: plan.strokes }, stroke).log);
      const strokes = decodeStir(log).strokes;
      this.plan = { ...plan, strokes, points: strokeTicks({ strokes }) };
      this.at = locate(strokes, this.played);
    }
    const waiting = this.waiting;
    this.waiting = null;
    if (waiting) this.setTarget(...waiting);
    this.schedule();
    return log;
  }

  /** Runs up to maxTicks pending ticks now (a live stroke's at the latest pointer); returns how many ran. */
  pump(maxTicks: number): number {
    let n = 0;
    while (n < maxTicks && this.advance()) n++;
    if (n > 0) this.changed = true;
    this.schedule();
    return n;
  }

  readFlow(): Float32Array {
    return this.sim.readFlow();
  }

  /** Keeps the flow still until the returned release runs, for a tiled export that samples
   *  it a frame apart: no ticks run, strokes are ignored, and a new target waits. */
  hold(): () => void {
    this.holds++;
    let held = true;
    return () => {
      if (!held) return;
      held = false;
      if (--this.holds > 0) return;
      const waiting = this.waiting;
      this.waiting = null;
      if (waiting) this.setTarget(...waiting);
      this.schedule();
    };
  }

  /** Resolves once nothing is left to play or record. */
  async settled(): Promise<void> {
    // Checked every frame rather than on onChange, which a stroke ending without a tick skips.
    while (this.busy && !this.disposed) await new Promise((r) => requestAnimationFrame(r));
  }

  /** cb runs once per frame in which the flow changed: ticks ran, or setTarget restored a
   *  snapshot or reset. Returns the unsubscribe. */
  onChange(cb: () => void): () => void {
    this.listeners.add(cb);
    return () => {
      this.listeners.delete(cb);
    };
  }

  /** Frees the fields and snapshots. The host does nothing afterwards; don't read its flow. */
  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.gl.canvas.removeEventListener("webglcontextlost", this.lost);
    this.plan = null;
    this.stroke = null;
    this.waiting = null;
    this.listeners.clear();
    this.dropSnapshots();
    this.sim.dispose();
  }

  /** Stops for good, saying why once: no more ticks, targets or strokes, and not busy. The flow
   *  stays as it was. A stroke under way can still end, with the points recorded so far.
   *  (Rebuilding on webglcontextrestored by replaying the stir is not done yet.) */
  private fail(why: unknown) {
    if (this.failed) return;
    this.failed = true;
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    console.error("Fluid Lab stopped:", why);
  }

  private lost = () => this.fail("the WebGL context was lost");

  /** A tick is due: replay or settle left, or a live stroke below the cap. */
  private pending(): boolean {
    const plan = this.plan;
    if (!plan || this.failed) return false;
    if (this.stroke) return !this.full;
    return this.at.k < plan.strokes.length || this.at.idle < SETTLE_TICKS;
  }

  /** Runs the next tick of the plan, then of the live stroke once the plan's strokes are
   *  done; false if no tick is due. */
  private advance(): boolean {
    const plan = this.plan, at = this.at, live = this.stroke;
    if (!plan || this.holds || this.failed) return false;
    const next = plan.strokes[at.k];
    let input: StirInput | null = null;
    if (next) {
      if (at.idle >= next.gap) input = stirAt(next, at.pt);
    } else if (live) {
      if (this.full) return false;
      if (at.pt === 0) {
        live.gap = at.idle;
        this.realtime = true;
        this.clock = performance.now();
      }
      live.pts.push([this.pointer[0], this.pointer[1]]);
      input = stirAt(live, at.pt);
    } else if (at.idle >= SETTLE_TICKS) {
      return false;
    }

    // An idle tick on still fields would leave them still: it only moves the timeline on.
    if (input || !this.still) {
      // Snapshots go between strokes, where undo and redo can resume from them.
      if (at.pt === 0 && this.sinceSnap > 0 && (input || this.sinceSnap >= SNAPSHOT_EVERY)) this.takeSnapshot(plan);
      this.sim.step(plan.material, input);
      this.still = false;
      this.stepped++;
      this.sinceSnap++;
    }
    this.played++;
    if (!input) at.idle++;
    else if (++at.pt === next?.pts.length) this.at = { k: at.k + 1, idle: 0, pt: 0 };
    return true;
  }

  private takeSnapshot(plan: Plan) {
    this.snaps.push({ fields: this.sim.snapshot(), key: plan.key, strokes: plan.strokes, tick: this.played });
    if (this.snaps.length > KEEP_SNAPSHOTS) this.snaps.shift()!.fields.dispose();
    this.sinceSnap = 0;
  }

  private dropSnapshots() {
    for (const s of this.snaps) s.fields.dispose();
    this.snaps = [];
  }

  private schedule() {
    if (!this.raf && !this.holds && !this.failed && (this.changed || this.pending())) this.raf = requestAnimationFrame(this.frame);
  }

  private frame = (time: number) => {
    this.raf = 0;
    // The webglcontextlost event comes a task after the loss: don't tick into a dead context meanwhile.
    if (this.gl.isContextLost()) return this.lost();
    let ran = 0;
    if (this.realtime) {
      const now = performance.now();
      while (ran < LIVE_TICKS_PER_FRAME && this.clock <= now && this.advance()) {
        ran++;
        this.clock += TICK_MS;
      }
      // After a slow frame, drop the backlog rather than rush to catch up.
      this.clock = Math.max(this.clock, now - TICK_MS);
      this.replayedAt = 0;
    } else {
      // The time since the last replay frame says how the GPU kept up with its steps.
      if (this.replayedAt) {
        const dt = time - this.replayedAt;
        if (dt > SLOW_FRAME_MS) this.budget = Math.max(1, this.budget >> 1);
        else if (dt < QUICK_FRAME_MS) this.budget = Math.min(REPLAY_TICKS_PER_FRAME, Math.ceil(this.budget * 1.25));
      }
      const start = this.stepped; // skipped idle ticks cost nothing
      while (this.stepped - start < this.budget && !this.realtime && this.advance()) ran++;
      this.replayedAt = ran > 0 && !this.realtime && this.pending() ? time : 0;
    }
    if (ran > 0 || this.changed) {
      this.changed = false;
      for (const cb of this.listeners) cb();
    }
    this.schedule();
  };
}
