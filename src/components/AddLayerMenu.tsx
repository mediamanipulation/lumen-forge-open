import { useEffect, useMemo, useRef, useState } from "react";
import { imageGenome } from "../images/images";
import { LAYERS_ID } from "../engine/layers";
import { openImageFile } from "../platform";
import type { Lumen } from "../useLumen";

const MENU_W = 230;

/** Layer Forge's + Add (docs/layers.md): an image (a file, or a recent one) or any forge's
 *  current look. Items that can't be added are greyed out, saying why. */
export function AddLayerMenu({ lumen }: { lumen: Lumen }) {
  // Where the menu opens: under the button, right-aligned, on screen.
  const [open, setOpen] = useState<{ left: number; top: number } | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const { images, effects, state, addLayerReason, addLayer, addImage, setNote } = lumen;
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(null);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null);
    };
    window.addEventListener("pointerdown", away, true);
    window.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("pointerdown", away, true);
      window.removeEventListener("keydown", key);
    };
  }, [open]);
  // Thumbnails of the recent images, from their files.
  const isOpen = !!open;
  const urls = useMemo(() => (isOpen ? images.recent.map((i) => URL.createObjectURL(i.blob)) : []), [isOpen, images.recent]);
  useEffect(() => () => urls.forEach((u) => URL.revokeObjectURL(u)), [urls]);

  // An image is refused only when the stack is full.
  const imageReason = addLayerReason(imageGenome({ id: "img-x", name: "", w: 1, h: 1 }));
  const openFile = async () => {
    setOpen(null);
    const file = await openImageFile();
    if (!file) return;
    const n = await addImage(file, "layer");
    if (n) setNote(n);
  };

  return (
    <div className="add-layer" ref={ref}>
      <button
        className="small"
        aria-haspopup="menu"
        aria-expanded={isOpen}
        onClick={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          setOpen((o) => (o ? null : { left: Math.max(8, r.right - MENU_W), top: Math.min(r.bottom + 4, window.innerHeight - 420) }));
        }}
      >
        + Add
      </button>
      {open && (
        <div className="add-layer-menu picture-menu" role="menu" aria-label="Add a layer" style={{ left: open.left, top: open.top, width: MENU_W }}>
          <div className="menu-head">Image…</div>
          <button role="menuitem" disabled={!!imageReason} title={imageReason ?? undefined} onClick={openFile}>
            Open file…
          </button>
          {images.recent.length > 0 && (
            <div className="recent-images">
              {images.recent.map((img, i) => (
                <button
                  key={img.id}
                  role="menuitem"
                  aria-label={`Add ${img.name}`}
                  title={imageReason ?? img.name}
                  disabled={!!imageReason}
                  onClick={() => {
                    setOpen(null);
                    images.touch(img.id);
                    addLayer(imageGenome(img), img.name);
                  }}
                >
                  <img src={urls[i]} alt="" />
                </button>
              ))}
            </div>
          )}
          <div className="menu-head">Current look of</div>
          {effects
            .filter((e) => e.id !== LAYERS_ID)
            .map((e) => {
              const why = addLayerReason(state.genomes[e.id]);
              return (
                <button
                  key={e.id}
                  role="menuitem"
                  aria-label={`Current look of ${e.name}`}
                  disabled={!!why}
                  title={why ?? undefined}
                  onClick={() => {
                    setOpen(null);
                    addLayer(state.genomes[e.id], e.name);
                  }}
                >
                  {e.name}
                </button>
              );
            })}
        </div>
      )}
    </div>
  );
}
