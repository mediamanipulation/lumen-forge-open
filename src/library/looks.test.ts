import { describe, expect, it } from "vitest";
import { withPicture } from "../engine/picture";
import {
  canRethumb,
  clampName,
  dataUrlToBlob,
  defaultName,
  describeFilter,
  emptyFilterNote,
  exportFileName,
  filterCounts,
  fromLegacy,
  inFilter,
  inTab,
  knownLooks,
  libraryFile,
  NO_FILTER,
  parseLibraryFile,
  sortLooks,
  tabCounts,
  validTab,
  type FileLook,
} from "./looks";
import { fake, g, look } from "./testLooks";

const EFFECTS = { gradient: fake("gradient"), textures: fake("textures"), fractals: fake("fractals"), fluid: fake("fluid", true) };
const known = new Set(["gradient", "fractals", "textures"]);

describe("sorting and tabs", () => {
  it("sortLooks puts the newest first", () => {
    expect(sortLooks([look({ id: "a", created: 1 }), look({ id: "b", created: 3 })]).map((l) => l.id)).toEqual(["b", "a"]);
  });
  it("tabCounts counts all, favourites and each forge", () => {
    const ls = [look({ genome: g("fractals"), fav: true }), look({ genome: g("fractals") }), look({ genome: g("textures") })];
    expect(tabCounts(ls, ["gradient", "fractals", "textures"])).toEqual({ all: 3, fav: 1, gradient: 0, fractals: 2, textures: 1 });
  });
  it("knownLooks hides forges this build doesn't know", () => {
    expect(knownLooks([look({ genome: g("nebula") }), look({})], new Set(["gradient"]))).toHaveLength(1);
  });
  it("inTab", () => {
    expect(inTab(look({ fav: true }), "fav")).toBe(true);
    expect(inTab(look({}), "fav")).toBe(false);
    expect(inTab(look({}), "fractals")).toBe(false);
    expect(inTab(look({ genome: g("fractals") }), "fractals")).toBe(true);
    expect(inTab(look({}), "all")).toBe(true);
  });
  it("validTab falls back to all", () => {
    expect(validTab("fav", ["gradient"])).toBe("fav");
    expect(validTab("gradient", ["gradient"])).toBe("gradient");
    expect(validTab("nebula", ["gradient"])).toBe("all");
  });
});

describe("names", () => {
  it("defaultName is one more than the highest number used in that forge", () => {
    expect(defaultName("Fractal Forge", [look({ name: "Fractal Forge 2" }), look({ name: "Fractal Forge 7" }), look({ name: "Texture Forge 9" })])).toBe("Fractal Forge 8");
    expect(defaultName("Fractal Forge", [])).toBe("Fractal Forge 1");
  });
  it("clampName trims, cuts at 60 code points, and keeps the old name when blank", () => {
    expect(clampName("  Ember  ", "Old")).toBe("Ember");
    expect(clampName("   ", "Old")).toBe("Old");
    expect(Array.from(clampName("🔥".repeat(70), "Old"))).toHaveLength(60);
  });
});

describe("thumbnails", () => {
  it("canRethumb is false for a stirred look, a picture of one, and an unknown forge", () => {
    expect(canRethumb(g("textures"), EFFECTS)).toBe(true);
    expect(canRethumb(g("fluid"), EFFECTS)).toBe(false);
    expect(canRethumb(withPicture(g("textures"), g("fluid"), 0), EFFECTS)).toBe(false);
    expect(canRethumb(g("nebula"), EFFECTS)).toBe(false);
  });
  it("dataUrlToBlob decodes base64 and survives garbage", async () => {
    const b = dataUrlToBlob("data:image/jpeg;base64,AAEC");
    expect(b.type).toBe("image/jpeg");
    expect(new Uint8Array(await b.arrayBuffer())).toEqual(new Uint8Array([0, 1, 2]));
    expect(dataUrlToBlob("nonsense").size).toBe(0);
    expect(dataUrlToBlob("data:image/jpeg;base64,!!!").size).toBe(0);
  });
});

describe("files", () => {
  it("parseLibraryFile reads version 1 and 2, skips unknown forges and malformed entries", () => {
    const v1 = JSON.stringify({ app: "lumen-forge", version: 1, presets: [{ name: "A", genome: g("gradient"), thumb: "data:," }, { name: "B", genome: g("nebula") }, { name: "C" }] });
    expect(parseLibraryFile(v1, known)).toEqual({ looks: [{ name: "A", genome: g("gradient"), fav: false, thumb: "data:," }], skipped: 2, images: {} });
    const v2 = JSON.stringify({ app: "lumen-forge", version: 2, looks: [{ name: "D", genome: g("fractals"), fav: true }] });
    expect(parseLibraryFile(v2, known)!.looks[0]).toMatchObject({ name: "D", fav: true });
  });
  it("parseLibraryFile rejects what isn't a library", () => {
    for (const t of ["not json", "null", "{}", JSON.stringify({ app: "other", version: 2, looks: [] }), JSON.stringify({ app: "lumen-forge", version: 3, looks: [] })]) {
      expect(parseLibraryFile(t, known)).toBeNull();
    }
  });
  it("libraryFile round-trips through parseLibraryFile", () => {
    const ls: FileLook[] = [{ name: "E", genome: g("gradient"), fav: true, thumb: "data:," }];
    expect(parseLibraryFile(libraryFile(ls), known)).toEqual({ looks: ls, skipped: 0, images: {} });
  });
  it("exportFileName", () => {
    expect(exportFileName("all")).toBe("lumen-looks.json");
    expect(exportFileName("fav")).toBe("lumen-favourite-looks.json");
    expect(exportFileName("fractals", "Fractal Forge")).toBe("lumen-fractal-forge-looks.json");
  });
});

describe("legacy presets", () => {
  it("fromLegacy keeps order, ids and unknown forges, and marks only redrawable looks", () => {
    const raw = [
      { id: "p1", name: "A", genome: g("textures"), thumb: "data:image/jpeg;base64,AAEC" },
      { id: "p2", name: "B", genome: g("fluid"), thumb: "" },
      { id: "p3", name: "C", genome: g("nebula"), thumb: "" },
      { name: "junk" },
    ];
    const ls = fromLegacy(raw, 1000, (x) => canRethumb(x, EFFECTS));
    expect(ls.map((l) => [l.id, l.name, l.created, l.fav, !!l.rethumb])).toEqual([
      ["p1", "A", 1000, false, true],
      ["p2", "B", 999, false, false],
      ["p3", "C", 998, false, false],
    ]);
    expect(ls[0].thumb.size).toBe(3);
    expect("rethumb" in ls[1]).toBe(false);
    expect(fromLegacy("garbage", 0, () => true)).toEqual([]);
  });
  it("fromLegacy and parseLibraryFile skip genomes the renderer can't draw", () => {
    const broken = [{ effect: "gradient" }, { ...g("gradient"), params: null }, { ...g("gradient"), seed: "7" }, { ...g("gradient"), gradient: { stops: [] } }, { ...g("gradient"), gradient: { stops: [{ pos: 0, color: [0, 0] }] } }];
    expect(fromLegacy(broken.map((genome, i) => ({ id: `b${i}`, name: "B", genome, thumb: "" })), 0, (x) => canRethumb(x, EFFECTS))).toEqual([]);
    const file = JSON.stringify({ app: "lumen-forge", version: 2, looks: broken.map((genome) => ({ name: "B", genome })) });
    expect(parseLibraryFile(file, known)).toEqual({ looks: [], skipped: broken.length, images: {} });
  });
});

describe("library files with images", () => {
  const img = { name: "a.png", type: "image/png", w: 2, h: 1, data: "data:image/png;base64,AAAA" };
  const looks = [{ name: "X", genome: g("gradient"), fav: false }];

  it("carry their images", () => {
    expect(parseLibraryFile(libraryFile(looks, { "img-a": img }), known)!.images).toEqual({ "img-a": img });
  });

  it("a file without images has none", () => {
    expect(parseLibraryFile(libraryFile(looks), known)!.images).toEqual({});
  });

  it("drop an image whose data isn't a data URL, or whose id isn't an image id", () => {
    const text = libraryFile(looks, { "img-a": { ...img, data: "https://example.com/a.png" }, nope: img, "img-b": img });
    expect(Object.keys(parseLibraryFile(text, known)!.images)).toEqual(["img-b"]);
  });
});

describe("marks and filters", () => {
  const ex = { at: 1, edge: 2048, type: "png" as const, aspect: 0 };
  const five = [
    look({ id: "a", verdict: "keep", exported: ex, genome: g("fractals") }),
    look({ id: "b", verdict: "keep", genome: g("textures") }),
    look({ id: "c", verdict: "reject", genome: g("fractals") }),
    look({ id: "d", genome: g("fractals") }),
    look({ id: "e", genome: g("textures") }),
  ];
  it("inFilter", () => {
    const plain = look({});
    expect(inFilter(plain, { verdict: "review", notExported: false })).toBe(true);
    expect(inFilter(plain, { verdict: "keep", notExported: false })).toBe(false);
    expect(inFilter(look({ exported: ex }), { verdict: "", notExported: true })).toBe(false);
    expect(inFilter(plain, NO_FILTER)).toBe(true);
    expect(inFilter(look({ verdict: "reject", exported: ex }), NO_FILTER)).toBe(true);
  });
  it("filterCounts", () => {
    expect(filterCounts(five, "all", { verdict: "keep", notExported: true })).toEqual({ review: 2, keep: 1, reject: 1, notExported: 1 });
    expect(filterCounts(five, "fractals", NO_FILTER)).toEqual({ review: 1, keep: 1, reject: 1, notExported: 2 });
  });
  it("describeFilter", () => {
    expect(describeFilter({ verdict: "keep", notExported: true }, "Fractal Forge")).toBe("Kept · Not exported · Fractal Forge");
    expect(describeFilter({ verdict: "review", notExported: false }, null)).toBe("To review");
    expect(describeFilter(NO_FILTER, null)).toBe("");
  });
  it("emptyFilterNote", () => {
    expect(emptyFilterNote({ verdict: "review", notExported: false }, "Fractal Forge")).toBe("Nothing to review in Fractal Forge");
    expect(emptyFilterNote({ verdict: "review", notExported: false }, null)).toBe("Nothing to review");
    expect(emptyFilterNote({ verdict: "keep", notExported: true }, null)).toBe("No kept looks left to export");
    expect(emptyFilterNote({ verdict: "keep", notExported: false }, null)).toBe("No kept looks yet");
    expect(emptyFilterNote({ verdict: "reject", notExported: false }, null)).toBe("No rejected looks");
    expect(emptyFilterNote({ verdict: "", notExported: true }, null)).toBe("Everything here has been exported");
    expect(emptyFilterNote(NO_FILTER, null)).toBeNull();
  });
  it("parseLibraryFile keeps valid verdicts and never reads exported", () => {
    const mk = (extra: object) => ({ name: "n", genome: g("fractals"), fav: false, ...extra });
    const text = JSON.stringify({ app: "lumen-forge", version: 2, looks: [mk({ verdict: "keep", exported: { at: 1 } }), mk({ verdict: "reject" }), mk({ verdict: "maybe" }), mk({ verdict: 1 })] });
    const r = parseLibraryFile(text, known)!;
    expect(r.looks.map((l) => l.verdict)).toEqual(["keep", "reject", undefined, undefined]);
    expect(r.looks.every((l) => !("exported" in l))).toBe(true);
  });
});
