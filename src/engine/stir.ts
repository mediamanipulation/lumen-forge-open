/**
 * The stir log: the user's strokes through the Fluid Lab, recorded so a stirred image can
 * be replayed exactly later. Points are image uv per axis, quantized to 1/4096, one per
 * simulation tick. Saved in the genome as "s1:" plus base64 of little-endian bytes.
 */

/** Idle ticks that let the fluid settle; longer gaps are stored as this. */
export const SETTLE_TICKS = 180;

/** Most points a log may hold in total: three minutes at 60 ticks per second. */
export const MAX_STROKE_TICKS = 10800;

const PREFIX = "s1:";
const UNIT = 4096;

/** gap: idle ticks before the stroke; pts: one uv per tick. */
export interface Stroke {
  gap: number;
  radius: number;
  pts: [number, number][];
}

export interface StirLog {
  strokes: Stroke[];
}

/** Clamp to [0, 1] and round to 1/4096. */
export function quantize(v: number): number {
  return Math.round(Math.min(1, Math.max(0, v)) * UNIT) / UNIT;
}

const unit = (v: number) => Math.round(quantize(v) * UNIT);

/** "" when there are no strokes. */
export function encodeStir(log: StirLog): string {
  const strokes = log.strokes.filter((s) => s.pts.length > 0);
  if (strokes.length === 0) return "";
  let size = 0;
  for (const s of strokes) size += 8 + 4 * s.pts.length;
  const view = new DataView(new ArrayBuffer(size));
  let o = 0;
  for (const s of strokes) {
    view.setUint16(o, Math.min(SETTLE_TICKS, Math.max(0, Math.round(s.gap))), true);
    view.setUint16(o + 2, unit(s.radius), true);
    view.setUint32(o + 4, s.pts.length, true);
    o += 8;
    let px = 0;
    let py = 0;
    s.pts.forEach(([x, y], i) => {
      const qx = unit(x);
      const qy = unit(y);
      if (i === 0) {
        view.setUint16(o, qx, true);
        view.setUint16(o + 2, qy, true);
      } else {
        view.setInt16(o, qx - px, true);
        view.setInt16(o + 2, qy - py, true);
      }
      px = qx;
      py = qy;
      o += 4;
    });
  }
  let bin = "";
  const bytes = new Uint8Array(view.buffer);
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return PREFIX + btoa(bin);
}

/** Never throws; anything malformed or truncated gives an empty log. */
export function decodeStir(s: string | undefined): StirLog {
  if (!s || !s.startsWith(PREFIX)) return { strokes: [] };
  try {
    const bin = atob(s.slice(PREFIX.length));
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const view = new DataView(bytes.buffer);
    const strokes: Stroke[] = [];
    let o = 0;
    let total = 0;
    while (o < bytes.length) {
      if (o + 8 > bytes.length) return { strokes: [] };
      const gap = Math.min(SETTLE_TICKS, view.getUint16(o, true));
      const radius = view.getUint16(o + 2, true) / UNIT;
      const n = view.getUint32(o + 4, true);
      o += 8;
      total += n;
      if (n < 1 || total > MAX_STROKE_TICKS || o + 4 * n > bytes.length) return { strokes: [] };
      const pts: [number, number][] = [];
      let x = view.getUint16(o, true);
      let y = view.getUint16(o + 2, true);
      pts.push([x / UNIT, y / UNIT]);
      o += 4;
      for (let i = 1; i < n; i++) {
        x += view.getInt16(o, true);
        y += view.getInt16(o + 2, true);
        pts.push([x / UNIT, y / UNIT]);
        o += 4;
      }
      strokes.push({ gap, radius, pts });
    }
    return { strokes };
  } catch {
    return { strokes: [] };
  }
}

/** Total points across all strokes. */
export function strokeTicks(log: StirLog): number {
  return log.strokes.reduce((n, s) => n + s.pts.length, 0);
}

/** Adds a stroke, truncating its points to stay within MAX_STROKE_TICKS; full once the cap is reached. */
export function appendStroke(log: StirLog, stroke: Stroke): { log: StirLog; full: boolean } {
  const room = Math.max(0, MAX_STROKE_TICKS - strokeTicks(log));
  const pts = stroke.pts.slice(0, room);
  const next = pts.length > 0 ? { strokes: [...log.strokes, { ...stroke, pts }] } : log;
  return { log: next, full: strokeTicks(next) >= MAX_STROKE_TICKS };
}
