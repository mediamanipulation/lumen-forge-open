/** Video export's choices and maths (docs/video.md): what sizes and lengths there are, and which
 *  moments the frames are drawn at. Pure, so Vitest covers it. */

import type { Clock } from "../engine/motion";

export type VideoFormat = "mp4" | "gif";

export interface VideoChoice {
  format: VideoFormat;
  /** The long edge, px. */
  edge: number;
  /** Frames a second (MP4; GIFs are always GIF_FPS). */
  fps: number;
  /** Loops, in Loop mode. */
  loops: number;
  /** Seconds, running free. */
  seconds: number;
  /** At most this many seconds (phones), whatever the length says. */
  limit?: number;
}

export const MP4_EDGES = [1280, 1920, 3840];
export const MP4_EDGE_LABELS = ["720p", "1080p", "4K"];
export const GIF_EDGES = [480, 640, 800];
export const MP4_FPS = [24, 30, 60];
/** 40 ms a frame: the nearest rate a GIF plays exactly (its delays are in hundredths). */
export const GIF_FPS = 25;
/** GIFs stop here: a GIF of a busy look runs to megabytes a second. */
export const GIF_MAX_SECONDS = 20;
export const LOOPS = [1, 2, 4];
export const SECONDS = [10, 30, 60];

export const DEFAULT_CHOICE: VideoChoice = { format: "mp4", edge: 1920, fps: 30, loops: 1, seconds: 10 };
export const DEFAULT_GIF_EDGE = 640;

/** Everything the Video tab asks for. The GIF and MP4 sizes are kept apart, so switching format
 *  doesn't lose either. */
export interface VideoChoices {
  format: VideoFormat;
  mp4Edge: number;
  gifEdge: number;
  fps: number;
  loops: number;
  seconds: number;
}
export const DEFAULT_CHOICES: VideoChoices = { format: "mp4", mp4Edge: 1920, gifEdge: DEFAULT_GIF_EDGE, fps: 30, loops: 1, seconds: 10 };

export function choiceOf(c: VideoChoices): VideoChoice {
  return { format: c.format, edge: c.format === "gif" ? c.gifEdge : c.mp4Edge, fps: c.fps, loops: c.loops, seconds: c.seconds };
}

export interface FramePlan {
  count: number;
  fps: number;
  /** Seconds the file lasts: count / fps. */
  duration: number;
  /** The clock time frame i is drawn at. */
  time(i: number): number;
  /** Stopped short of the length chosen, by a GIF's or the choice's limit (so a loop won't close). */
  truncated: boolean;
}

/** The frames of a video of a look whose clock (at 0) is clock. In Loop mode, k loops spread over
 *  exactly k loop lengths, ending a frame before the first comes round again; running free, a frame
 *  every 1/fps for the seconds chosen. GIFs stop at GIF_MAX_SECONDS, and any video at its limit,
 *  their frames spaced as the whole length's. */
export function framePlan(clock: Pick<Clock, "loop" | "mode">, choice: VideoChoice): FramePlan {
  const gif = choice.format === "gif";
  const fps = gif ? GIF_FPS : choice.fps;
  const limit = Math.min(gif ? GIF_MAX_SECONDS : Infinity, choice.limit ?? Infinity);
  const span = clock.mode === 1 ? choice.seconds : choice.loops * clock.loop;
  const whole = Math.max(1, Math.round(span * fps));
  const count = Math.min(whole, Math.max(1, Math.round(limit * fps)));
  const time = clock.mode === 1 ? (i: number) => i / fps : (i: number) => (i * span) / whole;
  return { count, fps, duration: count / fps, time, truncated: count < whole };
}

/** A video's size for the Format's aspect at long edge edge; even where a video encoder needs it. */
export function videoSize(aspect: { w: number; h: number }, edge: number, even: boolean): [number, number] {
  const w = aspect.w >= aspect.h ? edge : Math.round((edge * aspect.w) / aspect.h);
  const h = aspect.h >= aspect.w ? edge : Math.round((edge * aspect.h) / aspect.w);
  const round = (v: number) => (even ? Math.max(2, 2 * Math.round(v / 2)) : Math.max(1, v));
  return [round(w), round(h)];
}

/** "1920 × 1080 · 30 fps · 8 s · 240 frames" */
export function describeVideo([w, h]: [number, number], plan: FramePlan): string {
  return `${w} × ${h} · ${plan.fps} fps · ${+plan.duration.toFixed(1)} s · ${plan.count} frames`;
}
