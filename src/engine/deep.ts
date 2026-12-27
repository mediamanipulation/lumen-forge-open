/**
 * Exact arithmetic for endless zoom.
 *
 * A noise texture is a sum of octaves: octave k samples the noise at OCT^k * p, where
 * OCT doubles and turns the plane (the GLSL constant mat2(1.6, 1.2, -1.2, 1.6)). Zoomed
 * 2^z deep, the visible octaves are k = floor(z) ... floor(z) + detail, and OCT^k * p
 * has k more bits than a float can hold. So the view center is kept here as BigInt
 * fixed point, and for each visible octave the CPU works out the exact lattice offset,
 * reduced modulo the noise period. The GPU only ever sees small numbers.
 */

/** Saved in the genome as "zoom;bits;x;y": center = (x, y) / 2^bits, zoom in doublings. */
export interface DeepView {
  zoom: number;
  bits: number;
  x: bigint;
  y: bigint;
}

export const VIEW_ORIGIN = "0;64;0;0";

/** Lattice period of the endless noise. Classic textures stay well inside ±PERIOD/2. */
export const PERIOD = 131072;

export function parseView(s: string | undefined): DeepView {
  try {
    const [z, b, x, y] = (s ?? VIEW_ORIGIN).split(";");
    const zoom = Number(z);
    const bits = Math.max(64, Math.floor(Number(b)));
    if (Number.isFinite(zoom) && Number.isFinite(bits)) return { zoom, bits, x: BigInt(x), y: BigInt(y) };
  } catch {
    /* fall through to the origin */
  }
  return { zoom: 0, bits: 64, x: 0n, y: 0n };
}

export function formatView(v: DeepView): string {
  return `${v.zoom};${v.bits};${v.x};${v.y}`;
}

/** A double as fixed point with `bits` fractional bits. Exact unless d has finer bits. */
export function toFixed(d: number, bits: number): bigint {
  if (!d) return 0n;
  let e = 0;
  while (!Number.isInteger(d)) {
    d *= 2;
    e++;
  }
  const m = BigInt(d);
  return bits >= e ? m << BigInt(bits - e) : m >> BigInt(e - bits);
}

export function fromFixed(n: bigint, bits: number): number {
  return bits > 60 ? Number(n >> BigInt(bits - 60)) / 2 ** 60 : Number(n) / 2 ** bits;
}

/** Keeps enough fractional bits for the octaves visible at this zoom. */
function withBits(v: DeepView, zoom: number): DeepView {
  const need = Math.max(64, Math.ceil(zoom) + 80);
  if (need <= v.bits) return { ...v, zoom };
  const s = BigInt(need - v.bits);
  return { zoom, bits: need, x: v.x << s, y: v.y << s };
}

/** Moves the center by (dx, dy) screen units, where one screen unit is one texture unit at zoom 0. */
export function panView(v: DeepView, dx: number, dy: number): DeepView {
  const n = Math.floor(v.zoom);
  const k = 2 ** (n - v.zoom); // 2^-fract(zoom)
  const shift = (d: number) => {
    const f = toFixed(d * k, v.bits);
    return n >= 0 ? f >> BigInt(n) : f << BigInt(-n);
  };
  return { ...v, x: v.x + shift(dx), y: v.y + shift(dy) };
}

/** Zooms by 2^dz about the screen point (ax, ay), which stays put. */
export function zoomView(v: DeepView, dz: number, ax: number, ay: number): DeepView {
  // The point under the cursor is center + 2^-zoom * a. Keeping it fixed moves the
  // center by a * 2^-zoom * (1 - 2^-dz).
  const t = 1 - 2 ** -dz;
  const moved = panView(v, ax * t, ay * t);
  return withBits(moved, v.zoom + dz);
}

// OCT as a Gaussian integer over 2^23: fround(1.6) = A / 2^23, fround(1.2) = B / 2^23.
const A = 13421773n;
const B = 10066330n;
const OCT_RE = 13421773 / 2 ** 23;
const OCT_IM = 10066330 / 2 ** 23;
type C = [bigint, bigint];
const cmul = (a: C, b: C): C => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];

const powers = new Map<number, C>();
/** (A + Bi)^n, n >= 0. */
function octPow(n: number): C {
  if (n === 0) return [1n, 0n];
  const hit = powers.get(n);
  if (hit) return hit;
  const half = octPow(n >> 1);
  let r = cmul(half, half);
  if (n & 1) r = cmul(r, [A, B]);
  if (powers.size > 64) powers.clear();
  powers.set(n, r);
  return r;
}

/** Wraps a whole number into [-PERIOD/2, PERIOD/2). */
function wrap(i: bigint): number {
  const p = BigInt(PERIOD);
  let m = ((i % p) + p) % p;
  if (m >= p / 2n) m -= p;
  return Number(m);
}
function wrapNum(i: number): number {
  const m = ((i % PERIOD) + PERIOD) % PERIOD;
  return m >= PERIOD / 2 ? m - PERIOD : m;
}

/**
 * Lattice offsets of octaves floor(zoom) ... floor(zoom) + count - 1 for a world point
 * (x, y) / 2^bits: OCT^k * point, as whole part (wrapped to the noise period) and
 * fraction. Written into out[at...] as (whole.x, whole.y, frac.x, frac.y) per octave.
 */
export function octaveOffsets(x: bigint, y: bigint, bits: number, zoom: number, count: number, out: Float32Array, at: number) {
  const n = Math.floor(zoom);
  // OCT^n * point in doubles, from polar form so zooming out (n < 0) works too.
  const px = fromFixed(x, bits), py = fromFixed(y, bits);
  const mag = Math.log2(Math.hypot(px, py) + 1);
  const r = Math.hypot(OCT_RE, OCT_IM) ** n, a = Math.atan2(OCT_IM, OCT_RE) * n;
  let cx = r * (Math.cos(a) * px - Math.sin(a) * py);
  let cy = r * (Math.sin(a) * px + Math.cos(a) * py);
  let v: C | null = null;
  for (let j = 0; j < count; j++, at += 4) {
    const k = n + j;
    if (k < 0 || k + mag <= 33) {
      // Under 2^33 a double still has 20 bits below the point: plenty.
      const ix = Math.floor(cx), iy = Math.floor(cy);
      out[at] = wrapNum(ix);
      out[at + 1] = wrapNum(iy);
      out[at + 2] = cx - ix;
      out[at + 3] = cy - iy;
      [cx, cy] = [OCT_RE * cx - OCT_IM * cy, OCT_IM * cx + OCT_RE * cy];
      continue;
    }
    // Exact: OCT^k * point = (A + Bi)^k * (x + yi) / 2^(23k + bits).
    v = v ? cmul(v, [A, B]) : cmul(octPow(k), [x, y]);
    const shift = BigInt(23 * k + bits);
    for (let c = 0; c < 2; c++) {
      const whole = v[c] >> shift;
      const frac = v[c] - (whole << shift);
      out[at + c] = wrap(whole);
      out[at + 2 + c] = Number(frac >> (shift - 32n)) / 2 ** 32;
    }
  }
}

/** (OCT / 2)^floor(zoom) as a complex number: how the octave frame is turned at this zoom. */
export function frameTurn(zoom: number): [number, number] {
  const n = Math.floor(zoom);
  const r = (Math.hypot(OCT_RE, OCT_IM) / 2) ** n, a = Math.atan2(OCT_IM, OCT_RE) * n;
  return [r * Math.cos(a), r * Math.sin(a)];
}
