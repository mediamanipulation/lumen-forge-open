import { describe, expect, it } from "vitest";
import {
  canMove,
  clockFor,
  CYCLE,
  dialAt,
  elapsed,
  FREE_PERIOD,
  MOTION_PARAMS,
  motionDial,
  motionUniforms,
  moves,
  PULSE,
  STILL,
  SWAY,
  WANDER,
  type Clock,
  type Motion,
} from "./motion";
import type { EffectDef, Genome, ParamDef } from "./types";

type Range = Extract<ParamDef, { kind: "range" }>;
const dial: Range = { kind: "range", key: "warp", label: "Warp", min: 0, max: 1, default: 0.5 };
const angle: Range = { kind: "range", key: "rot", label: "Rotation", min: 0, max: 360, default: 0, wraps: true };
const SHAPED = [SWAY, CYCLE, PULSE, WANDER];
const mv = (shape: number, offset = 0, speed = 1, amount = 0.5): Motion => ({ shape, amount, speed, offset });
const clock = (t: number, mode = 0, loop = 8): Clock => ({ t, loop, mode });
const grad = { stops: [{ pos: 0, color: [0, 0, 0] as [number, number, number] }, { pos: 1, color: [1, 1, 1] as [number, number, number] }] };

const plain: EffectDef = {
  id: "plain",
  name: "Plain",
  blurb: "",
  frag: "",
  params: [dial, angle, motionDial("mEvolve", "Evolve", 4, 0), ...MOTION_PARAMS],
};
const anim: EffectDef = {
  id: "anim",
  name: "Anim",
  blurb: "",
  frag: "",
  params: [
    { kind: "text", key: "look", label: "Look", default: "", keep: true, source: true },
    { kind: "text", key: "moves", label: "Moves", default: "{}", keep: true },
  ],
  moving: (g) => Object.values(JSON.parse(g.params.moves as string) as Record<string, Motion>).some((m) => m.shape !== STILL),
};
const stack: EffectDef = {
  id: "stack",
  name: "Stack",
  blurb: "",
  frag: "",
  params: [{ kind: "text", key: "l1", label: "Layer 1", default: "", keep: true, source: true }],
};
const effects = { plain, anim, stack };
const look = (params: Record<string, number> = {}): Genome => ({ effect: "plain", params: { warp: 0.5, rot: 0, mEvolve: 0, loop: 8, loopMode: 0, ...params }, gradient: grad, seed: 1 });

describe("dial motion", () => {
  it("frame 0 is the dial as set", () => {
    for (const shape of SHAPED) for (const offset of [0, 0.3]) for (const mode of [0, 1]) {
      expect(dialAt(dial, 0.4, mv(shape, offset), 8, clock(0, mode), 1)).toBe(0.4);
    }
  });

  it("Loop closes", () => {
    for (const shape of SHAPED) {
      expect(dialAt(dial, 0.4, mv(shape, 0.3), 8, clock(8), 1)).toBe(dialAt(dial, 0.4, mv(shape, 0.3), 8, clock(0), 1));
      expect(dialAt(dial, 0.4, mv(shape, 0.3), 8, clock(13.5), 1)).toBe(dialAt(dial, 0.4, mv(shape, 0.3), 8, clock(5.5), 1));
    }
  });

  it("moves mid-loop", () => {
    for (const shape of SHAPED) expect(dialAt(dial, 0.4, mv(shape), 8, clock(2.5), 1)).not.toBe(0.4);
  });

  it("is held at the dial's ends", () => {
    for (let t = 0; t < 8; t += 0.25) {
      const v = dialAt(dial, 1, mv(SWAY, 0, 1, 1), 8, clock(t), 1);
      expect(v).toBeLessThanOrEqual(1);
      expect(v).toBeGreaterThanOrEqual(0);
    }
  });

  it("Cycle wraps", () => {
    expect(dialAt(angle, 350, mv(CYCLE), 8, clock(4), 1)).toBeCloseTo(170, 9);
  });

  it("Still doesn't move", () => {
    expect(dialAt(dial, 0.4, mv(STILL), 8, clock(3), 1)).toBe(0.4);
  });

  it("Runs free keeps moving where Loop would have closed", () => {
    expect(dialAt(dial, 0.4, mv(SWAY, 0, 0.25), 8, clock(8, 1), 1)).not.toBe(0.4);
  });
});

describe("speeds", () => {
  it("round to whole cycles in Loop, never to 0", () => {
    expect(elapsed(0.25, 8, clock(2))).toEqual({ m: 0.25, p: 1 });
    const back = elapsed(-1.4, 8, clock(2));
    expect(back.p).toBe(1);
    expect(back.m).toBeGreaterThanOrEqual(0);
    expect(back.m).toBeLessThan(1);
    expect(back.m).toBeCloseTo(0.75, 9);
    expect(elapsed(2.6, 8, clock(2)).p).toBe(3);
    expect(elapsed(0, 8, clock(2))).toEqual({ m: 0, p: 1 });
  });

  it("nudge an inner look to whole cycles of the outer loop", () => {
    expect(elapsed(1, 4, clock(1, 0, 6)).p).toBe(2);
  });

  it("keep fractions when running free", () => {
    expect(elapsed(0.25, 8, clock(2, 1))).toEqual({ m: 0.0625, p: FREE_PERIOD });
  });

  it("stay in range after long runs", () => {
    for (const mode of [0, 1]) for (const s of [0.25, -3, 4]) {
      const { m, p } = elapsed(s, 8, clock(1e6, mode));
      expect(m).toBeGreaterThanOrEqual(0);
      expect(m).toBeLessThan(p);
      expect(Number.isFinite(dialAt(dial, 0.4, mv(WANDER, 0.2, s), 8, clock(1e6, mode), 7))).toBe(true);
    }
  });
});

describe("uniforms", () => {
  it("are null at frame 0 and at the end of a loop, and set mid-loop", () => {
    const g = look({ mEvolve: 1 });
    expect(motionUniforms(plain, g, clockFor(g, 0))).toBeNull();
    expect(motionUniforms(plain, g, clockFor(g, 8))).toBeNull();
    expect(motionUniforms(plain, g, clockFor(g, 4))).toEqual({ m_mEvolve: 0.5, p_mEvolve: 1 });
  });

  it("are null for a look whose motions are all 0", () => {
    expect(motionUniforms(plain, look(), clockFor(look(), 3))).toBeNull();
  });

  it("stay finite at the loop's extremes", () => {
    for (const loop of [2, 300, 1000, 0, -5]) {
      const g = look({ mEvolve: 2.5, loop });
      const c = clockFor(g, 1.3);
      expect(c.loop).toBeGreaterThanOrEqual(2);
      expect(c.loop).toBeLessThanOrEqual(300);
      for (const v of Object.values(motionUniforms(plain, g, c) ?? {})) expect(Number.isFinite(v)).toBe(true);
    }
  });

  it("read missing params as their defaults", () => {
    const g: Genome = { effect: "plain", params: { warp: 0.5 }, gradient: grad, seed: 1 };
    expect(clockFor(g, 2)).toEqual({ t: 2, loop: 8, mode: 0 });
    expect(motionUniforms(plain, g, clockFor(g, 2))).toBeNull();
  });
});

describe("moves", () => {
  it("finds a forge's own motion", () => {
    expect(moves(look({ mEvolve: 1 }), effects)).toBe(true);
    expect(moves(look(), effects)).toBe(false);
  });

  it("finds Animation Forge's moving dials", () => {
    const g = (shape: number): Genome => ({
      effect: "anim",
      params: { look: JSON.stringify(look()), moves: JSON.stringify({ warp: mv(shape) }) },
      gradient: grad,
      seed: 1,
    });
    expect(moves(g(SWAY), effects)).toBe(true);
    expect(moves(g(STILL), effects)).toBe(false);
  });

  it("finds a moving layer", () => {
    const g = (inner: Genome): Genome => ({ effect: "stack", params: { l1: JSON.stringify(inner) }, gradient: grad, seed: 1 });
    expect(moves(g(look({ mEvolve: 1 })), effects)).toBe(true);
    expect(moves(g(look()), effects)).toBe(false);
  });
});

describe("canMove", () => {
  it("is true only for ranges that aren't still, motion or cpu", () => {
    expect(canMove(dial)).toBe(true);
    expect(canMove({ ...dial, nav: true })).toBe(true);
    expect(canMove({ ...dial, still: true })).toBe(false);
    expect(canMove(motionDial("mFlow", "Flow"))).toBe(false);
    expect(canMove(MOTION_PARAMS[0])).toBe(false);
    expect(canMove({ kind: "choice", key: "c", label: "C", options: ["a", "b"], default: 0 })).toBe(false);
  });
});

describe("which dials can move", () => {
  // Imported here so the rest of this file runs against stubs alone.
  const flagged = async (flag: "still" | "wraps") => {
    const { EFFECTS } = await import("../effects");
    return Object.values(EFFECTS).flatMap((e) => e.params.filter((p) => p[flag]).map((p) => `${e.id}.${p.key}`)).sort();
  };

  it("marks the dials a shader uses as whole numbers still", async () => {
    expect(await flagged("still")).toEqual(
      ["fractals.power", "fractals.iter", "gradient.freq", "spheroids.count", "streaks.columns", "streaks.levels", "textures.octaves", "fluid.thickness", "fluid.response", "fluid.memory", "fluid.yield", "fluid.spring", "fluid.brush"].sort(),
    );
  });

  it("marks angles, color phases and Gradient Lab's offset as going round", async () => {
    const layers = [1, 2, 3, 4, 5, 6].flatMap((k) => [`layers.l${k}Rotate`, `layers.l${k}LightFrom`]);
    expect(await flagged("wraps")).toEqual(
      ["alien.lightAz", "alien.rot", "alienRelief.rot", "gradient.angle", "gradient.offset", "fractals.rot", "fractals.phase", "spheroids.spin", "spheroids.lightAz", "streaks.angle", "textures.rot", "textures.phase", ...layers].sort(),
    );
  });

  it("gives each forge its own motions", async () => {
    const { EFFECTS } = await import("../effects");
    const own = (id: string) => EFFECTS[id].params.filter((p) => p.motion).map((p) => p.key);
    expect(own("gradient")).toEqual(["mFlow", "mEvolve"]);
    expect(own("fractals")).toEqual(["mColor", "mOrbit"]);
    expect(own("spheroids")).toEqual(["mFloat", "mLight"]);
    expect(own("streaks")).toEqual(["mFall", "mFlicker"]);
    expect(own("textures")).toEqual(["mEvolve", "mColor", "mDive"]);
    expect(own("fluid")).toEqual([]);
    expect(own("layers")).toEqual([]);
  });
});
