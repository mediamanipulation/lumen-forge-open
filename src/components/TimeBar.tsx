import { useEffect, useRef, useState } from "react";
import { clockFor } from "../engine/motion";
import { playback } from "../engine/playback";
import type { Genome } from "../engine/types";
import "./motion.css";

/** Where the clock is in the main look's loop (docs/animation.md); dragging it pauses and picks a
 *  frame. Shown only for a look that moves. */
export function TimeBar({ genome }: { genome: Genome }) {
  const { loop, mode } = clockFor(genome, 0);
  const [t, setT] = useState(playback.time());
  useEffect(() => playback.subscribe(setT), []);
  const bar = useRef<HTMLDivElement>(null);
  const within = t % loop;

  const seekAt = (clientX: number) => {
    const r = bar.current!.getBoundingClientRect();
    playback.seek(Math.min(1, Math.max(0, (clientX - r.left) / r.width)) * loop);
  };
  const down = (e: React.PointerEvent) => {
    bar.current!.setPointerCapture(e.pointerId);
    seekAt(e.clientX);
  };
  const move = (e: React.PointerEvent) => {
    if (bar.current!.hasPointerCapture(e.pointerId)) seekAt(e.clientX);
  };

  return (
    <div className="timebar no-nav" ref={bar} onPointerDown={down} onPointerMove={move} role="slider" aria-label="Time" aria-valuemin={0} aria-valuemax={loop} aria-valuenow={+within.toFixed(1)}>
      <div className="timebar-fill" style={{ width: `${(within / loop) * 100}%` }} />
      <span className="timebar-label">{mode === 1 ? `${t.toFixed(1)} s` : `${within.toFixed(1)} / ${loop} s`}</span>
    </div>
  );
}
