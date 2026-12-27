import type { EffectDef } from "../../engine/types";

/** One scrolling row of effect names; the current one is highlighted. */
export function EffectChips({ effects, current, onPick }: { effects: EffectDef[]; current: string; onPick: (id: string) => void }) {
  return (
    <nav className="chips" aria-label="Effects">
      {effects.map((e) => (
        <button key={e.id} className={e.id === current ? "on" : ""} onClick={() => onPick(e.id)}>
          {e.name.replace(/ (Lab|Forge)$/, "")}
        </button>
      ))}
    </nav>
  );
}
