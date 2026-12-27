import { describe, expect, it } from "vitest";
import { Playback } from "./playback";

/** A clock and animation frames the test drives by hand. */
function fake() {
  let now = 0, id = 0, calls = 0;
  const frames = new Map<number, (ms: number) => void>();
  return {
    env: {
      now: () => now,
      raf: (cb: (ms: number) => void) => {
        calls++;
        frames.set(++id, cb);
        return id;
      },
      caf: (i: number) => void frames.delete(i),
    },
    advance(ms: number) {
      now += ms;
    },
    tick() {
      const list = [...frames.values()];
      frames.clear();
      for (const cb of list) cb(now);
    },
    calls: () => calls,
  };
}

describe("Playback", () => {
  it("starts paused at 0", () => {
    const p = new Playback(fake().env);
    expect(p.playing).toBe(false);
    expect(p.time()).toBe(0);
  });

  it("advances with real time while playing", () => {
    const f = fake(), p = new Playback(f.env);
    p.play();
    f.advance(500);
    f.tick();
    expect(p.time()).toBeCloseTo(0.5, 9);
  });

  it("holds while paused", () => {
    const f = fake(), p = new Playback(f.env);
    p.play();
    f.advance(250);
    f.tick();
    p.pause();
    f.advance(1000);
    f.tick();
    expect(p.time()).toBeCloseTo(0.25, 9);
    expect(p.playing).toBe(false);
  });

  it("seek pauses and notifies once", () => {
    const f = fake(), p = new Playback(f.env);
    p.play();
    let n = 0;
    p.subscribe(() => n++);
    p.seek(3);
    expect(p.playing).toBe(false);
    expect(p.time()).toBe(3);
    expect(n).toBe(1);
  });

  it("stops notifying after unsubscribe", () => {
    const f = fake(), p = new Playback(f.env);
    let n = 0;
    const off = p.subscribe(() => n++);
    p.play();
    f.advance(16);
    f.tick();
    const before = n;
    off();
    f.advance(16);
    f.tick();
    expect(before).toBeGreaterThan(0);
    expect(n).toBe(before);
  });

  it("asks for no frames while paused", () => {
    const f = fake(), p = new Playback(f.env);
    p.play();
    f.tick();
    p.pause();
    const calls = f.calls();
    f.advance(100);
    f.tick();
    f.tick();
    expect(f.calls()).toBe(calls);
  });

  it("toggles", () => {
    const p = new Playback(fake().env);
    p.toggle();
    expect(p.playing).toBe(true);
    p.toggle();
    expect(p.playing).toBe(false);
  });
});

describe("keeping playback smooth", () => {
  /** Frames whose drawing takes ms, back to back, for total ms of the fake clock. */
  const frames = (f: ReturnType<typeof fake>, p: Playback, ms: number, total: number) => {
    for (let t = 0; t < total; t += ms) {
      f.advance(ms);
      p.report("frame", ms);
    }
  };

  it("slows the ring's tiles, then holds them, while frames run long, and brings them back", () => {
    const f = fake(), p = new Playback(f.env);
    expect(p.tileFps()).toBe(30);
    frames(f, p, 25, 525);
    expect(p.tileFps()).toBe(15);
    frames(f, p, 25, 525);
    expect(p.tileFps()).toBe(0);
    frames(f, p, 10, 1010);
    expect(p.tileFps()).toBe(30);
  });

  it("draws the main view at half size while its draws run long, until paused", () => {
    const f = fake(), p = new Playback(f.env);
    p.play();
    for (let i = 0; i < 5; i++) p.report("main", 40);
    expect(p.mainScale()).toBe(0.5);
    p.pause();
    expect(p.mainScale()).toBe(1);
  });
});

describe("shedding measures the work, not the screen's rate", () => {
  it("doesn't count a 30 Hz screen's frames as slow", () => {
    // Only the screen's frames: what drawing takes is reported on its own (by the scheduler).
    const f = fake(), p = new Playback(f.env);
    p.play();
    for (let i = 0; i < 120; i++) {
      f.advance(33.3);
      f.tick();
    }
    expect(p.tileFps()).toBe(30);
  });

  it("backs off rather than swinging between 30 and 0 under steady load", () => {
    const f = fake(), p = new Playback(f.env);
    let ups = 0, prev = p.tileFps();
    for (let t = 0; t < 20000; ) {
      // Heavy while the tiles play, light once they hold.
      const work = prev === 30 ? 25 : prev === 15 ? 22 : 8;
      const frame = Math.max(work, 16.7);
      f.advance(frame);
      t += frame;
      p.report("frame", work);
      const now = p.tileFps();
      if (now > prev) ups++;
      prev = now;
    }
    expect(ups).toBeLessThanOrEqual(4);
  });
});
