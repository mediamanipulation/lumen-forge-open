import { describe, expect, it } from "vitest";
import { animatedWebp, webpSize } from "./webp.mjs";

const fourcc = (b, at) => String.fromCharCode(...b.subarray(at, at + 4));
const u32 = (b, at) => b[at] | (b[at + 1] << 8) | (b[at + 2] << 16) | (b[at + 3] * 2 ** 24);
const u24 = (b, at) => b[at] | (b[at + 1] << 8) | (b[at + 2] << 16);

/** A still lossy WebP as a browser writes one: RIFF, WEBP, one "VP8 " chunk whose payload starts
 *  with the frame tag, the start code and the size. bodyLength makes the chunk odd or even. */
function still(w, h, bodyLength = 11) {
  const payload = new Uint8Array(10 + bodyLength);
  payload.set([0x10, 0x02, 0x00, 0x9d, 0x01, 0x2a, w & 0xff, w >> 8, h & 0xff, h >> 8]);
  const pad = payload.length % 2;
  const out = new Uint8Array(12 + 8 + payload.length + pad);
  const dv = new DataView(out.buffer);
  out.set([..."RIFF"].map((c) => c.charCodeAt(0)), 0);
  dv.setUint32(4, out.length - 8, true);
  out.set([..."WEBPVP8 "].map((c) => c.charCodeAt(0)), 8);
  dv.setUint32(16, payload.length, true);
  out.set(payload, 20);
  return out;
}

/** The chunks after the RIFF header: [fourcc, offset of the payload, size]. */
function chunks(b) {
  const out = [];
  for (let at = 12; at < b.length; ) {
    const size = u32(b, at + 4);
    out.push([fourcc(b, at), at + 8, size]);
    at += 8 + size + (size % 2);
  }
  return out;
}

describe("webpSize", () => {
  it("reads a lossy still's size", () => expect(webpSize(still(960, 480))).toEqual({ width: 960, height: 480 }));
  it("refuses what isn't a WebP", () => expect(() => webpSize(new Uint8Array(40))).toThrow(/WebP/));
});

describe("animatedWebp", () => {
  const frames = [still(320, 200, 11), still(320, 200, 12), still(320, 200, 15)];
  const out = animatedWebp(frames, { delayMs: 83 });

  it("is one RIFF file whose size field is its length less 8", () => {
    expect(fourcc(out, 0)).toBe("RIFF");
    expect(fourcc(out, 8)).toBe("WEBP");
    expect(u32(out, 4)).toBe(out.length - 8);
  });

  it("says it's animated, with the frames' size as its canvas", () => {
    const [name, at, size] = chunks(out)[0];
    expect([name, size]).toEqual(["VP8X", 10]);
    expect(out[at] & 0x02).toBe(0x02);
    expect([u24(out, at + 4) + 1, u24(out, at + 7) + 1]).toEqual([320, 200]);
  });

  it("loops forever unless told otherwise", () => {
    const [name, at] = chunks(out)[1];
    expect(name).toBe("ANIM");
    expect(out[at + 4] | (out[at + 5] << 8)).toBe(0);
    const twice = animatedWebp(frames, { delayMs: 83, loops: 2 }), [, at2] = chunks(twice)[1];
    expect(twice[at2 + 4]).toBe(2);
  });

  it("has one frame chunk per still, each with the delay, the size and its picture", () => {
    const anmf = chunks(out).slice(2);
    expect(anmf.map(([n]) => n)).toEqual(["ANMF", "ANMF", "ANMF"]);
    for (const [k, [, at]] of anmf.entries()) {
      expect([u24(out, at + 6) + 1, u24(out, at + 9) + 1, u24(out, at + 12)]).toEqual([320, 200, 83]);
      expect(out[at + 15] & 0x02).toBe(0x02); // drawn over the last frame, not blended with it
      expect(fourcc(out, at + 16)).toBe("VP8 ");
      expect(u32(out, at + 20)).toBe(u32(frames[k], 16));
    }
  });

  it("pads every odd chunk to an even length, so the chunks line up to the end", () => {
    const list = chunks(out), [, at, size] = list[list.length - 1];
    expect(at + size + (size % 2)).toBe(out.length);
  });

  it("refuses frames of two sizes, and no frames", () => {
    expect(() => animatedWebp([still(320, 200), still(321, 200)], { delayMs: 50 })).toThrow(/size/);
    expect(() => animatedWebp([], { delayMs: 50 })).toThrow(/frame/);
  });
});
