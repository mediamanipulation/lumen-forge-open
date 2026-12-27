import type { Lumen } from "../../useLumen";
import { MainImage } from "../MainImage";
import { StudioTimeline } from "./StudioTimeline";
import "./studio.css";

const NO_NAV = () => {};

/** Studio Forge's work area (docs/studio.md): the picture at the playhead over the timeline. There's
 *  no ring here: a timeline is edited, not mutated. */
export function StudioStage({ lumen, onPlay, onPictureMenu, paused }: { lumen: Lumen; onPlay: () => void; onPictureMenu?: (x: number, y: number) => void; paused?: boolean }) {
  const { effect, genome, aspect } = lumen;
  const a = aspect.w / aspect.h;
  return (
    <div className="studio">
      <div className="studio-preview">
        <MainImage
          effect={effect}
          genome={genome}
          aspect={a}
          onNav={NO_NAV}
          onPictureMenu={onPictureMenu}
          onPlay={onPlay}
          paused={paused}
          className="studio-picture"
          style={{ ["--a" as string]: a }}
        />
      </div>
      <StudioTimeline lumen={lumen} onPlay={onPlay} />
    </div>
  );
}
