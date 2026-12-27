import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { EFFECTS } from "../../effects";
import { stirSource } from "../../engine/picture";
import type { Genome } from "../../engine/types";
import type { Verdict } from "../../library/looks";
import { nextToReview } from "../../stills/plan";
import { noteViewer } from "../../testHook";
import type { Lumen, ViewerSource } from "../../useLumen";
import { GenomeCanvas } from "../GenomeCanvas";
import { enterFullscreen, leaveFullscreen } from "./fullscreen";
import "./viewer.css";

const IDLE_MS = 2000;
const FLASH_MS = 400;
/** A swipe on a phone: this far sideways, within this long. */
const SWIPE_PX = 60;
const SWIPE_MS = 600;
const TAP_PX = 10;
/** The most the picture is drawn at along its long edge: renderTo draws at most one tile, and
 *  GenomeCanvas keeps the Format's shape within this (a larger canvas would be stretched). */
const MAX_EDGE = 1024;

/** The kind of pointer pressed last anywhere: a viewer opened by a finger starts with touch behavior. */
let lastPointer = "";
if (typeof window !== "undefined") window.addEventListener("pointerdown", (e) => (lastPointer = e.pointerType), true);

interface Props {
  lumen: Lumen;
  /** Start with touch behavior whatever opened it (the phone layout). Elsewhere the last pointer
   *  decides; after that, each touch or mouse movement switches between the two. */
  touch?: boolean;
  /** ⬇ reads "Share" (the phone layout, whose export is a share). */
  share?: boolean;
  /** The viewer closes first. from says what it showed; lookId is set for a saved look, so its export marks it. */
  onExport: (g: Genome, from: ViewerSource, lookId?: string) => void;
  /** After Open: the Library drawer, gallery or sheet behind closes too. */
  onOpened?: () => void;
}

/** The full-screen viewer (docs/review-stills.md): one picture, or the looks of the Library to review. */
export function Viewer(props: Props) {
  return props.lumen.viewer ? <ViewerBody {...props} /> : null;
}

/** Makes everything outside el, up to the body, inert, so Tab and keys can't reach what's behind the
 *  viewer; returns the undo. */
function inertAround(el: HTMLElement): () => void {
  const made: HTMLElement[] = [];
  for (let n: HTMLElement | null = el; n && n !== document.body; n = n.parentElement) {
    for (const s of n.parentElement?.children ?? []) {
      if (s === n || !(s instanceof HTMLElement) || s.inert) continue;
      s.inert = true;
      made.push(s);
    }
  }
  return () => made.forEach((s) => (s.inert = false));
}

function ViewerBody({ lumen, touch = false, share = false, onExport, onOpened }: Props) {
  const { library, closeViewer } = lumen;
  const open = lumen.viewer!;
  const list = open.looks;
  const [index, setIndex] = useState(() => Math.min(Math.max(open.index, 0), Math.max(0, (list?.length ?? 1) - 1)));
  const [done, setDone] = useState(false);
  const [idle, setIdle] = useState(false);
  const [flash, setFlash] = useState<{ v: Verdict; n: number } | null>(null);
  // Touch: taps and swipes, no fading timer and no ‹ ›. Mouse (or pen): the controls fade, ‹ › step.
  const [touchMode, setTouchMode] = useState(() => touch || lastPointer === "touch");
  const root = useRef<HTMLDivElement>(null);

  // Verdicts come from the live Library, so marks show at once while the list stays as it opened.
  const live = useMemo(() => new Map(library.looks.map((l) => [l.id, l.verdict])), [library.looks]);
  const look = list?.[index];
  const verdictOf = (l: { id: string; verdict?: Verdict }) => (live.has(l.id) ? live.get(l.id) : l.verdict);
  const genome = open.genome ?? look?.genome;

  // Everything the key handler needs, as of the last render.
  const now = useRef({ index, list, genome, look, live });
  now.current = { index, list, genome, look, live };

  const go = useCallback((i: number) => {
    const n = now.current.list?.length ?? 0;
    if (!n) return;
    setIndex(Math.min(Math.max(i, 0), n - 1));
    setDone(false);
  }, []);
  /** Marks the shown look, then moves on to the next one still to review. */
  const mark = useCallback(
    (v: Verdict | null) => {
      const { index: at, list: ls, look: cur, live: map } = now.current;
      if (!ls || !cur) return;
      library.setVerdict(cur.id, v);
      if (v) setFlash({ v, n: Date.now() });
      const verdicts = ls.map((l, i) => (i === at ? v ?? undefined : map.has(l.id) ? map.get(l.id) : l.verdict));
      const next = nextToReview(verdicts, at);
      if (next < 0) setDone(true);
      else go(next);
    },
    [library, go],
  );
  const save = useCallback(() => void lumen.saveLook(now.current.genome!), [lumen]);
  const markRef = useRef(mark);
  markRef.current = mark;
  const liveRuns = useRef(0);
  const saveRef = useRef(save);
  saveRef.current = save;

  useEffect(() => noteViewer(genome ?? null), [genome]);
  useEffect(() => () => noteViewer(null), []);

  // Full screen where the browser allows it; leaving it by the browser's own means closes the viewer.
  // What's behind it is inert meanwhile.
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    const restore = root.current ? inertAround(root.current) : () => {};
    let closed = false;
    liveRuns.current++;
    // A fast Esc or export can close the viewer before the browser grants full screen: then leave it again.
    void enterFullscreen().then(() => {
      // StrictMode runs the effect twice: a stale run must not leave full screen under a newer one.
      if (closed && liveRuns.current === 0) void leaveFullscreen();
    });
    const onChange = () => {
      if (!document.fullscreenElement) closeViewer();
    };
    document.addEventListener("fullscreenchange", onChange);
    root.current?.focus();
    return () => {
      closed = true;
      liveRuns.current--;
      document.removeEventListener("fullscreenchange", onChange);
      void leaveFullscreen();
      restore();
      before?.focus?.();
    };
  }, [closeViewer]);

  // Keys, before the app's and the Library's: what the viewer handles is handled here only.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const { list: ls, index: at } = now.current;
      const plain = !e.ctrlKey && !e.metaKey && !e.altKey;
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      let handled = true;
      if (k === "Escape" && plain) closeViewer();
      else if (ls && plain && k === "ArrowRight") go(at + 1);
      else if (ls && plain && k === "ArrowLeft") go(at - 1);
      else if (ls && plain && k === "Home") go(0);
      else if (ls && plain && k === "End") go(ls.length - 1);
      else if (ls && plain && k === "k") markRef.current("keep");
      else if (ls && plain && k === "x") markRef.current("reject");
      else if (ls && plain && k === "u") markRef.current(null);
      else if (!ls && plain && k === "s") saveRef.current();
      else handled = false;
      // Only the keys the viewer handles are kept from the app and the Library behind it.
      if (handled) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [closeViewer, go]);

  // With a mouse the controls fade after a spell without it moving; with touch a tap shows and hides
  // them, with no timer. Pointer events tell the two apart (the mouse events a tap leaves behind aren't any).
  const timer = useRef(0);
  const wake = useCallback(() => {
    setIdle(false);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setIdle(true), IDLE_MS);
  }, []);
  useEffect(() => {
    if (!touchMode) wake();
    return () => clearTimeout(timer.current);
  }, [touchMode, wake]);

  useEffect(() => {
    if (!flash) return;
    const t = setTimeout(() => setFlash(null), FLASH_MS);
    return () => clearTimeout(t);
  }, [flash]);

  // The strip keeps the shown look in view.
  useEffect(() => {
    root.current?.querySelector<HTMLElement>(".viewer-strip-item.current")?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [index]);

  const effect = genome ? EFFECTS[genome.effect] : undefined;
  const stirred = !!genome && !!stirSource(genome, EFFECTS);
  // A saved look's stir only plays on screen as a thumbnail; one picture from the main view or the ring draws live.
  const stillOnly = stirred && !!list;
  const drawable = !!genome && lumen.canOpen(genome) && !stillOnly;
  const fmt = lumen.aspect;
  const edge = Math.min(MAX_EDGE, Math.round(Math.max(screen.width, screen.height) * (window.devicePixelRatio || 1)));
  const verdict = look ? verdictOf(look) : undefined;
  const thumb = look ? library.thumbUrl(look) : undefined;
  const label = list ? [`${index + 1} / ${list.length}`, open.label].filter(Boolean).join(" · ") : "";

  const doExport = () => {
    if (!genome) return;
    closeViewer();
    onExport(genome, list ? "look" : open.source, look?.id);
  };
  /** A mouse or pen moving or pressing: mouse behavior, and the controls wake. */
  const onMouse = (e: ReactPointerEvent) => {
    if (e.pointerType === "touch") return;
    setTouchMode(false);
    wake();
  };
  // Touch: a tap shows or hides the controls, a sideways swipe steps; vertical moves are ignored.
  const finger = useRef<{ x: number; y: number; t: number } | null>(null);
  const onDown = (e: ReactPointerEvent) => {
    if (e.pointerType !== "touch") return onMouse(e);
    setTouchMode(true);
    if ((e.target as Element).closest("button, .viewer-strip")) return;
    finger.current = { x: e.clientX, y: e.clientY, t: Date.now() };
  };
  const onUp = (e: ReactPointerEvent) => {
    const f = finger.current;
    finger.current = null;
    if (!f) return;
    const dx = e.clientX - f.x;
    const dy = e.clientY - f.y;
    if (Math.abs(dx) < TAP_PX && Math.abs(dy) < TAP_PX) setIdle((v) => !v);
    else if (list && Math.abs(dx) > SWIPE_PX && Math.abs(dx) > Math.abs(dy) && Date.now() - f.t <= SWIPE_MS) go(index + (dx < 0 ? 1 : -1));
  };
  const doOpen = () => {
    if (!genome) return;
    lumen.openLook(genome);
    closeViewer();
    onOpened?.();
  };

  if (!genome) return null;
  return (
    <div className="viewer" ref={root} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Full screen" data-effect={genome.effect} data-idle={idle || undefined} data-touch={touchMode || undefined} data-fingers={touch || touchMode || undefined} onPointerMove={onMouse} onPointerDown={onDown} onPointerUp={onUp} onPointerCancel={() => (finger.current = null)}>
      <div className="viewer-pic" style={{ ["--a" as string]: fmt.w / fmt.h }}>
        {thumb && <img className={`viewer-pic-img ${drawable ? "" : "still"}`} src={thumb} alt="" />}
        {drawable && <GenomeCanvas key={look?.id ?? "one"} genome={genome} priority={0} maxPixels={edge} fps={list ? 0 : Infinity} />}
        {stillOnly && <div className="viewer-note">Open it to see it full size</div>}
      </div>
      {flash && (
        <div className={`viewer-flash ${flash.v === "keep" ? "keep" : "reject"}`} key={flash.n} aria-hidden>
          {flash.v === "keep" ? "✓" : "✕"}
        </div>
      )}
      <div className="viewer-controls">
        <div className="viewer-top">
          {verdict && <span className={`viewer-verdict ${verdict}`}>{verdict === "keep" ? "✓" : "✕"}</span>}
          {list && <span className="viewer-pos">{label}</span>}
          <span className="grow" />
          <button className="small viewer-close" onClick={closeViewer} aria-label="Close" title="Close (Esc)">
            {"✕"}
          </button>
        </div>
        {list && !touchMode && (
          <>
            <button className="viewer-nav viewer-prev" onClick={() => go(index - 1)} disabled={index === 0} aria-label="Previous look">
              {"‹"}
            </button>
            <button className="viewer-nav viewer-next" onClick={() => go(index + 1)} disabled={index === list.length - 1} aria-label="Next look">
              {"›"}
            </button>
          </>
        )}
        <div className="viewer-bottom">
          <div className="viewer-row">
            {look && <span className="viewer-name">{look.name}</span>}
            {effect && <span className="viewer-forge">{effect.name}</span>}
            {done && <span className="viewer-done">All reviewed</span>}
            <span className="grow" />
            {list && (
              <>
                <button className="small viewer-reject" onClick={() => mark("reject")} title="Reject (X)">
                  {"✕"} Reject
                </button>
                <button className="small viewer-keep" onClick={() => mark("keep")} title="Keep (K)">
                  {"✓"} Keep
                </button>
              </>
            )}
            {!list && (
              <button className="small viewer-save" onClick={save} title="Save to the Library (S)" aria-label="Save to the Library">
                {"☆"}
              </button>
            )}
            <button className="small viewer-export" onClick={doExport} disabled={!lumen.canOpen(genome) || stillOnly} title={stillOnly ? "Open it to export: its stir only plays on screen" : share ? "Share this one" : "Export this one"} aria-label={share ? "Share this one" : "Export this one"}>
              {share ? "Share" : "⬇"}
            </button>
            {list && (
              <button className="small viewer-open" onClick={doOpen} disabled={!lumen.canOpen(genome)} title="Load it in its forge">
                Open
              </button>
            )}
          </div>
          {list && (
            <div className="viewer-strip" role="list">
              {list.map((l, i) => (
                <button key={l.id} role="listitem" className={`viewer-strip-item ${i === index ? "current" : ""} ${verdictOf(l) ?? ""}`} onClick={() => go(i)} aria-label={`${l.name}, ${i + 1} of ${list.length}`}>
                  <img src={library.thumbUrl(l)} alt="" />
                  <span className="bar" />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
