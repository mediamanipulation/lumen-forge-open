import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { EFFECT_LIST, EFFECTS } from "../effects";
import { imageIds } from "../engine/picture";
import type { Genome } from "../engine/types";
import type { StoredImage } from "../images/store";
import {
  canRethumb,
  clampName,
  dataUrlToBlob,
  defaultName,
  exportFileName,
  fromLegacy,
  inFilter,
  inTab,
  knownLooks,
  libraryFile,
  newId,
  NO_FILTER,
  parseLibraryFile,
  sortLooks,
  type FileImage,
  type ExportedMark,
  type FileLook,
  type LibraryTab,
  type LookFilter,
  type Look,
  type Verdict,
} from "./looks";
import { openLibrary, type LibraryStore } from "./store";
import { blobToDataUrl, renderThumb } from "./thumbnail";

export const UNDO_MS = 6000;
export const SAVE_FAILED = "Couldn't save to the Library";
/** The forges this build knows; a look of anything else stays stored but out of sight. */
const KNOWN = new Set(EFFECT_LIST.map((e) => e.id));

/** The saved looks and what can be done with them (docs/library.md). */
export interface Library {
  loaded: boolean;
  /** false when IndexedDB can't be used and the Library lives in memory. */
  persistent: boolean;
  /** true once every stored look has been read from IndexedDB; false in memory or after a
   *  failed read, when some saved looks may not be in `all`. */
  read: boolean;
  /** Every stored look, newest first, including those of forges this build doesn't know. */
  all: Look[];
  /** The looks of known forges, newest first. */
  looks: Look[];
  thumbUrl(look: Look): string;
  /** Waits for loading; null if it couldn't be saved. */
  save(g: Genome): Promise<Look | null>;
  rename(id: string, name: string): void;
  toggleFav(id: string): void;
  /** Keep, reject or (null) clear a look's verdict, on the look as it is now. */
  setVerdict(id: string, v: Verdict | null): void;
  /** Record (or, with null, forget) the still export that a look last went out in. */
  setExported(id: string, m: ExportedMark | null): void;
  getMeta(key: string): Promise<unknown>;
  putMeta(key: string, value: unknown): Promise<void>;
  /** Deletes now; the look stays undoable as `pending` for UNDO_MS. */
  remove(id: string): void;
  pending: Look | null;
  undoRemove(): void;
  /** Ends the undo window. */
  settle(): void;
  /** Adds a library file's looks; returns the note to show. */
  importText(text: string): Promise<string>;
  /** The file for a tab's looks, with the images they use (count and bytes) that could be read. */
  exportFile(tab: LibraryTab, filter: LookFilter): Promise<{ name: string; text: string; count: number; images: number; bytes: number }>;
  error: string;
  clearError(): void;
  /** One more per successful save. */
  savedNonce: number;
}

/** How the Library reaches imported images, to carry them in its files (docs/layers.md). */
export interface ImageAccess {
  get(id: string): Promise<StoredImage | null>;
  put(img: StoredImage): Promise<void>;
}

export function useLibrary(images?: ImageAccess): Library {
  const [all, setAll] = useState<Look[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [persistent, setPersistent] = useState(true);
  const [read, setRead] = useState(false);
  const [pending, setPending] = useState<Look | null>(null);
  const [error, setError] = useState("");
  const [savedNonce, setSavedNonce] = useState(0);

  // The list as of the latest change, ahead of React's state: quick saves name from it.
  const list = useRef<Look[]>([]);
  const commit = useCallback((next: Look[]) => {
    list.current = sortLooks(next);
    setAll(list.current);
  }, []);
  const store = useRef<Promise<LibraryStore>>();
  store.current ??= openLibrary({
    legacy: () => localStorage.getItem("lumen.presets"),
    migrate: (raw, now) => fromLegacy(raw, now, (g) => canRethumb(g, EFFECTS)),
  });
  const ready = useRef<Promise<void>>();
  ready.current ??= store.current
    .then(async (s) => {
      let ok = s.persistent;
      list.current = sortLooks(
        await s.list().catch(() => {
          ok = false;
          return [];
        }),
      );
      setAll(list.current);
      setPersistent(s.persistent);
      setRead(ok);
    })
    .catch(() => {})
    .finally(() => setLoaded(true));

  // Object URLs for thumbnails, by Blob, so a redrawn thumbnail gets a fresh one.
  const urls = useRef(new Map<Blob, string>());
  const thumbUrl = useCallback((l: Look) => {
    let u = urls.current.get(l.thumb);
    if (!u) urls.current.set(l.thumb, (u = URL.createObjectURL(l.thumb)));
    return u;
  }, []);
  const dropUrl = useCallback((b: Blob) => {
    const u = urls.current.get(b);
    if (u) URL.revokeObjectURL(u);
    urls.current.delete(b);
  }, []);
  useEffect(() => () => urls.current.forEach((u) => URL.revokeObjectURL(u)), []);

  const failed = useCallback(() => setError(SAVE_FAILED), []);
  const persisted = useRef(false);
  /** Newer than every look, so a save lands first even within the same millisecond. */
  const nextCreated = () => Math.max(Date.now(), (list.current[0]?.created ?? 0) + 1);

  const save = useCallback(
    async (g: Genome): Promise<Look | null> => {
      let thumb: Blob;
      try {
        thumb = await renderThumb(g); // first: a stirred look is the fluid as it is now
      } catch {
        failed();
        return null;
      }
      await ready.current;
      const look: Look = { id: newId(), name: defaultName(EFFECTS[g.effect]?.name ?? g.effect, list.current), genome: structuredClone(g), fav: false, created: nextCreated(), thumb };
      commit([look, ...list.current]);
      try {
        await (await store.current!).put(look);
      } catch {
        commit(list.current.filter((l) => l !== look));
        failed();
        return null;
      }
      setSavedNonce((n) => n + 1);
      if (!persisted.current) {
        persisted.current = true;
        navigator.storage?.persist?.().catch(() => {});
      }
      return look;
    },
    [commit, failed],
  );

  /** Replaces one look, and puts the old one back if the write fails. */
  const update = useCallback(
    (id: string, change: (l: Look) => Look) => {
      const old = list.current.find((l) => l.id === id);
      if (!old) return;
      const next = change(old);
      if (next === old) return;
      commit(list.current.map((l) => (l.id === id ? next : l)));
      store.current!.then((s) => s.put(next)).catch(() => {
        commit(list.current.map((l) => (l.id === id ? old : l)));
        failed();
      });
    },
    [commit, failed],
  );
  const rename = useCallback(
    (id: string, name: string) =>
      update(id, (l) => {
        const n = clampName(name, l.name);
        return n === l.name ? l : { ...l, name: n };
      }),
    [update],
  );
  const toggleFav = useCallback((id: string) => update(id, (l) => ({ ...l, fav: !l.fav })), [update]);

  const setVerdict = useCallback(
    (id: string, v: Verdict | null) =>
      update(id, (l) => {
        if ((l.verdict ?? null) === v) return l;
        const { verdict: _, ...rest } = l;
        return v ? { ...rest, verdict: v } : rest;
      }),
    [update],
  );
  const setExported = useCallback(
    (id: string, m: ExportedMark | null) =>
      update(id, (l) => {
        const { exported: _, ...rest } = l;
        if (!m && !l.exported) return l;
        return m ? { ...rest, exported: m } : rest;
      }),
    [update],
  );
  const getMeta = useCallback(async (key: string) => {
    try {
      return await (await store.current!).getMeta(key);
    } catch {
      return undefined;
    }
  }, []);
  const putMeta = useCallback(async (key: string, value: unknown) => {
    await (await store.current!).putMeta(key, value);
  }, []);

  const pendingRef = useRef<Look | null>(null);
  const timer = useRef(0);
  const setPendingLook = (l: Look | null) => {
    pendingRef.current = l;
    setPending(l);
  };
  const settle = useCallback(() => {
    clearTimeout(timer.current);
    const p = pendingRef.current;
    if (!p) return;
    dropUrl(p.thumb);
    setPendingLook(null);
  }, [dropUrl]);
  const remove = useCallback(
    (id: string) => {
      const look = list.current.find((l) => l.id === id);
      if (!look) return;
      settle();
      commit(list.current.filter((l) => l !== look));
      setPendingLook(look);
      timer.current = window.setTimeout(settle, UNDO_MS);
      store.current!.then((s) => s.remove(id)).catch(() => {
        if (pendingRef.current === look) {
          clearTimeout(timer.current);
          setPendingLook(null);
        }
        commit([look, ...list.current]);
        failed();
      });
    },
    [commit, settle, failed],
  );
  const undoRemove = useCallback(() => {
    const p = pendingRef.current;
    if (!p) return;
    clearTimeout(timer.current);
    setPendingLook(null);
    commit([p, ...list.current]); // its own created time puts it back in its place
    store.current!.then((s) => s.put(p)).catch(() => {
      commit(list.current.filter((l) => l !== p));
      dropUrl(p.thumb);
      failed();
    });
  }, [commit, dropUrl, failed]);
  useEffect(() => () => clearTimeout(timer.current), []);

  const importText = useCallback(
    async (text: string) => {
      const parsed = parseLibraryFile(text, KNOWN);
      if (!parsed) return "That file isn't a Lumen Forge library";
      await ready.current;
      // The images first, so the looks' thumbnails can draw them.
      for (const [id, f] of Object.entries(parsed.images)) {
        if (!images || (await images.get(id))) continue;
        await images.put({ id, blob: dataUrlToBlob(f.data), name: f.name, type: f.type, w: f.w, h: f.h, used: Date.now() }).catch(() => {});
      }
      const top = nextCreated() + parsed.looks.length - 1;
      const added: Look[] = [];
      for (const [i, f] of parsed.looks.entries()) {
        let thumb: Blob;
        try {
          thumb = canRethumb(f.genome, EFFECTS) ? await renderThumb(f.genome) : dataUrlToBlob(f.thumb ?? "");
        } catch {
          thumb = dataUrlToBlob(f.thumb ?? "");
        }
        added.push({ id: newId(), name: clampName(f.name, "Untitled"), genome: f.genome, fav: f.fav, created: top - i, thumb, ...(f.verdict ? { verdict: f.verdict } : {}) });
      }
      commit([...added, ...list.current]);
      try {
        const s = await store.current!;
        await Promise.all(added.map((l) => s.put(l)));
      } catch {
        commit(list.current.filter((l) => !added.includes(l)));
        return SAVE_FAILED;
      }
      return parsed.skipped ? `Imported ${added.length} · skipped ${parsed.skipped} this version can't open` : `Imported ${added.length}`;
    },
    [commit, images],
  );

  const exportFile = useCallback(async (tab: LibraryTab, filter: LookFilter) => {
    const narrowed = filter.verdict !== NO_FILTER.verdict || filter.notExported;
    const chosen = tab === "all" && !narrowed ? list.current : knownLooks(list.current, KNOWN).filter((l) => inTab(l, tab) && inFilter(l, filter));
    const looks: FileLook[] = await Promise.all(
      chosen.map(async (l) => {
        const f: FileLook = { name: l.name, genome: l.genome, fav: l.fav };
        if (l.verdict) f.verdict = l.verdict;
        if (l.thumb.size) f.thumb = await blobToDataUrl(l.thumb);
        return f;
      }),
    );
    // The images they use, once each; one that can't be found is left out.
    const files: Record<string, FileImage> = {};
    let bytes = 0;
    for (const id of new Set(chosen.flatMap((l) => imageIds(JSON.stringify(l.genome))))) {
      const img = await images?.get(id).catch(() => null);
      if (!img) continue;
      files[id] = { name: img.name, type: img.type, w: img.w, h: img.h, data: await blobToDataUrl(img.blob) };
      bytes += img.blob.size;
    }
    const count = Object.keys(files).length;
    return { name: exportFileName(tab, EFFECTS[tab]?.name), text: libraryFile(looks, files), count: looks.length, images: count, bytes };
  }, [images]);

  // Old presets' 96-px thumbnails are redrawn at full size in the background, two a frame. An
  // interrupted pass carries on at the next start, since the mark is only cleared once stored.
  useEffect(() => {
    if (!loaded) return;
    const todo = list.current.filter((l) => l.rethumb).map((l) => l.id);
    let live = true;
    let i = 0;
    const step = async () => {
      for (let k = 0; k < 2 && i < todo.length && live; k++, i++) {
        const before = list.current.find((l) => l.id === todo[i]);
        if (!before?.rethumb) continue;
        try {
          const thumb = await renderThumb(before.genome);
          const cur = list.current.find((l) => l.id === todo[i]);
          if (!cur || !live) continue;
          const { rethumb: _, ...rest } = cur;
          const next: Look = { ...rest, thumb };
          await (await store.current!).put(next);
          commit(list.current.map((l) => (l.id === next.id ? next : l)));
          dropUrl(cur.thumb);
        } catch {
          /* left marked for the next start */
        }
      }
      if (live && i < todo.length) requestAnimationFrame(() => void step());
    };
    if (todo.length) requestAnimationFrame(() => void step());
    return () => {
      live = false;
    };
  }, [loaded, commit, dropUrl]);

  const looks = useMemo(() => knownLooks(all, KNOWN), [all]);
  const clearError = useCallback(() => setError(""), []);
  return { loaded, persistent, read, all, looks, thumbUrl, save, rename, toggleFav, setVerdict, setExported, getMeta, putMeta, remove, pending, undoRemove, settle, importText, exportFile, error, clearError, savedNonce };
}
