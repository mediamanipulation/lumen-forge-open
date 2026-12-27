import { describe, expect, it } from "vitest";
import { MATERIALS, RANDOM_JITTER, nearestMaterial, randomMaterial } from "./materials";

describe("nearestMaterial", () => {
  it("names each material exactly", () => {
    for (const [name, m] of Object.entries(MATERIALS)) expect(nearestMaterial(m)).toEqual({ name, exact: true });
  });

  it("names the nearest one when the dials are off, and says so", () => {
    expect(nearestMaterial({ ...MATERIALS.ketchup, response: MATERIALS.ketchup.response + 0.1 })).toEqual({ name: "ketchup", exact: false });
    expect(nearestMaterial({ ...MATERIALS.honey, thickness: 0.95 })).toEqual({ name: "honey", exact: false });
  });

  it("halves Stir response so every axis spans 1", () => {
    // 0.03 on Stir response is 0.015 once halved: still exact. 0.03 on Thickness is not.
    expect(nearestMaterial({ ...MATERIALS.water, response: 0.03 }).exact).toBe(true);
    expect(nearestMaterial({ ...MATERIALS.water, thickness: 0.03 }).exact).toBe(false);
  });
});

describe("randomMaterial", () => {
  it("stays near a material and keeps a locked dial", () => {
    const current = { ...MATERIALS.water, thickness: 0.42 };
    for (let i = 0; i < 200; i++) {
      const m = randomMaterial(current, new Set(["thickness"]));
      expect(m.thickness).toBe(0.42);
      expect(Object.values(MATERIALS).some((t) => Math.abs(m.response - t.response) <= 2 * RANDOM_JITTER + 1e-9 && Math.abs(m.yield - t.yield) <= RANDOM_JITTER + 1e-9)).toBe(true);
    }
  });
});
