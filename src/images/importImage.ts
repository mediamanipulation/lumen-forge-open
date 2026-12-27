import type { Genome } from "../engine/types";
import { newId } from "../library/looks";
import { fitWithin, IMAGE_NOTES, imageGenome, MAX_FILE } from "./images";
import type { ImageStore, StoredImage } from "./store";

/** Formats kept as their own file when they fit; anything else is re-encoded as a JPEG, which
 *  also bakes in a camera's rotation, so decoding a crop of it later needs no orientation. */
const KEPT = new Set(["image/png", "image/webp", "image/gif"]);

/** Brings a file in (docs/layers.md, Images): read, capped at cap px on the long edge, stored
 *  once per content, and returned as an image look. A note instead when it can't be. */
export async function importImage(file: File, store: ImageStore, cap: number): Promise<{ genome: Genome; image: StoredImage } | { error: string }> {
  if (file.size > MAX_FILE) return { error: IMAGE_NOTES.tooBig };
  let bmp: ImageBitmap;
  try {
    bmp = await createImageBitmap(file);
  } catch {
    return { error: IMAGE_NOTES.unreadable };
  }
  let blob: Blob = file;
  let type = file.type;
  let [w, h] = [bmp.width, bmp.height];
  try {
    if (Math.max(w, h) > cap || !KEPT.has(file.type)) {
      [w, h] = fitWithin(w, h, cap);
      type = file.type === "image/png" ? "image/png" : "image/jpeg";
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      c.getContext("2d")!.drawImage(bmp, 0, 0, w, h);
      blob = await new Promise<Blob>((resolve, reject) => c.toBlob((b) => (b ? resolve(b) : reject(new Error("encode failed"))), type, 0.92));
    }
  } catch {
    return { error: IMAGE_NOTES.unreadable };
  } finally {
    bmp.close();
  }
  const id = await idOf(blob);
  const now = Date.now();
  const had = await store.get(id).catch(() => null);
  const image: StoredImage = had ? { ...had, used: now } : { id, blob, name: file.name || "image", type, w, h, used: now };
  try {
    await store.put(image);
  } catch {
    return { error: IMAGE_NOTES.noRoom };
  }
  return { genome: imageGenome(image), image };
}

/** img- and 32 hex digits of the content's SHA-256, so a file brought in twice is stored once;
 *  without crypto.subtle (a phone on plain http), a fresh id. */
async function idOf(blob: Blob): Promise<string> {
  if (!globalThis.crypto?.subtle) return `img-${newId()}`;
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", await blob.arrayBuffer()));
  return `img-${Array.from(digest.slice(0, 16), (b) => b.toString(16).padStart(2, "0")).join("")}`;
}
