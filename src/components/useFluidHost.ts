import { useEffect, useState } from "react";
import { EFFECTS } from "../effects";
import type { FluidHost } from "../engine/fluidHost";
import { stirSource } from "../engine/picture";
import { getRenderer } from "../engine/scheduler";
import type { EffectDef, Genome } from "../engine/types";

/** The live simulation that an effect which stirs draws through; null for other effects, and
 *  where Fluid Lab can't run. */
export function fluidHost(effect: EffectDef): FluidHost | null {
  return effect.stirs ? (getRenderer()?.fluid ?? null) : null;
}

/** The live simulation a genome is drawn through: it's of an effect that stirs, or holds a
 *  picture of one. Null otherwise, and where Fluid Lab can't run. */
export function flowHostFor(g: Genome): FluidHost | null {
  return stirSource(g, EFFECTS) ? (getRenderer()?.fluid ?? null) : null;
}

/** For pictures drawn through the live flow, which changes without a new genome: a number for
 *  GenomeCanvas's `version` that changes when they should redraw. "live" changes in every frame
 *  the flow does, for the main view; "settled" once the flow has nothing left to play, for the
 *  ring, whose 12 tiles would cost too much in every frame of a replay. Undefined without a host. */
export function useFlowVersion(host: FluidHost | null, when: "live" | "settled"): number | undefined {
  const [version, setVersion] = useState(0);
  useEffect(
    () =>
      host?.onChange(() => {
        if (when === "live" || !host.busy) setVersion((v) => v + 1);
      }),
    [host, when],
  );
  return host ? version : undefined;
}
