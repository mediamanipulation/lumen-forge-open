import { useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { DEVICE } from "../../device";
import type { Genome } from "../../engine/types";
import type { Settings } from "../../settings";
import { GenomeCanvas } from "../GenomeCanvas";

const PER_PAGE = 4;
const PAGES = 3;
const TAP_SLOP = 8; // px a finger may drift and still count as a tap
const LONG_PRESS_MS = 450;
const PULL_PX = 70;

/** A short stable key for a genome, so tests can tell tiles apart (FNV-1a over its JSON). */
export function keyOf(g: Genome): string {
  let h = 2166136261;
  for (const c of JSON.stringify(g)) {
    h ^= c.charCodeAt(0);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h.toString(36);
}

interface Props {
  /** Whether the tiles are on screen (no sheet over them): only the page shown then follows the
   *  clock while playing (docs/animation.md). */
  shown: boolean;
  ring: Genome[];
  aspect: number;
  nonce: number;
  /** Redraws every tile when it changes, for tiles drawn through the live flow. */
  version?: number;
  settings: Settings;
  onPick: (g: Genome) => void;
  onSave: (g: Genome) => void;
  onShare: (g: Genome) => void;
  onRemutate: () => void;
}

interface Gesture {
  id: number; // the finger this gesture follows
  x: number;
  y: number;
  t: number;
  tile: Genome | null;
  axis: "" | "x" | "y";
  moved: boolean;
  timer: number;
  menued: boolean;
}

/** The ring as three pages of four (gentle, medium, wild): tap, swipe, pull, long-press. */
export function TilePager({ shown, ring, aspect, nonce, version, settings, onPick, onSave, onShare, onRemutate }: Props) {
  const [page, setPage] = useState(0);
  const [dragX, setDragX] = useState(0);
  const [pull, setPull] = useState(0);
  const [menu, setMenu] = useState<Genome | null>(null);
  const gesture = useRef<Gesture | null>(null);

  const reset = () => {
    if (gesture.current) clearTimeout(gesture.current.timer);
    gesture.current = null;
    setDragX(0);
    setPull(0);
  };

  const down = (e: ReactPointerEvent<HTMLDivElement>) => {
    if ((e.target as Element).closest(".tile-menu-backdrop")) return;
    // A second finger isn't a tap, swipe or long-press: drop the whole gesture.
    if (gesture.current || !e.isPrimary) {
      reset();
      return;
    }
    const el = (e.target as Element).closest<HTMLElement>(".ptile");
    // The menu acts on the genome the finger landed on, even if the ring regrows meanwhile.
    const tile = el ? ring[Number(el.dataset.i)] ?? null : null;
    const g: Gesture = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), tile, axis: "", moved: false, timer: 0, menued: false };
    g.timer = window.setTimeout(() => {
      if (!g.moved && g.tile) {
        g.menued = true;
        setMenu(g.tile);
      }
    }, LONG_PRESS_MS);
    gesture.current = g;
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const move = (e: ReactPointerEvent<HTMLDivElement>) => {
    const g = gesture.current;
    if (!g || g.menued || e.pointerId !== g.id) return;
    const dx = e.clientX - g.x, dy = e.clientY - g.y;
    if (!g.moved && Math.hypot(dx, dy) > TAP_SLOP) {
      g.moved = true;
      clearTimeout(g.timer);
      g.axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
    }
    if (g.axis === "x" && settings.swipePages) {
      const atEdge = (page === 0 && dx > 0) || (page === PAGES - 1 && dx < 0);
      setDragX(atEdge ? dx / 3 : dx);
    } else if (g.axis === "y" && settings.pullRefresh) {
      setPull(Math.max(0, Math.min(dy, 140)));
    }
  };

  const up = (e: ReactPointerEvent<HTMLDivElement>) => {
    const g = gesture.current;
    if (!g || e.pointerId !== g.id) return;
    clearTimeout(g.timer);
    if (!g.menued) {
      const dx = e.clientX - g.x;
      const width = e.currentTarget.clientWidth;
      const speed = Math.abs(dx) / Math.max(1, performance.now() - g.t);
      if (g.axis === "x" && settings.swipePages) {
        if (Math.abs(dx) > width * 0.2 || speed > 0.3) setPage((p) => Math.max(0, Math.min(PAGES - 1, p + (dx < 0 ? 1 : -1))));
      } else if (g.axis === "y" && settings.pullRefresh && pull > PULL_PX) {
        onRemutate();
      } else if (!g.moved && g.tile) {
        onPick(g.tile);
      }
    }
    reset();
  };

  const act = (fn: (g: Genome) => void) => () => {
    if (menu) fn(menu);
    setMenu(null);
  };

  return (
    <div
      className="pager"
      data-ring={nonce}
      style={{ ["--a" as string]: aspect }}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={reset}
    >
      {pull > 0 && (
        <div className="pull" style={{ opacity: Math.min(1, pull / PULL_PX) }}>
          {pull > PULL_PX ? "Release for new mutations" : "Pull for new mutations"}
        </div>
      )}
      <div className="pager-view">
        <div className="pager-track" style={{ transform: `translateX(calc(${-page * 100}% + ${dragX}px))`, transition: dragX ? "none" : undefined }}>
          {Array.from({ length: PAGES }, (_, p) => (
            <div className="pager-page" key={p}>
              {ring.slice(p * PER_PAGE, (p + 1) * PER_PAGE).map((g, i) => (
                <button key={i} className="ptile" data-i={p * PER_PAGE + i} data-g={keyOf(g)} aria-label={`Mutation ${p * PER_PAGE + i + 1}`}>
                  <GenomeCanvas genome={g} priority={(p === page ? 1 : 1 + PAGES * PER_PAGE) + i} maxPixels={DEVICE.ringPixels} version={version} pictureEdge={512} fps={p === page && shown ? 30 : 0} />
                </button>
              ))}
            </div>
          ))}
        </div>
      </div>
      {/* Buttons, so the pages turn with Swipe pages off too. A press here is no tile press or pull. */}
      <div className="dots" onPointerDown={(e) => e.stopPropagation()}>
        {Array.from({ length: PAGES }, (_, i) => (
          <button key={i} type="button" className="dot" aria-label={`Page ${i + 1} of ${PAGES}`} aria-current={i === page ? "page" : undefined} onClick={() => setPage(i)}>
            <span className={i === page ? "on" : ""} />
          </button>
        ))}
      </div>
      {menu && (
        // Closes on a fresh press on the backdrop itself. Lifting the long-pressing finger
        // can send a click that lands here, which must not close the menu it just opened.
        <div className="tile-menu-backdrop" onPointerDown={(e) => e.target === e.currentTarget && setMenu(null)}>
          <div className="tile-menu" role="menu">
            <button onClick={act(onSave)}>Save to Library</button>
            <button onClick={act(onShare)}>Share</button>
            <button onClick={act(onPick)}>Adopt</button>
          </div>
        </div>
      )}
    </div>
  );
}
