import { describe, expect, it } from "vitest";
import { defaultGenome, EFFECTS } from "../effects";
import { MOTION_PARAMS, motionDial } from "./motion";
import { mutate, randomize } from "./mutate";
import type { EffectDef, Genome } from "./types";

const effect: EffectDef = {
  id: "fake",
  name: "Fake",
  blurb: "",
  frag: "",
  params: [
    { kind: "range", key: "a", label: "A", min: 0, max: 1, default: 0.2 },
    { kind: "range", key: "k", label: "Kept", min: 0, max: 1, default: 0.5, keep: true },
    { kind: "range", key: "w", label: "Sometimes", min: 0, max: 1, default: 0.5, when: (p) => (p.a as number) > 0.5 },
    { kind: "text", key: "v", label: "View", default: "origin", nav: true },
  ],
};

const genome = (a: number): Genome => ({
  effect: "fake",
  params: { a, k: 0.5, w: 0.5, v: "moved" },
  gradient: { stops: [{ pos: 0, color: [0, 0, 0] }, { pos: 1, color: [1, 1, 1] }] },
  seed: 1,
});
const lockA = { strength: 1, locked: new Set(["a"]) };

describe("param flags", () => {
  it("mutation never touches kept params", () => {
    for (let i = 0; i < 200; i++) expect(mutate(effect, genome(0.8), { strength: 1, locked: new Set() }).params.k).toBe(0.5);
  });

  it("mutation skips params that don't apply", () => {
    for (let i = 0; i < 200; i++) expect(mutate(effect, genome(0.2), lockA).params.w).toBe(0.5);
    const changed = Array.from({ length: 200 }, () => mutate(effect, genome(0.8), lockA).params.w).some((w) => w !== 0.5);
    expect(changed).toBe(true);
  });

  it("Randomize keeps kept params and those that don't apply, and still resets nav", () => {
    for (let i = 0; i < 50; i++) {
      const p = randomize(effect, genome(0.2), new Set(["a"])).params;
      expect(p.k).toBe(0.5);
      expect(p.w).toBe(0.5);
      expect(p.v).toBe("origin");
    }
  });
});

describe("Layer Forge's ring", () => {
  const layers = EFFECTS.layers;
  const wild = (locked: string[] = []) => ({ strength: 1, locked: new Set(locked), effects: EFFECTS });
  /** Each layer's source, name, eye and drift box, by name, in slot order. */
  const stackOf = (g: Genome) =>
    [1, 2, 3, 4, 5, 6].filter((k) => g.params[`l${k}`]).map((k) => ({ name: g.params[`l${k}Name`], src: g.params[`l${k}`], show: g.params[`l${k}Show`], drift: g.params[`l${k}Drift`] }));
  const byName = (g: Genome) => Object.fromEntries(stackOf(g).map((l) => [l.name, l]));

  it("never changes what's in the stack, the names, eyes or drift boxes", () => {
    const g = defaultGenome("layers");
    const sorted = (x: Genome) => JSON.stringify(stackOf(x).sort((a, b) => String(a.name).localeCompare(String(b.name))));
    for (let i = 0; i < 100; i++) expect(sorted(mutate(layers, g, wild()))).toBe(sorted(g));
  });

  it("changes only the looks of layers the ring may change", () => {
    const g = defaultGenome("layers");
    g.params = { ...g.params, l1Drift: 1, l2Drift: 0 };
    const before = byName(g);
    const after = Array.from({ length: 50 }, () => byName(mutate(layers, g, wild())));
    expect(after.some((a) => a["Gradient Lab"].src !== before["Gradient Lab"].src)).toBe(true);
    expect(after.every((a) => a["Texture Forge"].src === before["Texture Forge"].src)).toBe(true);
  });

  it("never swaps a layer with a locked dial", () => {
    const g = defaultGenome("layers");
    for (let i = 0; i < 200; i++) expect(mutate(layers, g, wild(["l1Mode"])).params.l1Name).toBe("Gradient Lab");
    const swapped = Array.from({ length: 300 }, () => mutate(layers, g, wild()).params.l1Name).some((n) => n !== "Gradient Lab");
    expect(swapped).toBe(true);
  });

  it("leaves a hidden layer alone", () => {
    const g = defaultGenome("layers");
    g.params = { ...g.params, l2Show: 0 };
    for (let i = 0; i < 100; i++) {
      const m = mutate(layers, g, wild());
      expect(m.params.l2Name).toBe("Texture Forge");
      expect([m.params.l2Mode, m.params.l2Opacity, m.params.l2Job, m.params.l2X]).toEqual([g.params.l2Mode, g.params.l2Opacity, g.params.l2Job, g.params.l2X]);
    }
  });

  it("Randomize keeps every layer in its slot", () => {
    const g = defaultGenome("layers");
    for (let i = 0; i < 20; i++) {
      const r = randomize(layers, g, new Set(), EFFECTS);
      expect([r.params.l1, r.params.l2, r.params.l1Name, r.params.l2Name]).toEqual([g.params.l1, g.params.l2, g.params.l1Name, g.params.l2Name]);
    }
  });
});

describe("motion in the ring (docs/animation.md)", () => {
  const moving: EffectDef = {
    id: "moving",
    name: "Moving",
    blurb: "",
    frag: "",
    params: [{ kind: "range", key: "a", label: "A", min: 0, max: 1, default: 0.2 }, motionDial("mA", "A motion"), motionDial("mB", "B motion", 4, 0), ...MOTION_PARAMS],
  };
  const g: Genome = { effect: "moving", params: { a: 0.5, mA: 0, mB: 1.5, loop: 8, loopMode: 0 }, gradient: genome(0).gradient, seed: 1 };
  const fx = { moving };

  it("leaves motion dials alone while paused", () => {
    for (let i = 0; i < 100; i++) {
      const out = mutate(moving, g, { strength: 1, locked: new Set(), effects: fx });
      expect(out.params.mA).toBe(0);
      expect(out.params.mB).toBe(1.5);
    }
  });

  it("varies them while playing, starting a still one at 0.5 or more", () => {
    let changed = 0;
    for (let i = 0; i < 100; i++) {
      const out = mutate(moving, g, { strength: 1, locked: new Set(), effects: fx, moving: true });
      const a = out.params.mA as number;
      expect(a === 0 || Math.abs(a) >= 0.5).toBe(true);
      if (a !== 0 || out.params.mB !== 1.5) changed++;
    }
    expect(changed).toBeGreaterThan(0);
  });

  it("never changes Loop length or Mode", () => {
    for (const playing of [false, true]) {
      for (let i = 0; i < 30; i++) {
        const m = mutate(moving, g, { strength: 1, locked: new Set(), effects: fx, moving: playing });
        const r = randomize(moving, g, new Set(), fx, playing);
        for (const out of [m, r]) {
          expect(out.params.loop).toBe(8);
          expect(out.params.loopMode).toBe(0);
        }
      }
    }
  });

  it("randomizes motion dials only while playing", () => {
    for (let i = 0; i < 30; i++) {
      const r = randomize(moving, g, new Set(), fx, false);
      expect(r.params.mA).toBe(0);
      expect(r.params.mB).toBe(1.5);
    }
    let changed = 0;
    for (let i = 0; i < 30; i++) if (randomize(moving, g, new Set(), fx, true).params.mB !== 1.5) changed++;
    expect(changed).toBeGreaterThan(0);
  });

  it("Layer Forge passes it on to a layer the ring may change", () => {
    const tex = { ...defaultGenome("textures"), params: { ...defaultGenome("textures").params, mEvolve: 1 } };
    const stack = defaultGenome("layers");
    const g2 = { ...stack, params: { ...stack.params, l2: JSON.stringify(tex), l2Drift: 1 } };
    // The ring may swap the two layers: find Texture Forge's wherever it is.
    const evolve = (out: Genome) => [1, 2].map((k) => JSON.parse(out.params[`l${k}`] as string)).find((l) => l.effect === "textures").params.mEvolve;
    for (let i = 0; i < 30; i++) expect(evolve(EFFECTS.layers.mutateMore!(g2, 1, new Set(), EFFECTS, false))).toBe(1);
    let changed = 0;
    for (let i = 0; i < 60; i++) if (evolve(EFFECTS.layers.mutateMore!(g2, 1, new Set(), EFFECTS, true)) !== 1) changed++;
    expect(changed).toBeGreaterThan(0);
  });
});
