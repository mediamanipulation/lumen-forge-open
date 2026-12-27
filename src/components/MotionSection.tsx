import type { ReactNode } from "react";
import type { Lumen } from "../useLumen";
import { ParamPanel } from "./ParamPanel";

/** Loop length, Mode and the forge's own motions (docs/animation.md); children follow them (the
 *  phone's Animate). */
export function MotionSection({ lumen, children }: { lumen: Lumen; children?: ReactNode }) {
  const { effect, genome, locks, setParams, dispatch } = lumen;
  if (!effect.params.some((p) => p.group === "motion")) return null;
  return (
    <section className="motion-section">
      <div className="section-head">
        <h3>Motion</h3>
      </div>
      <ParamPanel
        effect={effect}
        params={genome.params}
        locks={locks}
        group="motion"
        onChange={(k, v) => setParams({ [k]: v }, `param:${k}`)}
        onToggleLock={(k) => dispatch({ type: "toggleLock", key: k })}
      />
      {children}
    </section>
  );
}
