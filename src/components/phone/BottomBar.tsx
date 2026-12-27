import { ExportIcon, LibraryIcon, PlayIcon, SparkIcon, StarIcon, UndoIcon } from "../icons";

interface Props {
  canUndo: boolean;
  showMutate: boolean;
  onUndo: () => void;
  onSave: () => void;
  onLibrary: () => void;
  /** Play / Pause (docs/animation.md). */
  playing: boolean;
  onPlay: () => void;
  onMutate: () => void;
  onShare: () => void;
  onMore: () => void;
}

export function BottomBar({ canUndo, showMutate, onUndo, onSave, onLibrary, playing, onPlay, onMutate, onShare, onMore }: Props) {
  return (
    <nav className="bar" aria-label="Actions">
      <button className="undo" onClick={onUndo} disabled={!canUndo} aria-label="Undo">
        <UndoIcon />
      </button>
      <button className="save" onClick={onSave} aria-label="Save to Library">
        <StarIcon filled={false} />
      </button>
      <button className="lib" onClick={onLibrary} aria-label="Library">
        <LibraryIcon />
      </button>
      <button className="play" onClick={onPlay} aria-label={playing ? "Pause" : "Play"} aria-pressed={playing}>
        <PlayIcon playing={playing} />
      </button>
      {showMutate && (
        <button className="mutate" onClick={onMutate}>
          <SparkIcon /> Mutate
        </button>
      )}
      <button className="share" onClick={onShare} aria-label="Share">
        <ExportIcon />
      </button>
      <button className="more" onClick={onMore} aria-label="More">
        ⋯
      </button>
    </nav>
  );
}
