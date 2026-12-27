import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react";
import { RING_CELLS } from "./components/Stage";
import { EFFECT_LIST, EFFECTS } from "./effects";
import { animated, ANIMATE_ID, withMove } from "./effects/animate";
import { materialOf } from "./effects/fluid";
import { MATERIALS, randomMaterial } from "./effects/materials";
import { mutationRing, randomize as randomGenome } from "./engine/mutate";
import { addLayer as stackAdd, addRefusal, LAYERS_ID, moveLayer as stackMove, moveLocks, removeLayer as stackRemove, removeLocks, slot, stackSize } from "./engine/layers";
import { canSend, PICTURE_TARGET, withPicture } from "./engine/picture";
import type { Motion } from "./engine/motion";
import { addClip as timelineAdd, clipOf, clipRefusal, defaultLength, STUDIO_ID, timelineOf, withTimeline, type AddOptions, type Timeline } from "./engine/studio";
import { playback } from "./engine/playback";
import { getRenderer } from "./engine/scheduler";
import { cleanupReferences } from "./images/images";
import { useImages } from "./images/useImages";
import { useLibrary } from "./library/useLibrary";
import type { Look } from "./library/looks";
import type { Genome, Gradient, ParamValues } from "./engine/types";
import { ASPECTS, initialState, persist, reducer } from "./state";
import { noteLook, noteOpen, noteRing, noteStills } from "./testHook";
import { useStills } from "./stills/useStills";

/** Where the viewer's picture came from: the main image, a ring tile, or the Library's looks. */
export type ViewerSource = "main" | "tile" | "look";

/** What the full-screen viewer shows (docs/review-stills.md): the looks it was opened on, a snapshot taken then
 *  (marks show from the live Library), or one picture (genome) with no list. label is describeFilter at opening;
 *  source says what its ⬇ exports as (the main image as itself, a tile as a mutation, a look as a saved look). */
export interface ViewerOpen {
  looks?: Look[];
  index: number;
  genome?: Genome;
  label?: string;
  source: ViewerSource;
}

/** Everything the app knows and can do, shared by the desktop and phone layouts. phone: the phone
 *  layout shows, which has no Studio Forge (docs/studio.md). */
export function useLumen(phone = false) {
  const [state, dispatch] = useReducer(reducer, undefined, initialState);
  // For actions that finish after an await, when the state they closed over may be old.
  const latest = useRef(state);
  latest.current = state;
  const effect = EFFECTS[state.effectId];
  const genome = state.genomes[state.effectId];
  const locks = state.locks[state.effectId];
  const lockSet = useMemo(() => new Set(locks), [locks]);
  const [ring, setRing] = useState<Genome[]>([]);
  const images = useImages();
  const library = useLibrary(images);
  // A ring tile picked for export; the main image is left alone.
  // frame0: a saved look, which exports at its frame 0 as its card shows it; a ring tile follows
  // the clock like the main image (docs/animation.md).
  const [target, setTarget] = useState<{ genome: Genome; frame0: boolean; lookId: string | null } | null>(null);
  const setExportTarget = useCallback((g: Genome | null, frame0 = false, lookId?: string) => setTarget(g ? { genome: g, frame0, lookId: lookId ?? null } : null), []);
  useEffect(() => setTarget(null), [state.effectId]);
  const exportTarget = target?.genome ?? null;
  const exportFrame0 = !!target?.frame0;
  /** The saved look the export target is, so its export can mark it. */
  const exportLookId = target?.lookId ?? null;
  const [viewer, setViewer] = useState<ViewerOpen | null>(null);
  const openViewer = useCallback((v: ViewerOpen) => setViewer(v), []);
  const closeViewer = useCallback(() => setViewer(null), []);
  const [ready] = useState(() => !!getRenderer());
  // The effects this machine can show: Fluid Lab needs float render targets. Worked out
  // here because effects/index.ts can't call getRenderer(): scheduler.ts imports it.
  const [fluidOk] = useState(() => !!getRenderer()?.fluid);
  const effects = useMemo(() => EFFECT_LIST.filter((e) => (!e.stirs || fluidOk) && !(phone && e.id === STUDIO_ID)), [fluidOk, phone]);

  // A session saved on another machine may open on an effect this one can't show, and so may a
  // switch to the phone layout.
  useEffect(() => {
    if (!effects.some((e) => e.id === state.effectId)) dispatch({ type: "effect", id: effects[0].id });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [effects]);

  // What the surround grows from. The brush changes how stirring feels, not the picture, so a
  // brush-only change keeps the ring.
  const center = useMemo(
    () => (effect.stirs ? JSON.stringify({ ...genome, params: { ...genome.params, brush: null } }) : genome),
    [effect, genome],
  );

  // Regrow the surround whenever the center changes (debounced while dragging sliders).
  useEffect(() => {
    const t = setTimeout(
      () => setRing(mutationRing(effect, genome, RING_CELLS.length, { strength: state.strength, locked: lockSet, effects: EFFECTS, moving: playback.playing })),
      ring.length ? 220 : 0,
    );
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [center, state.strength, state.ringNonce, lockSet, effect]);

  // For browser tests (src/testHook.ts).
  useEffect(() => noteRing(ring), [ring]);
  useEffect(() => noteLook(genome), [genome]);

  useEffect(() => {
    const t = setTimeout(() => persist(state), 400);
    return () => clearTimeout(t);
  }, [state]);

  const setParams = useCallback(
    (patch: Partial<ParamValues>, key: string) =>
      dispatch({ type: "set", genome: { ...genome, params: { ...genome.params, ...patch } as ParamValues }, key }),
    [genome],
  );
  // A material is a look, not a nudge: one undo step per press (no merge key), and locks, which
  // guard against mutation, don't hold it back.
  const setMaterial = useCallback(
    (name: keyof typeof MATERIALS) =>
      dispatch({ type: "set", genome: { ...genome, params: { ...genome.params, ...MATERIALS[name] } as ParamValues } }),
    [genome],
  );
  // The same for a skin of Alien Forge or a quick material of Layer Forge (docs/alien.md).
  const setLook = useCallback((g: Genome) => dispatch({ type: "set", genome: g }), []);
  const setGradient = useCallback(
    (gradient: Gradient, key?: string) => dispatch({ type: "set", genome: { ...genome, gradient }, key }),
    [genome],
  );
  const randomize = useCallback(() => {
    const g = randomGenome(effect, genome, lockSet, EFFECTS, playback.playing);
    // The stir is the user's own work and the brush a tool: Clear stir is how to start over.
    if (effect.stirs) {
      // A material, not five random dials: those leave most draws stiff or rubbery.
      g.params = { ...g.params, ...randomMaterial(materialOf(genome.params), lockSet), stir: genome.params.stir, brush: genome.params.brush };
    }
    dispatch({ type: "pick", genome: g });
  }, [effect, genome, lockSet]);
  // Mutation never changes the stir, and the brush is a tool, not part of the look: an adopted
  // mutation keeps the current ones, like Randomize. A tile carries those of when the ring grew,
  // which regrows 220 ms after a stroke and not at all for a brush change.
  const pick = useCallback(
    (g: Genome) => {
      const keep = effect.stirs && g.effect === effect.id;
      dispatch({ type: "pick", genome: keep ? { ...g, params: { ...g.params, stir: genome.params.stir, brush: genome.params.brush } } : g });
    },
    [effect, genome],
  );
  // Each stroke is its own undo step, so no merge key.
  const stir = useCallback(
    (s: string) => dispatch({ type: "set", genome: { ...genome, params: { ...genome.params, stir: s } } }),
    [genome],
  );
  // History waits while a stroke is recorded: the stroke ends as the log it started from plus
  // itself, which would bring back what an undo, a redo or Clear stir had just changed.
  const stroking = useCallback(() => !!effect.stirs && !!getRenderer()?.fluid?.stroking, [effect]);
  const undo = useCallback(() => {
    if (!stroking()) dispatch({ type: "undo" });
  }, [stroking]);
  const redo = useCallback(() => {
    if (!stroking()) dispatch({ type: "redo" });
  }, [stroking]);
  const clearStir = useCallback(() => {
    if (!stroking()) stir("");
  }, [stroking, stir]);
  // Not every saved look can run here: Fluid Lab needs float render targets.
  const canOpen = useCallback((g: Genome) => effects.some((e) => e.id === g.effect), [effects]);
  // The main image, or a saved look, sent as a picture to the effect that accepts one
  // (docs/pictures.md). That effect keeps its dials, and the send is one undo step there; the
  // sender is left alone.
  const canSendPictureOf = useCallback(
    (g: Genome) => canSend(g, EFFECTS) && canOpen(g) && effects.some((e) => e.id === PICTURE_TARGET),
    [canOpen, effects],
  );
  const canSendPicture = canSendPictureOf(genome);
  const sendPicture = useCallback(
    (mode: number, source: Genome = genome) => {
      if (!canSendPictureOf(source)) return;
      dispatch({ type: "effect", id: PICTURE_TARGET });
      dispatch({ type: "set", genome: withPicture(state.genomes[PICTURE_TARGET], source, mode) });
    },
    [canSendPictureOf, state.genomes, genome],
  );
  const removePicture = useCallback(
    () => dispatch({ type: "set", genome: { ...genome, params: { ...genome.params, picture: "" } } }),
    [genome],
  );
  // Images nothing uses any more go once the Library has loaded, and only when every saved look
  // was read: a Library in memory, or one whose read failed, may not show every look using one.
  const cleaned = useRef(false);
  useEffect(() => {
    if (!library.loaded || cleaned.current) return;
    cleaned.current = true;
    const keep = cleanupReferences(Object.values(latest.current.genomes), { read: library.read, looks: library.all.map((l) => l.genome) });
    if (keep) void images.cleanup(keep);
  }, [library.loaded, library.read, library.all, images]);

  // A short message for the layout to show (desktop toast, phone notify).
  const [note, setNote] = useState("");
  /** Brings an image file in and uses it: as Texture Forge's picture in mode (one undo step
   *  there), or as a layer. Returns a note to show, or null. */
  // Layer Forge's stack (docs/layers.md). The selected layer is what the main image's gestures
  // and the panel act on; any change in the stack's size selects the top.
  const stackCount = stackSize(state.genomes[LAYERS_ID]);
  const [picked, setPicked] = useState(stackCount);
  const lastCount = useRef(stackCount);
  if (lastCount.current !== stackCount) {
    lastCount.current = stackCount;
    if (picked !== stackCount) setPicked(stackCount);
  }
  const selectedLayer = Math.min(Math.max(picked, stackCount ? 1 : 0), stackCount);
  /** Why source can't be added to Layer Forge, or null if it can. */
  const addLayerReason = useCallback(
    (source: Genome) => (source.effect !== "image" && !canOpen(source) ? "This look can't open on this device" : addRefusal(state.genomes[LAYERS_ID], source, EFFECTS)),
    [canOpen, state.genomes],
  );
  /** Puts source on top of Layer Forge's stack, switching there: one undo step there. */
  const addLayer = useCallback((source: Genome, name: string): boolean => {
    const next = stackAdd(latest.current.genomes[LAYERS_ID], source, name, EFFECTS);
    if (!next) return false;
    if (latest.current.effectId !== LAYERS_ID) dispatch({ type: "effect", id: LAYERS_ID });
    dispatch({ type: "set", genome: next });
    latest.current = { ...latest.current, genomes: { ...latest.current.genomes, [LAYERS_ID]: next } };
    return true;
  }, []);
  const stackSet = useCallback((g: Genome, key?: string) => dispatch({ type: "set", genome: g, key }), []);
  // Locks go with their layers (they're keyed by slot).
  const relock = useCallback((locks: string[]) => dispatch({ type: "setLocks", id: LAYERS_ID, locks }), []);
  const removeLayer = useCallback(
    (k: number) => {
      const g = latest.current.genomes[LAYERS_ID];
      relock(removeLocks(latest.current.locks[LAYERS_ID], stackSize(g), k));
      stackSet(stackRemove(g, k));
    },
    [stackSet, relock],
  );
  const moveLayer = useCallback(
    (from: number, to: number) => {
      const g = latest.current.genomes[LAYERS_ID];
      relock(moveLocks(latest.current.locks[LAYERS_ID], stackSize(g), from, to));
      stackSet(stackMove(g, from, to));
      setPicked(to);
    },
    [stackSet, relock],
  );
  const setLayerShown = useCallback((k: number, shown: boolean) => {
    const g = latest.current.genomes[LAYERS_ID];
    stackSet({ ...g, params: { ...g.params, [slot(k, "Show")]: shown ? 1 : 0 } });
  }, [stackSet]);
  /** Layer k's own look (its dials in place, or a replaced image); edits with one key merge. */
  const setLayerSource = useCallback((k: number, source: Genome, key?: string, name?: string) => {
    const g = latest.current.genomes[LAYERS_ID];
    stackSet({ ...g, params: { ...g.params, [slot(k)]: JSON.stringify(source), ...(name ? { [slot(k, "Name")]: name } : {}) } }, key);
  }, [stackSet]);

  const addImage = useCallback(
    async (file: File, to: "layer" | "picture", mode = 0): Promise<string | null> => {
      const r = await images.add(file);
      if ("error" in r) return r.error;
      if (to === "picture") {
        dispatch({ type: "effect", id: PICTURE_TARGET });
        dispatch({ type: "set", genome: withPicture(latest.current.genomes[PICTURE_TARGET], r.genome, mode) });
      } else {
        const why = addRefusal(latest.current.genomes[LAYERS_ID], r.genome, EFFECTS);
        if (why) return why;
        addLayer(r.genome, file.name || "image");
      }
      return r.note ?? null;
    },
    [images, addLayer],
  );
  /** Layer k's image, replaced by file, keeping the layer's settings. */
  const replaceLayerImage = useCallback(
    async (k: number, file: File): Promise<string | null> => {
      const r = await images.add(file);
      if ("error" in r) return r.error;
      setLayerSource(k, r.genome, undefined, file.name || "image");
      return r.note ?? null;
    },
    [images, setLayerSource],
  );
  // Animation Forge (docs/animation.md).
  /** Why look can't be animated here, or null if it can. */
  const animateReason = useCallback(
    // A timeline has no dials for Animation Forge to move (docs/studio.md).
    (look: Genome) => (look.effect === STUDIO_ID ? "A Studio Forge look has no dials to animate" : look.effect !== "image" && !canOpen(look) ? "This look can't open on this device" : null),
    [canOpen],
  );
  /** Puts look in Animation Forge (one undo step there), switches there and plays. An Animation
   *  Forge look is opened as it is rather than wrapped again. */
  const animate = useCallback(
    (look: Genome, name: string): boolean => {
      if (animateReason(look)) return false;
      const cur = latest.current;
      const next = look.effect === ANIMATE_ID ? structuredClone(look) : animated(look, name, cur.genomes[ANIMATE_ID], EFFECTS);
      if (cur.effectId !== ANIMATE_ID) dispatch({ type: "effect", id: ANIMATE_ID });
      if (JSON.stringify(next) !== JSON.stringify(cur.genomes[ANIMATE_ID])) dispatch({ type: "set", genome: next });
      latest.current = { ...cur, effectId: ANIMATE_ID, genomes: { ...cur.genomes, [ANIMATE_ID]: next } };
      playback.play();
      return true;
    },
    [animateReason],
  );
  /** One of Animation Forge's dials set moving (null: still); edits with one key merge. */
  const setMove = useCallback((key: string, mv: Motion | null, mergeKey?: string) => {
    dispatch({ type: "set", genome: withMove(latest.current.genomes[ANIMATE_ID], key, mv), key: mergeKey });
  }, []);
  /** Animation Forge's look, edited in place; edits with one key merge. */
  const setAnimateLook = useCallback((look: Genome, mergeKey?: string) => {
    const g = latest.current.genomes[ANIMATE_ID];
    dispatch({ type: "set", genome: { ...g, params: { ...g.params, look: JSON.stringify(look) } }, key: mergeKey });
  }, []);
  // Studio Forge (docs/studio.md): its timeline, and the clip the panel and the keys act on.
  const timeline = timelineOf(state.genomes[STUDIO_ID]);
  const [pickedClip, setSelectedClip] = useState<string | null>(null);
  const selectedClip = clipOf(timeline, pickedClip)?.id ?? null;
  /** The timeline, replaced: one undo step in Studio Forge; edits with one key merge. */
  const setTimeline = useCallback((tl: Timeline, key?: string) => {
    const cur = latest.current;
    const next = withTimeline(cur.genomes[STUDIO_ID], tl);
    dispatch({ type: "set", genome: next, key });
    latest.current = { ...cur, genomes: { ...cur.genomes, [STUDIO_ID]: next } };
  }, []);
  /** Why look can't be a clip, or null if it can. */
  const clipReason = useCallback(
    (look: Genome) => (look.effect !== "image" && !canOpen(look) ? "This look can't open on this device" : clipRefusal(timelineOf(state.genomes[STUDIO_ID]), look, EFFECTS)),
    [canOpen, state.genomes],
  );
  /** Puts look on the timeline as a clip (at the end of the selected clip's track, or the bottom
   *  one), switching to Studio Forge and selecting it. Returns why it couldn't, or null. */
  const addClip = useCallback(
    (look: Genome, name: string, opts: AddOptions = {}): string | null => {
      const cur = latest.current;
      const tl = timelineOf(cur.genomes[STUDIO_ID]);
      const why = (look.effect !== "image" && !canOpen(look) ? "This look can't open on this device" : null) ?? clipRefusal(tl, look, EFFECTS);
      if (why) return why;
      const r = timelineAdd(tl, look, name, defaultLength(look, EFFECTS), opts);
      if ("refusal" in r) return r.refusal;
      if (cur.effectId !== STUDIO_ID) dispatch({ type: "effect", id: STUDIO_ID });
      setTimeline(r.tl);
      latest.current = { ...latest.current, effectId: STUDIO_ID };
      setSelectedClip(r.clip.id);
      return null;
    },
    [canOpen, setTimeline],
  );

  // Animation Forge plays when you go there (but the app still starts paused).
  const wasEffect = useRef(state.effectId);
  useEffect(() => {
    if (state.effectId === ANIMATE_ID && wasEffect.current !== ANIMATE_ID) playback.play();
    wasEffect.current = state.effectId;
  }, [state.effectId]);

  const saveLook = library.save;
  const openLook = useCallback(
    (g: Genome) => {
      if (!canOpen(g)) return;
      dispatch({ type: "effect", id: g.effect });
      dispatch({ type: "set", genome: structuredClone(g) });
    },
    [canOpen],
  );
  useEffect(() => noteOpen(openLook), [openLook]);
  const stills = useStills(library, canOpen);
  const [exportHeld, setExportBusy] = useState(false);
  const exportBusy = exportHeld || !!stills.job;
  useEffect(() => noteStills(async (ids, choice, folder) => {
    await stills.start(library.all.filter((l) => ids.includes(l.id)), choice, folder);
    return stills.last();
  }), [stills, library.all]);

  return {
    state, dispatch, effects, effect, genome, locks, lockSet, ring,
    aspect: ASPECTS[state.aspect],
    lineage: state.lineage[state.effectId],
    viewer, openViewer, closeViewer,
    library, images, stills, exportBusy, setExportBusy, exportTarget, exportFrame0, exportLookId, setExportTarget,
    setParams, setMaterial, setLook, setGradient, randomize, pick, undo, redo, stir, clearStir, saveLook, openLook, canOpen, ready,
    canSendPicture, canSendPictureOf, sendPicture, removePicture,
    note, setNote, addImage,
    selectedLayer, setSelectedLayer: setPicked, addLayerReason, addLayer, removeLayer, moveLayer, setLayerShown, setLayerSource, replaceLayerImage,
    animateReason, animate, setMove, setAnimateLook,
    timeline, selectedClip, setSelectedClip, setTimeline, clipReason, addClip,
  };
}

export type Lumen = ReturnType<typeof useLumen>;
