import { useEffect, useState } from "react";
import type { Genome } from "../engine/types";
import type { Images } from "../images/useImages";

/** Whether source is an image that isn't in the image store (docs/layers.md, Missing images). */
export function useImageMissing(images: Images, source: Genome | null): boolean {
  const id = source?.effect === "image" ? String(source.params.image) : "";
  const [missing, setMissing] = useState(false);
  const { get, recent } = images;
  // Asked again whenever images come in (recent changes), so one that arrives later shows.
  useEffect(() => {
    let live = true;
    if (!id) setMissing(false);
    else void get(id).then((img) => live && setMissing(!img));
    return () => {
      live = false;
    };
  }, [id, get, recent]);
  return missing;
}
