import { imageIds } from "../engine/picture";
import type { Genome } from "../engine/types";

/** Images brought into Lumen (docs/layers.md): the parts that don't need a browser. */

export const IMAGE_EFFECT = "image";
export const MAX_FILE = 100 * 1024 * 1024;
/** Images kept for + Add's recent list, used or not. */
export const RECENT = 12;

export const IMAGE_NOTES = {
  unreadable: "Lumen can't read that image",
  tooBig: "That image is over 100 MB",
  notKept: "Images won't be kept after you close Lumen",
  noRoom: "Couldn't keep that image: storage is full",
};

/** The longest edge an image is kept at. */
export const capEdge = (phone: boolean) => (phone ? 4096 : 8192);

/** w × h scaled down, if need be, so the long edge is at most cap. */
export function fitWithin(w: number, h: number, cap: number): [number, number] {
  const k = Math.min(1, cap / Math.max(w, h));
  return [Math.round(w * k), Math.round(h * k)];
}

/** The centered part of a w × h image at aspect (width / height), as an image fills a frame. */
export function coverCrop(w: number, h: number, aspect: number): { sx: number; sy: number; sw: number; sh: number } {
  if (w / h > aspect) {
    const sw = Math.round(h * aspect);
    return { sx: Math.round((w - sw) / 2), sy: 0, sw, sh: h };
  }
  const sh = Math.round(w / aspect);
  return { sx: 0, sy: Math.round((h - sh) / 2), sw: w, sh };
}

/** Which images cleanup deletes: those nothing references, past the RECENT most recently used. */
export function toDelete(images: { id: string; used: number }[], referenced: Set<string>, keep = RECENT): string[] {
  const recent = new Set([...images].sort((a, b) => b.used - a.used).slice(0, keep).map((i) => i.id));
  return images.filter((i) => !referenced.has(i.id) && !recent.has(i.id)).map((i) => i.id);
}

/** Every image the genomes use, at any depth. */
export function referencedIds(genomes: Genome[]): Set<string> {
  const ids = new Set<string>();
  for (const g of genomes) for (const id of imageIds(JSON.stringify(g))) ids.add(id);
  return ids;
}

/** What cleanup must keep: every image the session and the saved looks use; null when the
 *  Library's looks couldn't all be read, so cleanup mustn't run. */
export function cleanupReferences(session: Genome[], library: { read: boolean; looks: Genome[] }): Set<string> | null {
  return library.read ? referencedIds([...session, ...library.looks]) : null;
}

/** The look of an image: the hidden image effect drawing it (src/effects/image.ts). */
export function imageGenome({ id, name, w, h }: { id: string; name: string; w: number; h: number }): Genome {
  return {
    effect: IMAGE_EFFECT,
    params: { image: id, name, w, h },
    gradient: { stops: [{ pos: 0, color: [0, 0, 0] }, { pos: 1, color: [1, 1, 1] }] },
    seed: 0,
  };
}
