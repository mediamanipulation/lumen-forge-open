import { EFFECTS } from "../effects";
import { PICTURE_TARGET, sourceOf } from "../engine/picture";
import { openImageFile } from "../platform";
import type { Lumen } from "../useLumen";
import { GenomeCanvas } from "./GenomeCanvas";
import { ParamPanel } from "./ParamPanel";
import { useImageMissing } from "./useImageMissing";
import { flowHostFor, useFlowVersion } from "./useFluidHost";

/** The picture the current effect holds (docs/pictures.md): where it came from, how it's used,
 *  and a way to take it out. In the effect that accepts pictures, also a way to open an image
 *  (docs/layers.md); elsewhere nothing without a picture. */
export function PictureSection({ lumen }: { lumen: Lumen }) {
  const { effect, genome, locks, aspect, dispatch, setParams, removePicture } = lumen;
  const source = sourceOf(genome, EFFECTS);
  // A stirred Fluid Lab is drawn through the live flow: redraw once it has settled.
  const version = useFlowVersion(source && flowHostFor(source), "settled");
  const missing = useImageMissing(lumen.images, source);
  const accepts = effect.id === PICTURE_TARGET;
  const openImage = async () => {
    const file = await openImageFile();
    if (!file) return;
    const note = await lumen.addImage(file, "picture", genome.params.picture ? (genome.params.picMode as number) : 0);
    if (note) lumen.setNote(note);
  };
  const imageButton = accepts && (
    <button className="small open-image" onClick={openImage}>
      {genome.params.picture ? "Replace with image…" : "Open image…"}
    </button>
  );
  const head = (
    <div className="section-head">
      <h3>Picture</h3>
    </div>
  );

  if (!genome.params.picture) {
    if (!accepts) return null;
    return (
      <section className="picture">
        {head}
        <p className="hint">Right-click any forge's image to bring it here, or open an image.</p>
        {imageButton}
      </section>
    );
  }
  // Hand-edited, damaged, or from a newer build: drawn without it, and it can be taken out.
  if (!source) {
    return (
      <section className="picture">
        {head}
        <p className="hint">This picture can't be read, so {effect.name} draws without it.</p>
        <div className="picture-actions">
          {imageButton}
          <button className="small remove-picture" onClick={removePicture}>
            Remove picture
          </button>
        </div>
      </section>
    );
  }
  const from = source.effect === "image" ? String(source.params.name) : EFFECTS[source.effect].name;
  return (
    <section className="picture">
      {head}
      <div className="picture-source">
        <div className="picture-thumb" style={{ aspectRatio: `${aspect.w / aspect.h}` }}>
          <GenomeCanvas genome={source} priority={45} maxPixels={160} pictureEdge={256} version={version} />
        </div>
        <span className="hint">{missing ? "Image missing" : `From ${from}`}</span>
      </div>
      <ParamPanel
        effect={effect}
        params={genome.params}
        locks={locks}
        group="picture"
        onChange={(k, v) => setParams({ [k]: v }, `param:${k}`)}
        onToggleLock={(k) => dispatch({ type: "toggleLock", key: k })}
      />
      <div className="picture-actions">
        {imageButton}
        <button className="small remove-picture" onClick={removePicture}>
          Remove picture
        </button>
      </div>
    </section>
  );
}
