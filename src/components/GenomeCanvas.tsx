import { useEffect, useMemo, useRef, useState } from "react";
import { EFFECTS } from "../effects";
import { moves } from "../engine/motion";
import { imageIds } from "../engine/picture";
import { playback } from "../engine/playback";
import { cancel, getRenderer, schedule } from "../engine/scheduler";
import type { Genome } from "../engine/types";
import { useImagesVersion } from "./useImagesVersion";

interface Props {
  genome: Genome;
  /** 0 = main view (rendered first every frame); higher = background work. */
  priority?: number;
  /** Cap on device pixels along the long edge. */
  maxPixels?: number;
  /** Any change redraws, for pictures that change without a new genome (a live simulation). */
  version?: number;
  /** The long edge of the pictures it draws (docs/layers.md): smaller for tiles and thumbnails. */
  pictureEdge?: number;
  /** How often a moving look redraws while playing (docs/animation.md): Infinity for the main
   *  view, 30 for ring tiles; 0 (Library cards, thumbnails, the lineage) never follows the clock
   *  and shows frame 0. */
  fps?: number;
  /** True while something covers it (the full-screen viewer): no draws are asked for. */
  paused?: boolean;
  className?: string;
}

/** A 2D canvas kept in sync with a genome via the shared WebGL renderer. */
export function GenomeCanvas({ genome, priority = 1, maxPixels = 1024, version, pictureEdge, fps = 0, paused = false, className }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState<[number, number]>([0, 0]);
  // A look holding imported images redraws as they finish loading.
  const holdsImages = useMemo(() => imageIds(JSON.stringify(genome)).length > 0, [genome]);
  const images = useImagesVersion(holdsImages);
  const follows = useMemo(() => fps > 0 && moves(genome, EFFECTS), [genome, fps]);

  useEffect(() => {
    const el = ref.current!;
    const ro = new ResizeObserver(() => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      let w = el.clientWidth * dpr, h = el.clientHeight * dpr;
      const k = Math.min(1, maxPixels / Math.max(w, h, 1));
      w = Math.max(1, Math.round(w * k));
      h = Math.max(1, Math.round(h * k));
      setSize((s) => (s[0] === w && s[1] === h ? s : [w, h]));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [maxPixels]);

  useEffect(() => {
    const el = ref.current!;
    if (!size[0] || paused) return;
    const draw = () =>
      schedule(el, priority, () => {
        // The main view draws smaller while playing when its draws run long (docs/animation.md).
        const k = follows && fps === Infinity && playback.playing ? playback.mainScale() : 1;
        const w = Math.max(1, Math.round(size[0] * k)), h = Math.max(1, Math.round(size[1] * k));
        if (el.width !== w || el.height !== h) {
          el.width = w;
          el.height = h;
        }
        getRenderer()?.renderTo(el, genome, pictureEdge, follows ? playback.time() : 0);
      });
    draw();
    if (!follows) return () => cancel(el);
    // Every tick while playing, at most fps a second (tiles fewer under load, or none); every seek
    // and pause at once.
    let last = -Infinity;
    const off = playback.subscribe(() => {
      const now = performance.now();
      const rate = fps === Infinity ? fps : Math.min(fps, playback.tileFps());
      if (playback.playing && (rate === 0 || now - last < 1000 / rate - 4)) return;
      last = now;
      draw();
    });
    return () => {
      off();
      cancel(el);
    };
  }, [genome, size, priority, version, pictureEdge, images, follows, fps, paused]);

  return <canvas ref={ref} className={className} />;
}
