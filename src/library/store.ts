import type { Look } from "./looks";

/** Where saved looks live (docs/library.md, Storage). Every write touches one look. */
export interface LibraryStore {
  /** false for the memory store: nothing outlives the page. */
  readonly persistent: boolean;
  /** Every stored look, in no particular order. */
  list(): Promise<Look[]>;
  put(look: Look): Promise<void>;
  remove(id: string): Promise<void>;
  /** A small named value kept beside the looks (the `meta` store); undefined when missing. */
  getMeta(key: string): Promise<unknown>;
  putMeta(key: string, value: unknown): Promise<void>;
}

export const DB_NAME = "lumen";
const LOOKS = "looks";
const META = "meta";

export function memoryStore(initial: Look[] = []): LibraryStore {
  const looks = new Map(initial.map((l) => [l.id, l]));
  const meta = new Map<string, unknown>();
  return {
    persistent: false,
    list: async () => [...looks.values()],
    put: async (l) => void looks.set(l.id, l),
    remove: async (id) => void looks.delete(id),
    getMeta: async (key) => meta.get(key),
    putMeta: async (key, value) => void meta.set(key, value),
  };
}

export interface OpenOptions {
  /** The old localStorage presets, as stored. */
  legacy: () => string | null;
  migrate: (raw: unknown, now: number) => Look[];
  idb?: IDBFactory;
}

const done = (tx: IDBTransaction) =>
  new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error ?? new Error("aborted"));
  });

function readLegacy(legacy: () => string | null): unknown {
  try {
    return JSON.parse(legacy() ?? "null");
  } catch {
    return null;
  }
}

function idbStore(db: IDBDatabase): LibraryStore {
  const write = (fn: (s: IDBObjectStore) => void) => {
    const tx = db.transaction(LOOKS, "readwrite");
    fn(tx.objectStore(LOOKS));
    return done(tx);
  };
  return {
    persistent: true,
    list: () =>
      new Promise((resolve, reject) => {
        const req = db.transaction(LOOKS).objectStore(LOOKS).getAll();
        req.onsuccess = () => resolve(req.result as Look[]);
        req.onerror = () => reject(req.error);
      }),
    put: (l) => write((s) => s.put(l)),
    remove: (id) => write((s) => s.delete(id)),
    getMeta: (key) =>
      new Promise((resolve, reject) => {
        const req = db.transaction(META).objectStore(META).get(key);
        req.onsuccess = () => resolve((req.result as { value?: unknown } | undefined)?.value);
        req.onerror = () => reject(req.error);
      }),
    putMeta: (key, value) => {
      const tx = db.transaction(META, "readwrite");
      tx.objectStore(META).put({ key, value });
      return done(tx);
    },
  };
}

/** The IndexedDB library, migrated from localStorage on its first open; the memory store, holding
 *  the old presets, wherever IndexedDB can't be used. Never rejects. */
export async function openLibrary({ legacy, migrate, idb = globalThis.indexedDB }: OpenOptions): Promise<LibraryStore> {
  const fallback = () => {
    try {
      return memoryStore(migrate(readLegacy(legacy), Date.now()));
    } catch {
      return memoryStore();
    }
  };
  if (!idb) return fallback();
  try {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const req = idb.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        req.result.createObjectStore(LOOKS, { keyPath: "id" });
        req.result.createObjectStore(META, { keyPath: "key" });
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
      req.onblocked = () => reject(new Error("blocked"));
    });
    // A database of this name left by something else, without our stores.
    if (!db.objectStoreNames.contains(LOOKS) || !db.objectStoreNames.contains(META)) {
      db.close();
      return fallback();
    }
    db.onversionchange = () => db.close();
    // The flag and the copied looks share one transaction, so a crash means a clean retry.
    const tx = db.transaction([LOOKS, META], "readwrite");
    const flag = tx.objectStore(META).get("migrated");
    flag.onsuccess = () => {
      if (flag.result) return;
      const now = Date.now();
      for (const l of migrate(readLegacy(legacy), now)) tx.objectStore(LOOKS).put(l);
      tx.objectStore(META).put({ key: "migrated", at: now });
    };
    await done(tx);
    return idbStore(db);
  } catch {
    return fallback();
  }
}
