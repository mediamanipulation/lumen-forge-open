import { useEffect, useRef } from "react";
import { EFFECTS } from "../../effects";
import type { Look, Verdict } from "../../library/looks";
import { markLabel } from "../../stills/plan";
import { ExportIcon, MoreIcon, StarIcon } from "../icons";

export const LONG_PRESS_MS = 450;
/** Why a look that depends on a stir can't be exported from the Library. */
export const STIR_NOTE = "Open it to export: its stir only plays on screen";

export interface LookCardProps {
  look: Look;
  url: string;
  /** false where its forge can't run (Fluid Lab without float render targets). */
  available: boolean;
  /** false for a look that can't run here or depends on a stir (only the look on screen plays its stir). */
  exportable: boolean;
  touch: boolean;
  editing: boolean;
  /** The typed name, or null when the edit was cancelled. */
  onEditDone: (name: string | null) => void;
  onOpen: () => void;
  onFav: () => void;
  /** Keep, reject or (null) clear. */
  onVerdict: (v: Verdict | null) => void;
  onExport: () => void;
  /** ⋯, a right-click or a long-press, at that client position. */
  onMenu: (x: number, y: number) => void;
  onRename: () => void;
}

/** One saved look in the Library's grid: click opens it; on the desktop, hover shows ☆ ⬇ ⋯, and
 *  on a phone a long-press opens its actions. */
export function LookCard({ look, url, available, exportable, touch, editing, onEditDone, onOpen, onFav, onVerdict, onExport, onMenu, onRename }: LookCardProps) {
  // A long-press: a held finger that hasn't moved, so a scroll of the sheet isn't one.
  const press = useRef(0);
  const fired = useRef(false);
  const at = useRef([0, 0]);
  const cancel = () => {
    clearTimeout(press.current);
    press.current = 0;
  };
  useEffect(() => cancel, []);
  const touchProps = touch
    ? {
        onPointerDown: (e: React.PointerEvent) => {
          fired.current = false;
          at.current = [e.clientX, e.clientY];
          cancel();
          press.current = window.setTimeout(() => {
            press.current = 0;
            fired.current = true;
            onMenu(at.current[0], at.current[1]);
          }, LONG_PRESS_MS);
        },
        onPointerMove: (e: React.PointerEvent) => {
          if (press.current && Math.hypot(e.clientX - at.current[0], e.clientY - at.current[1]) > 10) cancel();
        },
        onPointerUp: cancel,
        onPointerCancel: cancel,
        // The finger lifting after a long-press isn't a tap: no click, so the look doesn't open.
        onTouchEnd: (e: React.TouchEvent) => {
          if (fired.current) e.preventDefault();
        },
      }
    : {};
  return (
    <div className={`look ${available ? "" : "off"} ${look.fav ? "fav" : ""} ${look.verdict === "keep" ? "kept" : look.verdict === "reject" ? "rejected" : ""}`} data-id={look.id} role="listitem">
      <div className="look-thumb">
        <button
          className="look-open"
          onClick={() => {
            if (fired.current) fired.current = false;
            else if (available) onOpen();
          }}
          onContextMenu={(e) => {
            e.preventDefault();
            if (!touch) onMenu(e.clientX, e.clientY);
          }}
          {...touchProps}
          title={look.name}
          // Not disabled: its menu still renames, favourites and deletes.
          aria-label={available ? `Open ${look.name}` : `${look.name}: can't open on this device`}
        >
          <img src={url} alt="" draggable={false} />
          {look.fav && (
            <span className="look-star" aria-hidden>
              ★
            </span>
          )}
          {available && look.verdict && (
            <span className={`look-verdict ${look.verdict}`} aria-hidden>
              {look.verdict === "keep" ? "✓" : "✕"}
            </span>
          )}
          {available && look.exported && <span className="look-mark">{markLabel(look.exported)}</span>}
          {!available && <span className="look-note">Can't open on this device</span>}
        </button>
        {!touch && (
          <div className="look-acts">
            <button className={`look-act look-fav ${look.fav ? "on" : ""}`} onClick={onFav} aria-label={look.fav ? "Unfavourite" : "Favourite"} aria-pressed={look.fav} title={look.fav ? "Unfavourite" : "Favourite"}>
              <StarIcon filled={look.fav} />
            </button>
            <span className="grow" />
            <button className="look-act look-export" onClick={onExport} disabled={!exportable} aria-label="Export PNG" title={available && !exportable ? STIR_NOTE : "Export PNG"}>
              <ExportIcon />
            </button>
            <button
              className="look-act look-more"
              onClick={(e) => {
                const r = e.currentTarget.getBoundingClientRect();
                onMenu(r.left, r.bottom + 4);
              }}
              aria-label="More actions"
              aria-haspopup="menu"
              title="More"
            >
              <MoreIcon />
            </button>
          </div>
        )}
        {!touch && (
          <div className="look-judge">
            <button className="look-act look-keep" onClick={() => onVerdict(look.verdict === "keep" ? null : "keep")} aria-label="Keep" aria-pressed={look.verdict === "keep"} title="Keep (K)">
              {"✓"}
            </button>
            <button className="look-act look-reject" onClick={() => onVerdict(look.verdict === "reject" ? null : "reject")} aria-label="Reject" aria-pressed={look.verdict === "reject"} title="Reject (X)">
              {"✕"}
            </button>
          </div>
        )}
      </div>
      {editing ? (
        <RenameField name={look.name} onDone={onEditDone} />
      ) : (
        <span className="look-name" onDoubleClick={onRename} title="Double-click to rename">
          {look.name}
        </span>
      )}
      <small className="look-forge">{EFFECTS[look.genome.effect]?.name}</small>
    </div>
  );
}

/** The name, edited in place: Enter or leaving keeps it, Escape cancels. Its keys stay here, so
 *  Escape doesn't close the drawer and the arrows move the caret. */
function RenameField({ name, onDone }: { name: string; onDone: (name: string | null) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  const done = useRef(false);
  useEffect(() => {
    ref.current?.focus();
    ref.current?.select();
  }, []);
  const finish = (v: string | null) => {
    if (done.current) return;
    done.current = true;
    onDone(v);
  };
  return (
    <input
      ref={ref}
      className="look-rename"
      defaultValue={name}
      aria-label="Name"
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.key === "Enter") finish(e.currentTarget.value);
        else if (e.key === "Escape") finish(null);
      }}
      onBlur={(e) => finish(e.currentTarget.value)}
    />
  );
}
