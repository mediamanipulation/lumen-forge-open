import { useEffect, useRef, useState } from "react";
import { EFFECTS } from "../../effects";
import { moves } from "../../engine/motion";
import { playback } from "../../engine/playback";
import { getRenderer } from "../../engine/scheduler";
import { noteExport } from "../../testHook";
import type { Genome } from "../../engine/types";
import { canShareFiles, canvasToPng, saveBytes, shareFile } from "../../platform";
import { DEFAULT_CHOICE, GIF_EDGES, type VideoFormat } from "../../video/plan";
import { renderVideo, VideoCancelled } from "../../video/render";
import { exportName } from "../exportName";
import type { Settings } from "../../settings";
import type { Lumen } from "../../useLumen";
import { LAYERS_ID } from "../../engine/layers";
import { MainImage } from "../MainImage";
import { usePlayback } from "../usePlayback";
import { flowHostFor, useFlowVersion } from "../useFluidHost";
import { BottomBar } from "./BottomBar";
import { EffectChips } from "./EffectChips";
import { MoreSheet } from "./MoreSheet";
import { Viewer } from "../viewer/Viewer";
import { Sheet } from "./Sheet";
import { TilePager } from "./TilePager";
import { SAVE_FAILED } from "../../library/useLibrary";
import { LibraryView, type ToastAction } from "../library/LibraryView";
import type { Look } from "../../library/looks";
import { PhoneStills } from "./PhoneStills";
import "./phone.css";

const SHARE_EDGE = 2048;
/** A phone's videos (docs/video.md): 1080p at 30 fps, at half the desktop's bitrate; GIFs 480. */
const VIDEO_EDGE = 1920;
const VIDEO_BITRATE = 0.5;
/** A long loop stops here: a phone holds the whole file until it's shared. */
const VIDEO_SECONDS = 60;
const FILES = {
  png: { what: "Image", filter: "PNG image" },
  mp4: { what: "Video", filter: "MP4 video" },
  webm: { what: "Video", filter: "WebM video" },
  gif: { what: "GIF", filter: "GIF image" },
};
const NOTHING_MOVES = "Nothing moves yet: turn up a Motion dial, or Animate from More";
const SHAKE = 15; // m/s², gravity excluded

interface Props {
  lumen: Lumen;
  settings: Settings;
  setSettings: (patch: Partial<Settings>) => void;
}

/** The cut-down phone screen: chips, four mutations, the main image and a bottom bar. */
export function PhoneLayout({ lumen, settings, setSettings }: Props) {
  const { state, dispatch, effect, genome, ring, aspect } = lumen;
  // Tiles of an effect that stirs (or of a picture of one) draw through the live flow: redraw
  // them once it has settled.
  const tileVersion = useFlowVersion(flowHostFor(genome), "settled");
  const [more, setMore] = useState(false);
  // The Library sheet, and a look whose name it opens for editing.
  const [lib, setLib] = useState(false);
  const [libEdit, setLibEdit] = useState<string | null>(null);
  // Share stills, on the looks the Library grid showed when it was pressed.
  const [stillsOf, setStillsOf] = useState<Look[] | null>(null);
  const { playing } = usePlayback();
  const [toast, setToast] = useState<{ text: string; action?: ToastAction } | null>(null);
  const toastTimer = useRef(0);
  /** Shows a short note, with an optional button; ms = 0 keeps it up until the next note. */
  const notify = (text: string, ms = 1800, action?: ToastAction) => {
    setToast(text ? { text, action } : null);
    clearTimeout(toastTimer.current);
    if (ms) toastTimer.current = window.setTimeout(() => setToast(null), ms);
  };

  // The phone layout handles every gesture; keep the browser's pull-to-refresh and zoom out.
  useEffect(() => {
    document.documentElement.classList.add("phone-mode");
    return () => document.documentElement.classList.remove("phone-mode");
  }, []);

  // Phones only open the share sheet from a fresh tap, and rendering takes longer than that
  // allows. So Share renders first, then offers a "Share image" button to tap.
  const [ready, setReady] = useState<{ blob: Blob; name: string; ext: keyof typeof FILES; lookId?: string } | null>(null);
  const rendering = useRef(false);
  /** Shares g at clock time t: a saved look at its frame 0, as its card shows it; lookId marks that look exported. */
  const share = async (g: Genome, t = playback.time(), lookId?: string) => {
    const r = getRenderer();
    if (!r || rendering.current) return;
    rendering.current = true;
    setReady(null);
    notify("Preparing image…", 0);
    const canvas = document.createElement("canvas");
    canvas.width = aspect.w >= aspect.h ? SHARE_EDGE : Math.round((SHARE_EDGE * aspect.w) / aspect.h);
    canvas.height = aspect.h >= aspect.w ? SHARE_EDGE : Math.round((SHARE_EDGE * aspect.h) / aspect.w);
    try {
      noteExport(t);
      await r.renderTiled(canvas, g, undefined, t);
      const png = await canvasToPng(canvas);
      const name = exportName(g, "png");
      if (canShareFiles()) {
        setToast(null);
        setReady({ blob: png, name, ext: "png", lookId });
      } else {
        if (await saveBytes(name, png, "PNG image", "png")) markShared(lookId);
        notify("Image saved");
      }
    } catch {
      notify("Couldn't make the image");
    } finally {
      canvas.width = canvas.height = 0; // phones cap total canvas memory
      rendering.current = false;
    }
  };
  /** A look shared as a still is marked exported (docs/review-stills.md). */
  const markShared = (lookId?: string) => {
    if (lookId) lumen.library.setExported(lookId, { at: Date.now(), edge: SHARE_EDGE, type: "png", aspect: state.aspect });
  };
  /** Shares a video (or GIF) of the main look, made as the More sheet's buttons say. */
  const shareVideo = async (format: VideoFormat) => {
    const r = getRenderer();
    if (!r || rendering.current) return;
    rendering.current = true;
    setReady(null);
    setMore(false);
    const job = new AbortController();
    const cancel = { label: "Cancel", run: () => job.abort() };
    notify("Making video…", 0, cancel);
    try {
      const choice = { ...DEFAULT_CHOICE, format, edge: format === "gif" ? GIF_EDGES[0] : VIDEO_EDGE, limit: VIDEO_SECONDS };
      const v = await renderVideo(r, genome, aspect, choice, {
        signal: job.signal,
        bitrate: VIDEO_BITRATE,
        onFrame: (i, n) => !job.signal.aborted && notify(`Making video… ${Math.round((100 * i) / n)}%`, 0, cancel),
      });
      const name = exportName(genome, v.ext);
      if (canShareFiles(v.mime, v.ext)) {
        setToast(null);
        setReady({ blob: v.blob, name, ext: v.ext });
      } else {
        await saveBytes(name, v.blob, FILES[v.ext].filter, v.ext);
        notify(`${FILES[v.ext].what} saved`);
      }
    } catch (e) {
      notify(e instanceof VideoCancelled ? "Cancelled" : "Couldn't make the video");
    } finally {
      rendering.current = false;
    }
  };
  const save = (g: Genome) => {
    lumen.saveLook(g).then((look) => {
      if (!look) return notify(SAVE_FAILED);
      notify("Saved", 4000, {
        label: "Rename",
        run: () => {
          setMore(false);
          setLibEdit(look.id);
          setLib(true);
        },
      });
    });
  };

  useEffect(() => {
    if (!settings.shake) return;
    let last = 0;
    const onMotion = (e: DeviceMotionEvent) => {
      const a = e.acceleration;
      const now = performance.now();
      if (a && Math.hypot(a.x ?? 0, a.y ?? 0, a.z ?? 0) > SHAKE && now - last > 1000) {
        last = now;
        dispatch({ type: "remutate" });
      }
    };
    window.addEventListener("devicemotion", onMotion);
    return () => window.removeEventListener("devicemotion", onMotion);
  }, [settings.shake, dispatch]);

  return (
    <div className={`phone-layout ${more || lib ? "sheet-open" : ""}`}>
      <EffectChips effects={lumen.effects} current={state.effectId} onPick={(id) => dispatch({ type: "effect", id })} />
      <TilePager
        shown={!more && !lib && !lumen.viewer}
        ring={ring}
        aspect={aspect.w / aspect.h}
        nonce={state.ringNonce}
        version={tileVersion}
        settings={settings}
        onPick={lumen.pick}
        onSave={save}
        onShare={share}
        onRemutate={() => dispatch({ type: "remutate" })}
      />
      <div className="phone-stage" style={{ ["--a" as string]: aspect.w / aspect.h }}>
        <MainImage
          className="phone-main"
          effect={effect}
          genome={genome}
          aspect={aspect.w / aspect.h}
          onNav={(patch) => lumen.setParams(patch, "nav")}
          onStir={lumen.stir}
          navContext={effect.id === LAYERS_ID ? { layer: lumen.selectedLayer } : undefined}
          paused={!!lumen.viewer}
        />
      </div>
      <BottomBar
        canUndo={state.past[state.effectId].length > 0}
        showMutate={settings.mutateButton}
        onUndo={lumen.undo}
        onSave={() => save(genome)}
        onLibrary={() => {
          setMore(false);
          setLibEdit(null);
          setLib(true);
        }}
        playing={playing}
        onPlay={() => {
          // Play runs the clock whatever the look; on one that doesn't move, it says how to make it.
          if (!playback.playing && !moves(genome, EFFECTS)) notify(NOTHING_MOVES, 3000);
          playback.toggle();
        }}
        onMutate={() => dispatch({ type: "remutate" })}
        onShare={() => share(genome)}
        onMore={() => {
          setLib(false);
          setMore(true);
        }}
      />
      <Sheet open={more} onClose={() => setMore(false)} label="More">
        <MoreSheet
          lumen={lumen}
          settings={settings}
          setSettings={setSettings}
          notify={notify}
          onShareVideo={(f) => void shareVideo(f)}
          onView={() => {
            setMore(false);
            lumen.openViewer({ index: 0, genome, source: "main" });
          }}
        />
      </Sheet>
      <Sheet open={lib} onClose={() => setLib(false)} label="Library">
        <LibraryView
          size="sheet"
          lumen={lumen}
          tab={settings.libraryTab}
          onTab={(t) => setSettings({ libraryTab: t })}
          filter={{ verdict: settings.libraryVerdict, notExported: settings.libraryNotExported }}
          onFilter={(f) => setSettings({ libraryVerdict: f.verdict, libraryNotExported: f.notExported })}
          onOpened={() => setLib(false)}
          onShare={(g, id) => void share(g, 0, id)}
          onShareStills={setStillsOf}
          editId={libEdit}
          notify={notify}
        />
      </Sheet>
      <Sheet open={!!stillsOf} onClose={() => setStillsOf(null)} label="Share stills">
        {stillsOf && <PhoneStills lumen={lumen} looks={stillsOf} settings={settings} setSettings={setSettings} notify={notify} busy={rendering} onClose={() => setStillsOf(null)} />}
      </Sheet>
      <Viewer
        lumen={lumen}
        touch
        share
        onExport={(g, _from, id) => void share(g, 0, id)}
        onOpened={() => setLib(false)}
      />
      {toast && (
        <div className="toast" role="status">
          {toast.text}
          {toast.action && (
            <>
              {" · "}
              <button
                className="toast-act"
                onClick={() => {
                  toast.action!.run();
                  setToast(null);
                }}
              >
                {toast.action.label}
              </button>
            </>
          )}
        </div>
      )}
      {ready && (
        <div className="share-ready" role="dialog" aria-label={`${FILES[ready.ext].what} ready`}>
          {FILES[ready.ext].what} ready
          <button
            className="primary"
            onClick={() => {
              shareFile(ready.blob, ready.name, FILES[ready.ext].filter, ready.ext)
                .then((done) => done && markShared(ready.lookId))
                .catch(() => notify("Couldn't share it"));
              setReady(null);
            }}
          >
            Share {ready.ext === "gif" ? "GIF" : FILES[ready.ext].what.toLowerCase()}
          </button>
          <button onClick={() => setReady(null)} aria-label="Dismiss">
            ✕
          </button>
        </div>
      )}
    </div>
  );
}
