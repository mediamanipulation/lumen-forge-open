import { useEffect, useRef, useState } from "react";
import { clipOf, STUDIO_ID } from "../../engine/studio";
import { openImageFile } from "../../platform";
import type { Lumen } from "../../useLumen";

/** How many saved looks the menu shows, newest first. */
const SHOWN = 60;

/** The timeline's + Add clip (docs/studio.md): any forge's current look, an image file, or saved
 *  looks (the menu stays open, so several can go on in a row). A new clip goes at the end of the
 *  selected clip's track, or of track 1. Items that can't be added are greyed out, saying why. */
export function AddClipMenu({ lumen }: { lumen: Lumen }) {
  const [open, setOpen] = useState<{ left: number; bottom: number } | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const { effects, state, library, images, timeline, selectedClip, clipReason, addClip, setNote } = lumen;
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(null);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setOpen(null);
      }
    };
    window.addEventListener("pointerdown", away, true);
    window.addEventListener("keydown", key, true);
    return () => {
      window.removeEventListener("pointerdown", away, true);
      window.removeEventListener("keydown", key, true);
    };
  }, [open]);

  const track = clipOf(timeline, selectedClip)?.track;
  /** Adds one clip on the track chosen when the menu opened; false (with a note) if it can't. */
  const add = (look: Parameters<typeof addClip>[0], name: string, on = track): boolean => {
    const why = addClip(look, name, { track: on });
    if (why) setNote(why);
    return !why;
  };
  const openFile = async () => {
    setOpen(null);
    const file = await openImageFile();
    if (!file) return;
    const r = await images.add(file);
    if ("error" in r) return setNote(r.error);
    if (add(r.genome, file.name || "image") && r.note) setNote(r.note);
  };
  const saved = library.looks.filter((l) => l.genome.effect !== STUDIO_ID);
  const kept = saved.filter((l) => l.verdict === "keep" && !clipReason(l.genome));
  /** Every kept look, oldest first, one after another on one track, until one doesn't fit. */
  const addKept = () => {
    setOpen(null);
    let n = 0;
    for (const l of [...kept].reverse()) {
      if (!add(l.genome, l.name, track ?? 0)) break;
      n++;
    }
    if (n) setNote(`Added ${n} kept look${n === 1 ? "" : "s"}`);
  };

  return (
    <div className="add-clip" ref={ref}>
      <button
        className="small primary"
        aria-haspopup="menu"
        aria-expanded={!!open}
        onClick={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          setOpen((o) => (o ? null : { left: Math.max(8, Math.min(r.left, window.innerWidth - 348)), bottom: window.innerHeight - r.top + 6 }));
        }}
      >
        + Add clip
      </button>
      {open && (
        <div className="add-clip-menu picture-menu" role="menu" aria-label="Add a clip" style={{ left: open.left, bottom: open.bottom }}>
          <div className="menu-head">Current look of</div>
          <div className="add-clip-forges">
            {effects
              .filter((e) => e.id !== STUDIO_ID)
              .map((e) => {
                const why = clipReason(state.genomes[e.id]);
                return (
                  <button key={e.id} role="menuitem" aria-label={`Current look of ${e.name}`} disabled={!!why} title={why ?? undefined} onClick={() => add(state.genomes[e.id], e.name)}>
                    {e.name}
                  </button>
                );
              })}
          </div>
          <div className="menu-head">Image</div>
          <button role="menuitem" onClick={openFile}>
            Open file…
          </button>
          <div className="menu-head">From the Library{saved.length > SHOWN ? ` (the newest ${SHOWN})` : ""}</div>
          {saved.length === 0 && <p className="hint">Saved looks show here.</p>}
          {kept.length > 0 && (
            <button role="menuitem" onClick={addKept} title="Each as a clip, oldest first, with a Crossfade between them">
              All ✓ Kept looks ({kept.length})
            </button>
          )}
          <div className="add-clip-looks">
            {saved.slice(0, SHOWN).map((l) => {
              const why = clipReason(l.genome);
              return (
                <button key={l.id} role="menuitem" aria-label={`Add ${l.name}`} title={why ?? l.name} disabled={!!why} onClick={() => add(l.genome, l.name)}>
                  <img src={library.thumbUrl(l)} alt="" />
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
