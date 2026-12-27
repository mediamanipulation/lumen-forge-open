import { EFFECTS } from "../../effects";
import { LAYERS_ID, layerSource, slot, stackSize } from "../../engine/layers";
import { imageGenome } from "../../images/images";
import { openImageFile } from "../../platform";
import type { Lumen } from "../../useLumen";
import { GenomeCanvas } from "../GenomeCanvas";
import { EyeIcon } from "../icons";
import { layerMeta } from "../LayersSection";
import "../layers.css";
import { useImageMissing } from "../useImageMissing";

/** One layer in the phone's list; the selected one has ↑ ↓, the eye and ✕. */
function PhoneLayerRow({ lumen, k }: { lumen: Lumen; k: number }) {
  const { genome, aspect, selectedLayer, setSelectedLayer, moveLayer, setLayerShown, removeLayer, images } = lumen;
  const source = layerSource(genome, k, EFFECTS);
  const missing = useImageMissing(images, source);
  const name = source ? String(genome.params[slot(k, "Name")] || EFFECTS[source.effect]?.name) : "Can't be read";
  const shown = genome.params[slot(k, "Show")] !== 0;
  const on = selectedLayer === k;
  const n = stackSize(genome);
  return (
    <li className={`layer-row ${on ? "on" : ""} ${shown ? "" : "hidden"}`}>
      <button className="layer-pick" onClick={() => setSelectedLayer(k)} aria-pressed={on}>
        <span className="layer-thumb" style={{ aspectRatio: `${aspect.w / aspect.h}` }}>
          {source && <GenomeCanvas genome={source} priority={50 + k} maxPixels={64} pictureEdge={256} />}
        </span>
        <span className="layer-text">
          <span className="layer-name">{name}</span>
          <span className="layer-meta">{missing ? "Image missing" : layerMeta(genome, k)}</span>
        </span>
      </button>
      {on && (
        <span className="layer-order">
          <button className="icon-btn" aria-label="Move up" disabled={k >= n} onClick={() => moveLayer(k, k + 1)}>
            ↑
          </button>
          <button className="icon-btn" aria-label="Move down" disabled={k <= 1} onClick={() => moveLayer(k, k - 1)}>
            ↓
          </button>
          <button className={`icon-btn layer-eye ${shown ? "" : "off"}`} aria-label={`${shown ? "Hide" : "Show"} ${name}`} aria-pressed={!shown} onClick={() => setLayerShown(k, !shown)}>
            <EyeIcon open={shown} />
          </button>
          <button className="icon-btn" aria-label={`Remove ${name}`} onClick={() => removeLayer(k)}>
            ✕
          </button>
        </span>
      )}
    </li>
  );
}

/** Layer Forge on a phone (docs/layers.md, Phones): the stack without dials; the ring and
 *  Randomize explore the mixing, and the main image moves and pinches the selected layer. */
export function PhoneLayers({ lumen, notify }: { lumen: Lumen; notify: (text: string) => void }) {
  const { genome, state, effects, addLayer, addLayerReason, addImage } = lumen;
  const n = stackSize(genome);
  const imageReason = addLayerReason(imageGenome({ id: "img-x", name: "", w: 1, h: 1 }));
  const addPicked = async () => {
    const file = await openImageFile();
    if (!file) return;
    const note = await addImage(file, "layer");
    if (note) notify(note);
  };
  return (
    <section className="phone-layers">
      <h3>Layers</h3>
      {n === 0 && <p className="hint">Add an image, or any forge's look.</p>}
      <ol className="layer-list">
        {Array.from({ length: n }, (_, i) => n - i).map((k) => (
          <PhoneLayerRow key={k} lumen={lumen} k={k} />
        ))}
      </ol>
      <div className="phone-layer-add">
        <button disabled={!!imageReason} title={imageReason ?? undefined} onClick={addPicked}>
          Add image
        </button>
        <select
          aria-label="Add look"
          value=""
          onChange={(e) => {
            const id = e.target.value;
            if (id) addLayer(state.genomes[id], EFFECTS[id].name);
          }}
        >
          <option value="">Add look…</option>
          {effects
            .filter((e) => e.id !== LAYERS_ID)
            .map((e) => (
              <option key={e.id} value={e.id} disabled={!!addLayerReason(state.genomes[e.id])}>
                {e.name}
              </option>
            ))}
        </select>
      </div>
    </section>
  );
}
