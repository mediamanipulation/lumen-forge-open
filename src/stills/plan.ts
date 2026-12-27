import type { EffectDef, Genome } from "../engine/types";
import { stirSource } from "../engine/picture";
import type { ExportedMark, Look, Verdict } from "../library/looks";
import { ASPECTS } from "../state";

/** The pure parts of batch stills export (docs/review-stills.md): sizes, names, blockers, grouping. */
export const STILL_EDGES = [1024, 2048, 4096, 8192] as const;
export const JPEG_QUALITY = 0.92;
/** The largest long edge a phone offers. */
export const PHONE_MAX_EDGE = 4096;

export interface StillsChoice {
  edge: number;
  type: "png" | "jpeg";
  aspect: number;
}

export const defaultStills = (phone: boolean, aspect: number): StillsChoice =>
  phone ? { edge: 2048, type: "jpeg", aspect } : { edge: 4096, type: "png", aspect };

export function parseStills(raw: unknown, phone: boolean, aspect: number): StillsChoice {
  const d = defaultStills(phone, aspect);
  if (!raw || typeof raw !== "object") return d;
  const r = raw as Record<string, unknown>;
  const edge = (STILL_EDGES as readonly number[]).includes(r.edge as number) ? (r.edge as number) : null;
  const type = r.type === "png" || r.type === "jpeg" ? r.type : null;
  const a = r.aspect;
  const asp = typeof a === "number" && Number.isInteger(a) && a >= 0 && a < ASPECTS.length ? a : null;
  if (edge === null || type === null || asp === null) return d;
  // Phones stop at 4K (a phone's canvas can't hold 8K): a choice stored on a desktop comes down to it.
  return { edge: phone ? Math.min(edge, PHONE_MAX_EDGE) : edge, type, aspect: asp };
}

/** Pixel size with the long edge at `edge`. */
export function stillSize(edge: number, a: { w: number; h: number }): [number, number] {
  const w = a.w >= a.h ? edge : Math.round((edge * a.w) / a.h);
  const h = a.h >= a.w ? edge : Math.round((edge * a.h) / a.w);
  return [w, h];
}

const RESERVED = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/i;

/** A look's name as a safe Windows file name stem. */
export function cleanName(name: string): string {
  // eslint-disable-next-line no-control-regex
  let s = name.replace(/[<>:"/\\|?*\u0000-\u001f]/g, "").replace(/[. ]+$/, "").trim();
  s = s.replace(/[. ]+$/, "");
  if (!s) return "Untitled";
  // Windows reserves CON, NUL and the rest whatever follows the first dot ("con.x.png" too): the _ goes
  // before that dot.
  const dot = s.indexOf(".");
  const stem = dot < 0 ? s : s.slice(0, dot);
  if (RESERVED.test(stem.trimEnd())) s = `${stem}_${s.slice(stem.length)}`;
  return s;
}

/** A unique file name for a look's still; `taken` (lower-cased) is added to. */
export function stillName(name: string, type: "png" | "jpeg", taken: Set<string>): string {
  const ext = type === "png" ? ".png" : ".jpg";
  const base = cleanName(name);
  let out = base + ext;
  for (let n = 2; taken.has(out.toLowerCase()); n++) out = `${base} (${n})${ext}`;
  taken.add(out.toLowerCase());
  return out;
}

export const STIR_REASON = "depends on a stir; open it to export";
export const CANT_RUN_REASON = "can't run on this device";

export function exportBlocker(look: Look, canOpen: (g: Genome) => boolean, effects: Record<string, EffectDef>): string | null {
  if (!canOpen(look.genome)) return CANT_RUN_REASON;
  return stirSource(look.genome, effects) ? STIR_REASON : null;
}

/** Half-open index ranges, in order, each within the file and byte limits (a big one goes alone). */
export function shareGroups(sizes: number[], maxFiles = 10, maxBytes = 100e6): [number, number][] {
  const out: [number, number][] = [];
  let start = 0;
  let bytes = 0;
  for (let i = 0; i < sizes.length; i++) {
    if (i > start && (i - start >= maxFiles || bytes + sizes[i] > maxBytes)) {
      out.push([start, i]);
      start = i;
      bytes = 0;
    }
    bytes += sizes[i];
  }
  if (sizes.length > start) out.push([start, sizes.length]);
  return out;
}

/** First index after `from` with no verdict, wrapping to the start; -1 when all are decided. */
export function nextToReview(verdicts: (Verdict | undefined)[], from: number): number {
  const n = verdicts.length;
  for (let k = 1; k <= n; k++) {
    const i = (from + k) % n;
    if (!verdicts[i]) return i;
  }
  return -1;
}

export const markLabel = (m: ExportedMark): string => `${Math.round(m.edge / 1024)}K ${m.type === "png" ? "PNG" : "JPEG"}`;

/** Time left from `done` looks finished (a fraction counts: the current look's tiles); empty until there is
 *  something to go on, and when it would round to 0 s. */
export function timeLeft(elapsedMs: number, done: number, n: number): string {
  if (done <= 0 || elapsedMs <= 0) return "";
  const s = Math.round(((elapsedMs / done) * (n - done)) / 1000);
  if (s < 1) return "";
  return s < 60 ? `${s} s left` : `${Math.round(s / 60)} min left`;
}
