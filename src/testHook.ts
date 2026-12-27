import { defaultGenome, EFFECTS } from "./effects";
import { materialOf } from "./effects/fluid";
import { MATERIALS, RANDOM_JITTER } from "./effects/materials";
import { FluidSim, gridFor, viscosity } from "./engine/fluid";
import { FluidHost } from "./engine/fluidHost";
import { materialKey, newtonian, WATER } from "./engine/material";
import { playback } from "./engine/playback";
import { getRenderer } from "./engine/scheduler";
import { decodeStir, encodeStir, MAX_STROKE_TICKS, SETTLE_TICKS } from "./engine/stir";
import type { Genome, ParamDef } from "./engine/types";
import { DEFAULT_CHOICE, type VideoChoice } from "./video/plan";
import { canEncodeVideo, CanvasSource, Mp4OutputFormat, Output, Quality, StreamTarget } from "mediabunny";
import { BlobParts, blobPartsStream } from "./video/blobParts";
import { pickCodec, videoBitrate } from "./video/codec";
import { renderVideo } from "./video/render";
import { handleFolder, setTestFolder, testFolder, type StillsFolder } from "./stills/folder";
import type { StillsChoice } from "./stills/plan";

let ringNow: Genome[] = [];
/** The ring's genomes as useLumen last grew them, for ring() below. */
export function noteRing(ring: Genome[]) {
  ringNow = ring;
}
let exportedAt: number | null = null;
/** The clock time an export (or a phone share) was drawn at, for lastExport() below. */
export function noteExport(t: number) {
  exportedAt = t;
}
let viewerNow: Genome | null = null;
/** The genome the full-screen viewer shows (null when it's closed), for viewerGenome() below. */
export function noteViewer(g: Genome | null) {
  viewerNow = g;
}
let lookNow: Genome | null = null;
/** The main image's look, for renderAt() below. */
export function noteLook(look: Genome) {
  lookNow = look;
}
let openNow: ((look: Genome) => void) | null = null;
/** The app's openLook, for open() below. */
export function noteOpen(open: (look: Genome) => void) {
  openNow = open;
}

let gate: Promise<void> | null = null;
let openGate: (() => void) | null = null;
let stillsNow: ((ids: string[], choice: StillsChoice, folder: StillsFolder) => Promise<string>) | null = null;
/** The app's stills job, for stills() below. */
export function noteStills(run: (ids: string[], choice: StillsChoice, folder: StillsFolder) => Promise<string>) {
  stillsNow = run;
}

/** A dial as the manual describes it (scripts/manual-shots.mjs): its ParamDef without the
 *  `when` function, and whether it has one. */
export type DialInfo = Omit<ParamDef, "when"> & { conditional: boolean };

function effectOf(id: string) {
  const e = EFFECTS[id];
  if (!e) throw new Error(`no effect ${id}`);
  return e;
}

function paramOf(look: Genome, key: string): ParamDef {
  const p = effectOf(look.effect).params.find((p) => p.key === key);
  if (!p) throw new Error(`${look.effect} has no param ${key}`);
  return p;
}

/** A look drawn through renderTiled, as an export is, at w × h and clock time t: a data URL. */
async function renderLook(look: Genome, w: number, h: number, t = 0, type: "image/jpeg" | "image/png" = "image/jpeg"): Promise<string> {
  const r = getRenderer();
  if (!r) throw new Error("WebGL2 is not available.");
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  await r.renderTiled(c, look, undefined, t);
  return c.toDataURL(type, 0.9);
}

/** Renders kept by name, for keptDiff(). */
const kept = new Map<string, Uint8ClampedArray>();

/** The main look exported at edge × edge at clock time t, kept under name: how much neighboring
 *  columns differ across the tile seam at x = 1024, and elsewhere. */
async function renderAt(t: number, edge: number, name = "last"): Promise<{ seam: number; inner: number }> {
  const c = document.createElement("canvas");
  c.width = c.height = edge;
  await getRenderer()!.renderTiled(c, lookNow!, undefined, t);
  const d = c.getContext("2d")!.getImageData(0, 0, edge, edge).data;
  kept.set(name, d);
  const step = (x: number) => {
    let s = 0;
    for (let y = 0; y < edge; y++) for (let k = 0; k < 3; k++) s += Math.abs(d[(y * edge + x) * 4 + k] - d[(y * edge + x + 1) * 4 + k]);
    return s / edge / 3;
  };
  return { seam: step(1023), inner: (step(511) + step(1535)) / 2 };
}

/** What browser tests (scripts/fluid-tests.mjs) reach through window.__lumenTest. */
export interface LumenTest {
  fluid: {
    create(w: number, h: number): FluidSim;
    host(longEdge: number): FluidHost;
    viscosity: typeof viscosity;
    gridFor: typeof gridFor;
    WATER: typeof WATER;
    newtonian: typeof newtonian;
    materialKey: typeof materialKey;
    MATERIALS: typeof MATERIALS;
    RANDOM_JITTER: number;
    materialOf: typeof materialOf;
  };
  /** The host the app itself drives (Renderer.fluid). */
  liveHost(): FluidHost | null;
  /** The sizes of the pictures the renderer holds now (scripts/picture-tests.mjs). */
  pictures(): [number, number][];
  /** The sizes of the image textures the renderer holds now (scripts/layer-tests.mjs). */
  images(): [number, number][];
  /** How many draws the renderer has made, to check that a view settles. */
  draws(): number;
  /** The ring's genomes (scripts/motion-tests.mjs). */
  ring(): Genome[];
  /** Pictures the renderer has made (not redrawn). */
  pictureMakes(): number;
  /** The genome the full-screen viewer shows, or null when it's closed. */
  viewerGenome(): Genome | null;
  /** The main look exported at clock time t, kept under name (see renderAt above). */
  renderAt(t: number, edge: number, name?: string): Promise<{ seam: number; inner: number }>;
  /** The same at the clock's time now, as the Export button does: { t, ... }. */
  exportNow(edge: number, name?: string): Promise<{ t: number; seam: number; inner: number }>;
  /** How two kept renders differ: pixels that differ, and the largest channel difference. */
  keptDiff(a: string, b: string): { n: number; max: number };
  /** Loses the WebGL context, as a driver reset would (scripts/video-tests.mjs). */
  loseContext(): void;
  /** A kept render's pixels, to compare with a decoded video frame. */
  kept(name: string): Uint8ClampedArray | null;
  /** The app's clock (scripts/motion-tests.mjs). */
  clock: { seek(t: number): void; play(): void; pause(): void; time(): number; playing(): boolean; shed(): void };
  /** The clock time the last export was drawn at. */
  lastExport(): number | null;
  /** A video of the main look (docs/video.md), as an object URL (scripts/video-tests.mjs). */
  video(choice?: Partial<VideoChoice>, aspect?: { w: number; h: number }, bitrate?: number): Promise<{ url: string; mime: string; ext: string; w: number; h: number; count: number; bytes: number }>;
  /** Records a canvas that something else draws (a stirred fluid, which can't be exported) as an MP4
   *  through the export's own encoder: frames at fps from now until stop(), which gives an object
   *  URL. bitrate multiplies the export's target, as for video(). */
  recordCanvas(canvas: HTMLCanvasElement, fps: number, bitrate?: number): Promise<{ stop(): Promise<{ url: string; mime: string; count: number; bytes: number }> }>;
  /** Opens a look as the Library does (the app's openLook): switches forge, one undo step. */
  open(look: Genome): void;
  /** A forge's starting look. */
  defaultLook(id: string): Genome;
  /** A forge's name, blurb and every dial the panel can show (not its text params). */
  effectInfo(id: string): { id: string; name: string; blurb: string; dials: DialInfo[] };
  /** Whether the panel shows a param for this look (its `when`, or true). */
  shows(look: Genome, key: string): boolean;
  /** A look drawn through renderTiled at w × h and clock time t (default 0), as a data URL
   *  (JPEG at 0.9 unless type says PNG). */
  renderLook(look: Genome, w: number, h: number, t?: number, type?: "image/jpeg" | "image/png"): Promise<string>;
  /** Installs an OPFS directory `stills` (emptied) as the stills folder; failWith makes every write throw that DOMException. */
  stillsFolder(opts?: { failWith?: string; hold?: boolean }): Promise<void>;
  /** With hold: true every write of the folder waits until this is called (a gate for tests of a running batch). */
  releaseStills(): void;
  /** The files in that directory, decoded. */
  stillsFiles(): Promise<{ name: string; type: string; bytes: number; w: number; h: number }[]>;
  /** Runs the batch on these saved looks (Library order) into the installed folder; resolves with its message. */
  stills(ids: string[], choice: StillsChoice): Promise<string>;
  /** A w x h PNG written through the installed folder. */
  writeStill(name: string, w: number, h: number): Promise<void>;
  stillsHas(name: string): Promise<boolean>;
  /** renderTiled of the main look with an already-aborted signal: the error's name. */
  cancelledRender(): Promise<string>;
  /** Cancels renderTiled at "start" (pre-aborted), "images" (right after it starts) or "tile" (from onProgress) on an edge x edge canvas, drawing Texture Forge with a picture of a Texture Forge with a picture of a Texture Forge (four looks, three nested pictures, so big exports exceed the picture budget): the error name, the renderer's exportScale afterwards, the exportPictureScale it started with (budget), and the picture textures alive but not cached, before and after (a cancel mustn't leak one). */
  cancelledAt(when: "start" | "images" | "tile", edge: number): Promise<{ name: string; scale: number; budget: number; orphans: [number, number] }>;
  stir: {
    encodeStir: typeof encodeStir;
    decodeStir: typeof decodeStir;
    MAX_STROKE_TICKS: number;
    SETTLE_TICKS: number;
  };
}

declare global {
  interface Window {
    __lumenTest?: LumenTest;
  }
}

function gl(): WebGL2RenderingContext {
  const r = getRenderer();
  if (!r) throw new Error("WebGL2 is not available.");
  return r.gl;
}

async function stillsDir(): Promise<FileSystemDirectoryHandle> {
  return (await navigator.storage.getDirectory()).getDirectoryHandle("stills", { create: true });
}

/** Exposes engine internals to browser tests, only when the URL ends in #test. */
export function installTestHook(): void {
  if (location.hash !== "#test") return;
  window.__lumenTest = {
    fluid: {
      create: (w, h) => new FluidSim(gl(), w, h),
      host: (longEdge) => new FluidHost(gl(), longEdge),
      viscosity,
      gridFor,
      WATER,
      newtonian,
      materialKey,
      MATERIALS,
      RANDOM_JITTER,
      materialOf,
    },
    liveHost: () => getRenderer()?.fluid ?? null,
    pictures: () => getRenderer()?.heldPictures ?? [],
    images: () => getRenderer()?.heldImages ?? [],
    draws: () => getRenderer()?.draws ?? 0,
    ring: () => ringNow,
    pictureMakes: () => getRenderer()?.makes ?? 0,
    viewerGenome: () => viewerNow,
    renderAt,
    exportNow: async (edge, name) => {
      const t = playback.time();
      return { t, ...(await renderAt(t, edge, name)) };
    },
    kept: (name) => kept.get(name) ?? null,
    loseContext: () => gl().getExtension("WEBGL_lose_context")?.loseContext(),
    keptDiff: (a, b) => {
      const x = kept.get(a), y = kept.get(b);
      if (!x || !y || x.length !== y.length) return { n: -1, max: 255 };
      let n = 0, max = 0;
      for (let i = 0; i < x.length; i += 4) {
        const d = Math.max(Math.abs(x[i] - y[i]), Math.abs(x[i + 1] - y[i + 1]), Math.abs(x[i + 2] - y[i + 2]));
        if (d) n++;
        if (d > max) max = d;
      }
      return { n, max };
    },
    clock: {
      seek: (t) => playback.seek(t),
      play: () => playback.play(),
      pause: () => playback.pause(),
      time: () => playback.time(),
      playing: () => playback.playing,
      // Three slow main draws in a row, as a heavy look while playing would report.
      shed: () => [50, 50, 50].forEach((ms) => playback.report("main", ms)),
    },
    lastExport: () => exportedAt,
    video: async (choice = {}, aspect = { w: 1, h: 1 }, bitrate) => {
      const v = await renderVideo(getRenderer()!, lookNow!, aspect, { ...DEFAULT_CHOICE, ...choice }, { bitrate });
      return { url: URL.createObjectURL(v.blob), mime: v.mime, ext: v.ext, w: v.size[0], h: v.size[1], count: v.count, bytes: v.blob.size };
    },
    recordCanvas: async (canvas, fps, bitrate) => {
      const quality = (c: "avc" | "vp9") => new Quality({ bitrate: videoBitrate(c, canvas.width, canvas.height, fps, bitrate), bitrateMode: "variable" });
      const codec = await pickCodec((c) => canEncodeVideo(c, { width: canvas.width, height: canvas.height, quality: quality(c), frameRate: fps }));
      if (codec !== "avc") throw new Error("recordCanvas needs H.264");
      const parts = new BlobParts();
      const output = new Output({ format: new Mp4OutputFormat({ fastStart: false }), target: new StreamTarget(blobPartsStream(parts), { chunked: true, chunkSize: 8 << 20 }) });
      const source = new CanvasSource(canvas, { codec, quality: quality(codec), keyFrameInterval: 2 });
      output.addVideoTrack(source, { frameRate: fps });
      await output.start();
      const t0 = performance.now();
      let count = 0, live = true, queue: Promise<void> = Promise.resolve();
      const tick = () => {
        if (!live) return;
        // One frame for each 1/fps of wall time that has passed (a late tick is added once).
        const due = Math.floor(((performance.now() - t0) / 1000) * fps) + 1;
        if (due > count) {
          const i = count++;
          queue = queue.then(() => source.add(i / fps, 1 / fps));
        }
        requestAnimationFrame(tick);
      };
      tick();
      return {
        stop: async () => {
          live = false;
          await queue;
          await output.finalize();
          return { url: URL.createObjectURL(parts.blob("video/mp4")), mime: "video/mp4", count, bytes: parts.blob("video/mp4").size };
        },
      };
    },
    open: (look) => {
      if (!openNow) throw new Error("the app hasn't started");
      openNow(look);
    },
    defaultLook: (id) => {
      effectOf(id);
      return defaultGenome(id);
    },
    effectInfo: (id) => {
      const e = effectOf(id);
      const dials = e.params
        .filter((p) => p.kind !== "text")
        .map(({ when, ...p }) => ({ ...p, conditional: !!when }) as DialInfo);
      return { id: e.id, name: e.name, blurb: e.blurb, dials };
    },
    shows: (look, key) => paramOf(look, key).when?.(look.params) ?? true,
    renderLook,
    stillsFolder: async (opts = {}) => {
      const root = await navigator.storage.getDirectory();
      await root.removeEntry("stills", { recursive: true }).catch((e) => {
        if (!(e instanceof DOMException && e.name === "NotFoundError")) throw e;
      });
      const f = await handleFolder(await stillsDir());
      if (!f) throw new Error("no permission for the test folder");
      const { failWith, hold } = opts;
      gate = hold ? new Promise<void>((res) => (openGate = res)) : null;
      const held = gate;
      setTestFolder(failWith ? { ...f, write: async () => { throw new DOMException("x", failWith); } } : held ? { ...f, write: async (n, b) => { await held; await f.write(n, b); } } : f);
    },
    releaseStills: () => openGate?.(),
    stillsFiles: async () => {
      const out: { name: string; type: string; bytes: number; w: number; h: number }[] = [];
      for await (const [name, h] of (await stillsDir()) as unknown as AsyncIterable<[string, FileSystemHandle]>) {
        if (h.kind !== "file") continue;
        const file = await (h as FileSystemFileHandle).getFile();
        const bmp = await createImageBitmap(file);
        out.push({ name, type: file.type, bytes: file.size, w: bmp.width, h: bmp.height });
        bmp.close();
      }
      return out.sort((a, b) => a.name.localeCompare(b.name));
    },
    writeStill: async (name, w, h) => {
      const f = testFolder();
      if (!f) throw new Error("no test folder");
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      const ctx = c.getContext("2d")!;
      ctx.fillStyle = "#c33";
      ctx.fillRect(0, 0, w, h);
      const blob = await new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("no blob"))), "image/png"));
      await f.write(name, blob);
    },
    stills: async (ids, choice) => {
      const f = testFolder();
      if (!f || !stillsNow) throw new Error("no test folder");
      return stillsNow(ids, choice, f);
    },
    stillsHas: async (name) => {
      const f = testFolder();
      if (!f) throw new Error("no test folder");
      return f.has(name);
    },
    cancelledRender: async () => {
      const c = document.createElement("canvas");
      c.width = c.height = 256;
      const ac = new AbortController();
      ac.abort();
      try {
        await getRenderer()!.renderTiled(c, lookNow!, undefined, 0, { signal: ac.signal });
        return "no error";
      } catch (e) {
        return (e as Error).name;
      }
    },
    cancelledAt: async (when, edge) => {
      const c = document.createElement("canvas");
      c.width = c.height = edge;
      const ac = new AbortController();
      if (when === "start") ac.abort();
      const r = getRenderer()!;
      // Three nested pictures: the export budget is 1 GiB, so a big edge needs a scale below 1.
      let look = defaultGenome("textures");
      for (let i = 0; i < 3; i++) look = { ...defaultGenome("textures"), seed: i + 1, params: { ...defaultGenome("textures").params, picture: JSON.stringify(look) } };
      const budget = r.exportPictureScale(look, [edge, edge]).scale;
      const orphans = () => r.pictureTextures - r.heldPictures.length;
      const before = orphans();
      let name = "no error";
      try {
        const p = r.renderTiled(c, look, when === "tile" ? () => ac.abort() : undefined, 0, { signal: ac.signal });
        if (when === "images") ac.abort();
        await p;
      } catch (e) {
        name = (e as Error).name;
      } finally {
        c.width = c.height = 0;
      }
      return { name, scale: r.exportScaleNow, budget, orphans: [before, orphans()] };
    },
    stir: { encodeStir, decodeStir, MAX_STROKE_TICKS, SETTLE_TICKS },
  };
}
