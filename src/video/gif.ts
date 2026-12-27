/** GIF frames for video export (docs/video.md): each frame gets its own 256 colours, after an
 *  ordered dither so gradients don't band into stripes. The dither's pattern is the same every
 *  frame, so it doesn't crawl. */

import { applyPalette, GIFEncoder, quantize, type GifStream } from "gifenc";
import { GIF_FPS } from "./plan";

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
/** How far the dither moves a channel, end to end: about the gap between neighbouring colours of a
 *  256-colour palette over a look's gradients. */
const SPREAD = 8;

/** rgba with a 4×4 ordered dither of ±spread/2 on each colour channel, opaque; a new array. */
export function bayerDither(rgba: Uint8ClampedArray, w: number, h: number, spread = SPREAD): Uint8ClampedArray {
  const out = new Uint8ClampedArray(rgba.length);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const o = ((BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16 - 0.5) * spread;
      out[i] = rgba[i] + o;
      out[i + 1] = rgba[i + 1] + o;
      out[i + 2] = rgba[i + 2] + o;
      out[i + 3] = 255;
    }
  return out;
}

/** A GIF of w × h frames, 1/GIF_FPS s each, repeating forever: each frame's bytes become a Blob
 *  part, so the file is never one growing buffer. */
export class GifWriter {
  private gif: GifStream = GIFEncoder({ auto: false });
  private parts: Blob[] = [];

  constructor(
    private w: number,
    private h: number,
  ) {}

  add(rgba: Uint8ClampedArray) {
    const d = bayerDither(rgba, this.w, this.h);
    const palette = quantize(d, 256);
    const first = !this.parts.length;
    if (first) this.gif.writeHeader();
    this.gif.writeFrame(applyPalette(d, palette), this.w, this.h, { palette, delay: 1000 / GIF_FPS, repeat: 0, first });
    this.flush();
  }

  finish(): Blob {
    this.gif.finish();
    this.flush();
    return new Blob(this.parts, { type: "image/gif" });
  }

  private flush() {
    this.parts.push(new Blob([this.gif.bytes() as BlobPart]));
    this.gif.reset();
  }
}
