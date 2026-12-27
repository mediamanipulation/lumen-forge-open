import { stirSource } from "../engine/picture";
import type { EffectDef, Genome } from "../engine/types";

/** A saved look (docs/library.md). thumb is a 256-px JPEG; rethumb marks one to redraw at that size. */
export interface Look {
  id: string;
  name: string;
  genome: Genome;
  fav: boolean;
  created: number;
  thumb: Blob;
  rethumb?: boolean;
  /** Review mark; absent means not yet reviewed. */
  verdict?: Verdict;
  /** Set when a batch still export wrote this look; stays on this device (never in a library file). */
  exported?: ExportedMark;
}

export type Verdict = "keep" | "reject";

/** aspect is an ASPECTS index. */
export interface ExportedMark {
  at: number;
  edge: number;
  type: "png" | "jpeg";
  aspect: number;
}

/** "all", "fav", or an effect id. */
export type LibraryTab = string;

/** A look as a library file holds it; thumb is a data URL. */
export interface FileLook {
  name: string;
  genome: Genome;
  fav: boolean;
  thumb?: string;
  verdict?: Verdict;
}

/** An imported image as a library file carries it (docs/layers.md); data is a data URL. */
export interface FileImage {
  name: string;
  type: string;
  w: number;
  h: number;
  data: string;
}

export const NAME_MAX = 60;

/** crypto.randomUUID only exists on https and localhost; a phone testing over plain http has neither. */
export const newId = () => (typeof crypto.randomUUID === "function" ? crypto.randomUUID() : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`);

export const sortLooks = (looks: Look[]) => [...looks].sort((a, b) => b.created - a.created);

/** The looks of forges this build knows; the others stay stored but out of sight. */
export const knownLooks = (looks: Look[], known: ReadonlySet<string>) => looks.filter((l) => known.has(l.genome.effect));

export const inTab = (look: Look, tab: LibraryTab) => tab === "all" || (tab === "fav" ? look.fav : look.genome.effect === tab);

export type VerdictFilter = "" | "review" | "keep" | "reject";
export interface LookFilter {
  verdict: VerdictFilter;
  notExported: boolean;
}
export const NO_FILTER: LookFilter = { verdict: "", notExported: false };

const passesVerdict = (look: Look, v: VerdictFilter) => v === "" || (v === "review" ? !look.verdict : look.verdict === v);
const passesExported = (look: Look, notExported: boolean) => !notExported || !look.exported;

export const inFilter = (look: Look, f: LookFilter) => passesVerdict(look, f.verdict) && passesExported(look, f.notExported);

/** What each chip would show in tab with it on and the other filter as in f. */
export function filterCounts(looks: Look[], tab: LibraryTab, f: LookFilter) {
  const counts = { review: 0, keep: 0, reject: 0, notExported: 0 };
  for (const l of looks) {
    if (!inTab(l, tab)) continue;
    const okV = passesVerdict(l, f.verdict);
    const okE = passesExported(l, f.notExported);
    if (okE) {
      if (!l.verdict) counts.review++;
      else counts[l.verdict]++;
    }
    if (okV && !l.exported) counts.notExported++;
  }
  return counts;
}

const VERDICT_LABEL: Record<Exclude<VerdictFilter, "">, string> = { review: "To review", keep: "Kept", reject: "Rejected" };

export function describeFilter(f: LookFilter, tabName: string | null): string {
  const parts: string[] = [];
  if (f.verdict) parts.push(VERDICT_LABEL[f.verdict]);
  if (f.notExported) parts.push("Not exported");
  if (parts.length && tabName) parts.push(tabName);
  return parts.join(" · ");
}

export function emptyFilterNote(f: LookFilter, tabName: string | null): string | null {
  if (f.verdict === "review") return tabName ? `Nothing to review in ${tabName}` : "Nothing to review";
  if (f.verdict === "keep") return f.notExported ? "No kept looks left to export" : "No kept looks yet";
  if (f.verdict === "reject") return "No rejected looks";
  if (f.notExported) return "Everything here has been exported";
  return null;
}

export function tabCounts(looks: Look[], ids: string[]): Record<string, number> {
  const counts: Record<string, number> = { all: looks.length, fav: 0 };
  for (const id of ids) counts[id] = 0;
  for (const l of looks) {
    if (l.fav) counts.fav++;
    if (l.genome.effect in counts) counts[l.genome.effect]++;
  }
  return counts;
}

export const validTab = (tab: string, ids: string[]): LibraryTab => (tab === "all" || tab === "fav" || ids.includes(tab) ? tab : "all");

/** "Fractal Forge 8" when "Fractal Forge 7" is the highest such name, so names don't repeat after a delete. */
export function defaultName(effectName: string, looks: Look[]): string {
  const prefix = `${effectName} `;
  let max = 0;
  for (const l of looks) {
    if (l.name.startsWith(prefix) && /^\d+$/.test(l.name.slice(prefix.length))) max = Math.max(max, +l.name.slice(prefix.length));
  }
  return `${prefix}${max + 1}`;
}

/** Trimmed and cut at NAME_MAX code points; a blank name keeps the fallback. */
export function clampName(raw: string, fallback: string): string {
  const name = Array.from(raw.trim()).slice(0, NAME_MAX).join("").trim();
  return name || fallback;
}

/** Whether a thumbnail can be redrawn from the genome alone. A stirred look draws through the live
 *  fluid, which only matches the look while it's the one on screen. */
export const canRethumb = (g: Genome, effects: Record<string, EffectDef>) => g.effect in effects && !stirSource(g, effects);

export function dataUrlToBlob(url: string): Blob {
  const comma = url.indexOf(",");
  const head = url.slice(0, comma);
  const type = /^data:([^;,]+)/.exec(head)?.[1] ?? "image/jpeg";
  if (comma < 0 || !head.startsWith("data:")) return new Blob([], { type });
  try {
    const bin = head.endsWith(";base64") ? atob(url.slice(comma + 1)) : decodeURIComponent(url.slice(comma + 1));
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new Blob([bytes], { type });
  } catch {
    return new Blob([], { type });
  }
}

const finite = (v: unknown) => typeof v === "number" && Number.isFinite(v);
/** A genome the renderer can draw: an effect, params, a seed and gradient stops of numbers (the
 *  checks picture.ts makes of a picture's source). */
function isGenome(v: unknown): v is Genome {
  const g = v as Genome | null;
  if (!g || typeof g !== "object" || typeof g.effect !== "string" || !g.params || typeof g.params !== "object" || !finite(g.seed)) return false;
  const stops = g.gradient?.stops as unknown;
  return Array.isArray(stops) && stops.length > 0 && stops.every((s) => !!s && finite(s.pos) && Array.isArray(s.color) && s.color.length === 3 && s.color.every(finite));
}

const IMAGE_ID = /^img-[0-9a-z]+(?:-[0-9a-z]+)*$/;
/** The images a library file carries, leaving out any that aren't an image id with a data URL. */
function fileImages(raw: unknown): Record<string, FileImage> {
  const out: Record<string, FileImage> = {};
  if (!raw || typeof raw !== "object") return out;
  for (const [id, v] of Object.entries(raw as Record<string, Partial<FileImage>>)) {
    if (!IMAGE_ID.test(id) || !v || typeof v.data !== "string" || !v.data.startsWith("data:")) continue;
    if (typeof v.name !== "string" || typeof v.type !== "string" || !finite(v.w) || !finite(v.h)) continue;
    out[id] = { name: v.name, type: v.type, w: v.w!, h: v.h!, data: v.data };
  }
  return out;
}

/** A library file's looks (version 2, or version 1's presets) and the images they use; null if
 *  the text isn't a library. */
export function parseLibraryFile(text: string, known: ReadonlySet<string>): { looks: FileLook[]; skipped: number; images: Record<string, FileImage> } | null {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return null;
  }
  if (!data || typeof data !== "object") return null;
  const d = data as { app?: unknown; version?: unknown; presets?: unknown; looks?: unknown; images?: unknown };
  if (d.app !== "lumen-forge") return null;
  const list = d.version === 1 ? d.presets : d.version === 2 ? d.looks : null;
  if (!Array.isArray(list)) return null;
  const looks: FileLook[] = [];
  let skipped = 0;
  for (const e of list as Record<string, unknown>[]) {
    if (!e || !isGenome(e.genome) || !known.has(e.genome.effect)) {
      skipped++;
      continue;
    }
    const look: FileLook = { name: typeof e.name === "string" ? e.name : "Untitled", genome: e.genome, fav: e.fav === true };
    if (typeof e.thumb === "string") look.thumb = e.thumb;
    if (e.verdict === "keep" || e.verdict === "reject") look.verdict = e.verdict;
    looks.push(look);
  }
  return { looks, skipped, images: fileImages(d.images) };
}

export const libraryFile = (looks: FileLook[], images?: Record<string, FileImage>) =>
  JSON.stringify(images && Object.keys(images).length ? { app: "lumen-forge", version: 2, looks, images } : { app: "lumen-forge", version: 2, looks }, null, 2);

export function exportFileName(tab: LibraryTab, effectName?: string): string {
  if (tab === "fav") return "lumen-favourite-looks.json";
  if (tab === "all" || !effectName) return "lumen-looks.json";
  return `lumen-${effectName.toLowerCase().replace(/\s+/g, "-")}-looks.json`;
}

/** The old localStorage presets (newest first) as looks, in the same order. Unknown forges are
 *  kept: a newer build may have saved them. */
export function fromLegacy(raw: unknown, now: number, rethumb: (g: Genome) => boolean): Look[] {
  if (!Array.isArray(raw)) return [];
  const looks: Look[] = [];
  for (const p of raw as Record<string, unknown>[]) {
    if (!p || !isGenome(p.genome)) continue;
    const look: Look = {
      id: typeof p.id === "string" ? p.id : newId(),
      name: typeof p.name === "string" ? p.name : "Untitled",
      genome: p.genome,
      fav: false,
      created: now - looks.length,
      thumb: dataUrlToBlob(typeof p.thumb === "string" ? p.thumb : ""),
    };
    if (rethumb(p.genome)) look.rethumb = true;
    looks.push(look);
  }
  return looks;
}
