import { EFFECTS } from "../../effects";
import { ALIEN_ID } from "../../effects/alien";
import { ANIMATE_ID } from "../../effects/animate";
import { withSkin } from "../../effects/skins";
import { PALETTES } from "../../engine/gradient";
import { moves } from "../../engine/motion";
import { PICTURE_TARGET, sourceOf } from "../../engine/picture";
import type { VideoFormat } from "../../video/plan";
import { openImageFile, openManual } from "../../platform";
import type { Gradient } from "../../engine/types";
import type { Settings } from "../../settings";
import { ASPECTS } from "../../state";
import type { Lumen } from "../../useLumen";
import { DiceIcon } from "../icons";
import { SkinPicker, SurfacePicker } from "../AlienPickers";
import { MaterialPicker } from "../MaterialPicker";
import { MotionSection } from "../MotionSection";
import { LAYERS_ID } from "../../engine/layers";
import { PhoneLayers } from "./PhoneLayers";

const PICTURE_MODES = ["Warp", "Relief", "Blend"];
const css = (g: Gradient) =>
  `linear-gradient(90deg, ${g.stops.map((s) => `rgb(${s.color.map((c) => Math.round(c * 255)).join(" ")}) ${s.pos * 100}%`).join(", ")})`;

interface Props {
  lumen: Lumen;
  settings: Settings;
  setSettings: (patch: Partial<Settings>) => void;
  notify: (text: string) => void;
  /** Makes and shares a video of the main look (docs/video.md). */
  onShareVideo: (format: VideoFormat) => void;
  /** Shows the main image full screen. */
  onView: () => void;
}

export function MoreSheet({ lumen, settings, setSettings, notify, onShareVideo, onView }: Props) {
  const still = !moves(lumen.genome, EFFECTS);
  const { state, dispatch } = lumen;

  const enableShake = async (on: boolean) => {
    // iPhones ask permission for motion, and only from a tap like this one.
    const motion = (typeof DeviceMotionEvent !== "undefined" ? DeviceMotionEvent : null) as unknown as { requestPermission?: () => Promise<string> } | null;
    if (on && motion?.requestPermission) {
      const answer = await motion.requestPermission().catch(() => "denied");
      if (answer !== "granted") {
        notify("Motion access was refused, so shake stays off");
        return;
      }
    }
    setSettings({ shake: on });
  };

  const toggle = (key: "swipePages" | "pullRefresh" | "mutateButton", label: string) => (
    <label className="toggle">
      <input type="checkbox" checked={settings[key]} onChange={(e) => setSettings({ [key]: e.target.checked })} />
      {label}
    </label>
  );

  return (
    <div className="more-sheet">
      <section>
        <h3>Mutation</h3>
        <div className="strength">
          <span>Gentle</span>
          <input type="range" min={0.05} max={1} step={0.01} value={state.strength} aria-label="Mutation strength" onChange={(e) => dispatch({ type: "strength", value: parseFloat(e.target.value) })} />
          <span>Wild</span>
        </div>
        <button onClick={lumen.randomize}>
          <DiceIcon /> Randomize
        </button>
        {lumen.effect.stirs && (
          <button onClick={lumen.clearStir} disabled={!lumen.genome.params.stir}>
            Clear stir
          </button>
        )}
      </section>

      {/* No right-click on a phone: Animate lives with the Motion dials (docs/animation.md). */}
      <MotionSection lumen={lumen}>
        {lumen.effect.id !== ANIMATE_ID && (
          <button disabled={!!lumen.animateReason(lumen.genome)} title={lumen.animateReason(lumen.genome) ?? undefined} onClick={() => lumen.animate(lumen.genome, lumen.effect.name)}>
            Animate
          </button>
        )}
        <div className="share-video">
          <button disabled={still} title={still ? "This look doesn't move" : undefined} onClick={() => onShareVideo("mp4")}>
            Share video
          </button>
          <button disabled={still} title={still ? "This look doesn't move" : undefined} onClick={() => onShareVideo("gif")}>
            Share GIF
          </button>
        </div>
      </MotionSection>

      {lumen.effect.id === LAYERS_ID && <PhoneLayers lumen={lumen} notify={notify} />}

      {lumen.effect.stirs && (
        <section>
          <h3>Material</h3>
          <MaterialPicker params={lumen.genome.params} onPick={lumen.setMaterial} />
        </section>
      )}

      {lumen.effect.id === ALIEN_ID && (
        <section>
          <h3>Surface and skin</h3>
          <SurfacePicker genome={lumen.genome} onPick={(i) => lumen.setParams({ surface: i }, "param:surface")} />
          <SkinPicker genome={lumen.genome} onPick={(name) => lumen.setLook(withSkin(lumen.genome, name, lumen.lockSet.has("gradient")))} />
        </section>
      )}

      <section>
        <h3>Format</h3>
        <div className="seg">
          {ASPECTS.map((a, i) => (
            <button key={a.label} className={state.aspect === i ? "on" : ""} onClick={() => dispatch({ type: "aspect", index: i })}>
              {a.label}
            </button>
          ))}
        </div>
      </section>

      <section>
        <h3>View</h3>
        <button onClick={onView}>View full screen</button>
      </section>

      <section>
        <h3>Palettes</h3>
        <div className="swatches">
          {PALETTES.map((p) => (
            <button key={p.name} className="swatch" title={p.name} aria-label={p.name} style={{ background: css(p.gradient) }} onClick={() => lumen.setGradient(structuredClone(p.gradient))} />
          ))}
        </div>
      </section>

      {/* No right-click on a phone: the picture menu's choices (docs/pictures.md) live here. */}
      <section>
        <h3>Picture</h3>
        <div className="send-picture">
          <p className="hint">Send to Texture Forge</p>
          <div className="seg">
            {PICTURE_MODES.map((m, i) => (
              <button key={m} disabled={!lumen.canSendPicture} onClick={() => lumen.sendPicture(i)}>
                {m}
              </button>
            ))}
          </div>
        </div>
        {sourceOf(lumen.genome, EFFECTS) && (
          <>
            <p className="hint">Mode</p>
            <div className="seg picture-mode">
              {PICTURE_MODES.map((m, i) => (
                <button key={m} className={lumen.genome.params.picMode === i ? "on" : ""} onClick={() => lumen.setParams({ picMode: i }, "param:picMode")}>
                  {m}
                </button>
              ))}
            </div>
          </>
        )}
        {!!lumen.genome.params.picture && !sourceOf(lumen.genome, EFFECTS) && <p className="hint">This picture can't be read.</p>}
        {lumen.effect.id === PICTURE_TARGET && (
          <button
            onClick={async () => {
              const file = await openImageFile();
              if (!file) return;
              const n = await lumen.addImage(file, "picture", lumen.genome.params.picture ? (lumen.genome.params.picMode as number) : 0);
              if (n) notify(n);
            }}
          >
            {lumen.genome.params.picture ? "Replace with image…" : "Open image…"}
          </button>
        )}
        {!!lumen.genome.params.picture && <button onClick={lumen.removePicture}>Remove picture</button>}
      </section>

      <section>
        <h3>Settings</h3>
        {toggle("swipePages", "Swipe pages")}
        {toggle("pullRefresh", "Pull to refresh")}
        {toggle("mutateButton", "Mutate button")}
        <label className="toggle">
          <input type="checkbox" checked={settings.shake} onChange={(e) => enableShake(e.target.checked)} />
          Shake to mutate
        </label>
        <label className="toggle">
          Layout
          <select value={settings.layout} onChange={(e) => setSettings({ layout: e.target.value as Settings["layout"] })}>
            <option value="auto">Automatic</option>
            <option value="phone">Phone</option>
            <option value="desktop">Desktop</option>
          </select>
        </label>
      </section>

      <section>
        <button className="manual-btn" onClick={() => void openManual()}>
          Manual
        </button>
      </section>
    </div>
  );
}
