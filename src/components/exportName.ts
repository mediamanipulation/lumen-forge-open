import { EFFECTS } from "../effects";
import type { Genome } from "../engine/types";

/** An export's file name: lumen-<forge>[-mutation]-<date and time>.<ext>. */
export function exportName(g: Genome, ext: string, mutation = false): string {
  const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-");
  return `lumen-${EFFECTS[g.effect].name.toLowerCase().replace(/\s+/g, "-")}${mutation ? "-mutation" : ""}-${stamp}.${ext}`;
}
