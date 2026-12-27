import { describe, expect, it } from "vitest";
import { withPicture } from "../engine/picture";
import type { Genome } from "../engine/types";
import { cleanupReferences, coverCrop, fitWithin, imageGenome, referencedIds, toDelete } from "./images";

const plain = (effect: string, params: Record<string, string | number> = {}): Genome => ({
  effect,
  params,
  gradient: { stops: [{ pos: 0, color: [0, 0, 0] }, { pos: 1, color: [1, 1, 1] }] },
  seed: 1,
});

describe("image arithmetic", () => {
  it("fitWithin scales the long edge down to the cap, never up", () => {
    expect(fitWithin(9000, 3000, 8192)).toEqual([8192, 2731]);
    expect(fitWithin(800, 600, 8192)).toEqual([800, 600]);
  });

  it("coverCrop takes the centered part of the image at the draw's aspect", () => {
    expect(coverCrop(4000, 3000, 1)).toEqual({ sx: 500, sy: 0, sw: 3000, sh: 3000 });
    expect(coverCrop(3000, 4000, 16 / 9)).toEqual({ sx: 0, sy: 1156, sw: 3000, sh: 1688 });
  });
});

describe("cleanup", () => {
  it("toDelete keeps referenced images and the 12 most recently used", () => {
    const images = Array.from({ length: 15 }, (_, i) => ({ id: `img-${i + 1}`, used: i + 1 }));
    images.push({ id: "img-kept", used: 0 });
    expect(toDelete(images, new Set(["img-kept"])).sort()).toEqual(["img-1", "img-2", "img-3"]);
  });

  it("referencedIds finds an image inside a Texture Forge picture inside a layer", () => {
    const tex = withPicture(plain("textures"), imageGenome({ id: "img-deep", name: "a.png", w: 4, h: 3 }), 0);
    const stack = plain("layers", { l1: JSON.stringify(tex), l2: "" });
    expect([...referencedIds([plain("gradient"), stack])]).toEqual(["img-deep"]);
  });
});

describe("imageGenome", () => {
  it("is a genome of the hidden image effect", () => {
    const g = imageGenome({ id: "img-a", name: "beach.jpg", w: 4032, h: 3024 });
    expect(g.effect).toBe("image");
    expect(g.params).toEqual({ image: "img-a", name: "beach.jpg", w: 4032, h: 3024 });
    expect(g.gradient.stops.length).toBeGreaterThan(1);
  });
});

describe("cleanupReferences", () => {
  it("is null unless the Library's looks were all read", () => {
    const deep = withPicture(plain("textures"), imageGenome({ id: "img-saved", name: "a.png", w: 4, h: 3 }), 0);
    expect(cleanupReferences([plain("gradient")], { read: false, looks: [] })).toBeNull();
    expect([...cleanupReferences([plain("gradient")], { read: true, looks: [plain("layers", { l1: JSON.stringify(deep) })] })!]).toEqual(["img-saved"]);
  });
});
