import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { Look, Verdict } from "../../library/looks";
import { StarIcon } from "../icons";
import { STIR_NOTE } from "./LookCard";

const MODES = ["Warp", "Relief", "Blend"];

export interface LookMenuProps {
  look: Look;
  available: boolean;
  /** false for a look that can't run here or depends on a stir. */
  exportable: boolean;
  /** False at three layers of pictures, or where the look can't run. */
  canSend: boolean;
  /** "menu": beside the pointer (desktop); "sheet": an action sheet over the phone's Library. */
  variant: "menu" | "sheet";
  x?: number;
  y?: number;
  touch: boolean;
  onRename: () => void;
  onExport: () => void;
  onSend: (mode: number) => void;
  /** Add to Layer Forge (docs/layers.md), with addLayerReason saying why it can't be. */
  onAddLayer?: () => void;
  addLayerReason?: string | null;
  /** Animate (docs/animation.md), with animateReason saying why it can't be. */
  onAnimate?: () => void;
  animateReason?: string | null;
  /** Add to Studio Forge's timeline (docs/studio.md), with addClipReason saying why it can't be. */
  onAddClip?: () => void;
  addClipReason?: string | null;
  onDelete: () => void;
  /** Keep, reject or (null) clear the verdict. */
  onVerdict: (v: Verdict | null) => void;
  /** Forget that the look was exported as a still; offered only for an exported look. */
  onUnexport?: () => void;
  /** Open it in the full-screen viewer. */
  onView: () => void;
  onFav?: () => void;
  onShare?: () => void;
  onRenamed?: (name: string) => void;
  onClose: () => void;
}

/** What can be done with a saved look (docs/library.md). */
export function LookMenu(props: LookMenuProps) {
  return props.variant === "sheet" ? <ActionSheet {...props} /> : <PointerMenu {...props} />;
}

const sendTitle = (p: LookMenuProps) => (p.canSend || !p.available ? undefined : "Three layers of pictures is the most");
/** View full screen, the three verdicts as a radio group, and the exported mark's reset. */
function MarkItems({ p, act }: { p: LookMenuProps; act: (fn?: () => void) => () => void }) {
  const v = p.look.verdict ?? null;
  const radio = (label: string, value: Verdict | null) => (
    <button role="menuitemradio" aria-checked={value !== null && v === value} onClick={act(() => p.onVerdict(value))}>
      {label}
    </button>
  );
  return (
    <>
      <button role="menuitem" onClick={act(p.onView)}>
        View full screen
      </button>
      {radio(p.variant === "sheet" ? "✓ Keep" : "Keep", "keep")}
      {radio(p.variant === "sheet" ? "✕ Reject" : "Reject", "reject")}
      {radio("Clear verdict", null)}
      {p.look.exported && p.onUnexport && (
        <button role="menuitem" onClick={act(p.onUnexport)}>
          Mark as not exported
        </button>
      )}
    </>
  );
}

const exportTitle = (p: LookMenuProps) => (p.available && !p.exportable ? STIR_NOTE : undefined);

/** The desktop menu, beside the pointer. Escape, a press elsewhere or the window losing the focus
 *  closes it; its Escape doesn't reach the drawer. */
function PointerMenu(p: LookMenuProps) {
  const { onClose } = p;
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    (ref.current?.querySelector<HTMLElement>("button:not(:disabled)") ?? ref.current)?.focus();
    const away = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) onClose();
    };
    // In the capture phase, so it runs before the drawer's own Escape and can claim the key.
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        const items = [...(ref.current?.querySelectorAll<HTMLElement>("button:not(:disabled)") ?? [])];
        const i = items.indexOf(document.activeElement as HTMLElement);
        items[(i + (e.key === "ArrowDown" ? 1 : items.length - 1)) % items.length]?.focus();
      }
    };
    window.addEventListener("pointerdown", away, true);
    window.addEventListener("keydown", key, true);
    window.addEventListener("blur", onClose);
    return () => {
      window.removeEventListener("pointerdown", away, true);
      window.removeEventListener("keydown", key, true);
      window.removeEventListener("blur", onClose);
    };
  }, [onClose]);

  const act = (fn?: () => void) => () => {
    onClose();
    fn?.();
  };
  return (
    <div
      className="look-menu picture-menu"
      role="menu"
      aria-label="Look"
      tabIndex={-1}
      ref={ref}
      style={{ left: Math.min(p.x ?? 0, window.innerWidth - 214), top: Math.min(p.y ?? 0, window.innerHeight - ((p.onAddLayer ? 392 : 356) + (p.onAddClip ? 36 : 0))) }}
      onContextMenu={(e) => e.preventDefault()}
    >
      <MarkItems p={p} act={act} />
      <hr />
      <button role="menuitem" onClick={act(p.onRename)}>
        Rename
      </button>
      <button role="menuitem" disabled={!p.exportable} title={exportTitle(p)} onClick={act(p.onExport)}>
        Export PNG…
      </button>
      {p.onAddLayer && (
        <button role="menuitem" disabled={!!p.addLayerReason} title={p.addLayerReason ?? undefined} onClick={act(p.onAddLayer)}>
          Add to Layer Forge
        </button>
      )}
      {p.onAnimate && (
        <button role="menuitem" disabled={!!p.animateReason} title={p.animateReason ?? undefined} onClick={act(p.onAnimate)}>
          Animate
        </button>
      )}
      {p.onAddClip && (
        <button role="menuitem" disabled={!!p.addClipReason} title={p.addClipReason ?? undefined} onClick={act(p.onAddClip)}>
          Add to Studio Forge
        </button>
      )}
      <div className="menu-head">Send to Texture Forge</div>
      <div className="look-menu-modes">
        {MODES.map((m, i) => (
          <button key={m} role="menuitem" disabled={!p.canSend} title={sendTitle(p)} onClick={act(() => p.onSend(i))}>
            {m}
          </button>
        ))}
      </div>
      <hr />
      <button role="menuitem" className="danger" onClick={act(p.onDelete)}>
        Delete
      </button>
    </div>
  );
}

/** The phone's actions for a long-pressed look: a sheet over the Library, in a portal so the grid
 *  under the finger stays put. Rename becomes a field in place. */
function ActionSheet(p: LookMenuProps) {
  const { onClose } = p;
  const [renaming, setRenaming] = useState(false);
  const renamingRef = useRef(false);
  renamingRef.current = renaming;
  useEffect(() => {
    // The name field has its own Escape: back to the list.
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !renamingRef.current) {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", key, true);
    return () => window.removeEventListener("keydown", key, true);
  }, [onClose]);

  const act = (fn?: () => void) => () => {
    onClose();
    fn?.();
  };
  return createPortal(
    <>
      <div className="look-actions-dim" onClick={onClose} />
      <div className="look-actions" role="menu" aria-label={p.look.name}>
        <div className="look-actions-head">{p.look.name}</div>
        {renaming ? (
          <NameField
            name={p.look.name}
            onDone={(name) => {
              p.onRenamed?.(name);
              onClose();
            }}
            onCancel={() => setRenaming(false)}
          />
        ) : (
          <>
            <MarkItems p={p} act={act} />
            <button role="menuitem" onClick={act(p.onFav)}>
              <StarIcon filled={!p.look.fav} /> {p.look.fav ? "Unfavourite" : "Favourite"}
            </button>
            <button role="menuitem" onClick={() => setRenaming(true)}>
              Rename
            </button>
            {p.onShare && (
              <button role="menuitem" disabled={!p.exportable} title={exportTitle(p)} onClick={act(p.onShare)}>
                Share image
              </button>
            )}
            {p.onAddLayer && (
              <button role="menuitem" disabled={!!p.addLayerReason} title={p.addLayerReason ?? undefined} onClick={act(p.onAddLayer)}>
                Add to Layer Forge
              </button>
            )}
            {p.onAnimate && (
              <button role="menuitem" disabled={!!p.animateReason} title={p.animateReason ?? undefined} onClick={act(p.onAnimate)}>
                Animate
              </button>
            )}
            <div className="menu-head">Send to Texture Forge</div>
            <div className="look-menu-modes">
              {MODES.map((m, i) => (
                <button key={m} role="menuitem" disabled={!p.canSend} title={sendTitle(p)} onClick={act(() => p.onSend(i))}>
                  {m}
                </button>
              ))}
            </div>
            <button role="menuitem" className="danger" onClick={act(p.onDelete)}>
              Delete
            </button>
            <button className="look-actions-cancel" onClick={onClose}>
              Cancel
            </button>
          </>
        )}
      </div>
    </>,
    document.body,
  );
}

/** The new name: Enter, Save or leaving the field (a phone's "Done") keeps it; Escape goes back. */
function NameField({ name, onDone, onCancel }: { name: string; onDone: (name: string) => void; onCancel: () => void }) {
  const ref = useRef<HTMLInputElement>(null);
  const done = useRef(false);
  const commit = () => {
    if (done.current) return;
    done.current = true;
    onDone(ref.current?.value ?? name);
  };
  return (
    <div className="look-actions-rename">
      <input
        ref={ref}
        className="look-actions-name"
        autoFocus
        defaultValue={name}
        aria-label="Name"
        onKeyDown={(e) => {
          if (e.key === "Enter") commit();
          else if (e.key === "Escape") {
            done.current = true;
            onCancel();
          }
        }}
        onBlur={commit}
      />
      {/* Kept from taking the focus, so the field's blur doesn't commit first. */}
      <button className="primary" onPointerDown={(e) => e.preventDefault()} onClick={commit}>
        Save
      </button>
    </div>
  );
}
