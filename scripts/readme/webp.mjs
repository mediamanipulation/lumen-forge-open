// Still WebP files into one animated WebP (the container the WebP spec calls "extended": VP8X,
// ANIM, then one ANMF per frame). The browser encodes each frame (canvas.toDataURL("image/webp"));
// this only rewraps their bitstreams, so it needs no image library.

const text = (s) => Uint8Array.from(s, (c) => c.charCodeAt(0));
const fourcc = (b, at) => String.fromCharCode(b[at], b[at + 1], b[at + 2], b[at + 3]);
const u32 = (b, at) => b[at] | (b[at + 1] << 8) | (b[at + 2] << 16) | (b[at + 3] * 2 ** 24);
const u24 = (n) => [n & 0xff, (n >> 8) & 0xff, (n >> 16) & 0xff];

/** A file's chunks after its RIFF header, or a throw if it isn't a WebP. */
function chunksOf(file) {
  if (file.length < 20 || fourcc(file, 0) !== "RIFF" || fourcc(file, 8) !== "WEBP") throw new Error("not a WebP file");
  const out = [];
  for (let at = 12; at + 8 <= file.length; ) {
    const size = u32(file, at + 4);
    out.push({ name: fourcc(file, at), at, size, payload: file.subarray(at + 8, at + 8 + size) });
    at += 8 + size + (size % 2);
  }
  return out;
}

/** A still WebP's width and height, from its VP8X, VP8 or VP8L header. */
export function webpSize(file) {
  for (const { name, payload: p } of chunksOf(file)) {
    if (name === "VP8X") return { width: (p[4] | (p[5] << 8) | (p[6] << 16)) + 1, height: (p[7] | (p[8] << 8) | (p[9] << 16)) + 1 };
    if (name === "VP8 ") {
      if (p[3] !== 0x9d || p[4] !== 0x01 || p[5] !== 0x2a) throw new Error("not a WebP file: a VP8 frame without its start code");
      return { width: (p[6] | (p[7] << 8)) & 0x3fff, height: (p[8] | (p[9] << 8)) & 0x3fff };
    }
    if (name === "VP8L") {
      const bits = p[1] | (p[2] << 8) | (p[3] << 16) | (p[4] << 24);
      return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
    }
  }
  throw new Error("not a WebP file: no image chunk");
}

/** One chunk, padded to an even length. */
function chunk(name, payload) {
  const out = new Uint8Array(8 + payload.length + (payload.length % 2));
  out.set(text(name), 0);
  new DataView(out.buffer).setUint32(4, payload.length, true);
  out.set(payload, 8);
  return out;
}

const join = (parts) => {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) (out.set(p, at), (at += p.length));
  return out;
};

/** Still WebP files of one size into an animated WebP that shows each for delayMs, looping
 *  `loops` times (0, the default, is forever). Each frame replaces the last outright. */
export function animatedWebp(frames, { delayMs, loops = 0 }) {
  if (!frames.length) throw new Error("an animation needs at least one frame");
  const { width, height } = webpSize(frames[0]);
  let alpha = false;
  const anmf = frames.map((file, k) => {
    const size = webpSize(file);
    if (size.width !== width || size.height !== height) throw new Error(`frame ${k} is ${size.width}×${size.height}, not the first frame's size ${width}×${height}`);
    // The frame's own image chunks, whole (an ALPH before a VP8 when the encoder wrote one).
    const image = chunksOf(file).filter((c) => c.name === "ALPH" || c.name === "VP8 " || c.name === "VP8L");
    if (image.some((c) => c.name === "ALPH")) alpha = true;
    const header = Uint8Array.from([...u24(0), ...u24(0), ...u24(width - 1), ...u24(height - 1), ...u24(Math.round(delayMs)), 0b10]);
    return chunk("ANMF", join([header, ...image.map((c) => file.subarray(c.at, c.at + 8 + c.size + (c.size % 2)))]));
  });
  const vp8x = chunk("VP8X", Uint8Array.from([0x02 | (alpha ? 0x10 : 0), 0, 0, 0, ...u24(width - 1), ...u24(height - 1)]));
  const anim = chunk("ANIM", Uint8Array.from([0, 0, 0, 0, loops & 0xff, (loops >> 8) & 0xff]));
  const body = join([text("WEBP"), vp8x, anim, ...anmf]);
  const out = join([text("RIFF"), new Uint8Array(4), body]);
  new DataView(out.buffer).setUint32(4, body.length, true);
  return out;
}
