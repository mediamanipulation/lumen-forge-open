import { useEffect, useRef } from "react";

export interface DropItem {
  label: string;
  /** Why it can't be chosen; the item shows, disabled, with this as its title. */
  disabled?: string;
  run: () => void;
}

export interface DropSection {
  head: string;
  items: DropItem[];
}

interface Props {
  /** Where the file was dropped, in client pixels. */
  x: number;
  y: number;
  sections: DropSection[];
  onClose: () => void;
}

/** What to do with an image dropped on a forge that can't take it directly (docs/layers.md).
 *  Escape, a press elsewhere or the window losing the focus closes it. */
export function DropMenu({ x, y, sections, onClose }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    (ref.current?.querySelector<HTMLElement>("button:not(:disabled)") ?? ref.current)?.focus();
    const away = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) onClose();
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("pointerdown", away, true);
    window.addEventListener("keydown", key);
    window.addEventListener("blur", onClose);
    return () => {
      window.removeEventListener("pointerdown", away, true);
      window.removeEventListener("keydown", key);
      window.removeEventListener("blur", onClose);
    };
  }, [onClose]);

  return (
    <div
      className="picture-menu"
      role="menu"
      aria-label="Dropped image"
      tabIndex={-1}
      ref={ref}
      style={{ left: Math.min(x, window.innerWidth - 210), top: Math.min(y, window.innerHeight - 30 * sections.length - 36 * sections.reduce((n, s) => n + s.items.length, 0)) }}
      onContextMenu={(e) => e.preventDefault()}
    >
      {sections.map((sec) => (
        <div key={sec.head} role="group" aria-label={sec.head}>
          <div className="menu-head">{sec.head}</div>
          {sec.items.map((it) => (
            <button
              key={it.label}
              role="menuitem"
              disabled={!!it.disabled}
              title={it.disabled}
              onClick={() => {
                onClose();
                it.run();
              }}
            >
              {it.label}
            </button>
          ))}
        </div>
      ))}
    </div>
  );
}
