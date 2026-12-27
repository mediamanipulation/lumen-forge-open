import { describe, expect, it } from "vitest";
import { defaultGenome, EFFECTS } from "../effects";
import { buildFragment } from "./glsl";
import { withPicture } from "./picture";
import { layers, sourcesOf, stirSource } from "./picture";
import { clockFor, moves } from "./motion";
import {
  addClip,
  after,
  before,
  clipRefusal,
  closeGaps,
  CROSSFADE,
  CUT,
  defaultLength,
  DIP_BLACK,
  duplicateClip,
  duration,
  EMPTY,
  fitStart,
  FRAME_ID,
  frameAt,
  frameParams,
  loopFor,
  MAX_CLIPS,
  MAX_SECONDS,
  MAX_SLOTS,
  MIN_CLIP,
  moveClip,
  outPlays,
  PUSH,
  readTimeline,
  REFUSALS,
  removeClip,
  setClip,
  slotCount,
  slotKey,
  snap,
  splitClip,
  STUDIO_ID,
  timeAt,
  timelineOf,
  toggleTrack,
  TRACKS,
  trimClip,
  WIPE,
  withTimeline,
  writeTimeline,
  ZOOM,
  type Timeline,
} from "./studio";
import type { Genome } from "./types";

const look = (id = "gradient", patch: Genome["params"] = {}): Genome => {
  const g = defaultGenome(id);
  return { ...g, params: { ...g.params, ...patch } };
};
/** A timeline of clips [track, start, dur], each a still Gradient Lab look, with no transitions. */
function build(...clips: [number, number, number][]): Timeline {
  let tl = EMPTY;
  for (const [track, at, dur] of clips) {
    const r = addClip(tl, look(), `clip ${tl.clips.length + 1}`, dur, { track, at, tin: { kind: CUT, dur: 1, dir: 0 } });
    if (!("tl" in r)) throw new Error(r.refusal);
    tl = r.tl;
  }
  return tl;
}
const spans = (tl: Timeline, track = 0) =>
  tl.clips
    .filter((c) => c.track === track)
    .sort((a, b) => a.start - b.start)
    .map((c) => [c.start, c.dur]);

describe("the timeline's JSON", () => {
  it("round-trips, and corrupt JSON reads as empty", () => {
    const tl = build([0, 0, 4], [1, 2, 3]);
    expect(readTimeline(writeTimeline(tl))).toEqual(tl);
    expect(readTimeline("{nope")).toEqual(EMPTY);
    expect(readTimeline(42)).toEqual(EMPTY);
    expect(readTimeline('{"clips":"x"}')).toEqual(EMPTY);
  });

  it("drops a clip it can't read, a repeated id and one that overlaps an earlier clip on its track", () => {
    const tl = build([0, 0, 4]);
    const c = tl.clips[0];
    const json = JSON.stringify({ clips: [c, { ...c, id: "x", start: 2 }, { ...c, id: c.id, start: 10 }, { id: "y" }, { ...c, id: "z", start: 4 }], off: [1, 1, 9, "a"] });
    const back = readTimeline(json);
    expect(back.clips.map((d) => d.id)).toEqual([c.id, "z"]);
    expect(back.off).toEqual([1]);
  });

  it("holds every number within its limits", () => {
    const c = build([0, 0, 4]).clips[0];
    const back = readTimeline(JSON.stringify({ clips: [{ ...c, start: -5, dur: 9999, speed: 99, opacity: 7, mode: 99, track: 9, tin: { kind: 99, dur: 99, dir: 9 } }] })).clips[0];
    expect([back.start, back.dur, back.speed, back.opacity, back.mode, back.track]).toEqual([0, MAX_SECONDS, 4, 1, 7, TRACKS - 1]);
    expect(back.tin).toEqual({ kind: 8, dur: 5, dir: 3 });
  });

  it("keeps a clip's two transitions within its length", () => {
    const c = build([0, 0, 2]).clips[0];
    const back = readTimeline(JSON.stringify({ clips: [{ ...c, tin: { kind: CROSSFADE, dur: 3, dir: 0 }, tout: { kind: CROSSFADE, dur: 3, dir: 0 } }] })).clips[0];
    expect(back.tin.dur + back.tout.dur).toBeCloseTo(2);
  });
});

describe("a Studio Forge look", () => {
  it("takes its Loop length from the timeline, and always loops", () => {
    const g = withTimeline(defaultGenome(STUDIO_ID), build([0, 0, 4], [0, 4, 7.5]));
    expect(g.params.loop).toBe(11.5);
    expect(g.params.loopMode).toBe(0);
    expect(clockFor(g, 0).loop).toBe(11.5);
    expect(loopFor(EMPTY)).toBe(2);
    expect(withTimeline(g, EMPTY).params.loop).toBe(2);
  });

  it("opens on an example that plays: three clips, 18 s", () => {
    const g = defaultGenome(STUDIO_ID);
    const tl = timelineOf(g);
    expect(tl.clips.map((c) => [c.start, c.dur, c.tin.kind])).toEqual([[0, 6, CUT], [6, 6, CROSSFADE], [12, 6, WIPE]]);
    expect(g.params.loop).toBe(18);
    expect(moves(g, EFFECTS)).toBe(true);
    expect(moves(withTimeline(g, EMPTY), EFFECTS)).toBe(false);
  });

  it("has its clips as sources: one level of pictures each, and the stir of one that stirs", () => {
    const g = defaultGenome(STUDIO_ID);
    expect(sourcesOf(g, EFFECTS).map((s) => s.genome.effect)).toEqual(["gradient", "textures", "spheroids"]);
    expect(layers(g, EFFECTS)).toBe(1);
    expect(stirSource(g, EFFECTS)).toBeNull();
    const r = addClip(timelineOf(g), look("fluid", { stir: "abc" }), "Fluid", 5);
    if (!("tl" in r)) throw new Error("refused");
    expect(stirSource(withTimeline(g, r.tl), EFFECTS)?.params.stir).toBe("abc");
  });

  it("resolves to a frame of the clips on screen, null with none", () => {
    const studio = EFFECTS[STUDIO_ID];
    const g = defaultGenome(STUDIO_ID);
    const at = (t: number) => studio.resolve!(g, clockFor(g, t), EFFECTS)!;
    expect(at(1).effect).toBe(FRAME_ID);
    expect(slotCount(at(1))).toBe(1);
    // The second clip arrives over the first.
    expect(slotCount(at(6.5))).toBe(2);
    expect(at(6.5).params[slotKey(2, "A")]).toBeCloseTo(0.5);
    // The clock loops: 19 s is 1 s.
    expect(at(19).params).toEqual(at(1).params);
    expect(studio.resolve!(withTimeline(g, EMPTY), clockFor(g, 0), EFFECTS)).toBeNull();
  });

  it("gives each clip its own clock: its own time, Loop length and Mode", () => {
    const frame = EFFECTS[FRAME_ID];
    const tl = build([0, 0, 4]);
    const free = look("textures", { mDive: 1, loop: 12, loopMode: 1 });
    const r = addClip(tl, free, "dive", 6, { at: 4, tin: { kind: CUT, dur: 1, dir: 0 } });
    if (!("tl" in r)) throw new Error("refused");
    const g = withTimeline(defaultGenome(STUDIO_ID), setClip(r.tl, r.clip.id, { offset: 3, speed: 2 }));
    const f = EFFECTS[STUDIO_ID].resolve!(g, clockFor(g, 5), EFFECTS)!;
    // One second into the clip, at double speed, from 3 s.
    expect(frame.sourceClock!(f, slotKey(1), EFFECTS)).toEqual({ t: 5, loop: 12, mode: 1 });
    expect(frame.sourceClock!(f, slotKey(2), EFFECTS)).toBeNull();
  });

  it("the frame's shader builds for every count of clips, and declares a sampler for each", () => {
    const frame = EFFECTS[FRAME_ID];
    for (let n = 0; n <= MAX_SLOTS; n++) {
      const src = buildFragment(frame, `CLIPS ${n}`);
      expect(src).toContain(`#define CLIPS ${n}`);
      expect(src).toContain(`uniform float u_${slotKey(MAX_SLOTS, "A")};`);
      // A clip's time is the CPU's alone.
      expect(src).not.toContain(`u_${slotKey(1, "T")}`);
    }
    expect(frame.variant!({ effect: FRAME_ID, params: frameParams(frameAt(build([0, 0, 4], [1, 0, 4]), 1)), gradient: look().gradient, seed: 0 }, {})).toBe("CLIPS 2");
  });
});

describe("adding clips", () => {
  it("puts a clip where its track's last one ends, arriving by a 1 s Crossfade", () => {
    let tl = EMPTY;
    for (const dur of [5, 5]) {
      const r = addClip(tl, look(), "a", dur);
      if ("tl" in r) tl = r.tl;
    }
    expect(spans(tl)).toEqual([[0, 5], [5, 5]]);
    expect(tl.clips[0].tin.kind).toBe(CUT);
    expect(tl.clips[1].tin).toEqual({ kind: CROSSFADE, dur: 1, dir: 0 });
    expect(before(tl, tl.clips[1])).toBe(tl.clips[0]);
    expect(after(tl, tl.clips[0])).toBe(tl.clips[1]);
  });

  it("cuts the last clip short at 5 minutes, and refuses one after that", () => {
    const tl = build([0, 0, 298]);
    const r = addClip(tl, look(), "b", 5);
    if (!("tl" in r)) throw new Error("refused");
    expect(r.clip.dur).toBe(2);
    expect(duration(r.tl)).toBe(MAX_SECONDS);
    expect(addClip(r.tl, look(), "c", 5)).toEqual({ refusal: REFUSALS.full });
  });

  it("refuses past the most clips", () => {
    let tl = EMPTY;
    for (let i = 0; i < MAX_CLIPS; i++) {
      const r = addClip(tl, look(), "a", 1);
      if ("tl" in r) tl = r.tl;
    }
    expect(tl.clips).toHaveLength(MAX_CLIPS);
    expect(addClip(tl, look(), "a", 1, { track: 1 })).toEqual({ refusal: REFUSALS.many });
  });

  it("a new clip lasts one loop of a look that loops (2 to 20 s), 8 s running free, else 5 s", () => {
    expect(defaultLength(look(), EFFECTS)).toBe(5);
    expect(defaultLength(look("gradient", { mEvolve: 1, loop: 12 }), EFFECTS)).toBe(12);
    expect(defaultLength(look("gradient", { mEvolve: 1, loop: 120 }), EFFECTS)).toBe(20);
    expect(defaultLength(look("gradient", { mEvolve: 1, loopMode: 1 }), EFFECTS)).toBe(8);
  });

  it("refuses a Studio Forge look, one three pictures deep, and a second stir", () => {
    expect(clipRefusal(EMPTY, defaultGenome(STUDIO_ID), EFFECTS)).toBe(REFUSALS.studio);
    const two = withPicture(look("textures"), withPicture(look("textures"), look(), 0), 0);
    expect(clipRefusal(EMPTY, two, EFFECTS)).toBeNull();
    expect(clipRefusal(EMPTY, withPicture(look("textures"), two, 0), EFFECTS)).toBe(REFUSALS.deep);
    const r = addClip(EMPTY, look("fluid", { stir: "one" }), "f", 5);
    if (!("tl" in r)) throw new Error("refused");
    expect(clipRefusal(r.tl, look("fluid", { stir: "one" }), EFFECTS)).toBeNull();
    expect(clipRefusal(r.tl, look("fluid", { stir: "two" }), EFFECTS)).toBe(REFUSALS.stir);
    expect(clipRefusal(r.tl, look("fluid", { stir: "one", thickness: 0.9 }), EFFECTS)).toBe(REFUSALS.stir);
    // Replacing the stirred clip itself is fine.
    expect(clipRefusal(r.tl, look("fluid", { stir: "two" }), EFFECTS, r.clip.id)).toBeNull();
  });
});

describe("moving and trimming", () => {
  it("fitStart finds the nearest place a clip fits", () => {
    const tl = build([0, 0, 4], [0, 6, 4]);
    expect(fitStart(tl, 0, 4.5, 2)).toBe(4);
    expect(fitStart(tl, 0, 3, 2)).toBe(4);
    expect(fitStart(tl, 0, 3, 3)).toBe(10);
    expect(fitStart(tl, 0, 20, 3)).toBe(20);
    expect(fitStart(tl, 1, 3, 3)).toBe(3);
    expect(fitStart(build([0, 0, MAX_SECONDS]), 0, 5, 1)).toBeNull();
  });

  it("moves a clip, to another track too, and never onto another clip", () => {
    const tl = build([0, 0, 4], [0, 6, 4]);
    const [a, b] = tl.clips;
    expect(spans(moveClip(tl, b.id, 20, 0))).toEqual([[0, 4], [20, 4]]);
    // Dropped half over the first: it goes straight after it.
    expect(spans(moveClip(tl, b.id, 2.5, 0))).toEqual([[0, 4], [4, 4]]);
    expect(spans(moveClip(tl, b.id, 2.5, 3), 3)).toEqual([[2.5, 4]]);
    expect(moveClip(tl, a.id, -9, 0)).toBe(tl);
    expect(spans(moveClip(tl, b.id, 9999, 0))).toEqual([[0, 4], [MAX_SECONDS - 4, 4]]);
    expect(moveClip(tl, "nope", 1, 1)).toBe(tl);
  });

  it("drags an end to make a clip longer or shorter, stopping at its neighbor and at the shortest", () => {
    const tl = build([0, 0, 4], [0, 6, 4]);
    const [a, b] = tl.clips;
    expect(spans(trimClip(tl, a.id, "end", 5))).toEqual([[0, 5], [6, 4]]);
    expect(spans(trimClip(tl, a.id, "end", 9))).toEqual([[0, 6], [6, 4]]);
    expect(spans(trimClip(tl, a.id, "end", 0))).toEqual([[0, MIN_CLIP], [6, 4]]);
    expect(spans(trimClip(tl, b.id, "end", 999))).toEqual([[0, 4], [6, MAX_SECONDS - 6]]);
  });

  it("dragging the start keeps what the clip shows at each moment", () => {
    const tl = setClip(build([0, 0, 4], [0, 6, 4]), "c2", { speed: 2, offset: 1 });
    const b = tl.clips[1];
    const later = trimClip(tl, b.id, "start", 7).clips[1];
    expect([later.start, later.dur, later.offset]).toEqual([7, 3, 3]);
    const earlier = trimClip(tl, b.id, "start", 1).clips[1];
    // Stops where the first clip ends.
    expect([earlier.start, earlier.dur, earlier.offset]).toEqual([4, 6, -3]);
    expect(trimClip(tl, b.id, "start", 99).clips[1].dur).toBe(MIN_CLIP);
  });

  it("a shorter clip keeps its transitions within it", () => {
    const tl = setClip(build([0, 0, 6]), "c1", { tin: { kind: CROSSFADE, dur: 3, dir: 0 }, tout: { kind: WIPE, dur: 3, dir: 1 } });
    const c = trimClip(tl, "c1", "end", 2).clips[0];
    expect(c.tin.dur + c.tout.dur).toBeCloseTo(2);
  });

  it("setClip changes a clip's settings; a new length stops at the next clip", () => {
    const tl = build([0, 0, 4], [0, 6, 4]);
    expect(setClip(tl, "c1", { dur: 20 }).clips[0].dur).toBe(6);
    expect(setClip(tl, "c1", { opacity: 0.25, mode: 2, name: "x" }).clips[0]).toMatchObject({ opacity: 0.25, mode: 2, name: "x" });
    expect(setClip(tl, "nope", { dur: 1 })).toBe(tl);
  });

  it("splits a clip in two that play as one", () => {
    const tl = setClip(build([0, 2, 6]), "c1", { speed: 2, offset: 1, tin: { kind: CROSSFADE, dur: 1, dir: 0 }, tout: { kind: WIPE, dur: 1, dir: 0 } });
    const r = splitClip(tl, "c1", 5);
    const [a, b] = r.tl.clips;
    expect([a.start, a.dur, b.start, b.dur]).toEqual([2, 3, 5, 3]);
    expect(b.offset).toBe(7);
    expect([a.tin.kind, a.tout.kind, b.tin.kind, b.tout.kind]).toEqual([CROSSFADE, CUT, CUT, WIPE]);
    expect(r.id).toBe(b.id);
    // Each moment shows what it did before.
    expect(frameAt(r.tl, 6)[0].t).toBe(frameAt(tl, 6)[0].t);
    expect(splitClip(tl, "c1", 2.2)).toEqual({ tl, id: null });
    expect(splitClip(tl, "c1", 9)).toEqual({ tl, id: null });
  });

  it("duplicates a clip after itself, or where there's room", () => {
    const tl = build([0, 0, 4], [0, 6, 4]);
    expect(spans(duplicateClip(tl, "c1").tl)).toEqual([[0, 4], [6, 4], [10, 4]]);
    const full = build([0, 0, MAX_SECONDS]);
    const r = duplicateClip(full, "c1");
    expect(r.tl.clips[1].track).toBe(1);
    expect(r.id).toBe(r.tl.clips[1].id);
  });

  it("removes a clip, closes gaps and switches tracks off", () => {
    const tl = build([0, 1, 4], [0, 6, 4], [2, 3, 2]);
    expect(removeClip(tl, "c1").clips.map((c) => c.id)).toEqual(["c2", "c3"]);
    expect(spans(closeGaps(tl))).toEqual([[0, 4], [4, 4]]);
    expect(spans(closeGaps(tl), 2)).toEqual([[0, 2]]);
    expect(spans(closeGaps(tl, 0), 2)).toEqual([[3, 2]]);
    expect(toggleTrack(tl, 2).off).toEqual([2]);
    expect(toggleTrack(toggleTrack(tl, 2), 2).off).toEqual([]);
  });

  it("snaps to clip ends, 0 and extra times within the tolerance", () => {
    const tl = build([0, 2, 4]);
    expect(snap(tl, 5.9, 0.2)).toBe(6);
    expect(snap(tl, 5.7, 0.2)).toBe(5.7);
    expect(snap(tl, 0.1, 0.2)).toBe(0);
    expect(snap(tl, 5.9, 0.2, "c1")).toBe(5.9);
    expect(snap(tl, 9.1, 0.2, undefined, [9])).toBe(9);
  });
});

describe("what's on screen at a moment", () => {
  it("draws the tracks bottom first, and skips a track that's off", () => {
    const tl = build([2, 0, 4], [0, 0, 4], [1, 1, 2]);
    expect(frameAt(tl, 1.5).map((s) => s.clip.track)).toEqual([0, 1, 2]);
    expect(frameAt(tl, 3.5).map((s) => s.clip.track)).toEqual([0, 2]);
    expect(frameAt(toggleTrack(tl, 0), 1.5).map((s) => s.clip.track)).toEqual([1, 2]);
    expect(frameAt(tl, 4)).toEqual([]);
  });

  it("plays each clip from its own start, at its speed", () => {
    const tl = setClip(build([0, 0, 4], [0, 4, 4]), "c2", { speed: 0.5, offset: 10 });
    expect(frameAt(tl, 3)[0].t).toBe(3);
    expect(frameAt(tl, 6)[0].t).toBe(11);
  });

  it("holds the clip before under one that arrives, and lets it go when it has", () => {
    const tl = setClip(build([0, 0, 4], [0, 4, 4]), "c2", { tin: { kind: CROSSFADE, dur: 2, dir: 0 } });
    const mid = frameAt(tl, 4.5);
    expect(mid.map((s) => s.clip.id)).toEqual(["c1", "c2"]);
    // The first plays on past its end.
    expect(mid[0].t).toBe(4.5);
    expect(mid[0].alpha).toBe(1);
    expect(mid[1].alpha).toBeCloseTo(0.25);
    expect(frameAt(tl, 6).map((s) => s.clip.id)).toEqual(["c2"]);
    expect(frameAt(tl, 6)[0].alpha).toBe(1);
  });

  it("a clip with nothing before it arrives over the tracks below", () => {
    const tl = setClip(build([0, 0, 8], [1, 2, 4]), "c2", { tin: { kind: CROSSFADE, dur: 1, dir: 0 }, opacity: 0.8 });
    const f = frameAt(tl, 2.5);
    expect(f.map((s) => s.clip.id)).toEqual(["c1", "c2"]);
    expect(f[1].alpha).toBeCloseTo(0.4);
  });

  it("a clip leaves by its Out transition, unless the next clip's arrival takes over", () => {
    const out = { kind: CROSSFADE, dur: 2, dir: 0 };
    const alone = setClip(build([0, 0, 4]), "c1", { tout: out });
    expect(outPlays(alone, alone.clips[0])).toBe(true);
    expect(frameAt(alone, 3.5)[0].alpha).toBeCloseTo(0.25);
    const cut = setClip(build([0, 0, 4], [0, 4, 4]), "c1", { tout: out });
    expect(outPlays(cut, cut.clips[0])).toBe(true);
    const covered = setClip(cut, "c2", { tin: { kind: WIPE, dur: 1, dir: 0 } });
    expect(outPlays(covered, covered.clips[0])).toBe(false);
    expect(frameAt(covered, 3.5)[0].alpha).toBe(1);
  });

  it("Dip covers everything half way, then shows the new clip", () => {
    const tl = setClip(build([0, 0, 4], [0, 4, 4]), "c2", { tin: { kind: DIP_BLACK, dur: 2, dir: 0 } });
    const quarter = frameAt(tl, 4.5), half = frameAt(tl, 5), late = frameAt(tl, 5.5);
    expect([quarter[0].alpha, quarter[1].alpha, quarter[1].veil]).toEqual([1, 0, 0.5]);
    expect([half[0].alpha, half[1].alpha, half[1].veil]).toEqual([0, 1, 1]);
    expect([late[0].alpha, late[1].alpha, late[1].veil]).toEqual([0, 1, 0.5]);
  });

  it("Push moves both clips a frame; Wipe and Zoom set theirs", () => {
    const push = setClip(build([0, 0, 4], [0, 4, 4]), "c2", { tin: { kind: PUSH, dur: 2, dir: 0 } });
    const [a, b] = frameAt(push, 5);
    expect([a.x, b.x]).toEqual([0.5, -0.5]);
    const up = frameAt(setClip(push, "c2", { tin: { kind: PUSH, dur: 2, dir: 2 } }), 5);
    expect([up[0].y, up[1].y]).toEqual([0.5, -0.5]);
    const wipe = frameAt(setClip(push, "c2", { tin: { kind: WIPE, dur: 2, dir: 3 } }), 4.5)[1];
    expect([wipe.wipe, wipe.prog, wipe.dir]).toEqual([1, 0.25, 3]);
    const zoom = frameAt(setClip(push, "c2", { tin: { kind: ZOOM, dur: 2, dir: 0 } }), 5);
    expect(zoom[0].scale).toBeCloseTo(1.3);
    expect(zoom[1].scale).toBeCloseTo(1.3);
    expect(zoom[1].alpha).toBeCloseTo(0.5);
  });

  it("the frame's params hold each slot, and two clips of one look are two pictures", () => {
    const tl = build([0, 0, 4], [1, 0, 4]);
    const p = frameParams(frameAt(tl, 1));
    expect(p[slotKey(1)]).not.toBe(p[slotKey(2)]);
    expect(JSON.parse(p[slotKey(1)] as string)).toMatchObject({ clip: "c1", effect: "gradient" });
    expect([p[slotKey(1, "A")], p[slotKey(1, "S")], p[slotKey(2, "T")]]).toEqual([1, 1, 1]);
    expect(slotCount({ effect: FRAME_ID, params: p, gradient: look().gradient, seed: 0 })).toBe(2);
  });

  it("the clock loops over the timeline", () => {
    const tl = build([0, 0, 10]);
    expect(timeAt(tl, { t: 23, loop: 10, mode: 0 })).toBe(3);
    expect(timeAt(tl, { t: 0, loop: 10, mode: 0 })).toBe(0);
  });
});
