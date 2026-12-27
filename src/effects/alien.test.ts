import { describe, expect, it } from "vitest";
import { buildFragment } from "../engine/glsl";
import { addLayer, MATERIAL, slot } from "../engine/layers";
import { moves } from "../engine/motion";
import { randomize } from "../engine/mutate";
import { layers as depth, parseSource, sourcesOf } from "../engine/picture";
import type { Genome } from "../engine/types";
import { alien, lightToPoint, pointToLight, reliefJson, RELIEF_ID, SURFACE_NAMES } from "./alien";
import { defaultGenome, EFFECT_LIST, EFFECTS } from "./index";
import { quickMaterialOf, QUICK_NAMES, withQuickMaterial } from "./quickMaterials";
import { nearestSkin, SKIN_NAMES, SKINS, withSkin } from "./skins";

const look = (patch: Genome["params"] = {}): Genome => ({ ...defaultGenome("alien"), params: { ...defaultGenome("alien").params, ...patch } });

describe("Alien Forge", () => {
  it("is the tenth forge, and its relief isn't one", () => {
    expect(EFFECT_LIST.map((e) => e.id).indexOf("alien")).toBe(9);
    expect(EFFECT_LIST.some((e) => e.id === RELIEF_ID)).toBe(false);
    expect(EFFECTS[RELIEF_ID]).toBeDefined();
  });

  it("draws from a relief that holds only what changes the height", () => {
    const g = look(), json = reliefJson(g);
    for (const patch of [{ gloss: 1 }, { metal: 1 }, { lightAz: 3 }, { peaks: 0 }, { colorBy: 1 }, { mLight: 1 }] as Genome["params"][]) expect(reliefJson(look(patch))).toBe(json);
    expect(reliefJson({ ...g, gradient: SKINS.gold.gradient })).toBe(json);
    for (const patch of [{ surface: 1 }, { strange: 0.9 }, { zoom: 2 }, { rot: 9 }, { x: 1 }, { y: 1 }, { mDrift: 1 }, { loop: 4 }] as Genome["params"][]) expect(reliefJson(look(patch))).not.toBe(json);
    expect(reliefJson({ ...g, seed: 5 })).not.toBe(json);
    const [src] = sourcesOf(g, EFFECTS);
    expect([src.genome.effect, src.json]).toEqual([RELIEF_ID, json]);
    expect(parseSource(json, EFFECTS)?.params.surface).toBe(2);
  });

  it("counts as one level of pictures, so it fits in a layer and one level more", () => {
    expect(depth(look(), EFFECTS)).toBe(1);
    const stack = addLayer(defaultGenome("layers"), look(), "Alien Forge", EFFECTS)!;
    expect(depth(stack, EFFECTS)).toBe(2);
  });

  it("moves with Drift and with Light circles", () => {
    expect(moves(look(), EFFECTS)).toBe(false);
    expect(moves(look({ mDrift: 1 }), EFFECTS)).toBe(true);
    expect(moves(look({ mLight: -0.5 }), EFFECTS)).toBe(true);
  });

  it("compiles one surface at a time, and reads the light's turn only in its moving shader", () => {
    expect(EFFECTS[RELIEF_ID].variant!(look({ surface: 5 }), {})).toBe("SURFACE 5");
    expect(EFFECTS[RELIEF_ID].variant!(look({ surface: 99 }), {})).toBe(`SURFACE ${SURFACE_NAMES.length - 1}`);
    expect(buildFragment(alien, "RELIEF")).not.toContain("uniform float m_mLight");
    expect(buildFragment(alien, ["RELIEF", "MOTION"])).toContain("uniform float m_mLight");
  });

  it("turns a light into a point and back", () => {
    for (const [az, el] of [[0, 45], [130, 30], [197, 68], [359, 80]]) {
      const back = pointToLight(...lightToPoint(az, el));
      expect(back.lightAz).toBeCloseTo(az, 6);
      expect(back.lightEl).toBeCloseTo(el, 6);
    }
    expect(pointToLight(0, 0).lightEl).toBe(90);
    // Dragged far off the picture, it stays within the dial.
    const far = pointToLight(9, 0);
    expect(far.lightEl).toBeGreaterThanOrEqual(20);
  });

  it("drags the light with the pointer and zooms about it", () => {
    const p = look({ lightAz: 0, lightEl: 60, rot: 90, zoom: 1, x: 0.2, y: -0.1 }).params;
    const [x0, y0] = lightToPoint(0, 60), moved = alien.nav!.pan!(p, 0.1, 0.05);
    const [x1, y1] = lightToPoint(moved.lightAz as number, moved.lightEl as number);
    expect([x1 - x0, y1 - y0].map((v) => +v.toFixed(6))).toEqual([0.2, 0.1]);
    // Where the surface is under a point: turned, scaled and moved, as the shader has it.
    const under = (q: Genome["params"], [a, b]: [number, number]) => {
      const t = ((q.rot as number) * Math.PI) / 180, k = 2 * 2 ** -(q.zoom as number);
      return [(Math.cos(t) * a - Math.sin(t) * b) * k + (q.x as number), (Math.sin(t) * a + Math.cos(t) * b) * k + (q.y as number)].map((v) => +v.toFixed(6));
    };
    const at: [number, number] = [0.3, -0.2], zoomed = { ...p, ...alien.nav!.zoom!(p, 2, at) } as Genome["params"];
    expect(zoomed.zoom).toBe(2);
    expect(under(zoomed, at)).toEqual(under(p, at));
  });
});

describe("skins", () => {
  it("are each found by their own dials, and leave a locked gradient alone", () => {
    const g = look();
    for (const name of SKIN_NAMES) {
      const on = withSkin(g, name);
      expect(nearestSkin(on.params)).toEqual({ name, exact: true });
      expect(on.gradient).toEqual(SKINS[name].gradient);
      expect(withSkin(g, name, true).gradient).toBe(g.gradient);
      expect(on.params.surface).toBe(g.params.surface);
    }
  });

  it("are what Randomize starts from, and it keeps what's locked", () => {
    const g = look({ surface: 3, metal: 0.123, zoom: 3.5 });
    const locked = new Set(["surface", "metal", "zoom", "gradient"]);
    for (let i = 0; i < 40; i++) {
      const r = randomize(alien, g, locked, EFFECTS);
      expect([r.params.surface, r.params.metal, r.params.zoom]).toEqual([3, 0.123, 3.5]);
      expect(r.gradient).toBe(g.gradient);
      expect([r.params.x, r.params.y]).toEqual([0, 0]);
      for (const k of ["gloss", "mirror", "film", "soft", "glow"]) expect(r.params[k]).toBeGreaterThanOrEqual(0), expect(r.params[k]).toBeLessThanOrEqual(1);
    }
  });
});

describe("the Material job", () => {
  const stack = () => defaultGenome("layers");
  const E = EFFECTS.layers;

  it("adds its code only for the layers that do it", () => {
    expect(E.variant!(stack(), {})).toBe("LAYERS 2");
    const on = { ...stack(), params: { ...stack().params, l2Job: MATERIAL } };
    expect(E.variant!(on, {})).toEqual(["LAYERS 2", "MATERIAL", "COAT2"]);
    expect(E.variant!({ ...on, params: { ...on.params, l2Show: 0 } }, {})).toBe("LAYERS 2");
    expect([E.fine!(on, "l2"), E.fine!(on, "l1"), E.fine!(stack(), "l2")]).toEqual([true, false, false]);
    expect(buildFragment(E, "LAYERS 2")).not.toContain("uniform float u_l2Gloss;");
    expect(buildFragment(E, ["LAYERS 2", "MATERIAL", "COAT2"])).toContain("uniform float u_l2Gloss;");
  });

  it("shows its dials only for it, and shares Light from with Light", () => {
    const shown = (job: number) => E.params.filter((d) => d.group === "layer2" && (!d.when || d.when({ ...stack().params, l2Job: job }))).map((d) => d.label);
    expect(shown(3)).toContain("Light from");
    expect(shown(3)).not.toContain("Surface from");
    for (const label of ["Light from", "Surface from", "Peaks", "Light height", "Gloss", "Metal", "Reflection", "Reflects", "Oil film", "Color kept"]) expect(shown(MATERIAL)).toContain(label);
  });

  it("takes a quick material in one go, and tells when its dials have moved", () => {
    for (const name of QUICK_NAMES) {
      const g = withQuickMaterial(stack(), 2, name);
      expect(g.params.l2Job).toBe(MATERIAL);
      expect(quickMaterialOf(g.params, 2)).toBe(name);
      expect(quickMaterialOf({ ...g.params, [slot(2, "Gloss")]: 0.01 }, 2)).toBeNull();
      expect(g.params.l1).toBe(stack().params.l1);
    }
  });
});
