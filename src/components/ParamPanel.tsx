import { hexToRgb, rgbToHex } from "../engine/gradient";
import { applies } from "../engine/mutate";
import type { EffectDef, ParamDef, ParamValues, RGB } from "../engine/types";
import { LockIcon } from "./icons";

interface Props {
  effect: EffectDef;
  params: ParamValues;
  locks: string[];
  onChange: (key: string, value: ParamValues[string]) => void;
  onToggleLock: (key: string) => void;
  /** Shows the params of this group (ParamDef.group); by default, those of none. */
  group?: string;
  /** No lock buttons: for a layer's own dials, which mutation doesn't lock (docs/layers.md). */
  noLocks?: boolean;
}

function fmt(def: Extract<ParamDef, { kind: "range" }>, v: number) {
  if (def.step && def.step >= 1) return String(Math.round(v));
  const span = def.max - def.min;
  return v.toFixed(span > 20 ? 1 : span > 2 ? 2 : 3);
}

/** A sqrt-curve slider's position u as the dial's value, on its step. */
function curved(def: Extract<ParamDef, { kind: "range" }>, u: number): number {
  const v = def.min + (def.max - def.min) * u * u;
  const step = def.step ?? 0;
  return step ? Math.min(def.max, Math.max(def.min, Math.round((v - def.min) / step) * step + def.min)) : v;
}

export function ParamPanel({ effect, params, locks, onChange, onToggleLock, group, noLocks }: Props) {
  return (
    <div className="params">
      {effect.params.map((def) => {
        if (def.kind === "text" || def.group !== group || !applies(def, params)) return null;
        const v = params[def.key] ?? def.default;
        const locked = locks.includes(def.key);
        return (
          <div className={`param ${locked ? "locked" : ""}`} key={def.key}>
            <div className="param-head">
              <label htmlFor={`p-${def.key}`}>{def.label}</label>
              {def.kind === "range" && <span className="val">{fmt(def, v as number)}</span>}
              {!def.nav && !def.keep && !noLocks && (
                <button
                  className={`lock ${locked ? "on" : ""}`}
                  onClick={() => onToggleLock(def.key)}
                  title={locked ? "Locked: mutations leave this alone" : "Lock against mutation"}
                  aria-pressed={locked}
                >
                  <LockIcon closed={locked} />
                </button>
              )}
            </div>
            {def.kind === "range" && !def.curve && (
              <input
                id={`p-${def.key}`}
                type="range"
                min={def.min}
                max={def.max}
                step={def.step ?? (def.max - def.min) / 1000}
                value={v as number}
                onChange={(e) => onChange(def.key, parseFloat(e.target.value))}
              />
            )}
            {def.kind === "range" && def.curve === "sqrt" && (
              // The slider's position is the square root of the share of the range.
              <input
                id={`p-${def.key}`}
                type="range"
                min={0}
                max={1}
                step={0.001}
                value={Math.sqrt(Math.max(0, ((v as number) - def.min) / (def.max - def.min)))}
                onChange={(e) => onChange(def.key, curved(def, parseFloat(e.target.value)))}
              />
            )}
            {def.kind === "choice" &&
              (def.options.length <= 4 ? (
                <div className="seg" role="radiogroup">
                  {def.options.map((o, i) => (
                    <button key={o} role="radio" aria-checked={v === i} className={v === i ? "on" : ""} onClick={() => onChange(def.key, i)}>
                      {o}
                    </button>
                  ))}
                </div>
              ) : (
                <select id={`p-${def.key}`} value={v as number} onChange={(e) => onChange(def.key, parseInt(e.target.value))}>
                  {def.options.map((o, i) => (
                    <option key={o} value={i}>
                      {o}
                    </option>
                  ))}
                </select>
              ))}
            {def.kind === "color" && (
              <input id={`p-${def.key}`} type="color" value={rgbToHex(v as RGB)} onChange={(e) => onChange(def.key, hexToRgb(e.target.value))} />
            )}
          </div>
        );
      })}
    </div>
  );
}
