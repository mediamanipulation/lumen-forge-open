import { useCallback, useEffect, useRef, useState } from "react";
import { DEVICE } from "../device";
import { getRenderer } from "../engine/scheduler";
import type { Genome } from "../engine/types";
import { capEdge, IMAGE_NOTES, RECENT, toDelete } from "./images";
import { importImage } from "./importImage";
import { openImages, type ImageStore, type StoredImage } from "./store";

/** The images brought into Lumen (docs/layers.md), shared by both layouts as lumen.images. */
export interface Images {
  /** false when IndexedDB can't be used and images live only until the app closes. */
  persistent: boolean;
  /** The most recently used, newest first. */
  recent: StoredImage[];
  /** Brings a file in: its look, and a note to show (the first image in a memory store), or a
   *  note alone when it can't be read or kept. */
  add(file: File): Promise<{ genome: Genome; note?: string } | { error: string }>;
  touch(id: string): void;
  get(id: string): Promise<StoredImage | null>;
  put(img: StoredImage): Promise<void>;
  /** Deletes what nothing references, past the recent ones. */
  cleanup(referenced: Set<string>): Promise<void>;
}

export function useImages(): Images {
  const store = useRef<Promise<ImageStore>>();
  store.current ??= openImages();
  const [persistent, setPersistent] = useState(true);
  const [recent, setRecent] = useState<StoredImage[]>([]);
  const warned = useRef(false);

  const refresh = useCallback(async () => {
    const s = await store.current!;
    const all = await s.list().catch(() => []);
    setRecent(all.sort((a, b) => b.used - a.used).slice(0, RECENT));
  }, []);

  useEffect(() => {
    let live = true;
    void store.current!.then((s) => {
      if (!live) return;
      setPersistent(s.persistent);
      getRenderer()?.setImageLoader(async (id) => (await s.get(id).catch(() => null))?.blob ?? null);
      void refresh();
    });
    return () => {
      live = false;
    };
  }, [refresh]);

  const add = useCallback(
    async (file: File) => {
      const s = await store.current!;
      const r = await importImage(file, s, capEdge(DEVICE.kind === "phone"));
      if ("error" in r) return r;
      getRenderer()?.imageArrived(r.image.id);
      void refresh();
      if (!s.persistent && !warned.current) {
        warned.current = true;
        return { genome: r.genome, note: IMAGE_NOTES.notKept };
      }
      return { genome: r.genome };
    },
    [refresh],
  );
  const touch = useCallback(
    (id: string) => {
      void store.current!.then((s) => s.touch(id, Date.now())).then(refresh, () => {});
    },
    [refresh],
  );
  const get = useCallback(async (id: string) => (await store.current!).get(id).catch(() => null), []);
  const put = useCallback(
    async (img: StoredImage) => {
      await (await store.current!).put(img);
      getRenderer()?.imageArrived(img.id);
      void refresh();
    },
    [refresh],
  );
  const cleanup = useCallback(
    async (referenced: Set<string>) => {
      const s = await store.current!;
      const all = await s.list().catch(() => []);
      for (const id of toDelete(all, referenced)) await s.remove(id).catch(() => {});
      void refresh();
    },
    [refresh],
  );

  return { persistent, recent, add, touch, get, put, cleanup };
}
