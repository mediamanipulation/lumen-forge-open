import { useRef } from "react";
import { useMenuDismiss } from "./useMenuDismiss";

interface Props {
  /** Where the pointer was, in client pixels. */
  x: number;
  y: number;
  onView: () => void;
  onSave: () => void;
  onExport: () => void;
  onClose: () => void;
}

/** A ring tile's right-click menu. Escape, a press elsewhere or the window losing the focus closes it,
 *  as with the picture menu. */
export function TileMenu({ x, y, onView, onSave, onExport, onClose }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  useMenuDismiss(ref, onClose);

  const item = (label: string, run: () => void) => (
    <button
      role="menuitem"
      onClick={() => {
        run();
        onClose();
      }}
    >
      {label}
    </button>
  );
  return (
    <div
      className="picture-menu tile-menu"
      role="menu"
      aria-label="Mutation"
      tabIndex={-1}
      ref={ref}
      style={{ left: Math.min(x, window.innerWidth - 210), top: Math.min(y, window.innerHeight - 130) }}
      onContextMenu={(e) => e.preventDefault()}
    >
      {item("View full screen", onView)}
      {item("Save to Library", onSave)}
      {item("Export PNG…", onExport)}
    </div>
  );
}
