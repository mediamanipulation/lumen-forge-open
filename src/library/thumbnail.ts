import { getRenderer } from "../engine/scheduler";
import type { Genome } from "../engine/types";

export const THUMB_EDGE = 256;

/** The look drawn square at THUMB_EDGE, as a JPEG, once any images it holds have loaded. */
export async function renderThumb(g: Genome): Promise<Blob> {
  const c = document.createElement("canvas");
  c.width = c.height = THUMB_EDGE;
  const r = getRenderer();
  await r?.imagesReady(g, [THUMB_EDGE, THUMB_EDGE], 512);
  r?.renderTo(c, g, 512);
  return new Promise((resolve, reject) => c.toBlob((b) => (b ? resolve(b) : reject(new Error("toBlob failed"))), "image/jpeg", 0.85));
}

export const blobToDataUrl = (b: Blob) =>
  new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result as string);
    r.onerror = () => reject(r.error);
    r.readAsDataURL(b);
  });
