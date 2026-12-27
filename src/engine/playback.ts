/** The app's one clock (docs/animation.md): Play runs it with real time, Pause holds it, the time
 *  bar sets it. Views whose look moves redraw on its ticks. Free of WebGL and React, so Vitest can
 *  drive it with a fake clock. */

export interface PlaybackEnv {
  /** Milliseconds. */
  now(): number;
  raf(cb: (ms: number) => void): number;
  caf(id: number): void;
}

const browser: PlaybackEnv = {
  now: () => performance.now(),
  raf: (cb) => requestAnimationFrame(cb),
  caf: (id) => cancelAnimationFrame(id),
};

export class Playback {
  playing = false;
  private t = 0;
  private last = 0;
  private frame = 0;
  private subs = new Set<(t: number) => void>();
  /** Shedding work under load (docs/animation.md): the tiles' frames a second, how long frames
   *  have run long or short, and the main view's slow draws in a row. */
  private tiles: 30 | 15 | 0 = 30;
  /** Since when frames' drawing has been slow, or quick (ms), or null. */
  private slowSince: number | null = null;
  private fastSince: number | null = null;
  /** How long quick frames must last before the tiles play again: doubled each time they had to
   *  stop again soon after, so a load that's too heavy doesn't swing them on and off. */
  private upAfter = 1000;
  private lastUp = -Infinity;
  private slowMain = 0;
  private scale: 1 | 0.5 = 1;

  constructor(private env: PlaybackEnv = browser) {}

  /** Seconds. */
  time(): number {
    return this.t;
  }

  play() {
    if (this.playing) return;
    this.playing = true;
    this.last = this.env.now();
    this.frame = this.env.raf(this.tick);
    this.emit();
  }

  pause() {
    if (!this.stop()) return;
    this.emit();
  }

  toggle() {
    if (this.playing) this.pause();
    else this.play();
  }

  /** Sets the clock, pausing it: one notification. */
  seek(t: number) {
    this.stop();
    this.t = Math.max(0, Number.isFinite(t) ? t : 0);
    this.emit();
  }

  /** cb runs on every tick while playing, and on every play, pause and seek. */
  subscribe(cb: (t: number) => void): () => void {
    this.subs.add(cb);
    return () => void this.subs.delete(cb);
  }

  /** How long a frame's drawing, or the main view's draw, took (the scheduler's work, not the
   *  screen's frame rate: a 30 Hz screen isn't slow). Drawing over 20 ms a frame for half a second
   *  slows the tiles to 15 frames a second, then holds them; a second of quick frames brings them
   *  back, or longer each time they had to stop again within 3 s. Three main draws over 33 ms in a
   *  row halve the main view until Pause. */
  report(kind: "main" | "frame", ms: number) {
    if (kind === "main") {
      this.slowMain = ms > 33 ? this.slowMain + 1 : 0;
      if (this.slowMain >= 3) this.scale = 0.5;
      return;
    }
    const now = this.env.now();
    if (ms > 20) {
      this.fastSince = null;
      this.slowSince ??= now - ms;
      if (this.tiles > 0 && now - this.slowSince >= 500) {
        this.upAfter = now - this.lastUp < 3000 ? Math.min(this.upAfter * 2, 16000) : 1000;
        this.tiles = this.tiles === 30 ? 15 : 0;
        this.slowSince = now;
      }
    } else {
      this.slowSince = null;
      this.fastSince ??= now - ms;
      if (this.tiles < 30 && now - this.fastSince >= this.upAfter) {
        this.tiles = 30;
        this.lastUp = now;
        this.fastSince = now;
      }
    }
  }

  /** Frames a second for the ring's tiles while playing: 0 holds them. */
  tileFps(): 30 | 15 | 0 {
    return this.tiles;
  }

  /** The main view's resolution while playing, as a share of its usual size. */
  mainScale(): 1 | 0.5 {
    return this.scale;
  }

  /** Stops the clock where it is; false if it wasn't running. */
  private stop(): boolean {
    if (!this.playing) return false;
    this.advance();
    this.playing = false;
    this.env.caf(this.frame);
    this.frame = 0;
    // Shedding starts afresh with the next Play.
    this.tiles = 30;
    this.scale = 1;
    this.slowSince = this.fastSince = null;
    this.upAfter = 1000;
    this.lastUp = -Infinity;
    this.slowMain = 0;
    return true;
  }

  private advance() {
    const now = this.env.now();
    this.t += (now - this.last) / 1000;
    this.last = now;
  }

  private tick = () => {
    this.frame = 0;
    if (!this.playing) return;
    this.advance();
    this.emit();
    this.frame = this.env.raf(this.tick);
  };

  private emit() {
    for (const cb of [...this.subs]) cb(this.t);
  }
}

/** The clock both layouts share. */
export const playback = new Playback();
