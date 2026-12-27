import { useEffect, type RefObject } from "react";

/** What every right-click menu does: takes the focus, and closes on Escape, a press outside it or
 *  the window losing the focus. */
export function useMenuDismiss(ref: RefObject<HTMLElement | null>, onClose: () => void) {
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
  }, [ref, onClose]);
}
