/** Where a batch of stills is written (docs/review-stills.md): the Windows app's picked folder, a
 *  browser's File System Access folder, or plain downloads. */

import { isTauri, saveBytes, writeChunked } from "../platform";

/** The Windows app's fs plugin rejects with plain strings; turn the ones that mean "not allowed" or
 *  "not there" into the DOMExceptions a browser folder throws, so a batch classifies them alike. */
export function folderError(e: unknown): unknown {
  if (typeof e !== "string") return e;
  if (/forbidden|not allowed|permission denied|os error 5(?![0-9])|access is denied/i.test(e)) return new DOMException(e, "NotAllowedError");
  if (/os error [23](?![0-9])|not found|no such file|cannot find the (path|file)/i.test(e)) return new DOMException(e, "NotFoundError");
  return e;
}

export interface StillsFolder {
  label: string;
  has(name: string): Promise<boolean>;
  write(name: string, blob: Blob): Promise<void>;
}

export function folderKind(): "tauri" | "picker" | "downloads" {
  if (isTauri()) return "tauri";
  return typeof window !== "undefined" && "showDirectoryPicker" in window ? "picker" : "downloads";
}

/** The Windows app's folder dialog; picking adds the folder (its files, not subfolders) to the fs scope. */
export async function pickTauriFolder(last: string): Promise<{ folder: StillsFolder; path: string } | null> {
  const { open } = await import("@tauri-apps/plugin-dialog");
  const picked = await open({ directory: true, defaultPath: last || undefined });
  if (!picked || Array.isArray(picked)) return null;
  return { folder: tauriFolder(picked), path: picked };
}

/** A folder path's last part, for Windows (`\`) and other (`/`) paths alike, a trailing separator or not. */
export const folderLabel = (path: string): string => path.replace(/[\\/]+$/, "").split(/[\\/]/).pop() || path;

export function tauriFolder(path: string): StillsFolder {
  return {
    label: folderLabel(path),
    has: async (name) => {
      try {
        const { exists } = await import("@tauri-apps/plugin-fs");
        const { join } = await import("@tauri-apps/api/path");
        return await exists(await join(path, name));
      } catch (e) {
        throw folderError(e);
      }
    },
    write: async (name, blob) => {
      try {
        const { join } = await import("@tauri-apps/api/path");
        await writeChunked(await join(path, name), blob);
      } catch (e) {
        throw folderError(e);
      }
    },
  };
}

type PickerWindow = Window & { showDirectoryPicker(o?: object): Promise<FileSystemDirectoryHandle> };

/** Edge and Chrome's folder picker; null when dismissed. */
export async function pickBrowserFolder(): Promise<FileSystemDirectoryHandle | null> {
  try {
    return await (window as unknown as PickerWindow).showDirectoryPicker({ mode: "readwrite", id: "lumen-stills" });
  } catch (e) {
    if (e instanceof DOMException && e.name === "AbortError") return null;
    throw e;
  }
}

type PermissionHandle = FileSystemDirectoryHandle & {
  queryPermission?(d: { mode: "readwrite" }): Promise<PermissionState>;
  requestPermission?(d: { mode: "readwrite" }): Promise<PermissionState>;
};

/** A folder handle as a StillsFolder, or null when its readwrite permission isn't granted. Engines
 *  without the permission methods (and the origin-private file system) count as granted. */
export async function handleFolder(h: FileSystemDirectoryHandle): Promise<StillsFolder | null> {
  const ph = h as PermissionHandle;
  const mode = { mode: "readwrite" } as const;
  let state: PermissionState = (await ph.queryPermission?.(mode)) ?? "granted";
  if (state !== "granted") state = (await ph.requestPermission?.(mode)) ?? "granted";
  if (state !== "granted") return null;
  return {
    label: h.name,
    has: async (name) => {
      try {
        await h.getFileHandle(name);
        return true;
      } catch (e) {
        if (e instanceof DOMException && e.name === "NotFoundError") return false;
        // A folder inside it has that name: the name is taken (writing a file there would fail).
        if (e instanceof DOMException && e.name === "TypeMismatchError") return true;
        throw e;
      }
    },
    write: async (name, blob) => {
      const w = await (await h.getFileHandle(name, { create: true })).createWritable();
      try {
        await w.write(blob);
      } catch (e) {
        await w.abort().catch(() => {});
        throw e;
      }
      await w.close();
    },
  };
}

/** Each still a download; the browser renames duplicates itself. */
export const downloadsFolder: StillsFolder = {
  label: "Your downloads folder",
  has: async () => false,
  write: async (name, blob) => {
    await saveBytes(name, blob, "Image", name.split(".").pop() ?? "png");
  },
};

let test: StillsFolder | null = null;
/** What the #test hook installs, for the batch to use before any real folder. */
export function setTestFolder(f: StillsFolder | null) {
  test = f;
}
export function testFolder(): StillsFolder | null {
  return test;
}
