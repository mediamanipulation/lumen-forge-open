import { useCallback, useEffect, useRef, useState } from "react";
import { EFFECTS } from "../effects";
import { getRenderer } from "../engine/scheduler";
import type { Genome } from "../engine/types";
import type { Look } from "../library/looks";
import type { Library } from "../library/useLibrary";
import type { StillsFolder } from "./folder";
import { exportBlocker, stillName, type StillsChoice } from "./plan";
import { messageFor, renderStills } from "./render";

export interface StillsJob {
  i: number;
  n: number;
  look: Look | null;
  tile: number;
  started: number;
}

/** The batch job: one at a time, cancellable, marking each look exported as its file is written. */
export function useStills(library: Library, canOpen: (g: Genome) => boolean) {
  const [job, setJob] = useState<StillsJob | null>(null);
  const [message, setMessage] = useState("");
  const lastMessage = useRef("");
  const say = useCallback((m: string) => {
    lastMessage.current = m;
    setMessage(m);
  }, []);
  const running = useRef<AbortController | null>(null);
  const lib = useRef(library);
  lib.current = library;
  const open = useRef(canOpen);
  open.current = canOpen;
  useEffect(() => () => running.current?.abort(), []);

  /** Resolves true when the batch ended because the folder refused or went away. */
  const start = useCallback(async (looks: Look[], choice: StillsChoice, folder: StillsFolder): Promise<boolean> => {
    if (running.current) return false;
    const r = getRenderer();
    if (!r || !looks.length) return false;
    const ac = new AbortController();
    running.current = ac;
    const started = Date.now();
    const taken = new Set<string>();
    say("");
    setJob({ i: 0, n: looks.length, look: null, tile: 0, started });
    try {
      const res = await renderStills(r, looks, choice, {
        signal: ac.signal,
        alive: (id) => lib.current.all.some((l) => l.id === id),
        blocker: (l) => exportBlocker(l, open.current, EFFECTS),
        onLook: (i, n, look) => setJob({ i, n, look, tile: 0, started }),
        onTile: (tile) => setJob((j) => (j ? { ...j, tile } : j)),
        sink: async (look, blob) => {
          let n = stillName(look.name, choice.type, taken);
          while (await folder.has(n)) n = stillName(look.name, choice.type, taken);
          await folder.write(n, blob);
          lib.current.setExported(look.id, { at: Date.now(), edge: choice.edge, type: choice.type, aspect: choice.aspect });
        },
      });
      say(messageFor(res, folder.label));
      return !!res.error?.permission;
    } catch (e) {
      say(`Stopped: ${e instanceof Error ? e.message : String(e)}`);
      return false;
    } finally {
      running.current = null;
      setJob(null);
    }
  }, [say]);

  const cancel = useCallback(() => running.current?.abort(), []);
  const clearMessage = useCallback(() => say(""), []);
  /** The latest message, read without waiting for a render (the test hook). */
  const last = useCallback(() => lastMessage.current, []);
  return { job, message, start, cancel, clearMessage, last };
}
