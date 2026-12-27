import { useEffect, useState } from "react";
import type { EffectDef, Genome, NavContext, ParamValues } from "../engine/types";
import { DEVICE } from "../device";
import { GenomeCanvas } from "./GenomeCanvas";
import { ExportIcon, StarIcon } from "./icons";
import { MainImage } from "./MainImage";
import { flowHostFor, useFlowVersion } from "./useFluidHost";

/** Outer ring of a 4×4 grid, clockwise from the top-left: [row, col]. */
export const RING_CELLS: [number, number][] = [
  [1, 1], [1, 2], [1, 3], [1, 4],
  [2, 4], [3, 4],
  [4, 4], [4, 3], [4, 2], [4, 1],
  [3, 1], [2, 1],
];

interface Props {
  effect: EffectDef;
  genome: Genome;
  ring: Genome[];
  aspect: number; // width / height
  strength: number;
  onPick: (g: Genome) => void;
  /** Save or export a mutation without adopting it; the center stays as it is. */
  onSave: (g: Genome) => void;
  onExport: (g: Genome) => void;
  onNav: (patch: Partial<ParamValues>) => void;
  onStir: (stir: string) => void;
  onPictureMenu?: (x: number, y: number) => void;
  /** Right-click on ring tile i. */
  onTileMenu?: (i: number, x: number, y: number) => void;
  navContext?: NavContext;
  onPlay?: () => void;
  /** The full-screen viewer covers the stage: neither the ring nor the main image draws. */
  paused?: boolean;
}

export function Stage({ effect, genome, ring, aspect, strength, onPick, onSave, onExport, onNav, onStir, onPictureMenu, onTileMenu, navContext, onPlay, paused }: Props) {
  // Tiles of the current ring already saved to the Library (their star stays lit).
  const [saved, setSaved] = useState<Set<Genome>>(new Set());
  useEffect(() => setSaved(new Set()), [ring]);
  // Tiles of an effect that stirs (or of a picture of one) draw through the live flow: redraw
  // them once it has settled.
  const tileVersion = useFlowVersion(flowHostFor(genome), "settled");

  return (
    <div className="stage-fit">
      <div className="stage" style={{ ["--a" as string]: aspect }}>
        {ring.map((g, i) => {
          const [row, col] = RING_CELLS[i];
          const k = ring.length > 1 ? i / (ring.length - 1) : 1;
          const intensity = Math.min(1, strength * (0.35 + 1.3 * k));
          const isSaved = saved.has(g);
          return (
            <div key={i} className="mutant" style={{ gridRow: row, gridColumn: col, ["--heat" as string]: intensity }}
              onContextMenu={
                onTileMenu
                  ? (e) => {
                      e.preventDefault();
                      onTileMenu(i, e.clientX, e.clientY);
                    }
                  : undefined
              }
            >
              <button
                className="adopt"
                onClick={() => onPick(g)}
                title={`Adopt this mutation (intensity ${Math.round(intensity * 100)}%)`}
                aria-label={`Mutation ${i + 1}`}
              >
                <GenomeCanvas genome={g} priority={1 + i} maxPixels={DEVICE.ringPixels} pictureEdge={512} version={tileVersion} fps={30} paused={paused} />
                <span className="heat" />
              </button>
              <div className="tile-actions">
                <button
                  className={`tile-act ${isSaved ? "on" : ""}`}
                  onClick={() => {
                    if (isSaved) return;
                    onSave(g);
                    setSaved((s) => new Set(s).add(g));
                  }}
                  title={isSaved ? "Saved to Library" : "Save to Library (keeps the main image)"}
                  aria-label={`Save mutation ${i + 1} to Library`}
                  aria-pressed={isSaved}
                >
                  <StarIcon filled={isSaved} />
                </button>
                <button className="tile-act" onClick={() => onExport(g)} title="Export this mutation…" aria-label={`Export mutation ${i + 1}`}>
                  <ExportIcon />
                </button>
              </div>
            </div>
          );
        })}
        <MainImage effect={effect} genome={genome} aspect={aspect} onNav={onNav} onStir={onStir} onPictureMenu={onPictureMenu} navContext={navContext} onPlay={onPlay} paused={paused} style={{ gridRow: "2 / 4", gridColumn: "2 / 4" }} />
      </div>
    </div>
  );
}
