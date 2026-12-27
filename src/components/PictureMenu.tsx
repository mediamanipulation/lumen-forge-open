import { useRef } from "react";
import { useMenuDismiss } from "./useMenuDismiss";

const MODES = ["Warp", "Relief", "Blend"];

interface Props {
  /** Where the pointer was, in client pixels. */
  x: number;
  y: number;
  /** False at MAX_LAYERS: the items show, disabled. */
  canSend: boolean;
  onPick: (mode: number) => void;
  /** Show the picture full screen (docs/review-stills.md). */
  onView: () => void;
  /** Add to Layer Forge (docs/layers.md), with why it can't be; left out in Layer Forge itself. */
  addLayer?: { reason: string | null; run: () => void };
  /** Animate (docs/animation.md), with why it can't be; left out in Animation Forge itself. */
  animate?: { reason: string | null; run: () => void };
  /** Add to Studio Forge's timeline (docs/studio.md), with why it can't be; left out in Studio Forge itself. */
  studio?: { reason: string | null; run: () => void };
  onClose: () => void;
}

/** The main image's right-click menu: what to do with its picture (docs/pictures.md). Escape,
 *  a press elsewhere or the window losing the focus closes it. */
export function PictureMenu({ x, y, canSend, onPick, onView, addLayer, animate, studio, onClose }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  useMenuDismiss(ref, onClose);

  return (
    <div
      className="picture-menu"
      role="menu"
      aria-label="Picture"
      tabIndex={-1}
      ref={ref}
      // Kept on screen beside the pointer.
      style={{ left: Math.min(x, window.innerWidth - 210), top: Math.min(y, window.innerHeight - (206 + (addLayer ? 36 : 0) + (animate ? 36 : 0) + (studio ? 36 : 0))) }}
      onContextMenu={(e) => e.preventDefault()}
    >
      <button
        role="menuitem"
        onClick={() => {
          onView();
          onClose();
        }}
      >
        View full screen
      </button>
      {addLayer && (
        <button
          role="menuitem"
          disabled={!!addLayer.reason}
          title={addLayer.reason ?? undefined}
          onClick={() => {
            addLayer.run();
            onClose();
          }}
        >
          Add to Layer Forge
        </button>
      )}
      {animate && (
        <button
          role="menuitem"
          disabled={!!animate.reason}
          title={animate.reason ?? undefined}
          onClick={() => {
            animate.run();
            onClose();
          }}
        >
          Animate
        </button>
      )}
      {studio && (
        <button
          role="menuitem"
          disabled={!!studio.reason}
          title={studio.reason ?? undefined}
          onClick={() => {
            studio.run();
            onClose();
          }}
        >
          Add to Studio Forge
        </button>
      )}
      <div className="menu-head">Open in Texture Forge</div>
      {MODES.map((m, i) => (
        <button
          key={m}
          role="menuitem"
          disabled={!canSend}
          title={canSend ? undefined : "Three layers of pictures is the most"}
          onClick={() => {
            onPick(i);
            onClose();
          }}
        >
          {m}
        </button>
      ))}
    </div>
  );
}
