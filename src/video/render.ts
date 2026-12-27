/** Renders a moving look to a video file (docs/video.md): every frame drawn on its own at its
 *  moment through renderTiled, then encoded with WebCodecs and packed by Mediabunny (MP4, or WebM
 *  where H.264 can't be encoded), or written as a GIF. Browser only. */

import { canEncodeVideo, CanvasSource, Mp4OutputFormat, Output, Quality, StreamTarget, WebMOutputFormat } from "mediabunny";
import { clockFor } from "../engine/motion";
import { playback } from "../engine/playback";
import type { Renderer } from "../engine/renderer";
import type { Genome } from "../engine/types";
import { BlobParts, blobPartsStream } from "./blobParts";
import { pickCodec, videoBitrate, type VideoCodecChoice } from "./codec";
import { GifWriter } from "./gif";
import { framePlan, videoSize, type VideoChoice } from "./plan";

/** The muxer's writes, gathered: the same size saveBytes writes in. */
const CHUNK = 8 << 20;
export const CANT_ENCODE = "This device can't encode video at this size. Try a smaller one.";

export class VideoCancelled extends Error {
  constructor() {
    super("Cancelled");
    this.name = "VideoCancelled";
  }
}

export interface VideoResult {
  blob: Blob;
  ext: "mp4" | "webm" | "gif";
  mime: string;
  size: [number, number];
  count: number;
}

export interface VideoOptions {
  /** After each frame: frames done, of n. */
  onFrame?: (done: number, n: number) => void;
  /** Aborting stops between frames, with VideoCancelled. */
  signal?: AbortSignal;
  /** Times videoBitrate's target. */
  bitrate?: number;
}

/** A video of g at the Format's aspect, as choice says. Playback pauses while it renders and plays
 *  again afterwards if it was playing. */
export async function renderVideo(r: Renderer, g: Genome, aspect: { w: number; h: number }, choice: VideoChoice, opts: VideoOptions = {}): Promise<VideoResult> {
  const gif = choice.format === "gif";
  const size = videoSize(aspect, choice.edge, !gif);
  const plan = framePlan(clockFor(g, 0), choice);
  const canvas = document.createElement("canvas");
  [canvas.width, canvas.height] = size;
  const wasPlaying = playback.playing;
  playback.pause();
  const frames = async (each: (i: number) => void | Promise<void>) => {
    for (let i = 0; i < plan.count; i++) {
      if (opts.signal?.aborted) throw new VideoCancelled();
      // Pictures that don't move are made once for the whole video.
      await r.renderTiled(canvas, g, undefined, plan.time(i), { hold: true });
      await each(i);
      opts.onFrame?.(i + 1, plan.count);
    }
  };
  try {
    if (gif) {
      const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
      const out = new GifWriter(...size);
      await frames(() => out.add(ctx.getImageData(0, 0, ...size).data));
      return { blob: out.finish(), ext: "gif", mime: "image/gif", size, count: plan.count };
    }
    const quality = (c: VideoCodecChoice) => new Quality({ bitrate: videoBitrate(c, ...size, plan.fps, opts.bitrate), bitrateMode: "variable" });
    const codec = await pickCodec((c) => canEncodeVideo(c, { width: size[0], height: size[1], quality: quality(c), frameRate: plan.fps }));
    if (!codec) throw new Error(CANT_ENCODE);
    const webm = codec === "vp9";
    const parts = new BlobParts();
    const output = new Output({
      format: webm ? new WebMOutputFormat() : new Mp4OutputFormat({ fastStart: false }),
      target: new StreamTarget(blobPartsStream(parts), { chunked: true, chunkSize: CHUNK }),
    });
    const source = new CanvasSource(canvas, { codec, quality: quality(codec), keyFrameInterval: 2 });
    output.addVideoTrack(source, { frameRate: plan.fps });
    await output.start();
    try {
      await frames((i) => source.add(i / plan.fps, 1 / plan.fps));
      await output.finalize();
    } catch (e) {
      await output.cancel().catch(() => {});
      throw e;
    }
    const mime = webm ? "video/webm" : "video/mp4";
    return { blob: parts.blob(mime), ext: webm ? "webm" : "mp4", mime, size, count: plan.count };
  } finally {
    r.endExport();
    canvas.width = canvas.height = 0;
    if (wasPlaying) playback.play();
  }
}
