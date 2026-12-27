import { useState } from "react";
import { EFFECTS } from "../effects";
import { ANIMATE_ID, animateLook, readMoves, shapesFor } from "../effects/animate";
import { STUDIO_ID } from "../engine/studio";
import { canMove, CYCLE, SHAPES, STILL, type Motion } from "../engine/motion";
import { applies } from "../engine/mutate";
import type { EffectDef, Genome, ParamDef, ParamValue } from "../engine/types";
import type { Lumen } from "../useLumen";
import { DropMenu } from "./DropMenu";
import { GenomeCanvas } from "./GenomeCanvas";
import { LockIcon } from "./icons";
import { ParamPanel } from "./ParamPanel";
import "./animate.css";

/** A group's heading in Animation Forge's list of the look's dials. */
function title(group: string, effect: EffectDef): string {
  if (group === "motion") return `${effect.name}'s motions`;
  const layer = /^layer(\d)$/.exec(group);
  if (layer) return `Layer ${layer[1]}`;
  return group.charAt(0).toUpperCase() + group.slice(1);
}

/** Animation Forge's panel (docs/animation.md): its look, then every dial of the look, each with
 *  its motion. The dials edit the look in place. */
export function AnimateSection({ lumen }: { lumen: Lumen }) {
  const { genome, locks, dispatch, state } = lumen;
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);
  const look = animateLook(genome, EFFECTS);
  const effect = look && EFFECTS[look.effect];

  const replace = (
    <button className="small" onClick={(e) => setMenu({ x: e.clientX, y: e.clientY })}>
      Replace…
    </button>
  );
  const replaceMenu = menu && (
    <DropMenu
      x={menu.x}
      y={menu.y}
      sections={[
        {
          head: "Animate the look of",
          items: lumen.effects
            .filter((f) => f.id !== ANIMATE_ID && f.id !== STUDIO_ID)
            .map((f) => ({ label: f.name, disabled: lumen.animateReason(state.genomes[f.id]) ?? undefined, run: () => void lumen.animate(state.genomes[f.id], f.name) })),
        },
      ]}
      onClose={() => setMenu(null)}
    />
  );

  if (!look || !effect) {
    return (
      <section className="animate-section">
        <div className="section-head">
          <h3>Animation Forge</h3>
        </div>
        <div className="animate-look">
          <span className="name">This look can't be read</span>
          {replace}
        </div>
        {replaceMenu}
      </section>
    );
  }

  const moves = readMoves(genome);
  // As its own forge lists them: the main dials, then each group in order. The layers' eyes and
  // drift boxes ("-state") belong to Layer Forge's own section. The look's Loop length and Mode
  // are this forge's; a motion the CPU carries out (Dive) is listed with the others.
  const groups = new Map<string, ParamDef[]>();
  for (const def of effect.params) {
    if (def.kind === "text" || (def.cpu && !def.motion) || !applies(def, look.params) || def.group?.endsWith("-state")) continue;
    const g = def.group ?? "";
    groups.set(g, [...(groups.get(g) ?? []), def]);
  }
  const setDial = (key: string, v: ParamValue) => lumen.setAnimateLook({ ...look, params: { ...look.params, [key]: v } }, `look:${key}`);

  return (
    <section className="animate-section">
      <div className="section-head">
        <h3>Animation Forge</h3>
      </div>
      <div className="animate-look">
        <div className="thumb">
          <GenomeCanvas genome={look} maxPixels={128} priority={30} pictureEdge={256} />
        </div>
        <span className="name">{(genome.params.name as string) || effect.name}</span>
        {replace}
      </div>
      {[...groups].map(([g, defs]) => (
        <div className="animate-group" key={g || "main"}>
          {g && <h4>{title(g, effect)}</h4>}
          {defs.map((def) => (
            <Dial
              key={def.key}
              def={def}
              effect={effect}
              look={look}
              mv={moves[def.key] ?? null}
              locked={locks.includes(`move:${def.key}`)}
              onDial={setDial}
              onMove={(mv, field) => lumen.setMove(def.key, mv, field && `move:${def.key}:${field}`)}
              onLock={() => dispatch({ type: "toggleLock", key: `move:${def.key}` })}
            />
          ))}
        </div>
      ))}
      {replaceMenu}
    </section>
  );
}

interface DialProps {
  def: ParamDef;
  effect: EffectDef;
  look: Genome;
  mv: Motion | null;
  locked: boolean;
  onDial: (key: string, v: ParamValue) => void;
  /** field names the slider being dragged, so its edits merge into one undo step. */
  onMove: (mv: Motion | null, field?: string) => void;
  onLock: () => void;
}

/** One dial of the look, as its forge shows it, and how it moves. */
function Dial({ def, effect, look, mv, locked, onDial, onMove, onLock }: DialProps) {
  const movable = canMove(def);
  // A forge's own speeds have no motion of their own, but the ring varies them: they lock too.
  const lockable = movable ? !!mv : !!def.motion;
  const shape = mv?.shape ?? STILL;
  const slider = (field: "amount" | "speed" | "offset", label: string, min: number, max: number, step: number) => (
    <label className="motion-slider">
      <span>{label}</span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={mv![field]}
        aria-label={`${label} of ${def.label}`}
        onChange={(e) => onMove({ ...mv!, [field]: parseFloat(e.target.value) }, field)}
      />
      <span className="val">{field === "speed" ? `×${mv![field]}` : mv![field].toFixed(2)}</span>
    </label>
  );
  return (
    <div className={`animate-dial ${mv ? "moving" : ""} ${locked ? "locked" : ""}`}>
      <ParamPanel effect={{ ...effect, params: [def] }} params={look.params} locks={[]} noLocks group={def.group} onChange={onDial} onToggleLock={() => {}} />
      {(movable || lockable) && (
        <div className="motion-row">
          {movable && (
            <select
              aria-label={`Shape of ${def.label}`}
              value={shape}
              onChange={(e) => {
                const s = parseInt(e.target.value);
                onMove(s === STILL ? null : { shape: s, amount: mv?.amount ?? 0.3, speed: mv?.speed ?? 1, offset: mv?.offset ?? 0 });
              }}
            >
              {[STILL, ...shapesFor(def)].map((s) => (
                <option key={s} value={s}>
                  {SHAPES[s]}
                </option>
              ))}
            </select>
          )}
          {lockable && (
            <button className={`lock ${locked ? "on" : ""}`} onClick={onLock} title={locked ? "Locked: the ring leaves this motion alone" : "Lock this motion against the ring"} aria-pressed={locked}>
              <LockIcon closed={locked} />
            </button>
          )}
        </div>
      )}
      {mv && (
        <div className="motion-controls">
          {shape !== CYCLE && slider("amount", "Amount", 0, 1, 0.01)}
          {slider("speed", "Speed", -4, 4, 0.25)}
          {shape !== CYCLE && slider("offset", "Offset", 0, 1, 0.01)}
        </div>
      )}
    </div>
  );
}

