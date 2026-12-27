import { useCallback, useEffect, useRef } from "react";
import type { CSSProperties } from "react";
import { DEVICE } from "../device";
import { EFFECTS } from "../effects";
import { materialOf } from "../effects/fluid";
import type { FluidHost } from "../engine/fluidHost";
import { materialKey } from "../engine/material";
import { clockFor, moves } from "../engine/motion";
import { playback } from "../engine/playback";
import { stirSource } from "../engine/picture";
import type { EffectDef, Genome, NavContext, ParamValues } from "../engine/types";
import { GenomeCanvas } from "./GenomeCanvas";
import { PlayButton } from "./PlayButton";
import { TimeBar } from "./TimeBar";
import { flowHostFor, fluidHost, useFlowVersion } from "./useFluidHost";

/** px a press moves before it becomes a stroke, so a second finger landing first makes a pinch. */
const STIR_SLOP = 4;

interface Props {
  effect: EffectDef;
  genome: Genome;
  /** The Format's width / height. The fluid's grid follows it rather than the view's own
   *  shape, so a stir replays the same at any window size. */
  aspect: number;
  onNav: (patch: Partial<ParamValues>) => void;
  /** For effects that stir: the new stir log after each stroke. */
  onStir?: (stir: string) => void;
  /** A right-click on the image, at client (x, y): the picture menu. */
  onPictureMenu?: (x: number, y: number) => void;
  /** What gestures act on besides the look: Layer Forge's selected layer. */
  navContext?: NavContext;
  /** Play / Pause (docs/animation.md): shows the Play button. */
  onPlay?: () => void;
  /** True while the full-screen viewer covers it: nothing is drawn. */
  paused?: boolean;
  className?: string;
  style?: CSSProperties;
}

/** The main image, with direct manipulation. Shared by the desktop and phone layouts. */
export function MainImage({ effect, genome, aspect, onNav, onStir, onPictureMenu, navContext, onPlay, paused, className, style }: Props) {
  const centerRef = useRef<HTMLDivElement>(null);
  // Strokes go to an effect that stirs; the flow is shown for a picture of one too.
  const host = fluidHost(effect);
  const flowHost = flowHostFor(genome);
  const stirred = stirSource(genome, EFFECTS);
  // Redraw at the simulation's pace while it plays or records.
  const liveVersion = useFlowVersion(flowHost, "live");
  const latest = useRef({ genome, onNav, effect, host, flowHost, stirred, aspect, onPictureMenu, navContext });
  latest.current = { genome, onNav, effect, host, flowHost, stirred, aspect, onPictureMenu, navContext };
  // Where strokes go, from the last render of a stirring effect: a stroke cut short by a
  // switch of effect ends after the switch, and belongs to the effect it stirred.
  const commit = useRef(onStir);
  if (effect.stirs) commit.current = onStir;
  const stroke = useRef<{ id: number; host: FluidHost } | null>(null);
  const target = useRef<{ stir: string; material: string; aspect: number } | null>(null);

  /** Shows the stir of the genome (or of the Fluid Lab picture it holds) in the live simulation,
   *  when it, the material (its materialKey) or the aspect has changed. Never during a stroke:
   *  the host would hold that target until the stroke ends, then replay the stroke away. */
  const sync = useCallback(() => {
    const { stirred, flowHost, aspect } = latest.current;
    if (!flowHost || !stirred || stroke.current) return;
    const stir = String(stirred.params.stir ?? ""), m = materialOf(stirred.params), material = materialKey(m);
    const t = target.current;
    if (t && t.stir === stir && t.material === material && t.aspect === aspect) return;
    target.current = { stir, material, aspect };
    flowHost.setTarget(stir, m, aspect);
  }, []);

  const stir = String(stirred?.params.stir ?? ""), material = stirred ? materialKey(materialOf(stirred.params)) : "";
  useEffect(sync, [sync, flowHost, stir, material, aspect]);

  // Direct manipulation of the main view. One pointer drags (pan, or a stroke for effects
  // that stir); two pointers pinch (zoom about their midpoint, and pan with it); the wheel
  // zooms on desktop. A change of effect ends the gesture.
  useEffect(() => {
    const el = centerRef.current!;
    const pts = new Map<number, { x: number; y: number }>();
    let pinch: { d: number; mx: number; my: number } | null = null;
    let pinched = false; // two pointers were down: no stroke until all are up

    const aspectAt = (cx: number, cy: number): [number, number] => {
      const r = el.getBoundingClientRect();
      return [((cx - r.left) / r.width - 0.5) * (r.width / r.height), 0.5 - (cy - r.top) / r.height];
    };
    const uvAt = (cx: number, cy: number): [number, number] => {
      const r = el.getBoundingClientRect();
      return [(cx - r.left) / r.width, 1 - (cy - r.top) / r.height];
    };
    // Several pointer events can arrive before React re-renders, so keep the newest
    // params locally instead of reading stale props between them.
    const apply = (patch: Partial<ParamValues>) => {
      const cur = latest.current;
      const params = { ...cur.genome.params, ...patch } as ParamValues;
      latest.current = { ...cur, genome: { ...cur.genome, params } };
      cur.onNav(patch);
    };
    // Gestures act on the moment shown: mid-dive a drag follows the pointer (docs/animation.md).
    const navCtx = (): NavContext => {
      const { genome, navContext } = latest.current;
      return { ...navContext, clock: clockFor(genome, playback.time()) };
    };
    const pinchState = () => {
      const [a, b] = [...pts.values()];
      return { d: Math.hypot(a.x - b.x, a.y - b.y), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 };
    };
    // The host has no cancel, so every way a stroke can stop commits it.
    const endStroke = () => {
      const s = stroke.current;
      if (!s) return;
      stroke.current = null;
      const log = s.host.endStroke();
      // A new log changes the genome, which syncs the host to it (a no-op: it already plays it).
      if (log !== null && commit.current) commit.current(log);
      else sync();
    };

    const down = (e: PointerEvent) => {
      // A second pointer is ignored while stirring; the right button opens the picture menu. Play
      // and the time bar have presses of their own.
      if (e.button === 2 || !latest.current.effect.nav || stroke.current || (e.target as Element).closest?.(".no-nav")) return;
      el.setPointerCapture(e.pointerId);
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size === 2) {
        pinch = pinchState();
        pinched = true;
      }
      el.classList.add("dragging");
    };
    const move = (e: PointerEvent) => {
      const prev = pts.get(e.pointerId);
      if (!prev) return;
      const { effect, genome, host } = latest.current;
      const ctx = navCtx();
      if (stroke.current) {
        stroke.current.host.movePointer(...uvAt(e.clientX, e.clientY));
        return;
      }
      const h = el.clientHeight;
      if (pts.size === 1 && effect.stirs) {
        // The press stays where it went down until it moves far enough to be a stroke.
        if (host && !pinched && Math.hypot(e.clientX - prev.x, e.clientY - prev.y) > STIR_SLOP) {
          stroke.current = { id: e.pointerId, host };
          host.beginStroke(...uvAt(prev.x, prev.y), genome.params.brush as number);
          host.movePointer(...uvAt(e.clientX, e.clientY));
        }
        return;
      }
      if (pts.size === 1) {
        const dx = (e.clientX - prev.x) / h;
        const dy = -(e.clientY - prev.y) / h; // shader y points up
        pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if ((dx || dy) && effect.nav?.pan) apply(effect.nav.pan(genome.params, dx, dy, ctx));
        return;
      }
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size !== 2 || !pinch) return;
      const next = pinchState();
      let params = genome.params;
      if (effect.nav?.pan) {
        params = { ...params, ...effect.nav.pan(params, (next.mx - pinch.mx) / h, -(next.my - pinch.my) / h, ctx) } as typeof params;
      }
      if (effect.nav?.zoom && pinch.d > 0 && next.d > 0) {
        params = { ...params, ...effect.nav.zoom(params, next.d / pinch.d, aspectAt(next.mx, next.my), ctx) } as typeof params;
      }
      pinch = next;
      apply(params);
    };
    const release = (id: number) => {
      if (stroke.current?.id === id) endStroke();
      pts.delete(id);
      pinch = pts.size === 2 ? pinchState() : null;
      if (!pts.size) {
        pinched = false;
        el.classList.remove("dragging");
      }
    };
    const up = (e: PointerEvent) => release(e.pointerId);
    // A stroke ends when another window takes the focus, as its pointer may never come up here.
    const blur = () => {
      if (stroke.current) release(stroke.current.id);
    };
    const wheel = (e: WheelEvent) => {
      const { effect, genome } = latest.current;
      if (!effect.nav?.zoom) return;
      e.preventDefault();
      const delta = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
      apply(effect.nav.zoom(genome.params, Math.exp(-delta * 0.0015), aspectAt(e.clientX, e.clientY), navCtx()));
    };
    const menu = (e: MouseEvent) => {
      const open = latest.current.onPictureMenu;
      if (!open) return;
      e.preventDefault();
      if (!stroke.current) open(e.clientX, e.clientY);
    };
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    el.addEventListener("lostpointercapture", up);
    el.addEventListener("wheel", wheel, { passive: false });
    el.addEventListener("contextmenu", menu);
    window.addEventListener("blur", blur);
    return () => {
      el.removeEventListener("contextmenu", menu);
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
      el.removeEventListener("lostpointercapture", up);
      el.removeEventListener("wheel", wheel);
      window.removeEventListener("blur", blur);
      endStroke();
      el.classList.remove("dragging");
    };
  }, [effect, sync]);

  const full = !!host?.full;
  const hint = full
    ? "Stir log full · Clear stir to start over"
    : effect.nav && (DEVICE.touch ? effect.nav.hint.replace("scroll", "pinch") : effect.nav.hint);

  return (
    <div className={["center", className].filter(Boolean).join(" ")} ref={centerRef} style={style}>
      <GenomeCanvas genome={genome} priority={0} maxPixels={DEVICE.centerPixels} version={liveVersion} fps={Infinity} paused={paused} />
      {hint && <div className={full ? "nav-hint full" : "nav-hint"}>{hint}</div>}
      {moves(genome, EFFECTS) && <TimeBar genome={genome} />}
      {onPlay && <PlayButton onToggle={onPlay} />}
    </div>
  );
}
