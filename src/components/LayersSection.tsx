import { useState } from "react";
import "./alien.css";
import "./layers.css";
import { EFFECTS } from "../effects";
import { QUICK_MATERIALS, QUICK_NAMES, quickMaterialOf, withQuickMaterial } from "../effects/quickMaterials";
import { JOBS, layerSource, MATERIAL, MODES, slot, stackSize } from "../engine/layers";
import { stirSource } from "../engine/picture";
import type { Genome } from "../engine/types";
import { openImageFile } from "../platform";
import type { Lumen } from "../useLumen";
import { AddLayerMenu } from "./AddLayerMenu";
import { GenomeCanvas } from "./GenomeCanvas";
import { EyeIcon } from "./icons";
import { ParamPanel } from "./ParamPanel";
import { useImageMissing } from "./useImageMissing";
import { flowHostFor, useFlowVersion } from "./useFluidHost";

/** "Soft light · Bend": a layer's mode, and its job if it has one. */
export function layerMeta(g: Genome, k: number): string {
  const job = g.params[slot(k, "Job")] as number;
  return `${MODES[g.params[slot(k, "Mode")] as number] ?? ""}${job ? ` · ${JOBS[job]}` : ""}`;
}

interface RowProps {
  lumen: Lumen;
  k: number;
  dragging: number | null;
  onDrag: (k: number | null) => void;
}

/** One layer in the list: thumbnail, name, mode and job, and its eye (or Replace… for a missing
 *  image). Rows can be dragged onto one another to reorder. */
function LayerRow({ lumen, k, dragging, onDrag }: RowProps) {
  const { genome, aspect, selectedLayer, setSelectedLayer, setLayerShown, moveLayer, replaceLayerImage, setNote, images } = lumen;
  const source = layerSource(genome, k, EFFECTS);
  const missing = useImageMissing(images, source);
  const version = useFlowVersion(source && flowHostFor(source), "settled");
  const name = source ? String(genome.params[slot(k, "Name")] || EFFECTS[source.effect]?.name) : "Can't be read";
  const shown = genome.params[slot(k, "Show")] !== 0;
  const on = selectedLayer === k;
  const n = stackSize(genome);
  const replace = async () => {
    const file = await openImageFile();
    if (!file) return;
    const note = await replaceLayerImage(k, file);
    if (note) setNote(note);
  };
  return (
    <li
      className={`layer-row ${on ? "on" : ""} ${shown ? "" : "hidden"} ${dragging === k ? "dragging" : ""}`}
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData("text/x-lumen-layer", String(k));
        e.dataTransfer.effectAllowed = "move";
        onDrag(k);
      }}
      onDragEnd={() => onDrag(null)}
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes("text/x-lumen-layer")) e.preventDefault();
      }}
      onDrop={(e) => {
        const from = Number(e.dataTransfer.getData("text/x-lumen-layer"));
        if (!from) return;
        e.preventDefault();
        if (from !== k) moveLayer(from, k);
        onDrag(null);
      }}
    >
      <button className="layer-pick" onClick={() => setSelectedLayer(k)} aria-pressed={on}>
        <span className="layer-thumb" style={{ aspectRatio: `${aspect.w / aspect.h}` }}>
          {source && <GenomeCanvas genome={source} priority={50 + k} maxPixels={64} pictureEdge={256} version={version} />}
        </span>
        <span className="layer-text">
          <span className="layer-name">{name}</span>
          <span className="layer-meta">{missing ? "Image missing" : layerMeta(genome, k)}</span>
        </span>
      </button>
      {on && (
        <span className="layer-order">
          <button className="icon-btn" aria-label="Move up" title="Move up" disabled={k >= n} onClick={() => moveLayer(k, k + 1)}>
            ↑
          </button>
          <button className="icon-btn" aria-label="Move down" title="Move down" disabled={k <= 1} onClick={() => moveLayer(k, k - 1)}>
            ↓
          </button>
        </span>
      )}
      {missing ? (
        <button className="small" onClick={replace}>
          Replace…
        </button>
      ) : (
        <button
          className={`icon-btn layer-eye ${shown ? "" : "off"}`}
          aria-label={`${shown ? "Hide" : "Show"} ${name}`}
          aria-pressed={!shown}
          title={shown ? "Hide this layer" : "Show this layer"}
          onClick={() => setLayerShown(k, !shown)}
        >
          <EyeIcon open={shown} />
        </button>
      )}
    </li>
  );
}

/** Layer Forge's stack (docs/layers.md): the layers top first, + Add, and the selected layer's
 *  settings, including a forge layer's own dials, changed in place. */
export function LayersSection({ lumen }: { lumen: Lumen }) {
  const { effect, genome, locks, dispatch, setParams, selectedLayer: k, removeLayer, setLayerSource } = lumen;
  const [dragging, setDragging] = useState<number | null>(null);
  const n = stackSize(genome);
  const source = k ? layerSource(genome, k, EFFECTS) : null;
  const forge = source && source.effect !== "image" ? EFFECTS[source.effect] : null;
  const name = source ? String(genome.params[slot(k, "Name")] || forge?.name) : "Can't be read";
  return (
    <section className="layers">
      <div className="section-head">
        <h3>Layers</h3>
        <AddLayerMenu lumen={lumen} />
      </div>
      {n === 0 && <p className="hint">Add an image, or any forge's look.</p>}
      <ol className="layer-list">
        {Array.from({ length: n }, (_, i) => n - i).map((i) => (
          <LayerRow key={i} lumen={lumen} k={i} dragging={dragging} onDrag={setDragging} />
        ))}
      </ol>
      {k > 0 && (
        <div className="layer-settings">
          <div className="layer-settings-head">{name}</div>
          {genome.params[slot(k, "Show")] === 0 ? (
            <p className="hint">Hidden: it neither shows nor does its job.</p>
          ) : (
            <>
            {genome.params[slot(k, "Job")] === MATERIAL && (
              <div className="quick-materials">
                <div className="seg" role="group" aria-label="Quick materials">
                  {QUICK_NAMES.map((name) => {
                    const on = quickMaterialOf(genome.params, k) === name;
                    return (
                      <button key={name} className={on ? "on" : ""} aria-pressed={on} onClick={() => lumen.setLook(withQuickMaterial(genome, k, name))}>
                        {QUICK_MATERIALS[name].label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
            <ParamPanel
              effect={effect}
              params={genome.params}
              locks={locks}
              group={`layer${k}`}
              onChange={(key, v) => setParams({ [key]: v }, `param:${key}`)}
              onToggleLock={(key) => dispatch({ type: "toggleLock", key })}
            />
            </>
          )}
          {forge && source && !stirSource(source, EFFECTS) && (
            <label className="toggle">
              <input type="checkbox" checked={genome.params[slot(k, "Drift")] === 1} onChange={(e) => setParams({ [slot(k, "Drift")]: e.target.checked ? 1 : 0 }, `param:${slot(k, "Drift")}`)} />
              Ring can change this layer
            </label>
          )}
          {forge && source && (
            <details className="layer-dials">
              <summary>{forge.name} dials</summary>
              <ParamPanel
                effect={forge}
                params={source.params}
                locks={[]}
                noLocks
                onChange={(key, v) => setLayerSource(k, { ...source, params: { ...source.params, [key]: v } }, `layer:${k}:${key}`)}
                onToggleLock={() => {}}
              />
            </details>
          )}
          <button className="small remove-layer" onClick={() => removeLayer(k)}>
            Remove layer
          </button>
        </div>
      )}
    </section>
  );
}
