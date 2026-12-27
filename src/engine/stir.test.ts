import { describe, expect, it } from "vitest";
import { MAX_STROKE_TICKS, SETTLE_TICKS, appendStroke, decodeStir, encodeStir, quantize, strokeTicks } from "./stir";
import type { Stroke } from "./stir";

function stroke(n: number, gap = 0): Stroke {
  return { gap, radius: 0.05, pts: Array.from({ length: n }, () => [0.5, 0.5] as [number, number]) };
}

describe("stir log", () => {
  it("round-trips strokes through quantization", () => {
    const s: Stroke = { gap: 12, radius: 0.05, pts: [[0.25, 0.5], [0.26, 0.52], [0.3, 0.5]] };
    const out = decodeStir(encodeStir({ strokes: [s] }));
    expect(out.strokes).toHaveLength(1);
    expect(out.strokes[0].gap).toBe(12);
    expect(out.strokes[0].radius).toBe(quantize(0.05));
    s.pts.forEach(([x, y], i) => {
      expect(out.strokes[0].pts[i][0]).toBe(quantize(x));
      expect(out.strokes[0].pts[i][1]).toBe(quantize(y));
    });
  });

  it("empty log is the empty string", () => {
    expect(encodeStir({ strokes: [] })).toBe("");
    expect(decodeStir("")).toEqual({ strokes: [] });
    expect(decodeStir(undefined)).toEqual({ strokes: [] });
  });

  it("bad input decodes to an empty log", () => {
    const good = encodeStir({ strokes: [stroke(5)] });
    expect(decodeStir("garbage")).toEqual({ strokes: [] });
    expect(decodeStir("s1:!!!")).toEqual({ strokes: [] });
    expect(decodeStir(good.slice(0, -6))).toEqual({ strokes: [] });
  });

  it("quantize clamps and rounds", () => {
    expect(quantize(-0.1)).toBe(0);
    expect(quantize(1.2)).toBe(1);
    expect(quantize(0.123456)).toBe(Math.round(0.123456 * 4096) / 4096);
  });

  it("long gaps are stored as SETTLE_TICKS", () => {
    const out = decodeStir(encodeStir({ strokes: [stroke(2, 500)] }));
    expect(out.strokes[0].gap).toBe(SETTLE_TICKS);
  });

  it("appendStroke caps total ticks", () => {
    const base = { strokes: [stroke(MAX_STROKE_TICKS - 10)] };
    const r = appendStroke(base, stroke(50));
    expect(r.full).toBe(true);
    expect(strokeTicks(r.log)).toBe(MAX_STROKE_TICKS);
    expect(r.log.strokes[1].pts).toHaveLength(10);
    const room = appendStroke({ strokes: [] }, stroke(50));
    expect(room.full).toBe(false);
    expect(strokeTicks(room.log)).toBe(50);
  });

  it("a full three-minute log stays under 200 KB", () => {
    const pts: [number, number][] = Array.from({ length: MAX_STROKE_TICKS }, (_, i) => [(i % 4096) / 4096, 0.5]);
    expect(encodeStir({ strokes: [{ gap: 0, radius: 0.05, pts }] }).length).toBeLessThan(200000);
  });
});
