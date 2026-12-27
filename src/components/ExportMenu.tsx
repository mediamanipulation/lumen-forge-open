import { useEffect, useRef, useState } from "react";
import { playback } from "../engine/playback";
import { getRenderer } from "../engine/scheduler";
import { noteExport } from "../testHook";
import type { Genome } from "../engine/types";
import type { ExportedMark } from "../library/looks";
import { canvasToPng, saveBytes } from "../platform";
import { DEVICE } from "../device";
import { ASPECTS } from "../state";
import { stillSize } from "../stills/plan";
import { exportName } from "./exportName";
import { GenomeCanvas } from "./GenomeCanvas";
import { ExportIcon } from "./icons";
import { useVideoExport, VideoPanel } from "./VideoPanel";

const EDGES = [1024, 2048, 4096, 8192];

interface Props {
  genome: Genome;
  /** A mutation to export instead of the main image, set from a ring tile's export button. */
  target: Genome | null;
  /** The target is a saved look: exported at its frame 0, as its card shows it, not the clock's. */
  frame0?: boolean;
  onClearTarget: () => void;
  aspect: number;
  /** The saved look the target is: a successful PNG export marks it exported. */
  lookId?: string | null;
  onExported?: (id: string, m: ExportedMark) => void;
  /** A batch of stills is running: Render PNG and the video button wait. */
  busy?: boolean;
  /** Told whenever a single export or video here starts or ends. */
  onBusy?: (b: boolean) => void;
  /** Each change (from 0) opens the popover, as a new target does: the viewer's ⬇ on the main image. */
  openNonce?: number;
}

export function ExportMenu({ genome: main, target, frame0 = false, onClearTarget, aspect, lookId = null, onExported, busy = false, onBusy, openNonce = 0 }: Props) {
  const genome = target ?? main;
  const mutation = !!target && !frame0;
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (target) setOpen(true);
  }, [target]);
  useEffect(() => {
    if (openNonce) setOpen(true);
  }, [openNonce]);
  const toggle = () => {
    if (open) onClearTarget();
    setOpen(!open);
  };
  const root = useRef<HTMLDivElement>(null);
  // Closes like the other menus: Esc, or a press anywhere outside. Esc is caught first and
  // marked handled, so the Library drawer behind doesn't close with it.
  useEffect(() => {
    if (!open) return;
    const close = () => {
      onClearTarget();
      setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      close();
    };
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) close();
    };
    window.addEventListener("keydown", onKey, true);
    window.addEventListener("pointerdown", onDown, true);
    return () => {
      window.removeEventListener("keydown", onKey, true);
      window.removeEventListener("pointerdown", onDown, true);
    };
  }, [open, onClearTarget]);
  const [edge, setEdge] = useState(4096);
  const [progress, setProgress] = useState<number | null>(null);
  const [msg, setMsg] = useState("");
  const [tab, setTab] = useState<"image" | "video">("image");
  const video = useVideoExport();
  const working = progress !== null || video.progress !== null;
  useEffect(() => onBusy?.(working), [working, onBusy]);
  useEffect(() => () => onBusy?.(false), [onBusy]);

  const a = ASPECTS[aspect];
  const [w, h] = stillSize(edge, a);
  // Big stacks of pictures are drawn smaller to fit in GPU memory (docs/layers.md).
  const fit = open ? getRenderer()?.exportPictureScale(genome, [w, h]) : undefined;

  const run = async () => {
    const r = getRenderer();
    if (!r) return;
    setMsg("");
    setProgress(0);
    const markId = lookId;
    try {
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const t = frame0 ? 0 : playback.time();
      noteExport(t);
      await r.renderTiled(canvas, genome, setProgress, t);
      setMsg("Encoding PNG…");
      const png = await canvasToPng(canvas);
      const ok = await saveBytes(exportName(genome, "png", mutation), png, "PNG image", "png");
      setMsg(ok ? `Saved ${w}×${h}` : "Cancelled");
      if (ok && markId) onExported?.(markId, { at: Date.now(), edge, type: "png", aspect });
    } catch (e) {
      setMsg(`Export failed: ${e instanceof Error ? e.message : e}`);
    } finally {
      setProgress(null);
    }
  };

  return (
    <div className="export" ref={root}>
      <button className="primary" onClick={toggle} aria-expanded={open}>
        <ExportIcon /> Export
      </button>
      {open && (
        <div className="popover" role="dialog" aria-label={tab === "image" ? "Export image" : "Export video"}>
          {target && (
            <div className="export-target" style={{ ["--a" as string]: a.w / a.h }}>
              <GenomeCanvas genome={target} priority={0} maxPixels={480} className="preview" fps={frame0 ? 0 : 30} />
              <p className="hint">Exporting this look. The main image stays as it is.</p>
              <button className="small" onClick={onClearTarget} disabled={progress !== null}>
                Use main image
              </button>
            </div>
          )}
          <div className="seg export-tabs" role="tablist">
            {(["image", "video"] as const).map((k) => (
              <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? "on" : ""} onClick={() => setTab(k)}>
                {k === "image" ? "Image" : "Video"}
              </button>
            ))}
          </div>
          {tab === "video" ? (
            <VideoPanel genome={genome} aspect={a} mutation={mutation} job={video} busy={progress !== null || busy} canSave={DEVICE.canSaveFiles} />
          ) : (
            <>
              <label>Long edge</label>
              <div className="seg">
                {EDGES.map((e) => (
                  <button key={e} className={edge === e ? "on" : ""} onClick={() => setEdge(e)}>
                    {e >= 1024 ? `${e / 1024}K` : e}
                  </button>
                ))}
              </div>
              <p className="dims">
                {w} × {h} px · {a.label}
              </p>
              {fit && fit.scale < 1 && <p className="hint">Layers are drawn at {fit.edge} px to fit in GPU memory</p>}
              {!DEVICE.canSaveFiles ? (
                <p className="hint">This preview runs in a sandbox that can't save files. Export works in the Windows app or a regular browser tab.</p>
              ) : progress !== null ? (
                <div className="progress">
                  <div style={{ width: `${Math.round(progress * 100)}%` }} />
                </div>
              ) : (
                <button className="primary wide" onClick={run} disabled={video.progress !== null || busy} title={busy ? "Stills are being exported" : undefined}>
                  Render PNG
                </button>
              )}
              {msg && <p className="hint">{msg}</p>}
            </>
          )}
        </div>
      )}
    </div>
  );
}
