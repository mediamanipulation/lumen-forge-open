/** Where imported images live (docs/layers.md): a database of their own, so older builds, which
 *  open the Library's `lumen` at version 1, never meet it. */

export interface StoredImage {
  id: string;
  blob: Blob;
  name: string;
  type: string;
  /** Pixels, with the camera's rotation applied. */
  w: number;
  h: number;
  /** When it was last brought in or used, for the recent list and cleanup. */
  used: number;
}

export interface ImageStore {
  /** false for the memory store: nothing outlives the page. */
  readonly persistent: boolean;
  get(id: string): Promise<StoredImage | null>;
  put(img: StoredImage): Promise<void>;
  list(): Promise<StoredImage[]>;
  touch(id: string, at: number): Promise<void>;
  remove(id: string): Promise<void>;
}

export const IMAGES_DB = "lumen-images";
const IMAGES = "images";

export function memoryImageStore(): ImageStore {
  const images = new Map<string, StoredImage>();
  return {
    persistent: false,
    get: async (id) => images.get(id) ?? null,
    put: async (img) => void images.set(img.id, img),
    list: async () => [...images.values()],
    touch: async (id, at) => {
      const img = images.get(id);
      if (img) images.set(id, { ...img, used: at });
    },
    remove: async (id) => void images.delete(id),
  };
}

const request = <T>(req: IDBRequest<T>) =>
  new Promise<T>((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });

function idbImageStore(db: IDBDatabase): ImageStore {
  const store = (mode: IDBTransactionMode) => db.transaction(IMAGES, mode).objectStore(IMAGES);
  return {
    persistent: true,
    get: async (id) => ((await request(store("readonly").get(id))) as StoredImage | undefined) ?? null,
    put: async (img) => void (await request(store("readwrite").put(img))),
    list: async () => (await request(store("readonly").getAll())) as StoredImage[],
    touch: async (id, at) => {
      const s = store("readwrite");
      const img = (await request(s.get(id))) as StoredImage | undefined;
      if (img) await request(s.put({ ...img, used: at }));
    },
    remove: async (id) => void (await request(store("readwrite").delete(id))),
  };
}

/** The IndexedDB image store, or a memory store wherever IndexedDB can't be used. Never rejects. */
export async function openImages(idb: IDBFactory | undefined = globalThis.indexedDB): Promise<ImageStore> {
  if (!idb) return memoryImageStore();
  try {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const req = idb.open(IMAGES_DB, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(IMAGES, { keyPath: "id" });
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
      req.onblocked = () => reject(new Error("blocked"));
    });
    if (!db.objectStoreNames.contains(IMAGES)) {
      db.close();
      return memoryImageStore();
    }
    db.onversionchange = () => db.close();
    return idbImageStore(db);
  } catch {
    return memoryImageStore();
  }
}
