import { describe, expect, it } from "vitest";
import { bayerDither, GifWriter } from "./gif";

const flat = (w: number, h: number, rgb: [number, number, number]) => {
  const d = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) d.set([...rgb, 255], i * 4);
  return d;
};

describe("bayerDither", () => {
  it("keeps a flat colour near itself, on average the same", () => {
    const out = bayerDither(flat(8, 8, [100, 150, 200]), 8, 8, 12);
    let sum = 0;
    for (let i = 0; i < 64; i++) {
      expect(Math.abs(out[i * 4] - 100)).toBeLessThanOrEqual(6);
      expect(Math.abs(out[i * 4 + 2] - 200)).toBeLessThanOrEqual(6);
      expect(out[i * 4 + 3]).toBe(255);
      sum += out[i * 4 + 1];
    }
    expect(Math.abs(sum / 64 - 150)).toBeLessThan(0.5);
  });

  it("turns a level between two palette steps into a mix of both in proportion", () => {
    // 8 lies a quarter of the way from 0 to 32: a quarter of its pixels should round up to 32.
    const out = bayerDither(flat(8, 8, [8, 8, 8]), 8, 8, 32);
    let up = 0;
    for (let i = 0; i < 64; i++) if (Math.round(out[i * 4] / 32) === 1) up++;
    expect(up).toBe(16);
  });

  it("doesn't change its input", () => {
    const src = flat(4, 4, [10, 20, 30]);
    bayerDither(src, 4, 4);
    expect([...src.slice(0, 4)]).toEqual([10, 20, 30, 255]);
  });
});

describe("GifWriter", () => {
  it("writes a looping GIF of 40 ms frames, a Blob part a frame", async () => {
    const g = new GifWriter(4, 4);
    for (const c of [0, 128, 255]) g.add(flat(4, 4, [c, 255 - c, 64]));
    const blob = g.finish();
    expect(blob).toBeInstanceOf(Blob);
    expect(blob.type).toBe("image/gif");
    const b = new Uint8Array(await blob.arrayBuffer());
    expect(new TextDecoder().decode(b.slice(0, 6))).toBe("GIF89a");
    expect(new TextDecoder().decode(b)).toContain("NETSCAPE2.0");
    // Graphic control blocks: 21 F9 04, packed, delay (little-endian hundredths).
    const delays: number[] = [];
    for (let i = 0; i + 5 < b.length; i++) if (b[i] === 0x21 && b[i + 1] === 0xf9 && b[i + 2] === 4) delays.push(b[i + 4] | (b[i + 5] << 8));
    expect(delays).toEqual([4, 4, 4]);
    expect(b[b.length - 1]).toBe(0x3b);
    // Width and height in the screen descriptor.
    expect(b[6] | (b[7] << 8)).toBe(4);
    expect(b[8] | (b[9] << 8)).toBe(4);
  });
});
