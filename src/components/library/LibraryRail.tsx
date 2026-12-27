import { useEffect, useRef, useState } from "react";
import { LibraryIcon, StarIcon } from "../icons";

interface Props {
  /** null until the Library has loaded. */
  count: number | null;
  savedNonce: number;
  open: boolean;
  onToggle: () => void;
  onSave: () => void;
}

/** The desktop's Library rail: ▦ opens the drawer, and pulses on every save so it's clear where a
 *  look went; ☆ saves the main image. */
export function LibraryRail({ count, savedNonce, open, onToggle, onSave }: Props) {
  const [pulse, setPulse] = useState(false);
  const first = useRef(savedNonce);
  useEffect(() => {
    if (savedNonce === first.current) return;
    setPulse(true);
    const t = setTimeout(() => setPulse(false), 700);
    return () => clearTimeout(t);
  }, [savedNonce]);

  return (
    <nav className="lib-rail" aria-label="Library">
      <button className={`lib-open icon-btn ${open ? "on" : ""} ${pulse ? "pulse" : ""}`} onClick={onToggle} aria-label="Library" aria-expanded={open} title="Library (L)">
        <LibraryIcon />
      </button>
      <span className="lib-count" aria-label="Saved looks">
        {count ?? ""}
      </span>
      <button className="lib-save icon-btn" onClick={onSave} aria-label="Save current" title="Save the main image to the Library (S)">
        <StarIcon filled={false} />
      </button>
    </nav>
  );
}
