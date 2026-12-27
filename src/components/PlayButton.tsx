import { PlayIcon } from "./icons";
import { usePlayback } from "./usePlayback";
import "./motion.css";

/** ▶ / ❚❚ on the main image (docs/animation.md). onToggle plays or pauses, and may say why
 *  nothing moves. */
export function PlayButton({ onToggle }: { onToggle: () => void }) {
  const { playing } = usePlayback();
  const label = playing ? "Pause (P)" : "Play (P)";
  return (
    <button className="play no-nav" onClick={onToggle} aria-label={label} title={label} aria-pressed={playing}>
      <PlayIcon playing={playing} />
    </button>
  );
}
