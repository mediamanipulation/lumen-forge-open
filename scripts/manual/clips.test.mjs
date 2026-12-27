import { describe, expect, it } from "vitest";
import { CLIPS, MATERIALS, MAX_BYTES, clipFileProblem, figureEight, stirOf, fluidId } from "./clips.mjs";

const look = (id) => ({ effect: id, params: { loop: 8, mEvolve: 0 }, gradient: { stops: [] }, seed: 1 });

describe("manual clips", () => {
  it("has the 17 app-encoded clips with unique ids", () => {
    expect(CLIPS).toHaveLength(17);
    expect(new Set(CLIPS.map((c) => c.id)).size).toBe(17);
    expect(CLIPS.filter((c) => c.id.startsWith("clip-shape-")).map((c) => c.id)).toEqual(["clip-shape-sway", "clip-shape-cycle", "clip-shape-pulse", "clip-shape-wander"]);
  });
  it("sets the dial to 1 and the loop to 4 on a forge's look", () => {
    const c = CLIPS.find((x) => x.id === "clip-fractals-mOrbit");
    const l = c.look(look);
    expect(l.params).toMatchObject({ mOrbit: 1, julia: 1, loop: 4 });
  });
  it("puts one move on the Texture Forge look in an Animation Forge look", () => {
    const l = CLIPS.find((x) => x.id === "clip-shape-wander").look((id) => ({ ...look(id), params: { loop: 8 } }));
    const moves = JSON.parse(l.params.moves);
    expect(moves).toEqual({ turb: { shape: 4, amount: 0.3, speed: 1, offset: 0 } });
    expect(JSON.parse(l.params.look).params.loop).toBe(4);
    expect(l.params.loop).toBe(4);
  });
  it("stirs each material with an eight inside the image", () => {
    expect(MATERIALS.map(fluidId)).toContain("clip-fluid-toothpaste");
    for (const m of MATERIALS) for (let i = 0; i <= 20; i++) for (const f of figureEight(i / 20, stirOf(m).reach)) expect(f).toBeGreaterThan(0.19), expect(f).toBeLessThan(0.81);
  });
});

describe("clipFileProblem", () => {
  it("refuses an empty or oversized clip or poster, so it never replaces a good file", () => {
    expect(clipFileProblem("clip-a.mp4", Buffer.alloc(1_000_000))).toBeNull();
    expect(clipFileProblem("clip-a.jpg", Buffer.alloc(0))).toContain("empty");
    expect(clipFileProblem("clip-a.mp4", Buffer.alloc(MAX_BYTES + 1))).toContain("over");
  });
});
