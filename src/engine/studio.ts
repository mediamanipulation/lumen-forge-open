import { clockFor, moves, type Clock } from "./motion";
import { MAX_LAYERS, layers as levelsOf, parseSource, stirSource } from "./picture";
import type { EffectDef, Genome, ParamValues } from "./types";

/** Studio Forge's timeline (docs/studio.md): clips of looks on five tracks, with transitions.
 *  Pure, so Vitest covers it: the edits, and what's on screen at a moment (frameAt). */

export const STUDIO_ID = "studio";
/** The hidden effect that draws one moment of a timeline (src/effects/studio.ts). */
export const FRAME_ID = "studioFrame";
export const TRACKS = 5;
/** The longest timeline, seconds: a look's longest Loop length. */
export const MAX_SECONDS = 300;
/** The shortest timeline's Loop length (a look's shortest). */
const MIN_LOOP = 2;
export const MIN_CLIP = 0.5;
export const MAX_CLIPS = 200;
/** Two clips of a track during a transition, on every track. */
export const MAX_SLOTS = TRACKS * 2;
export const MAX_TRANSITION = 5;

export const TRANSITIONS = ["Cut", "Crossfade", "Dip to black", "Dip to white", "Wipe", "Push", "Zoom", "Iris", "Blur"];
export const CUT = 0,
  CROSSFADE = 1,
  DIP_BLACK = 2,
  DIP_WHITE = 3,
  WIPE = 4,
  PUSH = 5,
  ZOOM = 6,
  IRIS = 7,
  BLUR = 8;
export const DIRECTIONS = ["Right", "Left", "Up", "Down"];
/** A clip's blend over the tracks below, as Layer Forge's (the same order). */
export const BLENDS = ["Normal", "Multiply", "Screen", "Overlay", "Soft light", "Difference", "Add", "Color"];
export const SPEED_MIN = 0.25,
  SPEED_MAX = 4;

export const REFUSALS = {
  full: "The timeline holds 5 minutes at most",
  many: `The timeline holds ${MAX_CLIPS} clips at most`,
  studio: "A Studio Forge look can't be a clip",
  deep: "Three layers of pictures is the most",
  stir: "Only one stirred look fits on a timeline",
  room: "There's no room there",
};

export interface Transition {
  /** A TRANSITIONS index. */
  kind: number;
  /** Seconds. */
  dur: number;
  /** A DIRECTIONS index (Wipe, Push). */
  dir: number;
}

export interface Clip {
  id: string;
  /** 0 is the bottom track. */
  track: number;
  /** Seconds on the timeline. */
  start: number;
  dur: number;
  /** The clip's look, a genome as JSON. */
  look: string;
  name: string;
  /** The look's own time at the clip's start, seconds. */
  offset: number;
  speed: number;
  opacity: number;
  /** A BLENDS index. */
  mode: number;
  /** How it arrives and how it leaves. */
  tin: Transition;
  tout: Transition;
}

export interface Timeline {
  clips: Clip[];
  /** Tracks switched off (not drawn). */
  off: number[];
}

type Effects = Record<string, EffectDef>;

const EPS = 1e-4;
const finite = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
/** Times are kept to a thousandth of a second, so edits that should meet do. */
const ms = (v: number) => Math.round(v * 1000) / 1000;
const num = (v: unknown, d: number, a: number, b: number) => (finite(v) ? clamp(v, a, b) : d);
const whole = (v: unknown, d: number, a: number, b: number) => Math.round(num(v, d, a, b));
const endOf = (c: Clip) => ms(c.start + c.dur);

export const NO_TRANSITION: Transition = { kind: CUT, dur: 1, dir: 0 };
export const EMPTY: Timeline = { clips: [], off: [] };

function readTransition(v: unknown): Transition {
  const o = (v && typeof v === "object" ? v : {}) as Partial<Transition>;
  return { kind: whole(o.kind, CUT, 0, TRANSITIONS.length - 1), dur: num(o.dur, 1, 0.1, MAX_TRANSITION), dir: whole(o.dir, 0, 0, DIRECTIONS.length - 1) };
}

/** A clip's transitions held within its length: together they never last longer than it does. */
function fitTransitions(c: Clip): Clip {
  let a = Math.min(c.tin.dur, c.dur),
    b = Math.min(c.tout.dur, c.dur);
  const both = (c.tin.kind !== CUT ? a : 0) + (c.tout.kind !== CUT ? b : 0);
  if (both > c.dur) {
    a = (a * c.dur) / both;
    b = (b * c.dur) / both;
  }
  return a === c.tin.dur && b === c.tout.dur ? c : { ...c, tin: { ...c.tin, dur: a }, tout: { ...c.tout, dur: b } };
}

function readClip(v: unknown): Clip | null {
  const o = (v && typeof v === "object" ? v : {}) as Partial<Clip>;
  if (typeof o.id !== "string" || !o.id || typeof o.look !== "string" || !o.look || !finite(o.start) || !finite(o.dur)) return null;
  const start = ms(clamp(o.start, 0, MAX_SECONDS - MIN_CLIP));
  const dur = ms(clamp(o.dur, MIN_CLIP, MAX_SECONDS - start));
  return fitTransitions({
    id: o.id,
    track: whole(o.track, 0, 0, TRACKS - 1),
    start,
    dur,
    look: o.look,
    name: typeof o.name === "string" ? o.name.slice(0, 60) : "",
    offset: num(o.offset, 0, -1e6, 1e6),
    speed: num(o.speed, 1, SPEED_MIN, SPEED_MAX),
    opacity: num(o.opacity, 1, 0, 1),
    mode: whole(o.mode, 0, 0, BLENDS.length - 1),
    tin: readTransition(o.tin),
    tout: readTransition(o.tout),
  });
}

const parsed = new Map<string, Timeline>();

/** A timeline from its JSON. Corrupt JSON reads as empty; a clip that can't be read, or that
 *  overlaps an earlier one on its track, is left out. */
export function readTimeline(json: unknown): Timeline {
  if (typeof json !== "string" || !json) return EMPTY;
  const hit = parsed.get(json);
  if (hit) return hit;
  let out: Timeline = EMPTY;
  try {
    const o = JSON.parse(json);
    if (o && typeof o === "object" && Array.isArray(o.clips)) {
      const clips: Clip[] = [];
      const ids = new Set<string>();
      for (const raw of (o.clips as unknown[]).slice(0, MAX_CLIPS * 2)) {
        const c = readClip(raw);
        if (!c || ids.has(c.id) || clips.length >= MAX_CLIPS || clips.some((d) => d.track === c.track && overlaps(d, c.start, c.dur))) continue;
        ids.add(c.id);
        clips.push(c);
      }
      const off = Array.isArray(o.off) ? [...new Set((o.off as unknown[]).filter((t): t is number => Number.isInteger(t) && (t as number) >= 0 && (t as number) < TRACKS))] : [];
      out = { clips, off };
    }
  } catch {
    /* corrupt: empty */
  }
  if (parsed.size >= 64) parsed.delete(parsed.keys().next().value!);
  parsed.set(json, out);
  return out;
}

export const writeTimeline = (tl: Timeline) => JSON.stringify(tl);

/** A Studio Forge genome's timeline. */
export const timelineOf = (g: Genome) => readTimeline(g.params.timeline);

/** Where the last clip ends, seconds; 0 for an empty timeline. */
export function duration(tl: Timeline): number {
  return tl.clips.reduce((n, c) => Math.max(n, endOf(c)), 0);
}

/** The timeline's Loop length: its duration, within a look's range. */
export const loopFor = (tl: Timeline) => clamp(duration(tl), MIN_LOOP, MAX_SECONDS);

/** g holding tl: its Loop length follows the timeline, and it always loops. */
export function withTimeline(g: Genome, tl: Timeline): Genome {
  return { ...g, params: { ...g.params, timeline: writeTimeline(tl), loop: loopFor(tl), loopMode: 0 } };
}

/** Whether c covers any of [start, start + dur). */
function overlaps(c: Clip, start: number, dur: number): boolean {
  return c.start < start + dur - EPS && start < endOf(c) - EPS;
}

/** A track's clips, in order. */
export function trackClips(tl: Timeline, track: number, except?: string): Clip[] {
  return tl.clips.filter((c) => c.track === track && c.id !== except).sort((a, b) => a.start - b.start);
}

export const clipOf = (tl: Timeline, id: string | null) => (id ? (tl.clips.find((c) => c.id === id) ?? null) : null);

/** The clip that ends exactly where c starts, on its track. */
export function before(tl: Timeline, c: Clip): Clip | null {
  return tl.clips.find((d) => d.track === c.track && d.id !== c.id && Math.abs(endOf(d) - c.start) < 0.002) ?? null;
}

/** The clip that starts exactly where c ends, on its track. */
export function after(tl: Timeline, c: Clip): Clip | null {
  return tl.clips.find((d) => d.track === c.track && d.id !== c.id && Math.abs(d.start - endOf(c)) < 0.002) ?? null;
}

/** Whether c's Out transition plays: not when the next clip meets it with a transition of its own. */
export function outPlays(tl: Timeline, c: Clip): boolean {
  if (c.tout.kind === CUT) return false;
  const next = after(tl, c);
  return !next || next.tin.kind === CUT;
}

function nextId(tl: Timeline): string {
  let n = tl.clips.length + 1;
  const ids = new Set(tl.clips.map((c) => c.id));
  while (ids.has(`c${n}`)) n++;
  return `c${n}`;
}

/** The start nearest to want where a clip dur long fits on track among the others, or null when
 *  no gap is long enough. */
export function fitStart(tl: Timeline, track: number, want: number, dur: number, except?: string): number | null {
  const others = trackClips(tl, track, except);
  let best: number | null = null;
  let from = 0;
  const consider = (lo: number, hi: number) => {
    // A gap [lo, hi): the clip may start anywhere in [lo, hi - dur].
    if (hi - lo < dur - EPS) return;
    const s = ms(clamp(want, lo, Math.max(lo, hi - dur)));
    if (best === null || Math.abs(s - want) < Math.abs(best - want)) best = s;
  };
  for (const c of others) {
    consider(from, c.start);
    from = endOf(c);
  }
  consider(from, MAX_SECONDS);
  return best;
}

/** How long a new clip of look lasts: one loop of a look that loops (2 to 20 s), else 5 s. */
export function defaultLength(look: Genome, effects: Effects): number {
  if (!moves(look, effects)) return 5;
  const c = clockFor(look, 0);
  return c.mode === 1 ? 8 : clamp(c.loop, 2, 20);
}

/** The stirred look a genome draws through the live flow, as one string: two clips can share
 *  the simulation only when these match. */
function stirKey(look: Genome, effects: Effects): string | null {
  const s = stirSource(look, effects);
  if (!s) return null;
  const p = s.params;
  return JSON.stringify([p.stir ?? "", p.thickness, p.response, p.memory, p.yield, p.spring]);
}

/** Why look can't be a clip on tl, or null if it can (room on the timeline aside). */
export function clipRefusal(tl: Timeline, look: Genome, effects: Effects, except?: string): string | null {
  if (look.effect === STUDIO_ID || look.effect === FRAME_ID) return REFUSALS.studio;
  // A clip is one level of pictures itself.
  if (levelsOf(look, effects) >= MAX_LAYERS) return REFUSALS.deep;
  const key = stirKey(look, effects);
  if (key !== null) {
    for (const c of tl.clips) {
      if (c.id === except) continue;
      const other = parseSource(c.look, effects);
      const k = other && stirKey(other, effects);
      if (k !== null && k !== key) return REFUSALS.stir;
    }
  }
  return null;
}

export interface AddOptions {
  track?: number;
  /** Where it starts; by default, where the track's last clip ends. */
  at?: number;
  dur?: number;
  /** How it arrives when it meets the clip before it; by default a 1 s Crossfade. */
  tin?: Transition;
}

/** tl with a new clip of look, and the clip; or why it can't be added. */
export function addClip(tl: Timeline, look: Genome, name: string, dur: number, opts: AddOptions = {}): { tl: Timeline; clip: Clip } | { refusal: string } {
  if (tl.clips.length >= MAX_CLIPS) return { refusal: REFUSALS.many };
  const track = clamp(Math.round(opts.track ?? 0), 0, TRACKS - 1);
  const last = trackClips(tl, track).slice(-1)[0] as Clip | undefined;
  const want = opts.at ?? (last ? endOf(last) : 0);
  let length = ms(clamp(opts.dur ?? dur, MIN_CLIP, MAX_SECONDS));
  // At the end of the track, a clip that would pass the 5 minutes is cut short there.
  if (opts.at === undefined && want + length > MAX_SECONDS) length = ms(MAX_SECONDS - want);
  if (length < MIN_CLIP) return { refusal: REFUSALS.full };
  const start = opts.at === undefined ? want : fitStart(tl, track, want, length);
  if (start === null) return { refusal: REFUSALS.room };
  let clip: Clip = {
    id: nextId(tl),
    track,
    start,
    dur: length,
    look: JSON.stringify(look),
    name: name.slice(0, 60),
    offset: 0,
    speed: 1,
    opacity: 1,
    mode: 0,
    tin: NO_TRANSITION,
    tout: NO_TRANSITION,
  };
  const meets = before({ ...tl, clips: [...tl.clips, clip] }, clip);
  if (meets) clip = fitTransitions({ ...clip, tin: opts.tin ?? { kind: CROSSFADE, dur: Math.min(1, length / 2, meets.dur / 2), dir: 0 } });
  return { tl: { ...tl, clips: [...tl.clips, clip] }, clip };
}

const replace = (tl: Timeline, c: Clip): Timeline => ({ ...tl, clips: tl.clips.map((d) => (d.id === c.id ? c : d)) });

/** tl with clip id moved to start on track, or as near as it fits; unchanged when it fits nowhere
 *  on that track. */
export function moveClip(tl: Timeline, id: string, start: number, track: number): Timeline {
  const c = clipOf(tl, id);
  if (!c) return tl;
  const t = clamp(Math.round(track), 0, TRACKS - 1);
  const s = fitStart(tl, t, clamp(start, 0, MAX_SECONDS - c.dur), c.dur, id);
  if (s === null || (s === c.start && t === c.track)) return tl;
  return replace(tl, { ...c, start: s, track: t });
}

/** tl with clip id's start or end dragged to time t: it gets longer or shorter, stopping at its
 *  neighbors and at MIN_CLIP. Dragging the start keeps what the clip shows at each moment, so its
 *  look's own time moves with it. */
export function trimClip(tl: Timeline, id: string, edge: "start" | "end", t: number): Timeline {
  const c = clipOf(tl, id);
  if (!c) return tl;
  const others = trackClips(tl, c.track, id);
  if (edge === "end") {
    const next = others.find((d) => d.start >= endOf(c) - EPS);
    const end = ms(clamp(t, c.start + MIN_CLIP, next ? next.start : MAX_SECONDS));
    return end === endOf(c) ? tl : replace(tl, fitTransitions({ ...c, dur: ms(end - c.start) }));
  }
  const prev = others.filter((d) => endOf(d) <= c.start + EPS).slice(-1)[0] as Clip | undefined;
  const start = ms(clamp(t, prev ? endOf(prev) : 0, endOf(c) - MIN_CLIP));
  if (start === c.start) return tl;
  return replace(tl, fitTransitions({ ...c, start, dur: ms(endOf(c) - start), offset: c.offset + (start - c.start) * c.speed }));
}

/** tl with clip id cut in two at time t, and the second half's id; unchanged (id null) when t is
 *  within MIN_CLIP of either end. */
export function splitClip(tl: Timeline, id: string, t: number): { tl: Timeline; id: string | null } {
  const c = clipOf(tl, id);
  const at = ms(t);
  if (!c || tl.clips.length >= MAX_CLIPS || at < c.start + MIN_CLIP - EPS || at > endOf(c) - MIN_CLIP + EPS) return { tl, id: null };
  const first = fitTransitions({ ...c, dur: ms(at - c.start), tout: NO_TRANSITION });
  const second = fitTransitions({ ...c, id: nextId(tl), start: at, dur: ms(endOf(c) - at), offset: c.offset + (at - c.start) * c.speed, tin: NO_TRANSITION });
  return { tl: { ...tl, clips: [...tl.clips.map((d) => (d.id === id ? first : d)), second] }, id: second.id };
}

export function removeClip(tl: Timeline, id: string): Timeline {
  return { ...tl, clips: tl.clips.filter((c) => c.id !== id) };
}

/** tl with a copy of clip id straight after it where there's room, else at the end of its track,
 *  else on the first track with room; and the copy's id (null when it fits nowhere). */
export function duplicateClip(tl: Timeline, id: string): { tl: Timeline; id: string | null } {
  const c = clipOf(tl, id);
  if (!c || tl.clips.length >= MAX_CLIPS) return { tl, id: null };
  const tracks = [c.track, ...Array.from({ length: TRACKS }, (_, i) => i).filter((t) => t !== c.track)];
  for (const track of tracks) {
    const start = fitStart(tl, track, endOf(c), c.dur);
    if (start === null) continue;
    const copy: Clip = { ...c, id: nextId(tl), track, start };
    return { tl: { ...tl, clips: [...tl.clips, copy] }, id: copy.id };
  }
  return { tl, id: null };
}

/** tl with clip id changed by patch, kept within every limit. Start, length and track go through
 *  moveClip and trimClip instead, which mind the neighbors; here a new length stops at the next clip. */
export function setClip(tl: Timeline, id: string, patch: Partial<Omit<Clip, "id" | "start" | "track">>): Timeline {
  const c = clipOf(tl, id);
  if (!c) return tl;
  let next = readClip({ ...c, ...patch });
  if (!next) return tl;
  if (patch.dur !== undefined) {
    const follower = trackClips(tl, c.track, id).find((d) => d.start >= c.start);
    next = fitTransitions({ ...next, dur: ms(clamp(next.dur, MIN_CLIP, (follower ? follower.start : MAX_SECONDS) - c.start)) });
  }
  return replace(tl, next);
}

/** tl with the gaps closed: each track's clips (or one track's) moved up to meet, from 0. */
export function closeGaps(tl: Timeline, track?: number): Timeline {
  const moved = new Map<string, number>();
  for (let t = 0; t < TRACKS; t++) {
    if (track !== undefined && t !== track) continue;
    let at = 0;
    for (const c of trackClips(tl, t)) {
      moved.set(c.id, at);
      at = ms(at + c.dur);
    }
  }
  return { ...tl, clips: tl.clips.map((c) => (moved.has(c.id) && moved.get(c.id) !== c.start ? { ...c, start: moved.get(c.id)! } : c)) };
}

export function toggleTrack(tl: Timeline, track: number): Timeline {
  return { ...tl, off: tl.off.includes(track) ? tl.off.filter((t) => t !== track) : [...tl.off, track] };
}

/** The time nearest to t among the clips' ends (not clip except's), 0 and the extra times, when one
 *  lies within tolerance seconds; else t. */
export function snap(tl: Timeline, t: number, tolerance: number, except?: string, extra: number[] = []): number {
  let best = t,
    gap = tolerance;
  for (const p of [0, ...extra, ...tl.clips.filter((c) => c.id !== except).flatMap((c) => [c.start, endOf(c)])]) {
    const d = Math.abs(p - t);
    if (d < gap) {
      gap = d;
      best = p;
    }
  }
  return best;
}

// ---------- what's on screen at a moment ----------

/** One clip as the frame draws it. */
export interface Slot {
  clip: Clip;
  /** The look's own time, seconds. */
  t: number;
  /** Opacity, 0 to 1. */
  alpha: number;
  /** Where its center is, in frames (1 is a whole frame's width or height away), and its scale. */
  x: number;
  y: number;
  scale: number;
  /** 0 none, 1 a straight wipe, 2 an iris; how far along it is, 0 to 1; its DIRECTIONS index. */
  wipe: number;
  prog: number;
  dir: number;
  /** How far everything up to and including this clip is covered by black or white (Dip). */
  veil: number;
  white: number;
  /** Blur, in mip levels. */
  blur: number;
}

const smooth = (p: number) => p * p * (3 - 2 * p);
/** Which way a DIRECTIONS index moves, in frames. */
const VEC: [number, number][] = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];
const ZOOM_BY = 1.6,
  BLUR_BY = 6;

const plain = (clip: Clip, t: number): Slot => ({ clip, t, alpha: clip.opacity, x: 0, y: 0, scale: 1, wipe: 0, prog: 1, dir: 0, veil: 0, white: 0, blur: 0 });
const localTime = (c: Clip, t: number) => c.offset + (t - c.start) * c.speed;

/** s as it is p of the way through arriving (or, backwards, leaving) by tr. */
function arriving(s: Slot, tr: Transition, p: number): Slot {
  const e = smooth(p);
  switch (tr.kind) {
    case CROSSFADE:
      return { ...s, alpha: s.alpha * p };
    case DIP_BLACK:
    case DIP_WHITE:
      return { ...s, alpha: p < 0.5 ? 0 : s.alpha, veil: 1 - Math.abs(2 * p - 1), white: tr.kind === DIP_WHITE ? 1 : 0 };
    case WIPE:
      return { ...s, wipe: 1, prog: p, dir: tr.dir };
    case IRIS:
      return { ...s, wipe: 2, prog: p };
    case PUSH: {
      const [dx, dy] = VEC[tr.dir] ?? VEC[0];
      return { ...s, x: -(1 - e) * dx, y: -(1 - e) * dy };
    }
    case ZOOM:
      return { ...s, alpha: s.alpha * e, scale: ZOOM_BY + (1 - ZOOM_BY) * e, blur: 2 * Math.sin(Math.PI * p) };
    case BLUR:
      return { ...s, alpha: s.alpha * e, blur: BLUR_BY * (1 - p) };
    default:
      return s;
  }
}

/** The clip before, held under the one arriving by tr, p of the way through. */
function leaving(s: Slot, tr: Transition, p: number): Slot {
  const e = smooth(p);
  switch (tr.kind) {
    case DIP_BLACK:
    case DIP_WHITE:
      return { ...s, alpha: p < 0.5 ? s.alpha : 0 };
    case PUSH: {
      const [dx, dy] = VEC[tr.dir] ?? VEC[0];
      return { ...s, x: e * dx, y: e * dy };
    }
    case ZOOM:
      return { ...s, scale: 1 + (ZOOM_BY - 1) * e, blur: 2 * Math.sin(Math.PI * p) };
    case BLUR:
      return { ...s, blur: BLUR_BY * p };
    default:
      return s;
  }
}

/** The clips on screen at time t, bottom first: on each track that's on, the clip there, and under
 *  it, while it arrives, the clip it follows. */
export function frameAt(tl: Timeline, t: number): Slot[] {
  const out: Slot[] = [];
  for (let track = 0; track < TRACKS; track++) {
    if (tl.off.includes(track)) continue;
    const c = tl.clips.find((d) => d.track === track && d.start <= t + EPS && t < endOf(d) - EPS);
    if (!c) continue;
    let s = plain(c, localTime(c, t));
    const into = t - c.start,
      left = endOf(c) - t;
    if (c.tin.kind !== CUT && into < c.tin.dur) {
      const p = clamp(into / c.tin.dur, 0, 1);
      const prev = before(tl, c);
      if (prev) out.push(leaving(plain(prev, localTime(prev, t)), c.tin, p));
      s = arriving(s, c.tin, p);
    } else if (left < c.tout.dur && outPlays(tl, c)) {
      s = arriving(s, c.tout, clamp(left / c.tout.dur, 0, 1));
    }
    out.push(s);
  }
  return out;
}

/** The clock a clip's look is drawn at: its own time, on its own Loop length and Mode. */
export function clipClock(look: Genome, t: number): Clock {
  return clockFor(look, t);
}

const tagged = new WeakMap<Clip, string>();
/** A clip's look as the frame holds it: tagged with the clip's id, so two clips of one look, each
 *  at its own moment, are two pictures. */
export function clipSource(c: Clip): string {
  let s = tagged.get(c);
  if (!s) {
    s = c.look.startsWith("{") ? `{"clip":${JSON.stringify(c.id)},${c.look.slice(1)}` : c.look;
    tagged.set(c, s);
  }
  return s;
}

/** A frame slot's key: slotKey(2, "A") is "c2A"; "" is its source. */
export const slotKey = (k: number, suffix = "") => `c${k}${suffix}`;
/** A slot's numbers, by suffix, with what they are for an empty slot. */
export const SLOT_NUMBERS: Record<string, number> = { T: 0, A: 0, M: 0, X: 0, Y: 0, S: 1, W: 0, P: 1, D: 0, V: 0, VW: 0, B: 0 };

/** The frame effect's params for these slots. */
export function frameParams(slots: Slot[]): ParamValues {
  const p: ParamValues = {};
  slots.slice(0, MAX_SLOTS).forEach((s, i) => {
    const k = i + 1;
    p[slotKey(k)] = clipSource(s.clip);
    const v: Record<string, number> = { T: s.t, A: s.alpha, M: s.clip.mode, X: s.x, Y: s.y, S: s.scale, W: s.wipe, P: s.prog, D: s.dir, V: s.veil, VW: s.white, B: s.blur };
    for (const [suffix, value] of Object.entries(v)) p[slotKey(k, suffix)] = value;
  });
  return p;
}

/** How many slots a frame genome holds. */
export function slotCount(g: Genome): number {
  let n = 0;
  while (n < MAX_SLOTS && g.params[slotKey(n + 1)]) n++;
  return n;
}

/** The time on the timeline that the clock shows: it loops. */
export function timeAt(tl: Timeline, clock: Clock): number {
  const total = loopFor(tl);
  const t = clock.t % total;
  return t < 0 ? t + total : t;
}
