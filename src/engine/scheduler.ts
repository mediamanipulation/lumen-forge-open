import { EFFECTS } from "../effects";
import { playback } from "./playback";
import { Renderer } from "./renderer";

let renderer: Renderer | null = null;
let failure: string | null = null;

export function getRenderer(): Renderer | null {
  if (!renderer && !failure) {
    try {
      renderer = new Renderer(EFFECTS);
    } catch (e) {
      failure = e instanceof Error ? e.message : String(e);
    }
  }
  return renderer;
}
export const rendererError = () => failure;

interface Job {
  priority: number; // lower runs first; 0 = the main view
  run: () => void;
}

const jobs = new Map<object, Job>();
let raf = 0;

/** Coalesce renders per owner and spend at most ~20ms per frame on the surround,
 *  so dragging the main view stays smooth while the ring fills in. */
export function schedule(owner: object, priority: number, run: () => void) {
  jobs.set(owner, { priority, run });
  if (!raf) raf = requestAnimationFrame(flush);
}
export function cancel(owner: object) {
  jobs.delete(owner);
}

function flush() {
  raf = 0;
  const list = [...jobs.entries()].sort((a, b) => a[1].priority - b[1].priority);
  jobs.clear();
  const t0 = performance.now();
  let work = 0;
  for (const [owner, job] of list) {
    if (job.priority > 0 && performance.now() - t0 > 20) {
      if (!jobs.has(owner)) jobs.set(owner, job);
      continue;
    }
    const t = performance.now();
    job.run();
    const ms = performance.now() - t;
    work += ms;
    if (job.priority === 0 && playback.playing) playback.report("main", ms);
  }
  // The frame's drawing, for shedding the tiles' frames under load (docs/animation.md).
  if (playback.playing && work > 0) playback.report("frame", work);
  if (jobs.size) raf = requestAnimationFrame(flush);
}
