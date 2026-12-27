import { describe, expect, it } from "vitest";
import { EFFECTS } from "../../src/effects/index";
import { MAX_STRIP_BYTES, noStrip, STRIP_CASES, STRIP_FORGES, STRIP_SETUP, STRIP_SUBTLE, perRow, stripFileProblem, stripId, stripLabel, stripValues } from "./strips.mjs";

const range = (o) => ({ kind: "range", key: "k", label: "K", min: 0, max: 1, default: 0, ...o });

describe("stripValues", () => {
  it("spreads a range evenly", () => expect(stripValues(range({}))).toEqual([0, 0.25, 0.5, 0.75, 1]));
  it("rounds to the step", () => expect(stripValues(range({ min: 1, max: 16, step: 1 }))).toEqual([1, 5, 9, 12, 16]));
  it("spreads a sqrt range evenly in the root", () => {
    const v = stripValues(range({ min: 2, max: 300, step: 0.5, curve: "sqrt" }));
    expect(v).toHaveLength(5);
    expect(v[0]).toBe(2);
    expect(v[4]).toBe(300);
    const gaps = v.slice(1).map((x, i) => x - v[i]);
    for (let i = 1; i < gaps.length; i++) expect(gaps[i]).toBeGreaterThan(gaps[i - 1]);
  });
  it("gives every option of a choice", () => expect(stripValues({ kind: "choice", key: "c", label: "C", options: ["a", "b", "c"], default: 0 })).toEqual([0, 1, 2]));
  it("gives three colors for a color", () => expect(stripValues({ kind: "color", key: "c", label: "C", default: [0, 0, 0] })).toHaveLength(3));
});

describe("stripLabel", () => {
  it("uses the panel's number format", () => {
    expect(stripLabel(range({ min: 0, max: 360, step: 1 }), 30)).toBe("30");
    expect(stripLabel(range({ min: -12, max: 12 }), 2.5)).toBe("2.5");
    expect(stripLabel(range({ min: 0.2, max: 2.5 }), 1)).toBe("1.00");
    expect(stripLabel(range({}), 0.25)).toBe("0.250");
  });
  it("names an option and writes a color as hex", () => {
    expect(stripLabel({ kind: "choice", options: ["Clamp", "Repeat"] }, 1)).toBe("Repeat");
    expect(stripLabel({ kind: "color" }, [0.07, 0.07, 0.1])).toBe("#12121a");
  });
});

describe("STRIP_SETUP", () => {
  it("names real dials, and each has a caption", () => {
    for (const key of Object.keys(STRIP_SETUP)) {
      const [effect, param] = key.split(".");
      expect(EFFECTS[effect]?.params.some((p) => p.key === param), key).toBe(true);
      expect(STRIP_CASES[key], key).toBeTruthy();
    }
    expect(Object.keys(STRIP_CASES).sort()).toEqual(Object.keys(STRIP_SETUP).sort());
  });
});

describe("which dials get a strip", () => {
  const dials = (id) => EFFECTS[id].params.filter((p) => !noStrip(id, p));
  it("skips nav, motion, Loop, Fluid Lab's materials and Layer Forge's other slots", () => {
    const keys = (id) => dials(id).map((p) => p.key);
    expect(keys("gradient")).not.toContain("cx");
    expect(keys("gradient")).not.toContain("mFlow");
    expect(keys("gradient")).not.toContain("loop");
    expect(keys("gradient")).toContain("freq");
    expect(keys("fluid")).not.toContain("thickness");
    expect(keys("fluid")).toContain("blobSize");
    expect(keys("layers")).toContain("l2Mode");
    expect(keys("layers")).not.toContain("l2Show");
    expect(keys("layers")).not.toContain("l2Drift");
    expect(keys("layers").some((k) => /^l[13-6]/.test(k))).toBe(false);
  });
  it("gives every strip its own id", () => {
    const ids = STRIP_FORGES.flatMap((id) => dials(id).map((p) => stripId(id, p)));
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toContain("strip-layers-Mode");
    expect(ids).toContain("strip-gradient-freq");
  });
});

describe("STRIP_SUBTLE", () => {
  it("names real dials that get a strip", () => {
    for (const key of Object.keys(STRIP_SUBTLE)) {
      const [effect, param] = key.split(".");
      const d = EFFECTS[effect]?.params.find((p) => p.key === param);
      expect(d, key).toBeTruthy();
      expect(noStrip(effect, d), key).toBe(false);
      expect(STRIP_SUBTLE[key], key).toMatch(/^a small change/);
    }
  });
});

describe("perRow", () => {
  it("keeps up to five in a row and wraps more into balanced rows of at most four", () => {
    expect([1, 3, 5].map(perRow)).toEqual([1, 3, 5]);
    expect([6, 7, 8].map(perRow)).toEqual([3, 4, 4]);
  });
});

describe("stripFileProblem", () => {
  it("refuses an empty or oversized strip, so it never replaces a good file", () => {
    expect(stripFileProblem("strip-a.jpg", Buffer.alloc(200_000))).toBeNull();
    expect(stripFileProblem("strip-a.jpg", Buffer.alloc(0))).toContain("empty");
    expect(stripFileProblem("strip-a.jpg", Buffer.alloc(MAX_STRIP_BYTES + 1))).toContain("over");
  });
});
