// Helpers for browser tests that look inside the image store (docs/layers.md), database
// `lumen-images`. Like looks-db.mjs, they never create the database.

/** Every stored image without its Blob, with the Blob's size; newest first. */
export const readImages = (page) =>
  page.evaluate(async () => {
    if (!(await indexedDB.databases()).some((d) => d.name === "lumen-images")) return [];
    const db = await new Promise((resolve, reject) => {
      const req = indexedDB.open("lumen-images");
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    if (!db.objectStoreNames.contains("images")) {
      db.close();
      return [];
    }
    const all = await new Promise((resolve, reject) => {
      const req = db.transaction("images").objectStore("images").getAll();
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return all.map(({ blob, ...rest }) => ({ ...rest, size: blob?.size ?? 0 })).sort((a, b) => b.used - a.used);
  });

/** Deletes one stored image, as if storage had lost it. */
export const deleteImage = (page, id) =>
  page.evaluate(async (id) => {
    const db = await new Promise((resolve, reject) => {
      const req = indexedDB.open("lumen-images");
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    await new Promise((resolve, reject) => {
      const tx = db.transaction("images", "readwrite");
      tx.objectStore("images").delete(id);
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  }, id);

/** Stores small placeholder images (1×1 PNG blobs) with the given ids and `used` times. */
export const putImages = (page, list) =>
  page.evaluate(async (list) => {
    const db = await new Promise((resolve, reject) => {
      const req = indexedDB.open("lumen-images");
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    const c = document.createElement("canvas");
    c.width = c.height = 1;
    const blob = await new Promise((r) => c.toBlob(r, "image/png"));
    await new Promise((resolve, reject) => {
      const tx = db.transaction("images", "readwrite");
      for (const { id, used } of list) tx.objectStore("images").put({ id, blob, name: `${id}.png`, type: "image/png", w: 1, h: 1, used });
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  }, list);
