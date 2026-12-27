/** Renders a batch of looks to still images (docs/review-stills.md): each look drawn at frame 0
 *  through renderTiled into one reused canvas, encoded, and handed to a sink. Browser only. */

import { CONTEXT_LOST, type Renderer } from "../engine/renderer";
import type { Look } from "../library/looks";
import { ASPECTS } from "../state";
import { JPEG_QUALITY, stillSize, type StillsChoice } from "./plan";

export interface StillsResult {
  saved: number;
  /** Looks that were tried, minus any deleted before their turn. */
  total: number;
  skipped: { name: string; why: string }[];
  cancelled: boolean;
  /** The look the batch stopped at, and why; permission when the folder refused or went away. */
  error: { look: string; message: string; permission: boolean } | null;
}

export interface StillsOptions {
  sink(look: Look, blob: Blob): Promise<void>;
  alive(id: string): boolean;
  blocker(look: Look): string | null;
  onLook?(i: number, n: number, look: Look): void;
  onTile?(f: number): void;
  signal?: AbortSignal;
}

export function encodeStill(canvas: HTMLCanvasElement, type: "png" | "jpeg"): Promise<Blob> {
  return new Promise((res, rej) =>
    canvas.toBlob((b) => (b ? res(b) : rej(new Error("the browser couldn't encode the image"))), type === "png" ? "image/png" : "image/jpeg", type === "png" ? undefined : JPEG_QUALITY),
  );
}

const PERMISSION = new Set(["NotAllowedError", "SecurityError", "NotFoundError"]);
const isAbort = (e: unknown) => e instanceof DOMException && e.name === "AbortError";

/** Renders `looks` in order; a look that can't be drawn is skipped, a lost context or a failed write stops. */
export async function renderStills(r: Renderer, looks: Look[], choice: StillsChoice, opts: StillsOptions): Promise<StillsResult> {
  const res: StillsResult = { saved: 0, total: looks.length, skipped: [], cancelled: false, error: null };
  const canvas = document.createElement("canvas");
  [canvas.width, canvas.height] = stillSize(choice.edge, ASPECTS[choice.aspect]);
  try {
    for (let i = 0; i < looks.length; i++) {
      const look = looks[i];
      if (opts.signal?.aborted) {
        res.cancelled = true;
        break;
      }
      if (!opts.alive(look.id)) {
        res.total--;
        continue;
      }
      const why = opts.blocker(look);
      if (why) {
        res.skipped.push({ name: look.name, why });
        continue;
      }
      opts.onLook?.(i, looks.length, look);
      try {
        await r.renderTiled(canvas, look.genome, opts.onTile, 0, { signal: opts.signal });
      } catch (e) {
        if (isAbort(e)) {
          res.cancelled = true;
          break;
        }
        const msg = e instanceof Error ? e.message : String(e);
        if (msg === CONTEXT_LOST) {
          res.error = { look: look.name, message: msg, permission: false };
          break;
        }
        res.skipped.push({ name: look.name, why: msg });
        continue;
      }
      try {
        await opts.sink(look, await encodeStill(canvas, choice.type));
        res.saved++;
      } catch (e) {
        res.error = { look: look.name, message: e instanceof Error ? e.message || e.name : String(e), permission: e instanceof DOMException && PERMISSION.has(e.name) };
        break;
      }
    }
  } finally {
    r.endExport();
    canvas.width = canvas.height = 0;
  }
  return res;
}

/** The sentence a finished batch leaves in the Export popover. */
export function messageFor(res: StillsResult, folderLabel: string): string {
  if (res.error) {
    if (res.error.permission) return `Can't write to ${folderLabel}: choose the folder again`;
    return `Stopped after ${res.saved} of ${res.total} at ${res.error.look}: ${res.error.message}`;
  }
  if (res.cancelled) return `Cancelled after ${res.saved} of ${res.total}`;
  if (res.skipped.length) return `Saved ${res.saved} · ${res.skipped.length} skipped: ${res.skipped.map((s) => `${s.name} ${s.why}`).join("; ")}`;
  return `Saved ${res.saved} ${res.saved === 1 ? "still" : "stills"} to ${folderLabel}`;
}
