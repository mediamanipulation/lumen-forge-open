import { describe, expect, it } from "vitest";
import { pickCodec, videoBitrate } from "./codec";

const can =
  (...ok: string[]) =>
  async (c: string) =>
    ok.includes(c);

describe("pickCodec", () => {
  it("takes H.264 (MP4) where it can be encoded", async () => {
    expect(await pickCodec(can("avc", "vp9"))).toBe("avc");
  });
  it("falls back to VP9 (WebM)", async () => {
    expect(await pickCodec(can("vp9"))).toBe("vp9");
  });
  it("says none where neither can", async () => {
    expect(await pickCodec(can())).toBeNull();
  });
  it("treats a check that throws as can't", async () => {
    expect(
      await pickCodec(async (c) => {
        if (c === "avc") throw new Error("no");
        return true;
      }),
    ).toBe("vp9");
  });
});

describe("videoBitrate", () => {
  it("gives 1080p at 30 fps 32 Mbit/s in H.264, and a factor of it", () => {
    expect(videoBitrate("avc", 1920, 1080, 30)).toBe(32_000_000);
    expect(videoBitrate("avc", 1920, 1080, 30, 0.5)).toBe(16_000_000);
  });
  it("grows with size and frame rate, more slowly than either", () => {
    const hd = videoBitrate("avc", 1920, 1080, 30);
    const fast = videoBitrate("avc", 1920, 1080, 60);
    const uhd = videoBitrate("avc", 3840, 2160, 30);
    expect(fast).toBeGreaterThan(hd);
    expect(fast).toBeLessThan(2 * hd);
    expect(uhd).toBeGreaterThan(3 * hd);
    expect(uhd).toBeLessThan(4 * hd);
    expect(videoBitrate("avc", 1280, 720, 30)).toBeLessThan(hd / 2);
  });
  it("keeps 4K to 100 Mbit/s", () => {
    expect(videoBitrate("avc", 3840, 3840, 60)).toBe(100_000_000);
    expect(videoBitrate("avc", 3840, 2160, 30)).toBe(100_000_000);
  });
  it("asks less of VP9", () => {
    expect(videoBitrate("vp9", 1920, 1080, 30)).toBe(22_400_000);
  });
});
