import { useRef, useState } from "react";
import type { ReactNode } from "react";

const CLOSE_PX = 80;

/** A panel that slides up from the bottom (in from the left when sideways). Drag its grip down to close. */
export function Sheet({ open, onClose, label, children }: { open: boolean; onClose: () => void; label: string; children: ReactNode }) {
  const [dy, setDy] = useState(0);
  const start = useRef<number | null>(null);
  if (!open) return null;
  return (
    <>
      <div className="sheet-backdrop" onClick={onClose} />
      <div className="sheet" role="dialog" aria-label={label} style={dy ? { transform: `translateY(${dy}px)`, transition: "none" } : undefined}>
        <div
          className="sheet-grip"
          onPointerDown={(e) => {
            start.current = e.clientY;
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => start.current !== null && setDy(Math.max(0, e.clientY - start.current))}
          onPointerUp={(e) => {
            const pulled = start.current === null ? 0 : e.clientY - start.current;
            start.current = null;
            setDy(0);
            if (pulled > CLOSE_PX || Math.abs(pulled) < 4) onClose(); // a drag down, or a plain tap
          }}
          onPointerCancel={() => {
            start.current = null;
            setDy(0);
          }}
        >
          <span className="sheet-handle" aria-hidden />
        </div>
        {children}
      </div>
    </>
  );
}
