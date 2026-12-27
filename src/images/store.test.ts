import { describe, expect, it } from "vitest";
import { memoryImageStore, openImages, type StoredImage } from "./store";

const img = (id: string, used = 1): StoredImage => ({ id, blob: new Blob(["x"]), name: `${id}.png`, type: "image/png", w: 2, h: 1, used });

describe("memoryImageStore", () => {
  it("puts, gets, touches, lists and removes", async () => {
    const s = memoryImageStore();
    await s.put(img("img-a"));
    await s.put(img("img-b"));
    expect((await s.get("img-a"))?.name).toBe("img-a.png");
    expect(await s.get("img-none")).toBeNull();
    await s.touch("img-a", 99);
    expect((await s.get("img-a"))?.used).toBe(99);
    expect((await s.list()).map((i) => i.id).sort()).toEqual(["img-a", "img-b"]);
    await s.remove("img-a");
    expect((await s.list()).map((i) => i.id)).toEqual(["img-b"]);
    expect(s.persistent).toBe(false);
  });
});

describe("openImages without IndexedDB", () => {
  it("gives a memory store", async () => {
    const s = await openImages(undefined);
    expect(s.persistent).toBe(false);
    expect(await s.list()).toEqual([]);
  });
});
