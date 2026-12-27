import { useEffect, useRef, useState } from "react";
import { EFFECTS } from "../effects";
import { clockFor, moves } from "../engine/motion";
import { getRenderer } from "../engine/scheduler";
import type { Genome } from "../engine/types";
import { saveBytes } from "../platform";
import {
  choiceOf,
  DEFAULT_CHOICES,
  describeVideo,
  framePlan,
  GIF_EDGES,
  GIF_FPS,
  GIF_MAX_SECONDS,
  LOOPS,
  MP4_EDGE_LABELS,
  MP4_EDGES,
  MP4_FPS,
  SECONDS,
  videoSize,
  type VideoChoice,
  type VideoChoices,
  type VideoFormat,
} from "../video/plan";
import { renderVideo, VideoCancelled } from "../video/render";
import { exportName } from "./exportName";

export const STILL_HINT = "This look doesn't move. Turn up a Motion dial, or Animate it.";
const FILTERS = { mp4: "MP4 video", webm: "WebM video", gif: "GIF image" };

/** A video export in progress, kept by the Export button so it carries on (and can be cancelled)
 *  while the popover is closed. */
export function useVideoExport() {
  const [progress, setProgress] = useState<[number, number] | null>(null);
  const [msg, setMsg] = useState("");
  const [choices, setAll] = useState<VideoChoices>(DEFAULT_CHOICES);
  const setChoices = (patch: Partial<VideoChoices>) => setAll((c) => ({ ...c, ...patch }));
  const job = useRef<AbortController | null>(null);
  useEffect(() => () => job.current?.abort(), []);

  const run = async (g: Genome, aspect: { w: number; h: number }, choice: VideoChoice, mutation: boolean) => {
    const r = getRenderer();
    if (!r || job.current) return;
    const ac = new AbortController();
    job.current = ac;
    setMsg("");
    setProgress([0, framePlan(clockFor(g, 0), choice).count]);
    try {
      const v = await renderVideo(r, g, aspect, choice, { onFrame: (i, n) => setProgress([i, n]), signal: ac.signal });
      setMsg("Saving…");
      const ok = await saveBytes(exportName(g, v.ext, mutation), v.blob, FILTERS[v.ext], v.ext);
      setMsg(ok ? `Saved ${v.size[0]}×${v.size[1]}${v.ext === "webm" ? " as WebM" : ""}` : "Cancelled");
    } catch (e) {
      setMsg(e instanceof VideoCancelled ? "Cancelled" : `Video failed: ${e instanceof Error ? e.message : e}`);
    } finally {
      job.current = null;
      setProgress(null);
    }
  };
  return { progress, msg, choices, setChoices, run, cancel: () => job.current?.abort() };
}

export type VideoExport = ReturnType<typeof useVideoExport>;

interface Props {
  genome: Genome;
  aspect: { w: number; h: number; label: string };
  mutation: boolean;
  job: VideoExport;
  /** A PNG is rendering. */
  busy: boolean;
  canSave: boolean;
}

/** The Export popover's Video tab (docs/video.md). */
export function VideoPanel({ genome, aspect, mutation, job, busy, canSave }: Props) {
  const { format, mp4Edge, gifEdge, fps, loops, seconds } = job.choices;
  const gif = format === "gif";
  const choice = choiceOf(job.choices);
  const clock = clockFor(genome, 0);
  const plan = framePlan(clock, choice);
  const size = videoSize(aspect, choice.edge, !gif);
  const fit = getRenderer()?.exportPictureScale(genome, size);

  const seg = <T extends number | string>(values: T[], value: T, set: (v: T) => void, label: (v: T) => string) => (
    <div className="seg">
      {values.map((v) => (
        <button key={v} className={value === v ? "on" : ""} onClick={() => set(v)} disabled={!!job.progress}>
          {label(v)}
        </button>
      ))}
    </div>
  );

  if (!moves(genome, EFFECTS)) return <p className="hint">{STILL_HINT}</p>;
  return (
    <>
      <label>Format</label>
      {seg<VideoFormat>(["mp4", "gif"], format, (f) => job.setChoices({ format: f }), (f) => f.toUpperCase())}
      <label>Size</label>
      {gif ? seg(GIF_EDGES, gifEdge, (e) => job.setChoices({ gifEdge: e }), String) : seg(MP4_EDGES, mp4Edge, (e) => job.setChoices({ mp4Edge: e }), (e) => MP4_EDGE_LABELS[MP4_EDGES.indexOf(e)])}
      <label>Frame rate</label>
      {gif ? <p className="hint">GIFs play at {GIF_FPS} frames a second</p> : seg(MP4_FPS, fps, (n) => job.setChoices({ fps: n }), String)}
      <label>Length</label>
      {clock.mode === 1 ? seg(SECONDS, seconds, (n) => job.setChoices({ seconds: n }), (s) => `${s} s`) : seg(LOOPS, loops, (n) => job.setChoices({ loops: n }), (n) => `${n} loop${n > 1 ? "s" : ""}`)}
      <p className="dims">
        {describeVideo(size, plan)} · {aspect.label}
      </p>
      {plan.truncated && (
        <p className="hint">
          GIFs stop at {GIF_MAX_SECONDS} s{clock.mode === 0 ? ", before this loop comes round" : ""}
        </p>
      )}
      {fit && fit.scale < 1 && <p className="hint">Layers are drawn at {fit.edge} px to fit in GPU memory</p>}
      {!canSave ? (
        <p className="hint">This preview runs in a sandbox that can't save files. Export works in the Windows app or a regular browser tab.</p>
      ) : job.progress ? (
        <div className="video-progress">
          <div className="progress">
            <div style={{ width: `${Math.round((job.progress[0] / job.progress[1]) * 100)}%` }} />
          </div>
          <div className="row">
            <span className="frames">
              Frame {job.progress[0]} of {job.progress[1]}
            </span>
            <button className="small" onClick={job.cancel}>
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <button className="primary wide" onClick={() => job.run(genome, aspect, choice, mutation)} disabled={busy}>
          Render video
        </button>
      )}
      {job.msg && <p className="hint">{job.msg}</p>}
    </>
  );
}
