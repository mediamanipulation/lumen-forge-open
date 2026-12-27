import { describe, expect, it } from "vitest";
import { ASPECTS } from "../state";
import { fake, g, look } from "../library/testLooks";
import {
  CANT_RUN_REASON,
  defaultStills,
  exportBlocker,
  markLabel,
  nextToReview,
  parseStills,
  shareGroups,
  STILL_EDGES,
  stillName,
  stillSize,
  STIR_REASON,
  timeLeft,
} from "./plan";

describe("stillSize", () => {
  it("fits the long edge", () => {
    expect(stillSize(4096, { w: 16, h: 9 })).toEqual([4096, 2304]);
    expect(stillSize(2048, { w: 4, h: 5 })).toEqual([1638, 2048]);
  });
  it("matches what ExportMenu computed before", () => {
    for (const a of ASPECTS)
      for (const edge of STILL_EDGES) {
        const w = a.w >= a.h ? edge : Math.round((edge * a.w) / a.h);
        const h = a.h >= a.w ? edge : Math.round((edge * a.h) / a.w);
        expect(stillSize(edge, a)).toEqual([w, h]);
      }
  });
});

describe("stillName", () => {
  it("adds the extension and numbers repeats", () => {
    const taken = new Set<string>();
    expect(stillName("Prism Bloom 3", "png", taken)).toBe("Prism Bloom 3.png");
    expect(stillName("Prism Bloom 3", "png", taken)).toBe("Prism Bloom 3 (2).png");
  });
  it("compares case-insensitively but keeps the look's case", () => {
    const taken = new Set<string>();
    stillName("Ember", "png", taken);
    expect(stillName("ember", "png", taken)).toBe("ember (2).png");
  });
  it("strips characters Windows refuses", () => {
    expect(stillName('a<b>c:d"e/f\\g|h?i*', "png", new Set())).toBe("abcdefghi.png");
    expect(stillName("Trailing. . ", "png", new Set())).toBe("Trailing.png");
  });
  it("falls back to Untitled", () => {
    const taken = new Set<string>();
    expect(stillName("???", "png", taken)).toBe("Untitled.png");
    expect(stillName("...", "png", taken)).toBe("Untitled (2).png");
  });
  it("avoids reserved names", () => {
    expect(stillName("CON", "png", new Set())).toBe("CON_.png");
    expect(stillName("lpt1", "png", new Set())).toBe("lpt1_.png");
  });
  it("puts the _ before the first dot, where Windows still sees the reserved name", () => {
    expect(stillName("con.x", "png", new Set())).toBe("con_.x.png");
    expect(stillName("NUL.tar.gz", "jpeg", new Set())).toBe("NUL_.tar.gz.jpg");
    expect(stillName("console.x", "png", new Set())).toBe("console.x.png");
  });
  it("uses .jpg for JPEG", () => {
    expect(stillName("A", "jpeg", new Set())).toBe("A.jpg");
  });
});

describe("exportBlocker", () => {
  const effects = { gradient: fake("gradient"), fluid: fake("fluid", true) };
  const yes = () => true;
  it("lets a plain look through", () => {
    expect(exportBlocker(look({}), yes, effects)).toBeNull();
  });
  it("blocks a stirred Fluid Lab", () => {
    const fl = { ...g("fluid"), params: { picture: "", stir: "abc" } };
    expect(exportBlocker(look({ genome: fl }), yes, effects)).toBe(STIR_REASON);
  });
  it("blocks an unstirred Fluid Lab and a picture of one", () => {
    expect(exportBlocker(look({ genome: g("fluid") }), yes, effects)).toBe(STIR_REASON);
  });
  it("blocks what can't run", () => {
    expect(exportBlocker(look({}), () => false, effects)).toBe(CANT_RUN_REASON);
  });
});

describe("shareGroups", () => {
  it("groups by count", () => {
    expect(shareGroups(Array(25).fill(5e6))).toEqual([[0, 10], [10, 20], [20, 25]]);
  });
  it("groups by bytes", () => {
    expect(shareGroups([60e6, 60e6, 10e6])).toEqual([[0, 1], [1, 3]]);
    expect(shareGroups([150e6, 1e6])).toEqual([[0, 1], [1, 2]]);
  });
  it("is empty for nothing", () => {
    expect(shareGroups([])).toEqual([]);
  });
});

describe("nextToReview", () => {
  const v = ["keep", undefined, "reject", undefined] as const;
  it("finds the next undecided, wrapping", () => {
    expect(nextToReview([...v], 1)).toBe(3);
    expect(nextToReview([...v], 3)).toBe(1);
    expect(nextToReview(["keep", "reject"], 0)).toBe(-1);
  });
});

describe("labels", () => {
  it("markLabel", () => {
    expect(markLabel({ at: 0, edge: 4096, type: "png", aspect: 0 })).toBe("4K PNG");
    expect(markLabel({ at: 0, edge: 2048, type: "jpeg", aspect: 0 })).toBe("2K JPEG");
  });
  it("timeLeft", () => {
    expect(timeLeft(20000, 2, 6)).toBe("40 s left");
    expect(timeLeft(60000, 1, 5)).toBe("4 min left");
    expect(timeLeft(0, 0, 5)).toBe("");
    expect(timeLeft(5000, 0.5, 4)).toBe("35 s left");
    expect(timeLeft(5000, 3.99, 4)).toBe("");
    expect(timeLeft(5000, 4, 4)).toBe("");
  });
});

describe("choices", () => {
  it("defaults", () => {
    expect(defaultStills(false, 1)).toEqual({ edge: 4096, type: "png", aspect: 1 });
    expect(defaultStills(true, 0)).toEqual({ edge: 2048, type: "jpeg", aspect: 0 });
  });
  it("parseStills falls back on anything invalid", () => {
    expect(parseStills({ edge: 3000 }, false, 1)).toEqual(defaultStills(false, 1));
    expect(parseStills(null, true, 0)).toEqual(defaultStills(true, 0));
    expect(parseStills({ edge: 8192, type: "jpeg", aspect: 2 }, false, 0)).toEqual({ edge: 8192, type: "jpeg", aspect: 2 });
  });
  it("brings a stored 8K choice down to 4K on a phone", () => {
    expect(parseStills({ edge: 8192, type: "png", aspect: 3 }, true, 0)).toEqual({ edge: 4096, type: "png", aspect: 3 });
    expect(parseStills({ edge: 2048, type: "png", aspect: 3 }, true, 0)).toEqual({ edge: 2048, type: "png", aspect: 3 });
  });
});
