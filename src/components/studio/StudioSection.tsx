import { useMemo } from "react";
import { EFFECT_LIST, EFFECTS } from "../../effects";
import { parseSource } from "../../engine/picture";
import {
  after,
  BLENDS,
  clipOf,
  clipRefusal,
  CUT,
  DIRECTIONS,
  duration,
  MAX_SECONDS,
  MAX_TRANSITION,
  MIN_CLIP,
  moveClip,
  PUSH,
  setClip,
  SPEED_MAX,
  SPEED_MIN,
  TRANSITIONS,
  WIPE,
  type Clip,
  type Transition,
} from "../../engine/studio";
import type { Lumen } from "../../useLumen";
import { GenomeCanvas } from "../GenomeCanvas";
import { clockText } from "./actions";

/** A number box that takes seconds. */
function Seconds({ id, label, value, min, max, onChange }: { id: string; label: string; value: number; min: number; max: number; onChange: (v: number) => void }) {
  return (
    <div className="param studio-num">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        type="number"
        min={min}
        max={max}
        step={0.1}
        value={+value.toFixed(2)}
        onChange={(e) => {
          const v = parseFloat(e.target.value);
          if (Number.isFinite(v)) onChange(Math.min(max, Math.max(min, v)));
        }}
      />
      <span className="val">s</span>
    </div>
  );
}

function Slider({
  id,
  label,
  value,
  min,
  max,
  step,
  text,
  onChange,
}: {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  text: string;
  onChange: (v: number) => void;
}) {
  return (
    <div className="param">
      <div className="param-head">
        <label htmlFor={id}>{label}</label>
        <span className="val">{text}</span>
      </div>
      <input id={id} type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(parseFloat(e.target.value))} />
    </div>
  );
}

/** How a clip arrives or leaves: the kind, how long it takes, and which way it moves. */
function TransitionRows({ id, label, value, max, note, onChange }: { id: string; label: string; value: Transition; max: number; note?: string; onChange: (t: Transition) => void }) {
  const top = Math.max(0.1, Math.min(MAX_TRANSITION, max));
  return (
    <>
      <div className="param">
        <div className="param-head">
          <label htmlFor={id}>{label}</label>
        </div>
        <select id={id} value={value.kind} onChange={(e) => onChange({ ...value, kind: parseInt(e.target.value) })}>
          {TRANSITIONS.map((t, i) => (
            <option key={t} value={i}>
              {t}
            </option>
          ))}
        </select>
      </div>
      {note && value.kind !== CUT && <p className="hint">{note}</p>}
      {value.kind !== CUT && !note && (
        <Slider
          id={`${id}-dur`}
          label={`${label} for`}
          value={Math.min(value.dur, top)}
          min={0.1}
          max={top}
          step={0.1}
          text={`${Math.min(value.dur, top).toFixed(1)} s`}
          onChange={(dur) => onChange({ ...value, dur })}
        />
      )}
      {(value.kind === WIPE || value.kind === PUSH) && !note && (
        <div className="param">
          <div className="param-head">
            <label>{label} moving</label>
          </div>
          <div className="seg" role="radiogroup" aria-label={`${label} moving`}>
            {DIRECTIONS.map((d, i) => (
              <button key={d} role="radio" aria-checked={value.dir === i} className={value.dir === i ? "on" : ""} onClick={() => onChange({ ...value, dir: i })}>
                {d}
              </button>
            ))}
          </div>
        </div>
      )}
    </>
  );
}

/** The selected clip's settings. */
function ClipPanel({ lumen, clip }: { lumen: Lumen; clip: Clip }) {
  const { timeline, setTimeline, state, openLook, setNote, aspect } = lumen;
  const look = useMemo(() => parseSource(clip.look, EFFECTS), [clip.look]);
  const forge = look ? EFFECT_LIST.find((e) => e.id === look.effect) : undefined;
  const set = (patch: Parameters<typeof setClip>[2], field: string) => setTimeline(setClip(timeline, clip.id, patch), `clip:${clip.id}:${field}`);
  const covered = after(timeline, clip)?.tin.kind !== undefined && after(timeline, clip)!.tin.kind !== CUT;
  const take = () => {
    if (!forge) return;
    const next = state.genomes[forge.id];
    const why = clipRefusal(timeline, next, EFFECTS, clip.id);
    if (why) return setNote(why);
    setTimeline(setClip(timeline, clip.id, { look: JSON.stringify(next) }));
  };
  return (
    <section className="studio-clip">
      <div className="section-head">
        <h3>Clip</h3>
        <span className="hint">Track {clip.track + 1}</span>
      </div>
      <div className="studio-clip-top">
        <div className="studio-clip-thumb" style={{ aspectRatio: `${aspect.w / aspect.h}` }}>
          {look && <GenomeCanvas genome={look} priority={20} maxPixels={160} pictureEdge={256} />}
        </div>
        <div className="studio-clip-name">
          <label htmlFor="clip-name">Name</label>
          <input id="clip-name" type="text" value={clip.name} maxLength={60} onChange={(e) => set({ name: e.target.value }, "name")} />
        </div>
      </div>
      <div className="params">
        <Seconds
          id="clip-start"
          label="Starts at"
          value={clip.start}
          min={0}
          max={MAX_SECONDS - clip.dur}
          onChange={(v) => setTimeline(moveClip(timeline, clip.id, v, clip.track), `clip:${clip.id}:start`)}
        />
        <Seconds id="clip-dur" label="Length" value={clip.dur} min={MIN_CLIP} max={MAX_SECONDS - clip.start} onChange={(v) => set({ dur: v }, "dur")} />
        <Slider id="clip-speed" label="Speed" value={clip.speed} min={SPEED_MIN} max={SPEED_MAX} step={0.05} text={`${clip.speed.toFixed(2)}×`} onChange={(speed) => set({ speed }, "speed")} />
        <Seconds id="clip-offset" label="Look starts at" value={clip.offset} min={-3600} max={3600} onChange={(offset) => set({ offset }, "offset")} />
        <Slider id="clip-opacity" label="Opacity" value={clip.opacity} min={0} max={1} step={0.01} text={clip.opacity.toFixed(2)} onChange={(opacity) => set({ opacity }, "opacity")} />
        <div className="param">
          <div className="param-head">
            <label htmlFor="clip-blend">Blend</label>
          </div>
          <select id="clip-blend" value={clip.mode} onChange={(e) => set({ mode: parseInt(e.target.value) }, "mode")}>
            {BLENDS.map((b, i) => (
              <option key={b} value={i}>
                {b}
              </option>
            ))}
          </select>
        </div>
        <TransitionRows id="clip-in" label="Arrives" value={clip.tin} max={clip.dur} onChange={(tin) => set({ tin }, "tin")} />
        <TransitionRows
          id="clip-out"
          label="Leaves"
          value={clip.tout}
          max={clip.dur}
          note={covered ? "The next clip's own arrival takes over here." : undefined}
          onChange={(tout) => set({ tout }, "tout")}
        />
      </div>
      {forge && look && (
        <div className="studio-clip-look">
          <button className="small" onClick={() => openLook(look)} title={`Work on this look in ${forge.name}; then come back and take it`}>
            Open in {forge.name}
          </button>
          <button className="small" onClick={take} title={`Replace this clip's look with ${forge.name}'s current look`}>
            Take {forge.name}'s look
          </button>
        </div>
      )}
    </section>
  );
}

/** Studio Forge's panel (docs/studio.md): the timeline's summary, and the selected clip. */
export function StudioSection({ lumen }: { lumen: Lumen }) {
  const { timeline, selectedClip } = lumen;
  const clip = clipOf(timeline, selectedClip);
  const total = duration(timeline);
  return (
    <>
      <section>
        <div className="section-head">
          <h3>Studio Forge</h3>
          <span className="hint">{lumen.effect.blurb}</span>
        </div>
        <p className="studio-summary">
          {timeline.clips.length} clip{timeline.clips.length === 1 ? "" : "s"} · {clockText(total)} of {clockText(MAX_SECONDS)}
        </p>
        <p className="hint">Drag a clip to move it, or to another track. Drag its ends to make it longer or shorter. Higher tracks cover lower ones.</p>
        <p className="hint">To make the video: Export, then Video, then 1 loop. One loop is the whole timeline.</p>
      </section>
      {clip ? (
        <ClipPanel lumen={lumen} clip={clip} key={clip.id} />
      ) : (
        <section>
          <div className="section-head">
            <h3>Clip</h3>
          </div>
          <p className="hint">Click a clip to set its length, speed, blend and how it arrives and leaves.</p>
        </section>
      )}
    </>
  );
}
