// Decides whether the desktop keyboard shortcuts should step aside for the element that has the focus.
// Pure (no DOM, no device.ts) so Vitest covers it.

const TEXT_TYPES = new Set(["", "text", "search", "number", "email", "url", "password", "tel"]);

export function shortcutBlocked(target: { tagName: string; type?: string; isContentEditable?: boolean }, key: string, mod: boolean): boolean {
  if (target.isContentEditable) return true;
  const tag = target.tagName.toUpperCase();
  if (tag === "TEXTAREA") return true;
  if (tag === "SELECT") return !mod; // letters and Space choose options; undo and redo still work
  if (tag === "INPUT") {
    const type = (target.type ?? "").toLowerCase();
    if (TEXT_TYPES.has(type)) return true;
    if (type === "checkbox" || type === "radio") return key === " "; // Space toggles
    return false; // range, color, buttons, files...
  }
  return false;
}
