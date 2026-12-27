import { describe, expect, it } from "vitest";
import { fromLegacy } from "./looks";
import { memoryStore, openLibrary } from "./store";
import { g, look } from "./testLooks";

describe("memoryStore", () => {
  it("puts, replaces, lists and removes", async () => {
    const s = memoryStore();
    await s.put(look({ id: "a", name: "A" }));
    await s.put(look({ id: "a", name: "A2" }));
    await s.put(look({ id: "b" }));
    expect((await s.list()).map((l) => l.name).sort()).toEqual(["A2", "Untitled"]);
    await s.remove("a");
    expect((await s.list()).map((l) => l.id)).toEqual(["b"]);
    expect(s.persistent).toBe(false);
  });
});

describe("memoryStore meta", () => {
  it("keeps a value by key and gives undefined for a missing one", async () => {
    const s = memoryStore();
    await s.putMeta("k", { a: 1 });
    expect(await s.getMeta("k")).toEqual({ a: 1 });
    expect(await s.getMeta("missing")).toBeUndefined();
  });
});

describe("openLibrary without IndexedDB", () => {
  it("gives a memory store holding the legacy looks", async () => {
    const s = await openLibrary({
      legacy: () => JSON.stringify([{ id: "p1", name: "A", genome: g("gradient"), thumb: "" }]),
      migrate: (raw, now) => fromLegacy(raw, now, () => false),
    });
    expect(s.persistent).toBe(false);
    expect((await s.list()).map((l) => l.id)).toEqual(["p1"]);
  });
  it("migrates nothing from a legacy value that isn't JSON", async () => {
    const s = await openLibrary({ legacy: () => "{oops", migrate: (raw, now) => fromLegacy(raw, now, () => false) });
    expect(await s.list()).toEqual([]);
  });
  it("never rejects, even when migration throws", async () => {
    const s = await openLibrary({
      legacy: () => "[]",
      migrate: () => {
        throw new Error("bad preset");
      },
    });
    expect(await s.list()).toEqual([]);
  });
  it("survives a legacy reader that throws", async () => {
    const s = await openLibrary({
      legacy: () => {
        throw new Error("storage denied");
      },
      migrate: (raw, now) => fromLegacy(raw, now, () => false),
    });
    expect(await s.list()).toEqual([]);
  });
});
