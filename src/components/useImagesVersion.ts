import { useEffect, useState } from "react";
import { getRenderer } from "../engine/scheduler";

/** A number that changes whenever an imported image finishes loading, for GenomeCanvas's redraw;
 *  constant when the look holds no image. */
export function useImagesVersion(holdsImages: boolean): number {
  const [version, setVersion] = useState(0);
  useEffect(() => (holdsImages ? getRenderer()?.onImages(() => setVersion((v) => v + 1)) : undefined), [holdsImages]);
  return version;
}
