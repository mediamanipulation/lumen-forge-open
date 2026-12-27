import { materialOf } from "../effects/fluid";
import { MATERIALS, nearestMaterial } from "../effects/materials";
import type { ParamValues } from "../engine/types";

const LABELS: Record<keyof typeof MATERIALS, string> = {
  water: "Water",
  honey: "Honey",
  ketchup: "Ketchup",
  oobleck: "Oobleck",
  toothpaste: "Toothpaste",
  slime: "Slime",
};

interface Props {
  params: ParamValues;
  onPick: (name: keyof typeof MATERIALS) => void;
}

/** Fluid Lab's six materials as buttons: each sets all five dials. The nearest one shows as
 *  pressed, and a caption names it when the dials sit between materials. */
export function MaterialPicker({ params, onPick }: Props) {
  const { name, exact } = nearestMaterial(materialOf(params));
  return (
    <div className="materials">
      <div className="seg" role="group" aria-label="Material">
        {(Object.keys(MATERIALS) as (keyof typeof MATERIALS)[]).map((k) => (
          <button key={k} className={k === name ? "on" : ""} aria-pressed={k === name} onClick={() => onPick(k)}>
            {LABELS[k]}
          </button>
        ))}
      </div>
      <p className="caption hint">{exact ? "" : `Closest: ${LABELS[name]}`}</p>
    </div>
  );
}
