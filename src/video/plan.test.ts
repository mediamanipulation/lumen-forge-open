import { describe, expect, it } from "vitest";
import { ASPECTS } from "../state";
import { choiceOf, DEFAULT_CHOICE, DEFAULT_CHOICES, describeVideo, framePlan, GIF_EDGES, GIF_MAX_SECONDS, MP4_EDGES, videoSize, type VideoChoice } from "./plan";

const loop = (L: number) => ({ loop: L, mode: 0 });
const free = { loop: 8, mode: 1 };
const mp4 = (patch: Partial<VideoChoice> = {}): VideoChoice => ({ ...DEFAULT_CHOICE, ...patch });

describe("framePlan", () => {
  it("makes one 8 s loop at 30 fps 240 frames, ending a frame before it repeats", () => {
    const p = framePlan(loop(8), mp4({ fps: 30, loops: 1 }));
    expect(p.count).toBe(240);
    expect(p.fps).toBe(30);
    expect(p.duration).toBe(8);
    expect(p.time(0)).toBe(0);
    expect(p.time(120)).toBe(4);
    expect(p.time(p.count)).toBe(8);
  });

  it("spreads k loops over exactly k loop lengths", () => {
    const p = framePlan(loop(8), mp4({ fps: 30, loops: 2 }));
    expect(p.count).toBe(480);
    expect(p.time(479)).toBeLessThan(16);
    expect(p.time(480)).toBe(16);
  });

  it("closes a loop that isn't a whole number of frames", () => {
    const p = framePlan(loop(1.3), mp4({ fps: 24, loops: 1 }));
    expect(p.count).toBe(31);
    expect(p.time(31)).toBeCloseTo(1.3, 12);
    expect(framePlan(loop(2.5), mp4({ fps: 24 })).count).toBe(60);
  });

  it("runs free for the seconds chosen, a frame every 1/fps", () => {
    const p = framePlan(free, mp4({ fps: 30, seconds: 10 }));
    expect(p.count).toBe(300);
    expect(p.time(7)).toBeCloseTo(7 / 30, 12);
    expect(p.duration).toBe(10);
  });

  it("makes GIFs at 25 fps whatever the frame rate says", () => {
    const p = framePlan(loop(8), mp4({ format: "gif", fps: 60 }));
    expect(p.fps).toBe(25);
    expect(p.count).toBe(200);
  });

  it("never makes no frames", () => {
    expect(framePlan(loop(0.01), mp4()).count).toBe(1);
    expect(framePlan(loop(8), mp4()).truncated).toBe(false);
  });

  it("stops a GIF at GIF_MAX_SECONDS, spaced as the whole loop would be", () => {
    const p = framePlan(loop(300), mp4({ format: "gif" }));
    expect(p.count).toBe(GIF_MAX_SECONDS * 25);
    expect(p.duration).toBe(GIF_MAX_SECONDS);
    expect(p.truncated).toBe(true);
    expect(p.time(25)).toBeCloseTo(1, 12);
    expect(framePlan(free, mp4({ format: "gif", seconds: 60 })).count).toBe(GIF_MAX_SECONDS * 25);
    expect(framePlan(loop(8), mp4({ format: "gif" })).truncated).toBe(false);
  });

  it("stops at a limit when asked (phones)", () => {
    const p = framePlan(loop(300), mp4({ fps: 30, limit: 60 }));
    expect(p.count).toBe(1800);
    expect(p.truncated).toBe(true);
    expect(framePlan(loop(8), mp4({ fps: 30, limit: 60 })).count).toBe(240);
  });
});

describe("videoSize", () => {
  it("gives even sizes with the long edge as chosen, for every aspect", () => {
    for (const a of ASPECTS)
      for (const edge of MP4_EDGES) {
        const [w, h] = videoSize(a, edge, true);
        expect(w % 2, `${a.label} ${edge}`).toBe(0);
        expect(h % 2, `${a.label} ${edge}`).toBe(0);
        expect(Math.max(w, h)).toBe(edge);
      }
  });

  it("makes 16:9 at 1080p 1920 × 1080 and 3:2 at 720p 1280 × 854", () => {
    expect(videoSize(ASPECTS[1], 1920, true)).toEqual([1920, 1080]);
    expect(videoSize(ASPECTS[2], 1280, true)).toEqual([1280, 854]);
    expect(videoSize(ASPECTS[5], 1920, true)).toEqual([1080, 1920]);
  });

  it("leaves GIF sizes as the aspect gives them", () => {
    expect(videoSize(ASPECTS[2], GIF_EDGES[0], false)).toEqual([480, 320]);
    expect(videoSize(ASPECTS[4], 640, false)).toEqual([512, 640]);
    expect(videoSize({ w: 7, h: 3 }, 480, false)).toEqual([480, 206]);
  });
});

describe("describeVideo", () => {
  it("says what will be made", () => {
    expect(describeVideo([1920, 1080], framePlan(loop(8), mp4({ fps: 30 })))).toBe("1920 × 1080 · 30 fps · 8 s · 240 frames");
    expect(describeVideo([480, 320], framePlan(loop(1.3), mp4({ fps: 24 })))).toBe("480 × 320 · 24 fps · 1.3 s · 31 frames");
  });
});

describe("video choices", () => {
  it("the default choices are the default choice", () => {
    expect(choiceOf(DEFAULT_CHOICES)).toEqual(DEFAULT_CHOICE);
  });
  it("a GIF takes the GIF size, an MP4 the MP4 size", () => {
    const c = { ...DEFAULT_CHOICES, mp4Edge: 3840, gifEdge: 800 };
    expect(choiceOf({ ...c, format: "gif" }).edge).toBe(800);
    expect(choiceOf({ ...c, format: "mp4" }).edge).toBe(3840);
  });
});
