import { supportsFluid } from "./fluid";
import { FluidHost } from "./fluidHost";
import { buildFragment, SEED_PROBE, uniformName, VERT } from "./glsl";
import { coverCrop } from "../images/images";
import { gradientKey, gradientPixels, GRAD_SAMPLES } from "./gradient";
import { clockFor, motionUniforms, moves, type Clock } from "./motion";
import { playback } from "./playback";
import { budgetScale, imageIds, MAX_LAYERS, parseSource, pictureSize, sourcesOf, stirSource } from "./picture";
import type { EffectDef, Genome, GpuInfo, RGB } from "./types";

interface Program {
  prog: WebGLProgram;
  uniforms: Map<string, WebGLUniformLocation | null>;
}

/** A source genome drawn into a texture for another effect to sample. */
interface Picture {
  tex: WebGLTexture;
  fb: WebGLFramebuffer;
  w: number;
  h: number;
  /** Made for an export, and deleted when it ends. */
  big: boolean;
  /** In 16-bit float (EffectDef.fine). */
  fine: boolean;
  /** The moment a moving look's picture was drawn at (see momentKey); redrawn in place for another. */
  at?: string;
}
/** A moment, as moving pictures remember it. */
const momentKey = (c: Clock) => `${c.t}|${c.loop}|${c.mode}`;
/** A picture that a draw needs, found by walking its sources. */
interface PictureNode {
  json: string;
  src: Genome;
  size: [number, number];
  depth: number;
  fine: boolean;
  /** The moment it's drawn at, when not the draw's own (EffectDef.sourceClock). */
  clock?: Clock;
}
/** Bytes of live pictures kept (with their mipmaps), least recently used dropped first. */
const LIVE_BYTES = 96 * 2 ** 20;
const bytesOf = (p: { w: number; h: number; fine?: boolean }) => ((p.w * p.h * 16) / 3) * (p.fine ? 2 : 1);
/** Bytes an export's pictures may take; past it they're all drawn smaller by one factor. */
const EXPORT_BYTES = 2 ** 30;
/** Bytes of live image textures kept, least recently used dropped first. */
const IMAGE_BYTES = 64 * 2 ** 20;

/** An imported image decoded for one size of draw. */
interface ImageTexture {
  tex: WebGLTexture;
  w: number;
  h: number;
  /** Made for an export, and deleted when it ends. */
  big: boolean;
}

const TILE = 1024;
/** Why an export stopped when the context was lost (Windows resets a driver that hangs). */
export const CONTEXT_LOST = "the graphics driver reset. Reload the app to draw again";
/** How long an export draws tiles before it lets the page run. */
const YIELD_MS = 12;

/** Resolves on a new task. */
function nextTask(): Promise<void> {
  return new Promise((resolve) => {
    const c = new MessageChannel();
    c.port1.onmessage = () => {
      c.port1.close();
      resolve();
    };
    c.port2.postMessage(0);
  });
}

/** Lets the page run. With paint, past the next frame while the window shows, so the page paints
 *  and its own tasks (React's) run: a chain of tasks alone starved both, and so did going on from
 *  inside the frame's callback. Else, and while the window is hidden (no frames come then, and
 *  timers slow), on a new task. */
async function yieldToPage(paint: boolean): Promise<void> {
  if (paint && document.visibilityState === "visible") {
    await new Promise<void>((resolve) => {
      const done = () => {
        cancelAnimationFrame(frame);
        document.removeEventListener("visibilitychange", done);
        resolve();
      };
      const frame = requestAnimationFrame(done);
      document.addEventListener("visibilitychange", done);
    });
  }
  await nextTask();
}

/** The TILE-sized tiles [x, y, w, h] of a w × h image, row by row from the bottom. */
function tiles(w: number, h: number): [number, number, number, number][] {
  const out: [number, number, number, number][] = [];
  for (let y = 0; y < h; y += TILE) for (let x = 0; x < w; x += TILE) out.push([x, y, Math.min(TILE, w - x), Math.min(TILE, h - y)]);
  return out;
}

/**
 * One WebGL2 context renders everything (main view, the mutation ring, preset
 * thumbnails, exports) and copies results into ordinary 2D canvases. Browsers cap
 * the number of live WebGL contexts, so this keeps the surround of mutations cheap.
 */
export class Renderer implements GpuInfo {
  readonly canvas: HTMLCanvasElement;
  readonly gl: WebGL2RenderingContext;
  /** Fluid Lab's live simulation, on this context; null without float render targets. */
  readonly fluid: FluidHost | null;
  private programs = new Map<string, Program | null>();
  private gradTex: WebGLTexture;
  private gradCache = "";
  private vao: WebGLVertexArrayObject;
  private seedProbe: { prog: WebGLProgram; seed: WebGLUniformLocation | null } | null = null;
  private seedOffsets = new Map<number, [number, number]>();
  private maxTexture: number;
  /** By key (see pictureKey); Map order is the order of last use. */
  private pictures = new Map<string, Picture>();
  /** Short ids for picture JSON, which can hold a whole stir log. Never reused. */
  private sourceIds = new Map<string, number>();
  private nextSourceId = 0;
  /** How many pictures are being drawn, one inside another. */
  private pictureDepth = 0;
  /** Goes up whenever the live flow changes, so pictures drawn through it are redrawn. */
  private flowGen = 0;
  private pictureFailed = false;
  /** The moment being drawn (docs/animation.md): set by renderTo and renderTiled from the
   *  outermost look, and inherited by the pictures drawn inside it. */
  private clock: Clock | null = null;
  private motionFailed = false;
  /** Drawing an export: moving pictures keep their full size while playing. */
  private exporting = false;
  /** Pictures a running export prepared at its moment: live views drawn between its tiles use them
   *  as they are rather than redraw them at their own. */
  private pinned = new Set<string>();
  /** A video export (docs/video.md) holds its pictures, images and image keys between frames, so
   *  the ones that don't move are made once; endExport() lets them go. */
  private holding = false;
  /** What the frame of a held export has used (picture and image keys): the big ones it didn't
   *  are let go when the frame ends, so a long timeline's clips don't pile up in GPU memory. */
  private frameUse: Set<string> | null = null;
  /** Pictures made (not redrawn), for browser tests (src/testHook.ts). */
  makes = 0;
  /** Picture textures alive now, cached or not, for browser tests that check none leak. */
  pictureTextures = 0;
  /** Draws so far, for browser tests that check a view settles (src/testHook.ts). */
  draws = 0;
  /** The long edge of live pictures for the draw in progress (see pictureSize); pictures drawn
   *  inside it inherit it. */
  private liveEdge = TILE;
  /** The factor an export's outermost pictures are drawn at, to fit EXPORT_BYTES. */
  private exportScale = 1;
  /** The export picture scale now (1 outside an export), for the test hook. */
  get exportScaleNow() {
    return this.exportScale;
  }
  /** Imported images (docs/layers.md): where their files come from, what's known of each, and
   *  their textures by id and size (Map order is the order of last use). */
  private imageLoader: ((id: string) => Promise<Blob | null>) | null = null;
  private imageFiles = new Map<string, Promise<Blob | null>>();
  private imageStates = new Map<string, number>();
  private images = new Map<string, ImageTexture>();
  private imageJobs = new Map<string, Promise<void>>();
  /** Goes up whenever an image finishes loading (or fails), so pictures holding one are redrawn. */
  private imageGen = 0;
  /** imageGen as an export found it: pictures it prepared keep their keys while it runs, though
   *  a live view's image may finish loading meanwhile. */
  private exportGen: number | null = null;
  private imageListeners = new Set<() => void>();
  /** Whether a source's JSON names an image, by JSON. */
  private holdsImages = new Map<string, boolean>();
  readonly blank: WebGLTexture;
  /** Whether pictures can be drawn in 16-bit float. */
  private floats: boolean;

  constructor(private effects: Record<string, EffectDef>) {
    this.canvas = document.createElement("canvas");
    this.canvas.width = TILE;
    this.canvas.height = TILE;
    const gl = this.canvas.getContext("webgl2", {
      preserveDrawingBuffer: true,
      antialias: false,
      premultipliedAlpha: false,
      alpha: false,
    });
    if (!gl) throw new Error("WebGL2 is not available on this machine.");
    this.gl = gl;

    const buf = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    this.vao = gl.createVertexArray()!;
    gl.bindVertexArray(this.vao);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    this.gradTex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, this.gradTex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, GRAD_SAMPLES, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    this.maxTexture = gl.getParameter(gl.MAX_TEXTURE_SIZE);

    this.blank = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, this.blank);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));

    this.floats = supportsFluid(gl);
    this.fluid = this.startFluid();
    this.fluid?.onChange(() => this.flowGen++);
  }

  /** Fluid Lab's simulation, or null if it can't run here. A start that fails even with
   *  float render targets is logged and costs only Fluid Lab; the other effects carry on. */
  private startFluid(): FluidHost | null {
    const gl = this.gl;
    if (!supportsFluid(gl)) return null;
    try {
      return new FluidHost(gl, 512);
    } catch (e) {
      console.error("Fluid Lab unavailable:", e);
      // A start that failed part way may leave its framebuffer or another texture unit bound.
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.activeTexture(gl.TEXTURE0);
      return null;
    }
  }

  private compile(type: number, src: string): WebGLShader | null {
    const gl = this.gl;
    const sh = gl.createShader(type)!;
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      // A lost context compiles nothing, and has no log to tell why.
      if (!gl.isContextLost()) console.error(gl.getShaderInfoLog(sh));
      gl.deleteShader(sh);
      return null;
    }
    return sh;
  }

  /** An effect's program for these #defines (none for the plain shader). */
  private program(effect: EffectDef, defines: string[]): Program | null {
    const id = `${effect.id}|${defines.filter(Boolean).join("|")}`;
    if (this.programs.has(id)) return this.programs.get(id)!;
    const gl = this.gl;
    const vs = this.compile(gl.VERTEX_SHADER, VERT);
    const fs = this.compile(gl.FRAGMENT_SHADER, buildFragment(effect, defines));
    let result: Program | null = null;
    if (vs && fs) {
      const prog = gl.createProgram()!;
      gl.attachShader(prog, vs);
      gl.attachShader(prog, fs);
      gl.bindAttribLocation(prog, 0, "aPos");
      gl.linkProgram(prog);
      if (gl.getProgramParameter(prog, gl.LINK_STATUS)) {
        const uniforms = new Map<string, WebGLUniformLocation | null>();
        for (const n of ["uRes", "uTileOff", "uSeed", "uGrad", ...effect.params.map((p) => uniformName(p.key))]) {
          uniforms.set(n, gl.getUniformLocation(prog, n));
        }
        result = { prog, uniforms };
      } else if (!gl.isContextLost()) {
        console.error(gl.getProgramInfoLog(prog));
      }
    }
    this.programs.set(id, result);
    return result;
  }

  seedOffset = (seed: number): [number, number] => {
    const hit = this.seedOffsets.get(seed);
    if (hit) return hit;
    const gl = this.gl;
    if (!this.seedProbe) {
      const vs = this.compile(gl.VERTEX_SHADER, VERT);
      const fs = this.compile(gl.FRAGMENT_SHADER, SEED_PROBE);
      const prog = gl.createProgram()!;
      gl.attachShader(prog, vs!);
      gl.attachShader(prog, fs!);
      gl.bindAttribLocation(prog, 0, "aPos");
      gl.linkProgram(prog);
      this.seedProbe = { prog, seed: gl.getUniformLocation(prog, "uSeed") };
    }
    gl.useProgram(this.seedProbe.prog);
    gl.uniform1f(this.seedProbe.seed, seed);
    // On the canvas, not in a picture being drawn, whose pixels it would overwrite.
    const fb = gl.getParameter(gl.FRAMEBUFFER_BINDING);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, 8, 1);
    gl.disable(gl.DITHER);
    gl.bindVertexArray(this.vao);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    const px = new Uint8Array(32);
    gl.readPixels(0, 0, 8, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    const bytes = new Uint8Array([0, 4, 8, 12, 16, 20, 24, 28].map((i) => px[i]));
    const f = new Float32Array(bytes.buffer);
    const v: [number, number] = [f[0], f[1]];
    this.seedOffsets.set(seed, v);
    return v;
  };

  private ensureCanvas(w: number, h: number) {
    if (w > this.canvas.width || h > this.canvas.height) {
      this.canvas.width = Math.max(w, this.canvas.width);
      this.canvas.height = Math.max(h, this.canvas.height);
    }
  }

  /** Draw one region (tile) of a full-size image into the bound framebuffer at (vx, vy):
   *  by default the bottom-left of the GL canvas. */
  private draw(g: Genome, fullW: number, fullH: number, offX: number, offY: number, w: number, h: number, vx = 0, vy = 0): void {
    const gl = this.gl;
    const effect = this.effects[g.effect];
    this.draws++;
    // Animation Forge draws its look as it is at this moment, at the same depth.
    if (effect?.resolve) {
      const inner = effect.resolve(g, this.clock ?? clockFor(g, 0), this.effects);
      if (inner) return this.draw(inner, fullW, fullH, offX, offY, w, h, vx, vy);
      gl.viewport(vx, vy, w, h);
      gl.clearColor(0, 0, 0, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
      return;
    }
    // Worked out before the viewport is set: any of them may draw something of its own (a
    // readback, a picture). The variant depends on which textures could be made.
    let extra = effect?.uniforms?.(g, this, this.clock);
    const bound = effect?.textures ? effect.textures(g, this, [fullW, fullH]) : {};
    const variant = [effect?.variant?.(g, bound) ?? ""].flat();
    // Time reaches the shader only while some motion is away from its start: frame 0 and the end
    // of a loop draw with the plain shader, exactly as a still look.
    const motion = effect && this.clock ? motionUniforms(effect, g, this.clock) : null;
    let p = effect && this.program(effect, motion ? [...variant, "MOTION"] : variant);
    if (motion && p) extra = { ...extra, ...motion };
    else if (motion && effect) {
      // A MOTION shader this GPU won't compile: the look is drawn still rather than not at all.
      if (!this.motionFailed && !gl.isContextLost()) console.warn(`Couldn't compile the moving shader of ${effect.name}; drawing it still`);
      this.motionFailed = true;
      p = this.program(effect, variant);
    }
    const textures = p ? Object.entries(bound) : [];
    gl.viewport(vx, vy, w, h);
    if (!p) {
      gl.clearColor(1, 0, 1, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
      return;
    }
    const key = gradientKey(g.gradient);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.gradTex);
    if (key !== this.gradCache) {
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, GRAD_SAMPLES, 1, gl.RGBA, gl.UNSIGNED_BYTE, gradientPixels(g.gradient));
      this.gradCache = key;
    }
    gl.useProgram(p.prog);
    const u = p.uniforms;
    gl.uniform2f(u.get("uRes")!, fullW, fullH);
    gl.uniform2f(u.get("uTileOff")!, offX - vx, offY - vy);
    gl.uniform1f(u.get("uSeed")!, g.seed);
    gl.uniform1i(u.get("uGrad")!, 0);
    for (const def of effect.params) {
      const loc = u.get(uniformName(def.key));
      if (!loc) continue;
      const v = g.params[def.key] ?? def.default;
      if (def.kind === "color") {
        const c = v as RGB;
        gl.uniform3f(loc, c[0], c[1], c[2]);
      } else {
        gl.uniform1f(loc, v as number);
      }
    }
    for (const [name, v] of Object.entries(extra ?? {})) {
      if (!u.has(name)) u.set(name, gl.getUniformLocation(p.prog, name));
      const loc = u.get(name);
      if (!loc) continue;
      if (typeof v === "number") gl.uniform1f(loc, v);
      else gl.uniform4fv(loc, v);
    }
    // Unit 0 holds the gradient; an effect's own textures take units 1, 2, …
    for (const [i, [name, tex]] of textures.entries()) {
      if (!u.has(name)) u.set(name, gl.getUniformLocation(p.prog, name));
      const loc = u.get(name);
      if (!loc) continue;
      gl.activeTexture(gl.TEXTURE1 + i);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.uniform1i(loc, 1 + i);
    }
    gl.bindVertexArray(this.vao);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    // Leave unit 0 active, as the fluid simulation and later draws expect.
    if (textures.length) gl.activeTexture(gl.TEXTURE0);
  }

  /** The sizes of the pictures held now. */
  get heldPictures(): [number, number][] {
    return [...this.pictures.values()].map((p) => [p.w, p.h]);
  }

  /** The sizes of the image textures held now. */
  get heldImages(): [number, number][] {
    return [...this.images.values()].map((t) => [t.w, t.h]);
  }

  /** Where imported images' files come from (the app's image store). Images asked for before
   *  it's set are asked for again. */
  setImageLoader(load: (id: string) => Promise<Blob | null>) {
    this.imageLoader = load;
    this.imageFiles.clear();
    this.imageStates.clear();
    this.imagesChanged();
  }

  /** An image that was missing has been stored (an import, a re-added file): forget that it was
   *  missing, so views holding it load it and redraw. */
  imageArrived(id: string) {
    if (this.imageStates.get(id) !== 2) return;
    this.imageFiles.delete(id);
    this.imageStates.delete(id);
    this.imagesChanged();
  }

  /** Called whenever an image finishes loading or fails, so views holding one redraw. */
  onImages(cb: () => void): () => void {
    this.imageListeners.add(cb);
    return () => this.imageListeners.delete(cb);
  }

  private imagesChanged() {
    this.imageGen++;
    for (const cb of this.imageListeners) cb();
  }

  imageState = (id: string): number => this.imageStates.get(id) ?? 0;

  image = (id: string, res: [number, number], size: [number, number]): WebGLTexture | null => {
    // Known to be missing: nothing to load until imageArrived says otherwise.
    if (this.imageStates.get(id) === 2) return null;
    const [w, h] = this.sizeFor(res, this.pictureDepth);
    const key = `${id}|${w}x${h}`;
    this.frameUse?.add(key);
    const hit = this.images.get(key);
    if (hit) {
      this.images.delete(key);
      this.images.set(key, hit);
      return hit.tex;
    }
    void this.loadImage(id, size, w, h);
    return null;
  };

  /** Decodes image id (its file w × h) cropped to fill and scaled to tw × th, once at a time per
   *  size, and keeps the texture. */
  private loadImage(id: string, [sw0, sh0]: [number, number], tw: number, th: number): Promise<void> {
    const key = `${id}|${tw}x${th}`;
    const running = this.imageJobs.get(key);
    if (running) return running;
    if (this.images.has(key) || !this.imageLoader || this.imageStates.get(id) === 2) return Promise.resolve();
    let file = this.imageFiles.get(id);
    if (!file) this.imageFiles.set(id, (file = this.imageLoader(id).catch(() => null)));
    const job = (async () => {
      const blob = await file;
      if (!blob) {
        this.imageStates.set(id, 2);
        return;
      }
      try {
        const bmp = await decodeCropped(blob, sw0, sh0, tw, th);
        const gl = this.gl;
        const tex = gl.createTexture()!;
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texStorage2D(gl.TEXTURE_2D, Math.floor(Math.log2(Math.max(tw, th))) + 1, gl.RGBA8, tw, th);
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, bmp);
        if ("close" in bmp) bmp.close();
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.generateMipmap(gl.TEXTURE_2D);
        const t: ImageTexture = { tex, w: tw, h: th, big: Math.max(tw, th) > TILE };
        this.images.set(key, t);
        this.imageStates.set(id, 1);
        const live = [...this.images].filter(([, i]) => !i.big);
        let bytes = live.reduce((n, [, i]) => n + bytesOf(i), 0);
        for (const [k, i] of live) {
          if (bytes <= IMAGE_BYTES || i === t) break;
          bytes -= bytesOf(i);
          gl.deleteTexture(i.tex);
          this.images.delete(k);
        }
      } catch (e) {
        console.warn("Couldn't read an image:", e);
        this.imageStates.set(id, 2);
      }
    })().finally(() => {
      this.imageJobs.delete(key);
      this.imagesChanged();
    });
    this.imageJobs.set(key, job);
    return job;
  }

  /** Resolves once every image g draws from is decoded for a draw of size res, so a thumbnail
   *  or an export never catches one still loading. */
  async imagesReady(g: Genome, res: [number, number], liveEdge = TILE, clock: Clock | null = null): Promise<void> {
    const was = this.liveEdge;
    this.liveEdge = liveEdge;
    const jobs: Promise<void>[] = [];
    try {
      const want = (src: Genome, at: [number, number]) => {
        if (src.effect !== "image") return;
        const [w, h] = pictureSize(at, this.maxTexture, liveEdge);
        jobs.push(this.loadImage(String(src.params.image), [src.params.w as number, src.params.h as number], w, h));
      };
      want(g, res);
      // At the moment asked for: a timeline's clips change with it (docs/studio.md).
      const walk = () => {
        for (const n of this.pictureTree(g, res)) want(n.src, n.size);
      };
      if (clock) this.at(clock, walk, this.exporting);
      else walk();
    } finally {
      this.liveEdge = was;
    }
    await Promise.all(jobs);
  }

  picture = (json: string, res: [number, number], own?: Clock | null, wantFine = false): WebGLTexture | null => {
    const src = parseSource(json, this.effects);
    if (!src || this.pictureDepth >= MAX_LAYERS) return null;
    // A look that moves (docs/animation.md) is drawn again, into the same texture, at each moment:
    // the draw's, or the source's own (a clip of a timeline, docs/studio.md).
    const moving = moves(src, this.effects);
    const clock = this.clock && own ? own : this.clock;
    const at = moving && clock ? momentKey(clock) : undefined;
    const fine = wantFine && this.floats;
    const size = this.sizeFor(res, this.pictureDepth, moving, fine);
    const key = this.pictureKey(json, src, size, this.pictureDepth, fine);
    this.frameUse?.add(key);
    // Drawn at its own moment, with everything inside it.
    const drawn = (pic: Picture) => {
      if (!clock || clock === this.clock) return this.drawInto(src, pic);
      let ok = false;
      this.at(clock, () => (ok = this.drawInto(src, pic)), this.exporting);
      return ok;
    };
    const hit = this.pictures.get(key);
    if (hit) {
      this.pictures.delete(key);
      this.pictures.set(key, hit);
      if (hit.at !== at && !this.pinned.has(key)) {
        if (!drawn(hit)) return null;
        hit.at = at;
      }
      return hit.tex;
    }
    const pic = this.makePicture(size, false, fine);
    if (!pic) return null;
    if (!drawn(pic)) return null;
    pic.at = at;
    this.pictures.set(key, pic);
    // Oldest first; the one just made is the newest and stays.
    const live = [...this.pictures].filter(([, p]) => !p.big);
    let bytes = live.reduce((n, [, p]) => n + bytesOf(p), 0);
    for (const [k, p] of live) {
      if (bytes <= LIVE_BYTES || p === pic) break;
      bytes -= bytesOf(p);
      this.dropPicture(k, p);
    }
    return pic.tex;
  };

  /** Draws src into pic, tile by tile, and makes its mipmaps; false (logged once, and pic dropped)
   *  if it can't be drawn. */
  private drawInto(src: Genome, pic: Picture): boolean {
    try {
      for (const [ox, oy, w, h] of tiles(pic.w, pic.h)) this.drawPicture(src, pic, ox, oy, w, h, this.pictureDepth);
    } catch (e) {
      // Drawn plain instead, rather than throwing (and leaking a texture) on every frame.
      for (const [k, p] of this.pictures) if (p === pic) this.pictures.delete(k);
      this.dropPicture("", pic);
      if (!this.pictureFailed) console.warn("Couldn't draw a picture:", e);
      this.pictureFailed = true;
      return false;
    }
    this.finishPicture(pic);
    return true;
  }

  /** What a picture is cached under: its source, its size, the depth it's drawn at (a chain
   *  deeper than MAX_LAYERS draws its innermost layer plain), and the live flow's generation
   *  when it's drawn through the flow. */
  private pictureKey(json: string, src: Genome, size: [number, number], depth: number, fine: boolean) {
    // Least recently used first, so live pictures keep their ids (and keys) while playing redraws
    // every view's pictures every frame (docs/animation.md).
    let id = this.sourceIds.get(json);
    if (id === undefined) {
      if (this.sourceIds.size >= 512) this.sourceIds.delete(this.sourceIds.keys().next().value!);
      id = this.nextSourceId++;
    } else this.sourceIds.delete(json);
    this.sourceIds.set(json, id);
    const flow = stirSource(src, this.effects) ? this.flowGen : "";
    let images = this.holdsImages.get(json);
    if (images === undefined) {
      if (this.holdsImages.size >= 512) this.holdsImages.delete(this.holdsImages.keys().next().value!);
      this.holdsImages.set(json, (images = imageIds(json).length > 0));
    }
    return `${id}|${size[0]}x${size[1]}|${depth}|${flow}|${images ? (this.exportGen ?? this.imageGen) : ""}${fine ? "|fine" : ""}`;
  }

  /** A texture and framebuffer for a picture, or null (logged once) if the GPU can't make them. */
  private makePicture([w, h]: [number, number], big: boolean, fine: boolean): Picture | null {
    const gl = this.gl;
    this.makes++;
    // Drop errors from before, so the check below sees only these calls'.
    for (let i = 0; i < 8 && gl.getError() !== gl.NO_ERROR; i++);
    const tex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texStorage2D(gl.TEXTURE_2D, Math.floor(Math.log2(Math.max(w, h))) + 1, fine ? gl.RGBA16F : gl.RGBA8, w, h);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    // A warp that reaches past an edge sees a mirror image, without a seam.
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT);
    const fb = gl.createFramebuffer()!;
    const prev = gl.getParameter(gl.FRAMEBUFFER_BINDING);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE && gl.getError() === gl.NO_ERROR;
    gl.bindFramebuffer(gl.FRAMEBUFFER, prev);
    if (ok) {
      this.pictureTextures++;
      return { tex, fb, w, h, big, fine };
    }
    gl.deleteFramebuffer(fb);
    gl.deleteTexture(tex);
    if (!this.pictureFailed) console.warn(`Couldn't make a ${w}×${h} picture texture`);
    this.pictureFailed = true;
    return null;
  }

  /** Draws one tile of src into a picture used at depth, one layer deeper. */
  private drawPicture(src: Genome, pic: Picture, ox: number, oy: number, w: number, h: number, depth: number) {
    const gl = this.gl;
    const prev = gl.getParameter(gl.FRAMEBUFFER_BINDING);
    const was = this.pictureDepth;
    this.pictureDepth = depth + 1;
    try {
      gl.bindFramebuffer(gl.FRAMEBUFFER, pic.fb);
      this.draw(src, pic.w, pic.h, ox, oy, w, h, ox, oy);
    } finally {
      this.pictureDepth = was;
      gl.bindFramebuffer(gl.FRAMEBUFFER, prev);
    }
  }

  private finishPicture(pic: Picture) {
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, pic.tex);
    gl.generateMipmap(gl.TEXTURE_2D);
  }

  private dropPicture(key: string, pic: Picture) {
    this.gl.deleteFramebuffer(pic.fb);
    this.gl.deleteTexture(pic.tex);
    this.pictures.delete(key);
    this.pictureTextures--;
  }

  /** Runs draw with the clock at a moment, putting back the one before: an export's tiles are
   *  drawn between live views, each at its own moment. */
  private at(clock: Clock, draw: () => void, exporting = false) {
    const was = this.clock, wasExporting = this.exporting;
    this.clock = clock;
    this.exporting = exporting;
    try {
      draw();
    } finally {
      this.clock = was;
      this.exporting = wasExporting;
    }
  }

  /** Render a genome into a 2D canvas at that canvas's pixel size, at clock time t; its pictures
   *  are drawn liveEdge long (smaller for ring tiles and thumbnails). */
  renderTo(target: HTMLCanvasElement, g: Genome, liveEdge = TILE, t = 0) {
    const w = target.width, h = target.height;
    if (w < 1 || h < 1) return;
    // Live views are capped at one tile; exports go through renderTiled().
    const rw = Math.min(w, TILE), rh = Math.min(h, TILE);
    this.ensureCanvas(rw, rh);
    const was = this.liveEdge;
    this.liveEdge = liveEdge;
    try {
      this.at(clockFor(g, t), () => this.draw(g, rw, rh, 0, 0, rw, rh));
    } finally {
      this.liveEdge = was;
    }
    const ctx = target.getContext("2d")!;
    ctx.drawImage(this.canvas, 0, this.canvas.height - rh, rw, rh, 0, 0, w, h);
  }

  /** Tile-by-tile render for big outputs. finish() after each tile keeps every GPU
   *  submission short so Windows doesn't reset the driver (TDR) on heavy shaders,
   *  and yielding a frame between tiles keeps the UI and progress bar alive. */
  async renderTiled(target: HTMLCanvasElement, g: Genome, onProgress?: (f: number) => void, t = 0, opts: { hold?: boolean; signal?: AbortSignal } = {}) {
    const cancelled = () => {
      if (opts.signal?.aborted) throw new DOMException("Cancelled", "AbortError");
    };
    cancelled();
    // One moment for every tile and every picture.
    const clock = clockFor(g, t);
    // A stirring effect samples the live flow, which may still be settling: every tile must
    // see the same flow, so wait until it has settled and keep it still until the last tile.
    // That holds for a picture of one too.
    const fluid = stirSource(g, this.effects) ? this.fluid : null;
    if (fluid) await fluid.settled();
    cancelled();
    const W = target.width, H = target.height;
    this.exportScale = this.exportPictureScale(g, [W, H], clock).scale;
    try {
      await this.imagesReady(g, [W, H], TILE, clock);
      cancelled();
    } catch (e) {
      this.exportScale = 1;
      throw e;
    }
    const release = fluid?.hold();
    if (!this.holding) this.exportGen = this.imageGen;
    if (opts.hold) this.frameUse = new Set();
    try {
      const ctx = target.getContext("2d")!;
      // Pictures first, innermost first, each tile by tile like the image itself: then the
      // image's tiles find them made.
      let chain: PictureNode[] = [];
      this.at(clock, () => (chain = this.pictureTree(g, [W, H]).reverse()), true);
      const total = chain.reduce((n, c) => n + tiles(...c.size).length, 0) + tiles(W, H).length;
      let n = 0;
      let since = performance.now();
      const step = async () => {
        this.gl.finish();
        cancelled();
        // A lost context draws nothing: stop rather than save empty or repeated frames.
        if (this.gl.isContextLost()) throw new Error(CONTEXT_LOST);
        onProgress?.(++n / total);
        // Back to the page after about YIELD_MS of tiles, and past a frame after the last (below):
        // small tiles don't each wait for the screen. Between slow tiles the page paints its
        // progress on these tasks alone (measured: an 8K export at 40 ms a tile painted all 64
        // steps). Pictures already made skip their tiles, so n can end short of total.
        if (performance.now() - since < YIELD_MS) return;
        await yieldToPage(false);
        since = performance.now();
      };
      for (const c of chain) {
        const key = this.pictureKey(c.json, c.src, c.size, c.depth, c.fine);
        this.frameUse?.add(key);
        // A moving look's picture must be of this moment (its own, for a clip of a timeline); a
        // live view's of another is redrawn.
        const when = c.clock ?? clock;
        const at = moves(c.src, this.effects) ? momentKey(when) : undefined;
        const held = this.pictures.get(key);
        if (held && held.at === at) {
          this.pinned.add(key);
          continue;
        }
        const pic = this.makePicture(c.size, Math.max(...c.size) > TILE, c.fine);
        if (!pic) throw new Error(this.gl.isContextLost() ? CONTEXT_LOST : "there isn't enough GPU memory for the picture at this size. Try a smaller one");
        try {
          for (const [ox, oy, w, h] of tiles(pic.w, pic.h)) {
            this.at(when, () => this.drawPicture(c.src, pic, ox, oy, w, h, c.depth), true);
            await step();
          }
        } catch (e) {
          // A cancel or a failure between its tiles: it isn't cached yet, so endExport() wouldn't free it.
          this.dropPicture("", pic);
          throw e;
        }
        this.finishPicture(pic);
        pic.at = at;
        // Cached only once whole, so the live views drawn between its tiles never sample it
        // half made; one of theirs at another moment gives way to it.
        const other = this.pictures.get(key);
        if (other && other.at === at) this.dropPicture("", pic);
        else {
          if (other) this.dropPicture(key, other);
          this.pictures.set(key, pic);
        }
        this.pinned.add(key);
      }
      for (const [ox, oy, w, h] of tiles(W, H)) {
        this.at(clock, () => this.draw(g, W, H, ox, oy, w, h), true);
        this.gl.finish();
        // GL's y axis points up; the 2D canvas's points down.
        ctx.drawImage(this.canvas, 0, this.canvas.height - h, w, h, ox, H - oy - h, w, h);
        await step();
      }
      await yieldToPage(true);
    } finally {
      this.exportScale = 1;
      release?.();
      if (opts.hold) {
        this.holding = true;
        this.dropUnused();
      } else this.endExport();
    }
  }

  /** Between the frames of a held export: lets go of the export-sized pictures and images the
   *  frame just drawn didn't use. A look that's the same in every frame uses all of its own in each,
   *  so it keeps them; a timeline (docs/studio.md) keeps only the clips on screen. */
  private dropUnused() {
    const used = this.frameUse;
    this.frameUse = null;
    if (!used) return;
    for (const [k, p] of [...this.pictures]) {
      if (!p.big || used.has(k)) continue;
      this.pinned.delete(k);
      this.dropPicture(k, p);
    }
    for (const [k, i] of [...this.images]) {
      if (!i.big || used.has(k)) continue;
      this.gl.deleteTexture(i.tex);
      this.images.delete(k);
    }
  }

  /** Lets go of what an export (or a video's frames, held) prepared at full size. */
  endExport() {
    this.holding = false;
    this.frameUse = null;
    this.pinned.clear();
    for (const [k, p] of [...this.pictures]) if (p.big) this.dropPicture(k, p);
    for (const [k, i] of [...this.images]) {
      if (!i.big) continue;
      this.gl.deleteTexture(i.tex);
      this.images.delete(k);
    }
    this.exportGen = null;
  }

  /** The size of a picture (or image) for a draw of size res at depth: as pictureSize says, but
   *  during an export too big for its budget, the outermost ones are drawn smaller; those inside
   *  them follow from their size. */
  private sizeFor(res: [number, number], depth: number, moving = false, fine = false): [number, number] {
    // A moving picture is drawn at half the live edge while playing (not in an export), except a
    // surface being lit in the main view: there it's the look itself, and half would blur it.
    const halved = moving && playback.playing && !this.exporting && !(fine && this.liveEdge === TILE);
    const edge = halved ? this.liveEdge / 2 : this.liveEdge;
    const s = pictureSize(res, this.maxTexture, edge);
    if (this.exportScale >= 1 || depth > 0 || Math.max(...s) <= TILE) return s;
    return [Math.max(1, Math.round(s[0] * this.exportScale)), Math.max(1, Math.round(s[1] * this.exportScale))];
  }

  /** For an export of g at size res: the factor its pictures will be drawn at to fit in GPU
   *  memory (1 when they fit), and the long edge of the largest outermost one then. */
  exportPictureScale(g: Genome, res: [number, number], clock: Clock | null = null): { scale: number; edge: number } {
    const was = this.exportScale;
    this.exportScale = 1;
    try {
      let nodes: PictureNode[] = [];
      // At the moment asked for: a timeline's clips change with it (docs/studio.md).
      if (clock) this.at(clock, () => (nodes = this.pictureTree(g, res)), this.exporting);
      else nodes = this.pictureTree(g, res);
      // An image's picture holds its decoded image too.
      // A fine one is twice the size.
      const sizes = nodes.flatMap((n) => [n.size, ...(n.fine ? [n.size] : []), ...(n.src.effect === "image" ? [pictureSize(n.size, this.maxTexture)] : [])]);
      const scale = budgetScale(sizes, EXPORT_BYTES);
      const outer = nodes.filter((n) => n.depth === 0).map((n) => Math.max(...n.size));
      return { scale, edge: Math.round(Math.max(0, ...outer) * scale) };
    } finally {
      this.exportScale = was;
    }
  }

  /** The pictures a draw of g at size res needs, each before those inside it, as picture()
   *  keys them. A source used twice at one depth and size is listed once. */
  private pictureTree(g: Genome, res: [number, number], depth = 0, out: PictureNode[] = []): PictureNode[] {
    if (depth >= MAX_LAYERS) return out;
    // Through Animation Forge to the look it draws: a dial's motion never changes a source.
    const resolve = this.effects[g.effect]?.resolve;
    if (resolve) {
      const inner = resolve(g, this.clock ?? clockFor(g, 0), this.effects);
      return inner ? this.pictureTree(inner, res, depth, out) : out;
    }
    const effect = this.effects[g.effect];
    for (const s of sourcesOf(g, this.effects)) {
      const fine = this.floats && !!effect?.fine?.(g, s.key);
      const size = this.sizeFor(res, depth, moves(s.genome, this.effects), fine);
      if (out.some((n) => n.json === s.json && n.depth === depth && n.fine === fine && n.size[0] === size[0] && n.size[1] === size[1])) continue;
      // A source with a moment of its own (a clip of a timeline) is drawn at it, with all inside it.
      const own = (this.clock && effect?.sourceClock?.(g, s.key, this.effects)) || undefined;
      out.push({ json: s.json, src: s.genome, size, depth, fine, ...(own ? { clock: own } : {}) });
      if (own) this.at(own, () => this.pictureTree(s.genome, size, depth + 1, out), this.exporting);
      else this.pictureTree(s.genome, size, depth + 1, out);
    }
    return out;
  }
}

/** blob's image (w × h, as stored) cropped to fill tw × th and scaled to it. Where the browser
 *  can't crop and scale while decoding, through a canvas. */
async function decodeCropped(blob: Blob, w: number, h: number, tw: number, th: number): Promise<ImageBitmap | HTMLCanvasElement> {
  const { sx, sy, sw, sh } = coverCrop(w, h, tw / th);
  try {
    return await createImageBitmap(blob, sx, sy, sw, sh, { resizeWidth: tw, resizeHeight: th, resizeQuality: "high", premultiplyAlpha: "none" });
  } catch {
    const full = await createImageBitmap(blob, { premultiplyAlpha: "none" });
    const c = document.createElement("canvas");
    c.width = tw;
    c.height = th;
    c.getContext("2d")!.drawImage(full, sx, sy, sw, sh, 0, 0, tw, th);
    full.close();
    return c;
  }
}
