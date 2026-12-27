import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { EFFECTS } from "../../effects";
import { parseSource } from "../../engine/picture";
import { playback } from "../../engine/playback";
import { CUT, duration, MAX_SECONDS, moveClip, outPlays, snap, toggleTrack, TRACKS, TRANSITIONS, trimClip, type Clip, type Timeline } from "../../engine/studio";
import type { Lumen } from "../../useLumen";
import { GenomeCanvas } from "../GenomeCanvas";
import { PlayIcon } from "../icons";
import { usePlayback } from "../usePlayback";
import { clockText, playhead, studioActions } from "./actions";
import { AddClipMenu } from "./AddClipMenu";

/** A track's height, px (studio.css's --row). */
const ROW = 46;
/** How near a clip's end snaps to another's, px. */
const SNAP_PX = 8;
/** How far a press moves before it drags, px. */
const SLOP = 3;
const ZOOMS = [2, 4, 8, 16, 32, 64, 128];

type Drag = { id: string; mode: "move" | "start" | "end"; x: number; y: number; grab: number; from: Timeline; moved: boolean };

/** The ruler's step, seconds, so labels sit at least ~70 px apart. */
function rulerStep(scale: number): number {
  return [0.5, 1, 2, 5, 10, 15, 30, 60].find((s) => s * scale >= 70) ?? 60;
}

/** The line at the clock's time, and the time itself in the toolbar: each redraws on every tick, so
 *  the timeline doesn't. */
function Playhead({ scale, tl }: { scale: number; tl: Timeline }) {
  const [, tick] = useState(0);
  useEffect(() => playback.subscribe(() => tick((n) => n + 1)), []);
  return <div className="studio-playhead" style={{ transform: `translateX(${playhead(tl) * scale}px)` }} />;
}
function TimeText({ tl }: { tl: Timeline }) {
  const [, tick] = useState(0);
  useEffect(() => playback.subscribe(() => tick((n) => n + 1)), []);
  return (
    <span className="studio-time" aria-label="Time">
      {clockText(playhead(tl))} / {clockText(duration(tl))}
    </span>
  );
}

/** A clip's picture: its look at its first frame. */
function ClipThumb({ clip }: { clip: Clip }) {
  const look = useMemo(() => parseSource(clip.look, EFFECTS), [clip.look]);
  return look ? <GenomeCanvas genome={look} priority={30} maxPixels={96} pictureEdge={256} className="clip-thumb" /> : <span className="clip-thumb" />;
}

/** Studio Forge's timeline (docs/studio.md): five tracks of clips under a ruler. Drag a clip to move
 *  it (to another track too), drag its ends to make it longer or shorter; a press on the ruler or on
 *  an empty stretch moves the playhead. */
export function StudioTimeline({ lumen, onPlay }: { lumen: Lumen; onPlay: () => void }) {
  const { timeline, selectedClip, setSelectedClip, setTimeline } = lumen;
  // A drag shows here and reaches the look (one undo step) when it ends.
  const [draft, setDraft] = useState<Timeline | null>(null);
  const tl = draft ?? timeline;
  const total = duration(tl);
  const { playing } = usePlayback();
  const actions = studioActions(lumen);

  const scroller = useRef<HTMLDivElement>(null);
  const lanes = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(800);
  useLayoutEffect(() => {
    const el = scroller.current!;
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    setWidth(el.clientWidth);
    return () => ro.disconnect();
  }, []);
  // Pixels a second: 0 fits the whole timeline (and a little room after it) in the window.
  const [zoom, setZoom] = useState(0);
  const fitSpan = Math.min(MAX_SECONDS, Math.max(duration(timeline) * 1.15 + 2, 20));
  const scale = zoom || Math.max(1, (width - 12) / fitSpan);
  const shown = Math.min(MAX_SECONDS, Math.max(total + 10, fitSpan));
  const contentW = Math.max(width, shown * scale);
  const step = rulerStep(scale);

  const drag = useRef<Drag | null>(null);
  const latest = useRef({ scale, timeline, draft });
  latest.current = { scale, timeline, draft };

  const timeAt = (clientX: number) => (clientX - lanes.current!.getBoundingClientRect().left) / latest.current.scale;
  const trackAt = (clientY: number) => {
    const row = Math.floor((clientY - lanes.current!.getBoundingClientRect().top) / ROW);
    return Math.min(TRACKS - 1, Math.max(0, TRACKS - 1 - row));
  };

  /** A press on the timeline takes the focus from the panel's boxes and the toolbar's buttons, so
   *  the keys (Delete, Space, the arrows) act on the timeline next. */
  const unfocus = () => (document.activeElement as HTMLElement | null)?.blur?.();
  const clipDown = (e: React.PointerEvent, c: Clip, mode: Drag["mode"]) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    unfocus();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setSelectedClip(c.id);
    drag.current = { id: c.id, mode, x: e.clientX, y: e.clientY, grab: timeAt(e.clientX) - c.start, from: timeline, moved: false };
  };
  const clipMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    if (!d.moved && Math.hypot(e.clientX - d.x, e.clientY - d.y) < SLOP) return;
    d.moved = true;
    const c = d.from.clips.find((x) => x.id === d.id);
    if (!c) return;
    const tol = SNAP_PX / latest.current.scale;
    const head = [playhead(d.from)];
    const t = timeAt(e.clientX);
    let next: Timeline;
    if (d.mode === "move") {
      const want = t - d.grab;
      // Whichever end lands nearer something snaps.
      const byStart = snap(d.from, want, tol, d.id, head);
      const byEnd = snap(d.from, want + c.dur, tol, d.id, head) - c.dur;
      const start = byStart !== want && (byEnd === want || Math.abs(byStart - want) <= Math.abs(byEnd - want)) ? byStart : byEnd;
      next = moveClip(d.from, d.id, start, trackAt(e.clientY));
    } else next = trimClip(d.from, d.id, d.mode, snap(d.from, t, tol, d.id, head));
    setDraft(next === d.from ? null : next);
  };
  const clipUp = () => {
    const d = drag.current;
    drag.current = null;
    const next = latest.current.draft;
    setDraft(null);
    if (d?.moved && next && next !== d.from) setTimeline(next);
  };

  // The ruler and the empty lanes move the playhead.
  const seeking = useRef(false);
  const seekTo = (clientX: number) => playback.seek(Math.min(Math.max(0, timeAt(clientX)), Math.max(0, duration(latest.current.timeline) - 0.001)));
  const seekDown = (e: React.PointerEvent, deselect: boolean) => {
    if (e.button !== 0) return;
    unfocus();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    seeking.current = true;
    if (deselect) setSelectedClip(null);
    seekTo(e.clientX);
  };
  const seekMove = (e: React.PointerEvent) => {
    if (seeking.current) seekTo(e.clientX);
  };
  const seekUp = () => {
    seeking.current = false;
  };

  // Ctrl + wheel zooms about the pointer; a plain wheel scrolls sideways.
  useEffect(() => {
    const el = scroller.current!;
    const wheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        const cur = latest.current.scale;
        const next = Math.min(128, Math.max(1, cur * Math.exp(-e.deltaY * 0.002)));
        const r = el.getBoundingClientRect();
        const t = (e.clientX - r.left + el.scrollLeft) / cur;
        setZoom(next);
        requestAnimationFrame(() => (el.scrollLeft = t * next - (e.clientX - r.left)));
      } else if (e.deltaX === 0 && e.deltaY !== 0 && el.scrollWidth > el.clientWidth) {
        e.preventDefault();
        el.scrollLeft += e.deltaY;
      }
    };
    el.addEventListener("wheel", wheel, { passive: false });
    return () => el.removeEventListener("wheel", wheel);
  }, []);
  const zoomBy = (dir: 1 | -1) => {
    const next = dir > 0 ? ZOOMS.find((z) => z > scale * 1.01) : [...ZOOMS].reverse().find((z) => z < scale * 0.99);
    if (next) setZoom(next);
  };

  const marks: number[] = [];
  for (let t = 0; t <= shown + 1e-6; t += step) marks.push(+t.toFixed(3));
  const picked = tl.clips.find((c) => c.id === selectedClip);

  return (
    <section className="studio-timeline" aria-label="Timeline">
      {/* A click on a toolbar button doesn't keep the focus: Space plays next, rather than pressing it again. */}
      <div className="studio-bar" onClick={(e) => (e.target as HTMLElement).closest<HTMLElement>(".studio-bar > button, .studio-zoom button")?.blur()}>
        <button className="small studio-play" onClick={onPlay} aria-pressed={playing} title={playing ? "Pause (Space)" : "Play (Space)"}>
          <PlayIcon playing={playing} /> {playing ? "Pause" : "Play"}
        </button>
        <TimeText tl={tl} />
        <AddClipMenu lumen={lumen} />
        <span className="studio-gap" />
        <button className="small" onClick={actions.split} disabled={!tl.clips.length} title="Cut the clip in two at the playhead (B)">
          Split
        </button>
        <button className="small" onClick={actions.duplicate} disabled={!picked} title="Copy the selected clip (Ctrl+D)">
          Duplicate
        </button>
        <button className="small" onClick={actions.remove} disabled={!picked} title="Remove the selected clip (Delete)">
          Delete
        </button>
        <button className="small" onClick={actions.closeGaps} disabled={!tl.clips.length} title={picked ? "Move this track's clips up to meet" : "Move every track's clips up to meet"}>
          Close gaps
        </button>
        <span className="studio-gap" />
        <div className="studio-zoom" role="group" aria-label="Zoom">
          <button className="small" onClick={() => zoomBy(-1)} title="Show more time" aria-label="Zoom out">
            −
          </button>
          <button className={`small ${zoom ? "" : "on"}`} onClick={() => setZoom(0)} title="Fit the whole timeline">
            Fit
          </button>
          <button className="small" onClick={() => zoomBy(1)} title="Show less time, larger" aria-label="Zoom in">
            +
          </button>
        </div>
      </div>
      <div className="studio-body">
        <div className="studio-heads">
          <div className="studio-ruler-pad" />
          {Array.from({ length: TRACKS }, (_, i) => TRACKS - 1 - i).map((track) => {
            const off = tl.off.includes(track);
            return (
              <div key={track} className={`studio-head ${off ? "off" : ""}`}>
                <span>{track + 1}</span>
                <button
                  className="track-eye"
                  onClick={() => setTimeline(toggleTrack(timeline, track))}
                  aria-pressed={!off}
                  aria-label={`Track ${track + 1} shown`}
                  title={off ? "Show this track" : "Hide this track"}
                >
                  {off ? "○" : "●"}
                </button>
              </div>
            );
          })}
        </div>
        <div className="studio-scroll" ref={scroller}>
          <div className="studio-content" style={{ width: contentW }}>
            <div className="studio-ruler" onPointerDown={(e) => seekDown(e, false)} onPointerMove={seekMove} onPointerUp={seekUp} onPointerCancel={seekUp}>
              {marks.map((t) => (
                <span key={t} className="studio-mark" style={{ left: t * scale }}>
                  {clockText(t).replace(/\.0$/, "")}
                </span>
              ))}
            </div>
            <div className="studio-lanes" ref={lanes} onPointerDown={(e) => seekDown(e, true)} onPointerMove={seekMove} onPointerUp={seekUp} onPointerCancel={seekUp}>
              {Array.from({ length: TRACKS }, (_, row) => (
                <div key={row} className={`studio-lane ${tl.off.includes(TRACKS - 1 - row) ? "off" : ""}`} style={{ top: row * ROW }} />
              ))}
              {total > 0 && <div className="studio-end" style={{ left: total * scale }} title="The video ends here" />}
              {tl.clips.map((c) => {
                const w = Math.max(6, c.dur * scale);
                const tin = c.tin.kind !== CUT ? Math.min(w, c.tin.dur * scale) : 0;
                const tout = outPlays(tl, c) ? Math.min(w, c.tout.dur * scale) : 0;
                return (
                  <div
                    key={c.id}
                    className={`clip ${c.id === selectedClip ? "on" : ""} ${tl.off.includes(c.track) ? "off" : ""}`}
                    style={{ left: c.start * scale, width: w, top: (TRACKS - 1 - c.track) * ROW + 3 }}
                    data-clip={c.id}
                    role="button"
                    aria-label={`Clip ${c.name || c.id}`}
                    aria-pressed={c.id === selectedClip}
                    title={`${c.name} · ${c.dur.toFixed(1)} s`}
                    onPointerDown={(e) => clipDown(e, c, "move")}
                    onPointerMove={clipMove}
                    onPointerUp={clipUp}
                    onPointerCancel={clipUp}
                  >
                    {w > 70 && <ClipThumb clip={c} />}
                    <span className="clip-name">{c.name || "Clip"}</span>
                    {w > 120 && <span className="clip-len">{c.dur.toFixed(1)} s</span>}
                    {tin > 0 && <span className="clip-tin" style={{ width: tin }} title={`${TRANSITIONS[c.tin.kind]} · ${c.tin.dur.toFixed(1)} s`} />}
                    {tout > 0 && <span className="clip-tout" style={{ width: tout }} title={`${TRANSITIONS[c.tout.kind]} · ${c.tout.dur.toFixed(1)} s`} />}
                    <span className="clip-edge start" onPointerDown={(e) => clipDown(e, c, "start")} />
                    <span className="clip-edge end" onPointerDown={(e) => clipDown(e, c, "end")} />
                  </div>
                );
              })}
            </div>
            <Playhead scale={scale} tl={tl} />
          </div>
        </div>
      </div>
      {!tl.clips.length && <p className="hint studio-empty">The timeline is empty. Press + Add clip to put a look on it.</p>}
    </section>
  );
}
