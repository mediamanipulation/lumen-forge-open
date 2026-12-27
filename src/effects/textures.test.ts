import { describe, expect, it } from "vitest";
import { formatView, fromFixed, parseView, zoomView, type DeepView } from "../engine/deep";
import { buildFragment } from "../engine/glsl";
import { clockFor, motionUniforms } from "../engine/motion";
import type { Genome, GpuInfo } from "../engine/types";
import { defaultGenome } from "./index";
import { textures } from "./textures";

const gpu = { seedOffset: () => [0.25, -0.5] } as unknown as GpuInfo;
/** Somewhere deep and off the origin. */
const START = formatView(zoomView(parseView(undefined), 12.5, 0.3, -0.2));
const look = (params: Record<string, number | string> = {}): Genome => {
  const g = defaultGenome("textures");
  return { ...g, params: { ...g.params, view: START, rot: 0, scale: 3, stretch: 1, ...params } };
};
/** The uniforms a draw at clock time t gets, or a draw with no clock (t null). */
const at = (g: Genome, t: number | null) => textures.uniforms!(g, gpu, t === null ? null : clockFor(g, t));
/** The same look still, its view zoomed dz doublings into the center. */
const zoomed = (g: Genome, dz: number) =>
  textures.uniforms!({ ...g, params: { ...g.params, mDive: 0, view: formatView(zoomView(parseView(g.params.view as string), dz, 0, 0)) } }, gpu, null);
const xy = (v: DeepView) => [fromFixed(v.x, v.bits), fromFixed(v.y, v.bits)];

describe("Dive", () => {
  it("is a motion in Texture Forge's Motion section, carried out on the CPU", () => {
    const def = textures.params.find((d) => d.key === "mDive")!;
    expect(def).toMatchObject({ kind: "range", label: "Dive", min: -4, max: 4, motion: true, cpu: true, group: "motion", default: 0 });
  });

  it("draws frame 0 as the look as set, and so does a draw with no clock", () => {
    expect(at(look({ mDive: 1 }), 0)).toEqual(at(look({ mDive: 0 }), null));
    expect(at(look({ mDive: 1 }), null)).toEqual(at(look({ mDive: 0 }), null));
  });

  it("zooms its speed in doublings per loop, into the center", () => {
    expect(at(look({ mDive: 1 }), 4)).toEqual(zoomed(look(), 0.5));
    expect(at(look({ mDive: 2, loop: 4 }), 1)).toEqual(zoomed(look(), 0.5));
  });

  it("starts again at each loop's end in Loop mode", () => {
    expect(at(look({ mDive: 1 }), 8)).toEqual(at(look(), null));
    expect(at(look({ mDive: 1 }), 12)).toEqual(zoomed(look(), 0.5));
  });

  it("keeps diving when it runs free", () => {
    expect(at(look({ mDive: 2, loopMode: 1 }), 100)).toEqual(zoomed(look(), 25));
  });

  it("climbs out when turned the other way", () => {
    expect(at(look({ mDive: -1 }), 4)).toEqual(zoomed(look(), -0.5));
  });

  it("holds at the deepest zoom", () => {
    const deepest = zoomed(look(), 4096 - 12.5);
    expect(at(look({ mDive: 4, loop: 2, loopMode: 1 }), 1e5)).toEqual(deepest);
    expect(at(look({ mDive: 4, loop: 2, loopMode: 1 }), 2e5)).toEqual(deepest);
  });

  it("leaves the shader alone: Dive alone draws with the plain shader", () => {
    const g = look({ mDive: 1 });
    expect(motionUniforms(textures, g, clockFor(g, 4))).toBeNull();
    const both = look({ mDive: 1, mEvolve: 1 });
    const u = motionUniforms(textures, both, clockFor(both, 4))!;
    expect(u.m_mEvolve).toBeGreaterThan(0);
    expect(u).not.toHaveProperty("m_mDive");
    expect(buildFragment(textures, ["", "MOTION"])).not.toContain("m_mDive");
  });
});

describe("dragging and zooming mid-dive", () => {
  const base = parseView(START);

  it("drags by what's on screen, leaving the zoom as set", () => {
    const g = look({ mDive: 1, loopMode: 1 });
    // One doubling into the dive: the same drag moves the texture half as far.
    const still = parseView(textures.nav!.pan!(g.params, 0.1, 0.05).view as string);
    const deep = parseView(textures.nav!.pan!(g.params, 0.1, 0.05, { clock: clockFor(g, 8) }).view as string);
    expect(deep.zoom).toBe(base.zoom);
    const [bx, by] = xy(base), [sx, sy] = xy(still), [dx, dy] = xy(deep);
    expect(dx - bx).toBeCloseTo((sx - bx) / 2, 14);
    expect(dy - by).toBeCloseTo((sy - by) / 2, 14);
  });

  it("zooms about the pointer as the texture is drawn", () => {
    const g = look({ mDive: 1, loopMode: 1 });
    const a: [number, number] = [0.3, -0.2];
    const after = parseView(textures.nav!.zoom!(g.params, 2, a, { clock: clockFor(g, 8) }).view as string);
    expect(after.zoom).toBeCloseTo(base.zoom + 1, 12);
    // The world point under the pointer, drawn one doubling deeper than the view as set (the
    // pointer in texture units is 3·a at Scale 3), stays put.
    const under = (v: DeepView) => xy(v).map((c, i) => c + 2 ** -(v.zoom + 1) * 3 * a[i]);
    const [u0, u1] = under(base), [w0, w1] = under(after);
    expect(w0).toBeCloseTo(u0, 14);
    expect(w1).toBeCloseTo(u1, 14);
  });
});
