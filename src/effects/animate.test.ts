import { describe, expect, it } from "vitest";
import { canMove, CYCLE, STILL, SWAY, type Motion } from "../engine/motion";
import { canSend, layers, withPicture } from "../engine/picture";
import type { Genome } from "../engine/types";
import { animated, ANIMATE_ID, animateLook, readMoves, withMove } from "./animate";
import { defaultGenome, EFFECTS } from "./index";

const mv = (shape: number, speed = 1, amount = 0.3, offset = 0): Motion => ({ shape, amount, speed, offset });
const tex = defaultGenome("textures");
const anim = (look: Genome | string, moves: Record<string, Motion> | string, extra: Record<string, number> = {}): Genome => {
  const g = defaultGenome(ANIMATE_ID);
  return {
    ...g,
    params: {
      ...g.params,
      look: typeof look === "string" ? look : JSON.stringify(look),
      moves: typeof moves === "string" ? moves : JSON.stringify(moves),
      ...extra,
    },
  };
};
const effect = EFFECTS[ANIMATE_ID];
const resolve = (g: Genome, t: number, loop = 8, mode = 0) => effect.resolve!(g, { t, loop, mode }, EFFECTS);

describe("Animation Forge", () => {
  it("draws its look with the moving dials set, on its own loop and mode", () => {
    const a = anim(tex, { rot: mv(CYCLE) }, { loop: 8, loopMode: 0 });
    const r = resolve(a, 4)!;
    expect(r.effect).toBe("textures");
    expect(r.params.rot).toBeCloseTo((((tex.params.rot as number) + 180) % 360), 9);
    const b = resolve(anim(tex, { rot: mv(CYCLE) }, { loop: 6, loopMode: 1 }), 1, 6, 1)!;
    expect(b.params.loop).toBe(6);
    expect(b.params.loopMode).toBe(1);
  });

  it("hands its own loop to its look's nav, as its look is drawn", () => {
    // The look was made on a 4 s loop; Animation Forge plays it on 8 s, half a doubling in at 4 s.
    const diving = { ...tex, params: { ...tex.params, mDive: 1, loop: 4, loopMode: 0 } };
    const a = anim(diving, {}, { loop: 8, loopMode: 0 });
    const ctx = { clock: { t: 4, loop: 8, mode: 0 } };
    const through = JSON.parse(effect.nav!.pan!(a.params, 0.1, 0, ctx).look as string).params.view;
    const asDrawn = EFFECTS.textures.nav!.pan!({ ...diving.params, loop: 8 }, 0.1, 0, ctx).view;
    expect(through).toBe(asDrawn);
  });

  it("ignores moves for dials its look doesn't have", () => {
    const r = resolve(anim(tex, { nope: mv(SWAY), rot: mv(CYCLE) }), 4)!;
    expect(r.params.nope).toBeUndefined();
    expect(r.params.rot).not.toBe(tex.params.rot);
  });

  it("reads corrupt moves as none", () => {
    expect(readMoves(anim(tex, "{oops"))).toEqual({});
    expect(readMoves(anim(tex, "[1,2]"))).toEqual({});
    expect(readMoves(anim(tex, JSON.stringify({ rot: { shape: "x" } })))).toEqual({});
    const r = resolve(anim(tex, "{oops"), 3)!;
    expect(r.params.rot).toBe(tex.params.rot);
  });

  it("draws nothing for a look it can't read", () => {
    expect(resolve(anim("{bad", {}), 1)).toBeNull();
    expect(animateLook(anim("", {}), EFFECTS)).toBeNull();
  });

  it("moves only when some dial isn't Still", () => {
    expect(effect.moving!(anim(tex, { rot: mv(STILL) }))).toBe(false);
    expect(effect.moving!(anim(tex, { rot: mv(SWAY) }))).toBe(true);
  });

  it("sets and clears one dial's motion", () => {
    const a = withMove(anim(tex, {}), "warp", mv(SWAY));
    expect(readMoves(a)).toEqual({ warp: mv(SWAY) });
    expect(readMoves(withMove(a, "warp", null))).toEqual({});
    expect(readMoves(withMove(a, "warp", mv(STILL)))).toEqual({});
  });

  it("varies only the motion in the ring, and never a locked one", () => {
    const a = anim(tex, { warp: mv(SWAY, 2), rot: mv(CYCLE) });
    const locked = new Set(["move:rot"]);
    let changed = 0;
    for (let i = 0; i < 50; i++) {
      const out = effect.mutateMore!(a, 0.6, locked, EFFECTS, true);
      const look = animateLook(out, EFFECTS)!;
      for (const def of EFFECTS.textures.params) {
        if (def.motion) continue;
        expect(look.params[def.key], def.key).toEqual(tex.params[def.key]);
      }
      expect(look.gradient).toEqual(tex.gradient);
      expect(look.seed).toBe(tex.seed);
      const moves = readMoves(out);
      expect(moves.rot).toEqual(mv(CYCLE));
      if (JSON.stringify(moves.warp) !== JSON.stringify(mv(SWAY, 2))) changed++;
    }
    expect(changed).toBeGreaterThan(0);
  });

  it("randomizes two to four dials that can move", () => {
    for (let i = 0; i < 20; i++) {
      const out = effect.randomizeMore!(anim(tex, {}), new Set(), EFFECTS);
      const moving = Object.entries(readMoves(out)).filter(([, m]) => m.shape !== STILL);
      expect(moving.length).toBeGreaterThanOrEqual(2);
      expect(moving.length).toBeLessThanOrEqual(4);
      for (const [key, m] of moving) {
        const def = EFFECTS.textures.params.find((d) => d.key === key)!;
        expect(canMove(def), key).toBe(true);
        if (m.shape === CYCLE) expect(def.wraps, key).toBe(true);
      }
    }
  });

  it("isn't a level of pictures", () => {
    const pictured = withPicture(tex, defaultGenome("gradient"), 0);
    expect(layers(pictured, EFFECTS)).toBe(1);
    expect(layers(anim(pictured, {}), EFFECTS)).toBe(1);
    expect(canSend(anim(pictured, {}), EFFECTS)).toBe(true);
  });

  it("takes a new look's loop and mode, and drops moves its dials don't have", () => {
    const look = { ...tex, params: { ...tex.params, loop: 5, loopMode: 1 } };
    const a = animated(look, "Texture", anim(tex, { rot: mv(CYCLE), nope: mv(SWAY), warp: mv(SWAY) }), EFFECTS);
    expect(a.params.loop).toBe(5);
    expect(a.params.loopMode).toBe(1);
    expect(a.params.name).toBe("Texture");
    expect(Object.keys(readMoves(a)).sort()).toEqual(["rot", "warp"]);
    expect(animateLook(a, EFFECTS)).toEqual(look);
    const onGradient = animated(defaultGenome("gradient"), "Gradient", a, EFFECTS);
    expect(Object.keys(readMoves(onGradient))).toEqual([]);
  });
});
