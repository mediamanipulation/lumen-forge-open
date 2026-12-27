import { SURFACE_NAMES, SURFACE_NOTES } from "../effects/alien";
import { nearestSkin, SKIN_NAMES, SKINS, type SkinName } from "../effects/skins";
import type { Genome } from "../engine/types";
import { GenomeCanvas } from "./GenomeCanvas";
import { LockIcon } from "./icons";
import "./alien.css";

interface SurfaceProps {
  genome: Genome;
  onPick: (surface: number) => void;
  /** No lock on phones, which have none. */
  locked?: boolean;
  onToggleLock?: () => void;
}

/** Alien Forge's surfaces as small live pictures: this look on each of them. */
export function SurfacePicker({ genome, onPick, locked = false, onToggleLock }: SurfaceProps) {
  const now = genome.params.surface as number;
  return (
    <div className={`param surfaces ${locked ? "locked" : ""}`}>
      <div className="param-head">
        <label id="surface-label">Surface</label>
        {onToggleLock && (
          <button className={`lock ${locked ? "on" : ""}`} onClick={onToggleLock} title={locked ? "Locked: mutations leave this alone" : "Lock against mutation"} aria-pressed={locked}>
            <LockIcon closed={locked} />
          </button>
        )}
      </div>
      <div className="surface-grid" role="radiogroup" aria-labelledby="surface-label">
        {SURFACE_NAMES.map((name, i) => (
          <button key={name} role="radio" aria-checked={i === now} className={i === now ? "on" : ""} title={SURFACE_NOTES[i]} onClick={() => onPick(i)}>
            <GenomeCanvas genome={{ ...genome, params: { ...genome.params, surface: i } }} priority={60 + i} maxPixels={128} pictureEdge={256} />
            <span>{name}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

/** Alien Forge's skins as buttons: each sets its dials and colors at once (docs/alien.md). */
export function SkinPicker({ genome, onPick }: { genome: Genome; onPick: (name: SkinName) => void }) {
  const { name, exact } = nearestSkin(genome.params);
  return (
    <div className="materials">
      <div className="seg" role="group" aria-label="Skin">
        {SKIN_NAMES.map((k) => (
          <button key={k} className={k === name ? "on" : ""} aria-pressed={k === name} onClick={() => onPick(k)}>
            {SKINS[k].label}
          </button>
        ))}
      </div>
      <p className="caption hint">{exact ? "" : `Closest: ${SKINS[name].label}`}</p>
    </div>
  );
}
