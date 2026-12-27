// Helpers for browser tests that look inside the Library's IndexedDB store (docs/library.md).

/** Every stored look, without its thumbnail Blob but with the thumbnail's size. Never creates the
 *  database: opening a missing one would make an empty one the app then can't use. */
export const readLooks = (page) =>
  page.evaluate(async () => {
    if (!(await indexedDB.databases()).some((d) => d.name === "lumen")) return [];
    const db = await new Promise((resolve, reject) => {
      const req = indexedDB.open("lumen");
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    if (!db.objectStoreNames.contains("looks")) {
      db.close();
      return [];
    }
    const all = await new Promise((resolve, reject) => {
      const req = db.transaction("looks").objectStore("looks").getAll();
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    db.close();
    const out = [];
    for (const { thumb, ...rest } of all) {
      let thumbW = 0, thumbH = 0;
      if (thumb?.size) {
        try {
          const bmp = await createImageBitmap(thumb);
          thumbW = bmp.width;
          thumbH = bmp.height;
        } catch {}
      }
      out.push({ ...rest, thumbW, thumbH });
    }
    return out.sort((a, b) => b.created - a.created);
  });

/** Old localStorage presets for a context's pages, written only when absent so a reload doesn't
 *  write them again. */
export const seedLegacy = (ctx, presets) =>
  ctx.addInitScript((json) => {
    if (localStorage.getItem("lumen.presets") === null) localStorage.setItem("lumen.presets", json);
  }, JSON.stringify(presets));
