import { playback } from "../../engine/playback";
import { clipOf, closeGaps, duplicateClip, duration, loopFor, removeClip, splitClip, type Timeline } from "../../engine/studio";
import type { Lumen } from "../../useLumen";

/** Where the playhead is on the timeline, seconds. */
export const playhead = (tl: Timeline) => {
  const loop = loopFor(tl);
  return Math.min(playback.time() % loop, Math.max(duration(tl), 0));
};

/** "1:07.5" */
export function clockText(t: number): string {
  const m = Math.floor(t / 60);
  const s = t - m * 60;
  return `${m}:${s < 10 ? "0" : ""}${s.toFixed(1)}`;
}

/** What the toolbar's buttons and the keys do to the timeline (docs/studio.md). Each is one undo step. */
export function studioActions(lumen: Lumen) {
  const { timeline, selectedClip, setSelectedClip, setTimeline, setNote } = lumen;
  const clip = clipOf(timeline, selectedClip);
  return {
    /** Cuts the selected clip in two at the playhead; else the clip under the playhead on the top track that has one. */
    split() {
      const t = playhead(timeline);
      const under = [...timeline.clips].sort((a, b) => b.track - a.track).find((c) => c.start < t && t < c.start + c.dur);
      const target = clip && clip.start < t && t < clip.start + clip.dur ? clip : under;
      if (!target) return setNote("Move the playhead over a clip to split it");
      const r = splitClip(timeline, target.id, t);
      if (!r.id) return setNote("Too near the clip's end to split");
      setTimeline(r.tl);
      setSelectedClip(r.id);
    },
    duplicate() {
      if (!clip) return;
      const r = duplicateClip(timeline, clip.id);
      if (!r.id) return setNote("There's no room for a copy");
      setTimeline(r.tl);
      setSelectedClip(r.id);
    },
    remove() {
      if (!clip) return;
      setTimeline(removeClip(timeline, clip.id));
      setSelectedClip(null);
    },
    /** The selected clip's track, or every track when none is selected. */
    closeGaps() {
      const next = closeGaps(timeline, clip?.track);
      if (JSON.stringify(next) !== JSON.stringify(timeline)) setTimeline(next);
    },
    /** Moves the playhead by seconds, pausing. */
    step(seconds: number) {
      playback.seek(Math.min(Math.max(0, playhead(timeline) + seconds), duration(timeline)));
    },
  };
}

/** Studio Forge's keys (docs/studio.md); true when the key was one of them. Space is Play there. */
export function studioKey(lumen: Lumen, e: KeyboardEvent, togglePlay: () => void): boolean {
  const mod = e.ctrlKey || e.metaKey;
  const a = studioActions(lumen);
  const k = e.key.toLowerCase();
  // A focused button takes Space itself, and a focused slider the arrows, Home and End.
  const tag = (e.target as HTMLElement | null)?.tagName;
  if (!mod && e.key === " " && tag === "BUTTON") return true;
  if (!mod && tag === "INPUT" && ["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return true;
  if (!mod && e.key === " ") togglePlay();
  else if (!mod && (e.key === "Delete" || e.key === "Backspace")) a.remove();
  else if (!mod && k === "b") a.split();
  else if (mod && k === "d") a.duplicate();
  else if (!mod && e.key === "ArrowLeft") a.step(e.shiftKey ? -0.1 : -1);
  else if (!mod && e.key === "ArrowRight") a.step(e.shiftKey ? 0.1 : 1);
  else if (!mod && e.key === "Home") playback.seek(0);
  else if (!mod && e.key === "End") playback.seek(Math.max(0, duration(lumen.timeline) - 0.01));
  else if (!mod && e.key === "Escape" && lumen.selectedClip) lumen.setSelectedClip(null);
  // The ring's keys do nothing here: there's no ring.
  else if (!mod && k === "r") return true;
  else return false;
  e.preventDefault();
  return true;
}
