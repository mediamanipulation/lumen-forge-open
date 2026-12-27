import { useRef, useState } from "react";
import {
  hexToRgb,
  PALETTES,
  randomGradient,
  reverseGradient,
  rgbToHex,
  sampleGradient,
  spreadGradient,
  toCss,
} from "../engine/gradient";
import type { Gradient } from "../engine/types";
import { DiceIcon, LockIcon } from "./icons";

interface Props {
  gradient: Gradient;
  locked: boolean;
  onChange: (g: Gradient, key?: string) => void;
  onToggleLock: () => void;
}

const REMOVE_DISTANCE = 44; // px dragged below the bar to tear a stop off

export function GradientEditor({ gradient, locked, onChange, onToggleLock }: Props) {
  const barRef = useRef<HTMLDivElement>(null);
  const [sel, setSel] = useState(0);
  const [tearing, setTearing] = useState<number | null>(null);
  const stops = gradient.stops;
  const selIdx = Math.min(sel, stops.length - 1);
  const selected = stops[selIdx];

  const posFromX = (x: number) => {
    const r = barRef.current!.getBoundingClientRect();
    return Math.min(1, Math.max(0, (x - r.left) / r.width));
  };

  const addAt = (clientX: number) => {
    const pos = posFromX(clientX);
    const next = { stops: [...stops, { pos, color: sampleGradient(gradient, pos) }] };
    setSel(next.stops.length - 1);
    onChange(next);
  };

  const startDrag = (i: number, e: React.PointerEvent) => {
    e.stopPropagation();
    e.preventDefault();
    setSel(i);
    const target = e.currentTarget as HTMLElement;
    target.setPointerCapture(e.pointerId);
    const barBottom = barRef.current!.getBoundingClientRect().bottom;
    let current = gradient;
    const move = (ev: PointerEvent) => {
      const tear = stops.length > 2 && ev.clientY - barBottom > REMOVE_DISTANCE;
      setTearing(tear ? i : null);
      current = { stops: current.stops.map((s, k) => (k === i ? { ...s, pos: posFromX(ev.clientX) } : s)) };
      onChange(current, "grad-drag");
    };
    const up = (ev: PointerEvent) => {
      target.removeEventListener("pointermove", move);
      target.removeEventListener("pointerup", up);
      target.removeEventListener("pointercancel", up);
      setTearing(null);
      if (stops.length > 2 && ev.clientY - barBottom > REMOVE_DISTANCE) {
        onChange({ stops: current.stops.filter((_, k) => k !== i) }, "grad-drag");
        setSel(0);
      }
    };
    target.addEventListener("pointermove", move);
    target.addEventListener("pointerup", up);
    target.addEventListener("pointercancel", up);
  };

  const update = (patch: Partial<(typeof stops)[number]>, key: string) =>
    onChange({ stops: stops.map((s, k) => (k === selIdx ? { ...s, ...patch } : s)) }, key);

  return (
    <section className="grad-editor">
      <div className="section-head">
        <h3>Gradient</h3>
        <div className="tools">
          <button className="icon-btn" onClick={() => onChange(randomGradient())} title="Random palette">
            <DiceIcon />
          </button>
          <button className="icon-btn txt" onClick={() => onChange(reverseGradient(gradient))} title="Reverse">
            ⇄
          </button>
          <button className="icon-btn txt" onClick={() => onChange(spreadGradient(gradient))} title="Space stops evenly">
            ⋯
          </button>
          <button className={`icon-btn lock ${locked ? "on" : ""}`} onClick={onToggleLock} title={locked ? "Colors locked against mutation" : "Lock colors against mutation"} aria-pressed={locked}>
            <LockIcon closed={locked} />
          </button>
        </div>
      </div>
      <div className="grad-bar-wrap">
        <div ref={barRef} className="grad-bar" style={{ background: toCss(gradient) }} onPointerDown={(e) => addAt(e.clientX)} title="Click to add a color stop" />
        <div className="stops">
          {stops.map((s, i) => (
            <button
              key={i}
              className={`stop ${i === selIdx ? "sel" : ""} ${tearing === i ? "tear" : ""}`}
              style={{ left: `${s.pos * 100}%`, ["--c" as string]: rgbToHex(s.color) }}
              onPointerDown={(e) => startDrag(i, e)}
              aria-label={`Color stop ${i + 1}`}
            />
          ))}
        </div>
      </div>
      {selected && (
        <div className="stop-edit">
          <input type="color" value={rgbToHex(selected.color)} onChange={(e) => update({ color: hexToRgb(e.target.value) }, "grad-color")} aria-label="Stop color" />
          <label>
            Position
            <input
              type="number"
              min={0}
              max={100}
              step={1}
              value={Math.round(selected.pos * 100)}
              onChange={(e) => update({ pos: Math.min(1, Math.max(0, parseFloat(e.target.value) / 100 || 0)) }, "grad-pos")}
            />
            %
          </label>
          <button className="small" disabled={stops.length <= 2} onClick={() => { onChange({ stops: stops.filter((_, k) => k !== selIdx) }); setSel(0); }}>
            Remove
          </button>
        </div>
      )}
      <p className="hint">Click the bar to add a stop · drag a stop down to remove it</p>
      <div className="palettes">
        {PALETTES.map((p) => (
          <button key={p.name} className="palette" style={{ background: toCss(p.gradient) }} title={p.name} aria-label={`Palette: ${p.name}`} onClick={() => onChange(p.gradient)} />
        ))}
      </div>
    </section>
  );
}
