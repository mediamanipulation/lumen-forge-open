import { describe, expect, it } from "vitest";
import { defaultGenome, EFFECTS } from "../effects";
import { addLayer, addRefusal, moveLayer, moveLocks, removeLayer, removeLocks, slot, stackSize, SUFFIXES, swapLayers } from "./layers";
import { withPicture } from "./picture";
import type { Genome } from "./types";

const stack = () => defaultGenome("layers");
const nameAt = (g: Genome, k: number) => g.params[slot(k, "Name")];
const slotOf = (g: Genome, k: number) => Object.fromEntries(SUFFIXES.map((s) => [s, g.params[slot(k, s)]]));

describe("the stack", () => {
  it("starts as the two-layer example", () => {
    const g = stack();
    expect(stackSize(g)).toBe(2);
    expect([nameAt(g, 1), nameAt(g, 2)]).toEqual(["Gradient Lab", "Texture Forge"]);
    expect(JSON.parse(g.params.l1 as string).effect).toBe("gradient");
    expect([g.params.l2Mode, g.params.l2Opacity, g.params.l2Job, g.params.l2Style, g.params.l2Strength]).toEqual([4, 0.5, 1, 1, 0.5]);
  });

  it("adds on top, Soft light at 0.7, and the first layer Normal at 1", () => {
    const g = addLayer(stack(), defaultGenome("fractals"), "Fractal Forge", EFFECTS)!;
    expect(stackSize(g)).toBe(3);
    expect(JSON.parse(g.params.l3 as string).effect).toBe("fractals");
    expect([nameAt(g, 3), g.params.l3Mode, g.params.l3Opacity, g.params.l3Job]).toEqual(["Fractal Forge", 4, 0.7, 0]);
    const empty = removeLayer(removeLayer(stack(), 2), 1);
    expect(stackSize(empty)).toBe(0);
    const first = addLayer(empty, defaultGenome("fractals"), "Fractal Forge", EFFECTS)!;
    expect([first.params.l1Mode, first.params.l1Opacity]).toEqual([0, 1]);
  });

  it("refuses a seventh layer, a Layer Forge look and a second stir", () => {
    let g = stack();
    for (let i = 0; i < 4; i++) g = addLayer(g, defaultGenome("spheroids"), "Spheroid Forge", EFFECTS)!;
    expect(stackSize(g)).toBe(6);
    expect(addRefusal(g, defaultGenome("fractals"), EFFECTS)).toBe("Layer Forge holds 6 layers at most");
    expect(addLayer(g, defaultGenome("fractals"), "x", EFFECTS)).toBeNull();
    expect(addRefusal(stack(), stack(), EFFECTS)).toBe("A Layer Forge look can't be a layer");
    const stirred = addLayer(stack(), defaultGenome("fluid"), "Fluid Lab", EFFECTS)!;
    expect(addRefusal(stirred, defaultGenome("fluid"), EFFECTS)).toBe("Only one layer can hold a stir");
    expect(addRefusal(stirred, defaultGenome("fractals"), EFFECTS)).toBeNull();
  });

  it("removes a layer, moving the ones above down", () => {
    const g = addLayer(stack(), defaultGenome("fractals"), "Fractal Forge", EFFECTS)!;
    const top = slotOf(g, 3);
    const r = removeLayer(g, 2);
    expect(stackSize(r)).toBe(2);
    expect(slotOf(r, 2)).toEqual(top);
    expect(r.params.l3).toBe("");
    expect(slotOf(r, 1)).toEqual(slotOf(g, 1));
  });

  it("moves and swaps whole layers", () => {
    const g = addLayer(stack(), defaultGenome("fractals"), "Fractal Forge", EFFECTS)!;
    const [a, b, c] = [slotOf(g, 1), slotOf(g, 2), slotOf(g, 3)];
    const m = moveLayer(g, 1, 3);
    expect([slotOf(m, 1), slotOf(m, 2), slotOf(m, 3)]).toEqual([b, c, a]);
    const back = moveLayer(m, 3, 1);
    expect([slotOf(back, 1), slotOf(back, 2), slotOf(back, 3)]).toEqual([a, b, c]);
    const s = swapLayers(g, 1, 2);
    expect([slotOf(s, 1), slotOf(s, 2), slotOf(s, 3)]).toEqual([b, a, c]);
  });
});

describe("review fixes", () => {
  it("refuses a look that already holds three layers of pictures", () => {
    const tex = defaultGenome("textures");
    const deep = withPicture(tex, withPicture(tex, withPicture(tex, defaultGenome("gradient"), 0), 0), 0);
    expect(addRefusal(stack(), deep, EFFECTS)).toBe("Three layers of pictures is the most");
    expect(addRefusal(stack(), withPicture(tex, defaultGenome("gradient"), 0), EFFECTS)).toBeNull();
  });

  it("moves a layer's locks with it", () => {
    expect(moveLocks(["l1Opacity", "l3Mode", "gradient", "seed"], 3, 1, 3).sort()).toEqual(["gradient", "l2Mode", "l3Opacity", "seed"]);
    expect(moveLocks(["l2X"], 3, 3, 1).sort()).toEqual(["l3X"]);
  });

  it("drops a removed layer's locks and moves the ones above down", () => {
    expect(removeLocks(["l1Opacity", "l2Mode", "l3X", "bg"], 3, 1).sort()).toEqual(["bg", "l1Mode", "l2X"]);
  });
});
