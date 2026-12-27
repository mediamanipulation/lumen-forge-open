/** Which video codec an export uses (docs/video.md): H.264 in MP4 where the device can encode it
 *  at that size and rate, else VP9 in WebM, else none. */

export type VideoCodecChoice = "avc" | "vp9";

export async function pickCodec(can: (codec: VideoCodecChoice) => Promise<boolean>): Promise<VideoCodecChoice | null> {
  for (const c of ["avc", "vp9"] as const) if (await can(c).catch(() => false)) return c;
  return null;
}

/** 1080p at 30 fps, in H.264: 0.5 bits a pixel. A look's fine detail is hard to compress: on a
 *  busy Texture Forge, half this lost half as much again, and more gained little (docs/video.md). */
const HD_BITRATE = 32_000_000;
/** Keeps 4K files to a size people can keep (H.264's level 5.1 would allow 240 Mbit/s). */
const MAX_BITRATE = 100_000_000;

/** The target bitrate of an export, bits a second: scaled from HD_BITRATE by size and frame rate,
 *  each a little less than in proportion (bigger and faster frames compress better); VP9 needs
 *  less, phones' shares ask half (factor). A target rather than a quality level: on a look's fine
 *  detail, Mediabunny's constant quality made files over twice as big again. */
export function videoBitrate(codec: VideoCodecChoice, w: number, h: number, fps: number, factor = 1): number {
  const rate = factor * HD_BITRATE * Math.pow((w * h) / (1920 * 1080), 0.9) * Math.pow(fps / 30, 0.6);
  return Math.round((Math.min(MAX_BITRATE, rate) * (codec === "vp9" ? 0.7 : 1)) / 1000) * 1000;
}
