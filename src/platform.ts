/** File I/O that works both in the Windows app (Tauri dialogs) and in a plain browser. */

import { manualUrl } from "./manualLink";

export const isTauri = () => typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;

/** Opens the manual: in the Windows app, the online manual in the default browser (the opener's
 *  capability allows only that address); in a browser, a new tab. */
export async function openManual(): Promise<void> {
  const url = manualUrl(isTauri(), window.location.href);
  if (isTauri()) {
    const { openUrl } = await import("@tauri-apps/plugin-opener");
    await openUrl(url).catch((e) => console.warn("Couldn't open the manual", e));
    return;
  }
  window.open(url, "_blank", "noopener");
}

/** Bytes per IPC call when writing. In one call, WebView2 copies the whole file between
 *  its processes several times: a 150 MB PNG peaked near 5 GB and froze the UI for 4 s. */
const WRITE_CHUNK = 8 << 20;

/** Writes a blob to a path in the Windows app, in WRITE_CHUNK slices. */
export async function writeChunked(path: string, blob: Blob): Promise<void> {
  const { writeFile } = await import("@tauri-apps/plugin-fs");
  // The first slice creates or truncates the file; the rest append.
  for (let off = 0; off === 0 || off < blob.size; off += WRITE_CHUNK) {
    const part = new Uint8Array(await blob.slice(off, off + WRITE_CHUNK).arrayBuffer());
    await writeFile(path, part, off ? { append: true } : undefined);
  }
}

export async function saveBytes(name: string, data: Blob | Uint8Array, filterName: string, ext: string): Promise<boolean> {
  const blob = data instanceof Blob ? data : new Blob([data as BlobPart], { type: ext === "png" ? "image/png" : "application/json" });
  if (isTauri()) {
    const { save } = await import("@tauri-apps/plugin-dialog");
    const path = await save({ defaultPath: name, filters: [{ name: filterName, extensions: [ext] }] });
    if (!path) return false;
    await writeChunked(path, blob);
    return true;
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  return true;
}

export async function openText(filterName: string, ext: string): Promise<string | null> {
  if (isTauri()) {
    const { open } = await import("@tauri-apps/plugin-dialog");
    const { readFile } = await import("@tauri-apps/plugin-fs");
    const path = await open({ multiple: false, filters: [{ name: filterName, extensions: [ext] }] });
    if (!path || Array.isArray(path)) return null;
    return new TextDecoder().decode(await readFile(path));
  }
  return new Promise((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = `.${ext}`;
    input.onchange = async () => resolve(input.files?.[0] ? await input.files[0].text() : null);
    input.click();
  });
}

/** An image file the person picks, or null if they cancel (where the browser says so). A file
 *  input everywhere: in the Windows app too it needs no file-system scope. */
export function openImageFile(): Promise<File | null> {
  return new Promise((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/*";
    input.onchange = () => resolve(input.files?.[0] ?? null);
    input.addEventListener("cancel", () => resolve(null));
    input.click();
  });
}

/** Whether this browser can hand files of this type (a PNG, a video) to a share sheet. */
export function canShareFiles(type = "image/png", ext = "png"): boolean {
  return !!navigator.canShare?.({ files: [new File([], `x.${ext}`, { type })] });
}

/** Hands a file to the phone's share sheet; without one, saves it like any export. */
export async function shareFile(blob: Blob, name: string, filterName: string, ext: string): Promise<boolean> {
  const file = new File([blob], name, { type: blob.type });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return true;
    } catch (e) {
      if (e instanceof Error && e.name === "AbortError") return false;
    }
  }
  return saveBytes(name, blob, filterName, ext);
}

/** Hands an image to the phone's share sheet; without one, saves it like any export. */
export function shareImage(png: Blob, name: string): Promise<boolean> {
  return shareFile(png.type ? png : new Blob([png], { type: "image/png" }), name, "PNG image", "png");
}

export function canvasToPng(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("PNG encode failed"))), "image/png"));
}
