import { describe, expect, it } from "vitest";
import { budgetScale, canSend, imageIds, layers, pictureSize, sourceOf, sourcesOf, stirSource, withPicture } from "./picture";
import type { EffectDef, Genome } from "./types";

const fake = (id: string, stirs = false): EffectDef => ({
  id,
  name: id,
  blurb: "",
  frag: "",
  stirs,
  params: [
    { kind: "range", key: "size", label: "Size", min: 0, max: 1, default: 0.3 },
    { kind: "text", key: "picture", label: "Picture", default: "", keep: true, source: true },
  ],
});
/** An effect with two sources, as Layer Forge has six. */
const pair: EffectDef = {
  id: "pair",
  name: "pair",
  blurb: "",
  frag: "",
  params: [
    { kind: "text", key: "a", label: "A", default: "", keep: true, source: true },
    { kind: "text", key: "b", label: "B", default: "", keep: true, source: true },
  ],
};
const effects = { plain: fake("plain"), stirrer: fake("stirrer", true), pair };
const genome = (effect: string, params: Record<string, number | string> = {}): Genome => ({
  effect,
  params: { size: 0.5, picture: "", ...params },
  gradient: { stops: [{ pos: 0, color: [0, 0, 0] }, { pos: 1, color: [1, 1, 1] }] },
  seed: 7,
});
/** g holding a chain of n pictures of plain genomes. */
const nested = (n: number): Genome => (n === 0 ? genome("plain") : withPicture(genome("plain"), nested(n - 1), 0));

describe("sourceOf", () => {
  it("round-trips what withPicture stored", () => {
    const src = genome("stirrer", { size: 0.9 });
    const g = withPicture(genome("plain"), src, 2);
    expect(g.params.picMode).toBe(2);
    expect(sourceOf(g, effects)).toEqual(src);
  });

  it("is null for no picture, bad JSON, an unknown effect or no gradient", () => {
    expect(sourceOf(genome("plain"), effects)).toBeNull();
    expect(sourceOf(genome("plain", { picture: "{not json" }), effects)).toBeNull();
    expect(sourceOf(genome("plain", { picture: JSON.stringify(genome("nope")) }), effects)).toBeNull();
    const flat = { ...genome("plain"), gradient: { stops: [] } };
    expect(sourceOf(genome("plain", { picture: JSON.stringify(flat) }), effects)).toBeNull();
  });

  it("is null for a gradient stop that isn't numbers", () => {
    const bad = (stop: unknown) => ({ ...genome("plain"), gradient: { stops: [stop, { pos: 1, color: [1, 1, 1] }] } });
    expect(sourceOf(genome("plain", { picture: JSON.stringify(bad({ pos: "x", color: [0, 0, 0] })) }), effects)).toBeNull();
    expect(sourceOf(genome("plain", { picture: JSON.stringify(bad({ pos: 0, color: [0, 0] })) }), effects)).toBeNull();
    expect(sourceOf(genome("plain", { picture: JSON.stringify(bad({ pos: 0, color: [0, "a", 0] })) }), effects)).toBeNull();
  });

  it("fills a param the source lacks with its default", () => {
    const old = { ...genome("plain"), params: { picture: "" } };
    expect(sourceOf(genome("plain", { picture: JSON.stringify(old) }), effects)?.params.size).toBe(0.3);
  });
});

describe("layers", () => {
  it("counts nested pictures, up to one past the limit", () => {
    expect(layers(nested(0), effects)).toBe(0);
    expect(layers(nested(1), effects)).toBe(1);
    expect(layers(nested(3), effects)).toBe(3);
    expect(layers(nested(5), effects)).toBe(4);
  });

  it("allows sending only below three layers", () => {
    expect(canSend(nested(2), effects)).toBe(true);
    expect(canSend(nested(3), effects)).toBe(false);
  });
});

describe("stirSource", () => {
  it("finds the genome that stirs, itself included", () => {
    const s = genome("stirrer", { size: 0.1 });
    expect(stirSource(s, effects)).toEqual(s);
    expect(stirSource(withPicture(genome("plain"), s, 0), effects)).toEqual(s);
    expect(stirSource(nested(2), effects)).toBeNull();
  });
});

describe("sources as a tree", () => {
  const both = (a: Genome | string, b: Genome | string): Genome => ({
    ...genome("pair"),
    params: { a: typeof a === "string" ? a : JSON.stringify(a), b: typeof b === "string" ? b : JSON.stringify(b) },
  });

  it("sourcesOf reads every source param in order", () => {
    const g = both(genome("plain", { size: 0.1 }), genome("stirrer"));
    expect(sourcesOf(g, effects).map((s) => s.key)).toEqual(["a", "b"]);
    expect(sourcesOf(g, effects)[0].genome.params.size).toBe(0.1);
    expect(sourcesOf(both("", "{not json"), effects)).toEqual([]);
  });

  it("stirSource finds a stirrer in any branch", () => {
    const s = genome("stirrer", { size: 0.2 });
    expect(stirSource(both(genome("plain"), s), effects)).toEqual(s);
    expect(stirSource(both(genome("plain"), ""), effects)).toBeNull();
  });

  it("layers is the deepest branch", () => {
    expect(layers(both(nested(2), genome("plain")), effects)).toBe(3);
    expect(layers(both("", ""), effects)).toBe(0);
  });

  it("imageIds finds ids at any depth, once", () => {
    const img = { effect: "image", params: { image: "img-abc123" } };
    const inner = genome("plain", { picture: JSON.stringify(img) });
    const g = both(inner, JSON.stringify(img) as string);
    expect(imageIds(JSON.stringify(g))).toEqual(["img-abc123"]);
    expect(imageIds(JSON.stringify(genome("plain")))).toEqual([]);
    expect(imageIds(JSON.stringify({ image: "img-lx9k2-4fz0q" }))).toEqual(["img-lx9k2-4fz0q"]);
  });
});

describe("pictureSize", () => {
  it("uses the live edge it's given", () => {
    expect(pictureSize([377, 212], 16384, 512)).toEqual([512, 288]);
    expect(pictureSize([150, 150], 16384, 256)).toEqual([256, 256]);
    expect(pictureSize([8192, 4608], 16384, 512)).toEqual([8192, 4608]);
  });

  it("draws live pictures 1024 px long, shared by views of one Format", () => {
    expect(pictureSize([377, 377], 16384)).toEqual([1024, 1024]);
    expect(pictureSize([377, 212], 16384)).toEqual([1024, 576]);
    expect(pictureSize([245, 138], 16384)).toEqual([1024, 576]);
    expect(pictureSize([212, 377], 16384)).toEqual([576, 1024]);
  });

  it("draws export pictures at the export's size, within the GPU's limit", () => {
    expect(pictureSize([8192, 4608], 16384)).toEqual([8192, 4608]);
    expect(pictureSize([8192, 8192], 4096)).toEqual([4096, 4096]);
  });
});

describe("budgetScale", () => {
  const GB = 2 ** 30;
  const bytes = (sizes: [number, number][], k: number) => sizes.reduce((n, [w, h]) => n + (Math.round(w * k) * Math.round(h * k) * 16) / 3, 0);
  it("is 1 when the pictures fit", () => {
    expect(budgetScale(Array.from({ length: 6 }, () => [1024, 1024] as [number, number]), GB)).toBe(1);
  });
  it("shrinks them all by one factor until they fit", () => {
    const sizes = Array.from({ length: 6 }, () => [8192, 8192] as [number, number]);
    const k = budgetScale(sizes, GB);
    expect(k).toBeLessThan(1);
    expect(k).toBeGreaterThan(0.5);
    expect(bytes(sizes, k)).toBeLessThanOrEqual(GB);
  });
});
