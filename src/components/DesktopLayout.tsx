import { useCallback, useEffect, useRef, useState } from "react";
import { DEVICE } from "../device";
import { EFFECTS } from "../effects";
import { ALIEN_ID } from "../effects/alien";
import { ANIMATE_ID, animateLook } from "../effects/animate";
import { withSkin } from "../effects/skins";
import { LAYERS_ID } from "../engine/layers";
import { moves } from "../engine/motion";
import { PICTURE_TARGET } from "../engine/picture";
import { STUDIO_ID } from "../engine/studio";
import { playback } from "../engine/playback";
import { IMAGE_NOTES, imageGenome } from "../images/images";
import { openManual } from "../platform";
import type { Settings } from "../settings";
import { ASPECTS } from "../state";
import type { Lumen } from "../useLumen";
import { AnimateSection } from "./AnimateSection";
import { DropMenu } from "./DropMenu";
import { ExportMenu } from "./ExportMenu";
import { GenomeCanvas } from "./GenomeCanvas";
import { GradientEditor } from "./GradientEditor";
import { LayersSection } from "./LayersSection";
import { MotionSection } from "./MotionSection";
import { DiceIcon, LibraryIcon, LockIcon, RedoIcon, SparkIcon, UndoIcon } from "./icons";
import { LibraryRail } from "./library/LibraryRail";
import { LibraryView } from "./library/LibraryView";
import { SkinPicker, SurfacePicker } from "./AlienPickers";
import { MaterialPicker } from "./MaterialPicker";
import { ParamPanel } from "./ParamPanel";
import { PictureMenu } from "./PictureMenu";
import { TileMenu } from "./TileMenu";
import { PictureSection } from "./PictureSection";
import { Stage } from "./Stage";
import { studioKey } from "./studio/actions";
import { StudioSection } from "./studio/StudioSection";
import { StudioStage } from "./studio/StudioStage";
import { Viewer } from "./viewer/Viewer";
import { shortcutBlocked } from "../shortcutTarget";

const NOTHING_MOVES = "Nothing moves yet: turn up a Motion dial, or right-click and Animate";

interface Props {
  lumen: Lumen;
  settings: Settings;
  setSettings: (patch: Partial<Settings>) => void;
  /** Shown on touch screens only, to switch to the phone layout. */
  onPhoneLayout?: () => void;
}

/** The full desktop screen: surround, inspector, Library and keyboard shortcuts. */
export function DesktopLayout({ lumen, settings, setSettings, onPhoneLayout }: Props) {
  const { state, dispatch, effects, effect, genome, locks, lockSet, ring, aspect, lineage, exportTarget, setExportTarget, setParams, setGradient, randomize, undo, redo } = lumen;
  // The picture menu, where the main image was right-clicked; a change of effect closes it.
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);
  const closeMenu = useCallback(() => setMenu(null), []);
  useEffect(closeMenu, [state.effectId, closeMenu]);
  const [tileMenu, setTileMenu] = useState<{ i: number; x: number; y: number } | null>(null);
  const closeTileMenu = useCallback(() => setTileMenu(null), []);
  useEffect(closeTileMenu, [state.effectId, ring, closeTileMenu]);
  // Bumped to open the Export popover on the main image (the viewer's ⬇ on it).
  const [exportOpen, setExportOpen] = useState(0);
  const tabsRef = useRef<HTMLElement>(null);
  // The forge tabs scroll sideways in a narrow window: keep the chosen one in view, scrolling only
  // the tabs. (scrollIntoView would scroll the page too: in a window 900 px or narrower, where the
  // page scrolls, changing forge jumped it back to the top bar.)
  useEffect(() => {
    const nav = tabsRef.current;
    const tab = nav?.querySelector<HTMLElement>("button.on");
    if (!nav || !tab) return;
    const css = getComputedStyle(nav);
    const n = nav.getBoundingClientRect();
    const t = tab.getBoundingClientRect();
    // The strip's visible span, and the tab's with the strip's padding either side, so the first
    // and last tabs take the strip right to its ends (and no fade is left showing past them).
    const viewL = n.left + nav.clientLeft;
    const viewR = viewL + nav.clientWidth;
    const tabL = t.left - (parseFloat(css.paddingLeft) || 0);
    const tabR = t.right + (parseFloat(css.paddingRight) || 0);
    if (tabL < viewL) nav.scrollLeft -= viewL - tabL;
    else if (tabR > viewR) nav.scrollLeft += tabR - viewR;
  }, [state.effectId]);
  // A plain mouse wheel over the tabs scrolls them sideways, and an edge fades where more tabs hide
  // (the wide layout only; the narrow one is its own scrolling row).
  useEffect(() => {
    const nav = tabsRef.current;
    if (!nav) return;
    const wide = () => window.innerWidth > 900;
    const mark = () => {
      const more = wide() ? nav.scrollWidth - nav.clientWidth > 1 : false;
      // Set only while tabs hide, so a bar that fits has no extra attributes.
      const set = (k: string, on: boolean) => (on ? nav.setAttribute(k, "true") : nav.removeAttribute(k));
      set("data-more-left", more && nav.scrollLeft > 1);
      set("data-more-right", more && nav.scrollLeft + nav.clientWidth < nav.scrollWidth - 1);
    };
    const onWheel = (e: WheelEvent) => {
      if (!wide() || e.deltaX !== 0 || e.deltaY === 0) return;
      const max = nav.scrollWidth - nav.clientWidth;
      if ((e.deltaY < 0 && nav.scrollLeft <= 0) || (e.deltaY > 0 && nav.scrollLeft >= max - 1)) return;
      nav.scrollLeft += e.deltaY;
      e.preventDefault();
    };
    mark();
    nav.addEventListener("scroll", mark, { passive: true });
    nav.addEventListener("wheel", onWheel, { passive: false });
    const ro = new ResizeObserver(mark);
    ro.observe(nav);
    return () => {
      nav.removeEventListener("scroll", mark);
      nav.removeEventListener("wheel", onWheel);
      ro.disconnect();
    };
  }, [effects.length]);
  // The Library's drawer (docs/library.md). While it's open the surround's keys do nothing, so
  // nothing changes out of sight.
  const [drawer, setDrawer] = useState(false);
  const closeDrawer = useCallback(() => setDrawer(false), []);
  // The gallery: the Library across the whole work area, from the top bar.
  const [gallery, setGallery] = useState(false);
  const closeGallery = useCallback(() => setGallery(false), []);
  // Focus moves into whichever opened, so Space can't press the button that opened it.
  const galleryRef = useRef<HTMLElement>(null);
  useEffect(() => {
    if (gallery) galleryRef.current?.focus();
  }, [gallery]);
  const drawerRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (drawer) drawerRef.current?.focus();
  }, [drawer]);
  const { library, saveLook, note, setNote, addImage } = lumen;
  useEffect(() => {
    if (!library.error) return;
    const t = setTimeout(library.clearError, 4000);
    return () => clearTimeout(t);
  }, [library.error, library.clearError]);
  useEffect(() => {
    if (!note) return;
    const t = setTimeout(() => setNote(""), 4000);
    return () => clearTimeout(t);
  }, [note, setNote]);
  const animLook = effect.id === ANIMATE_ID ? animateLook(genome, EFFECTS) : null;
  // Play runs the clock whatever the look; on one that doesn't move, it says how to make it.
  const togglePlay = useCallback(() => {
    if (!playback.playing && !moves(genome, EFFECTS)) setNote(NOTHING_MOVES);
    playback.toggle();
  }, [genome, setNote]);

  // An image file dropped on the window (docs/layers.md): Texture Forge takes it as its picture;
  // elsewhere a menu at the drop point asks what to do with it.
  const [dropped, setDropped] = useState<{ x: number; y: number; file: File } | null>(null);
  const closeDropped = useCallback(() => setDropped(null), []);
  useEffect(closeDropped, [state.effectId, closeDropped]);
  const place = useCallback(
    async (file: File, mode: number) => {
      const n = await addImage(file, "picture", mode);
      if (n) setNote(n);
    },
    [addImage, setNote],
  );
  /** Each image becomes a layer, in order, until the stack is full. */
  const stack = useCallback(
    async (files: File[]) => {
      for (const f of files) {
        const n = await addImage(f, "layer");
        if (n) {
          setNote(n);
          if (n !== IMAGE_NOTES.notKept) break;
        }
      }
    },
    [addImage, setNote],
  );
  useEffect(() => {
    const over = (e: DragEvent) => {
      if (e.dataTransfer?.types.includes("Files")) e.preventDefault();
    };
    const onDrop = (e: DragEvent) => {
      const files = [...(e.dataTransfer?.files ?? [])];
      if (!files.length) return;
      e.preventDefault();
      const pictures = files.filter((f) => f.type.startsWith("image/"));
      const image = pictures[0];
      if (!image) setNote(IMAGE_NOTES.unreadable);
      else if (effect.id === LAYERS_ID) void stack(pictures);
      else if (effect.id === PICTURE_TARGET) void place(image, genome.params.picture ? (genome.params.picMode as number) : 0);
      else setDropped({ x: e.clientX, y: e.clientY, file: image });
    };
    window.addEventListener("dragover", over);
    window.addEventListener("drop", onDrop);
    return () => {
      window.removeEventListener("dragover", over);
      window.removeEventListener("drop", onDrop);
    };
  }, [effect, genome, place, stack, setNote]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      const mod = e.ctrlKey || e.metaKey;
      // Nothing changes out of sight: the viewer handles its own keys.
      if (lumen.viewer || e.defaultPrevented || shortcutBlocked(t, e.key, mod)) return;
      if (!mod && e.key.toLowerCase() === "l") {
        // Narrow windows stack the layout and have no rail: L opens the gallery there.
        if (gallery || window.matchMedia("(max-width: 900px)").matches) setGallery((g) => !g);
        else setDrawer((d) => !d);
        return;
      }
      if (drawer || gallery) {
        if (e.key === "Escape") {
          setDrawer(false);
          setGallery(false);
        }
        return;
      }
      if (mod && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      } else if (mod && e.key.toLowerCase() === "y") {
        e.preventDefault();
        redo();
      } else if (effect.id === STUDIO_ID && studioKey(lumen, e, togglePlay)) {
        // Studio Forge's own keys (docs/studio.md): Space plays there, and there's no ring.
      } else if (!mod && e.key === " ") {
        e.preventDefault();
        dispatch({ type: "remutate" });
      } else if (!mod && e.key.toLowerCase() === "r") {
        randomize();
      } else if (!mod && e.key.toLowerCase() === "s") {
        void saveLook(genome);
      } else if (!mod && e.key.toLowerCase() === "p") {
        togglePlay();
      } else if (!mod && /^[0-9]$/.test(e.key) && (+e.key || 10) <= effects.length) {
        // 1 to 9, then 0 for the tenth.
        dispatch({ type: "effect", id: effects[(+e.key || 10) - 1].id });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [randomize, undo, redo, dispatch, effects, drawer, gallery, saveLook, genome, togglePlay, lumen.viewer, effect, lumen]);

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="mark" aria-hidden />
          <span className="wordmark">Lumen Forge</span>
          <span className={`device ${DEVICE.kind}`} title={`Running as: ${DEVICE.label}${DEVICE.touch ? " · touch input" : ""}${DEVICE.canSaveFiles ? "" : " · file saving unavailable"}`}>
            {DEVICE.label}
          </span>
          {onPhoneLayout && (
            <button className="small" onClick={onPhoneLayout}>
              Phone layout
            </button>
          )}
        </div>
        <button
          className={`lib-toggle small ${gallery ? "on" : ""}`}
          aria-pressed={gallery}
          onClick={() => {
            setDrawer(false);
            setGallery((g) => !g);
          }}
          title="Browse the Library"
        >
          <LibraryIcon /> <span className="label">Library</span>
        </button>
        <nav className="effects" aria-label="Effects" ref={tabsRef}>
          {effects.map((e, i) => (
            <button key={e.id} className={e.id === state.effectId ? "on" : ""} onClick={() => {
                setGallery(false);
                dispatch({ type: "effect", id: e.id });
              }}
              title={`${e.name}: ${e.blurb} (${(i + 1) % 10})`}
            >
              {/* "Forge" and "Lab" give way on narrower windows, so ten tabs fit (styles.css). */}
              {e.name.replace(/ (Forge|Lab)$/, "")}
              <span className="kind">{/ (Forge|Lab)$/.exec(e.name)?.[0]}</span>
            </button>
          ))}
        </nav>
        <div className="history">
          <button className="icon-btn" onClick={undo} disabled={!state.past[state.effectId].length} title="Undo (Ctrl+Z)">
            <UndoIcon />
          </button>
          <button className="icon-btn" onClick={redo} disabled={!state.future[state.effectId].length} title="Redo (Ctrl+Y)">
            <RedoIcon />
          </button>
        </div>
        <select className="aspect" value={state.aspect} onChange={(e) => dispatch({ type: "aspect", index: +e.target.value })} aria-label="Image format">
          {ASPECTS.map((a, i) => (
            <option key={a.label} value={i}>
              {a.label}
            </option>
          ))}
        </select>
        <div className="bar-end">
          <ExportMenu genome={genome} target={exportTarget} frame0={lumen.exportFrame0} onClearTarget={() => setExportTarget(null)} aspect={state.aspect} lookId={lumen.exportLookId} onExported={library.setExported} busy={!!lumen.stills.job} onBusy={lumen.setExportBusy} openNonce={exportOpen} />
          <button className="icon-btn txt manual-btn" onClick={() => void openManual()} title="Manual" aria-label="Manual">
            ?
          </button>
        </div>
      </header>

      <LibraryRail count={library.loaded ? library.looks.length : null} savedNonce={library.savedNonce} open={drawer} onToggle={() => {
          setGallery(false);
          setDrawer((d) => !d);
        }} onSave={() => void saveLook(genome)} />
      {drawer && (
        <>
          <div className="lib-dim" onClick={closeDrawer} />
          <div className="lib-drawer" role="dialog" aria-label="Library" tabIndex={-1} ref={drawerRef}>
            <LibraryView
              size="drawer"
              lumen={lumen}
              tab={settings.libraryTab}
              onTab={(t) => setSettings({ libraryTab: t })}
              filter={{ verdict: settings.libraryVerdict, notExported: settings.libraryNotExported }}
              onFilter={(f) => setSettings({ libraryVerdict: f.verdict, libraryNotExported: f.notExported })}
              onOpened={closeDrawer}
              stillsSettings={{ settings, setSettings }}
              onExport={(g, id) => {
                setExportTarget(g, true, id);
                closeDrawer();
              }}
              closer={
                <button className="small" onClick={closeDrawer} aria-label="Close the Library">
                  ✕
                </button>
              }
            />
          </div>
        </>
      )}
      {(library.error || note) && (
        <div className="desk-toast" role="status">
          {library.error || note}
        </div>
      )}
      {dropped && (
        <DropMenu
          x={dropped.x}
          y={dropped.y}
          onClose={closeDropped}
          sections={[
            { head: "Layer Forge", items: [{ label: "Add to Layer Forge", disabled: lumen.addLayerReason(imageGenome({ id: "img-x", name: "", w: 1, h: 1 })) ?? undefined, run: () => void stack([dropped.file]) }] },
            { head: "Open in Texture Forge", items: ["Warp", "Relief", "Blend"].map((label, i) => ({ label, run: () => void place(dropped.file, i) })) },
          ]}
        />
      )}

      {gallery && (
        <section className="lib-gallery" aria-label="Library" tabIndex={-1} ref={galleryRef}>
          <LibraryView
            size="gallery"
            lumen={lumen}
            tab={settings.libraryTab}
            onTab={(t) => setSettings({ libraryTab: t })}
            filter={{ verdict: settings.libraryVerdict, notExported: settings.libraryNotExported }}
            onFilter={(f) => setSettings({ libraryVerdict: f.verdict, libraryNotExported: f.notExported })}
            onOpened={closeGallery}
            stillsSettings={{ settings, setSettings }}
            onExport={(g, id) => {
              setExportTarget(g, true, id);
              closeGallery();
            }}
            closer={
              <button className="small" onClick={closeGallery} aria-label="Close the Library">
                ✕
              </button>
            }
          />
        </section>
      )}
      {!gallery && (
        <>
          <main className="workspace">
            {effect.id === STUDIO_ID ? (
              <StudioStage
                lumen={lumen}
                onPlay={togglePlay}
                onPictureMenu={(x, y) => {
                  setTileMenu(null);
                  setMenu({ x, y });
                }}
                paused={!!lumen.viewer}
              />
            ) : (
              <Stage
                effect={effect}
                genome={genome}
                ring={ring}
                aspect={aspect.w / aspect.h}
                strength={state.strength}
                onPick={lumen.pick}
                onSave={lumen.saveLook}
                onExport={(g) => setExportTarget(g)}
                onNav={(patch) => setParams(patch, "nav")}
                onStir={lumen.stir}
                onPictureMenu={(x, y) => {
                  setTileMenu(null);
                  setMenu({ x, y });
                }}
                onTileMenu={(i, x, y) => {
                  setMenu(null);
                  setTileMenu({ i, x, y });
                }}
                navContext={effect.id === LAYERS_ID ? { layer: lumen.selectedLayer } : undefined}
                onPlay={togglePlay}
                paused={!!lumen.viewer}
              />
            )}
            {menu && (
              <PictureMenu
                x={menu.x}
                y={menu.y}
                canSend={lumen.canSendPicture}
                onPick={lumen.sendPicture}
                onView={() => lumen.openViewer({ index: 0, genome, source: "main" })}
                addLayer={effect.id === LAYERS_ID ? undefined : { reason: lumen.addLayerReason(genome), run: () => lumen.addLayer(genome, effect.name) }}
                animate={effect.id === ANIMATE_ID || effect.id === STUDIO_ID ? undefined : { reason: lumen.animateReason(genome), run: () => lumen.animate(genome, effect.name) }}
                studio={
                  effect.id === STUDIO_ID
                    ? undefined
                    : {
                        reason: lumen.clipReason(genome),
                        run: () => {
                          const why = lumen.addClip(genome, effect.name);
                          if (why) setNote(why);
                        },
                      }
                }
                onClose={closeMenu}
              />
            )}
            {tileMenu && ring[tileMenu.i] && (
              <TileMenu
                x={tileMenu.x}
                y={tileMenu.y}
                onView={() => lumen.openViewer({ index: 0, genome: ring[tileMenu.i], source: "tile" })}
                onSave={() => void lumen.saveLook(ring[tileMenu.i])}
                onExport={() => setExportTarget(ring[tileMenu.i])}
                onClose={closeTileMenu}
              />
            )}
            {effect.id !== STUDIO_ID && (
              <div className="lineage" aria-label="Lineage">
                <span className="lineage-label">Lineage</span>
                {lineage.length === 0 ? (
                  <span className="hint">Pick a mutation from the ring; its ancestors collect here.</span>
                ) : (
                  lineage.map((g, i) => (
                    <button key={i} className="ancestor" style={{ aspectRatio: `${aspect.w / aspect.h}` }} onClick={() => dispatch({ type: "set", genome: g })} title="Return to this ancestor">
                      <GenomeCanvas genome={g} priority={40 + i} maxPixels={96} />
                    </button>
                  ))
                )}
              </div>
            )}
          </main>

          <aside className="inspector">
            {effect.id === STUDIO_ID ? (
              <StudioSection lumen={lumen} />
            ) : (
              <>
                <section className="mutation">
                  <div className="section-head">
                    <h3>Mutation</h3>
                    <span className="hint">{effect.blurb}</span>
                  </div>
                  <div className="strength">
                    <span>Gentle</span>
                    <input
                      type="range"
                      min={0.05}
                      max={1}
                      step={0.01}
                      value={state.strength}
                      onChange={(e) => dispatch({ type: "strength", value: parseFloat(e.target.value) })}
                      aria-label="Mutation strength"
                      style={{ ["--fill" as string]: `${((state.strength - 0.05) / 0.95) * 100}%` }}
                    />
                    <span>Wild</span>
                  </div>
                  <div className="mut-actions">
                    <button onClick={() => dispatch({ type: "remutate" })} title="Grow a fresh ring (Space)">
                      <SparkIcon /> Mutate again
                    </button>
                    <button onClick={randomize} title="Start over with a random look (R)">
                      <DiceIcon /> Randomize
                    </button>
                    <button className={`lock-pill ${lockSet.has("seed") ? "on" : ""}`} onClick={() => dispatch({ type: "toggleLock", key: "seed" })} title="Keep the same random pattern while mutating" aria-pressed={lockSet.has("seed")}>
                      <LockIcon closed={lockSet.has("seed")} /> Pattern
                    </button>
                    {effect.stirs && (
                      <button onClick={lumen.clearStir} disabled={!genome.params.stir} title="Start over with still fluid">
                        Clear stir
                      </button>
                    )}
                  </div>
                </section>
                {effect.id === LAYERS_ID && <LayersSection lumen={lumen} />}
                {/* In Animation Forge, the gradient is its look's. */}
                <GradientEditor
                  gradient={animLook?.gradient ?? genome.gradient}
                  locked={lockSet.has("gradient")}
                  onChange={animLook ? (gradient, key) => lumen.setAnimateLook({ ...animLook, gradient }, key) : setGradient}
                  onToggleLock={() => dispatch({ type: "toggleLock", key: "gradient" })}
                />
                <PictureSection lumen={lumen} />
                {effect.id === ANIMATE_ID ? (
                  <AnimateSection lumen={lumen} />
                ) : (
                  <section>
                    <div className="section-head">
                      <h3>{effect.name}</h3>
                    </div>
                    {effect.stirs && <MaterialPicker params={genome.params} onPick={lumen.setMaterial} />}
                    {effect.id === ALIEN_ID && (
                      <>
                        <SurfacePicker
                          genome={genome}
                          onPick={(i) => setParams({ surface: i }, "param:surface")}
                          locked={lockSet.has("surface")}
                          onToggleLock={() => dispatch({ type: "toggleLock", key: "surface" })}
                        />
                        <SkinPicker genome={genome} onPick={(name) => lumen.setLook(withSkin(genome, name, lockSet.has("gradient")))} />
                      </>
                    )}
                    <ParamPanel
                      effect={effect}
                      params={genome.params}
                      locks={locks}
                      onChange={(k, v) => setParams({ [k]: v }, `param:${k}`)}
                      onToggleLock={(k) => dispatch({ type: "toggleLock", key: k })}
                    />
                  </section>
                )}
                <MotionSection lumen={lumen} />
              </>
            )}
          </aside>
        </>
      )}
      <Viewer
        lumen={lumen}
        onExport={(g, from, id) => {
          // The main image exports as itself; a ring tile as a mutation; a saved look at its frame 0, marked.
          if (from === "main") {
            setExportTarget(null);
            setExportOpen((n) => n + 1);
          } else if (from === "tile") setExportTarget(g);
          else setExportTarget(g, true, id);
          closeDrawer();
          closeGallery();
        }}
        onOpened={() => {
          closeDrawer();
          closeGallery();
        }}
      />
    </div>
  );
}
