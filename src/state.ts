import { defaultGenome, EFFECT_LIST, EFFECTS } from "./effects";
import type { Genome } from "./engine/types";

export const ASPECTS = [
  { label: "Square", w: 1, h: 1 },
  { label: "16:9", w: 16, h: 9 },
  { label: "3:2", w: 3, h: 2 },
  { label: "4:3", w: 4, h: 3 },
  { label: "4:5", w: 4, h: 5 },
  { label: "9:16", w: 9, h: 16 },
];

const HISTORY = 100;
const LINEAGE = 24;

export interface State {
  effectId: string;
  genomes: Record<string, Genome>;
  past: Record<string, Genome[]>;
  future: Record<string, Genome[]>;
  /** Ancestors chosen from the surround, newest last. */
  lineage: Record<string, Genome[]>;
  locks: Record<string, string[]>;
  strength: number;
  ringNonce: number;
  aspect: number;
  lastKey: string | null;
  lastTime: number;
}

export type Action =
  | { type: "effect"; id: string }
  | { type: "set"; genome: Genome; key?: string } // edits with the same key within ~1s merge into one undo step
  | { type: "pick"; genome: Genome } // adopt a mutation from the surround
  | { type: "undo" }
  | { type: "redo" }
  | { type: "strength"; value: number }
  | { type: "remutate" }
  | { type: "toggleLock"; key: string }
  | { type: "setLocks"; id: string; locks: string[] } // an effect's locks, replaced (layers moving with theirs)
  | { type: "aspect"; index: number };

const per = <T,>(f: (id: string) => T) => Object.fromEntries(EFFECT_LIST.map((e) => [e.id, f(e.id)]));
/** A forge, not the hidden image effect. */
const isForge = (id: unknown) => EFFECT_LIST.some((e) => e.id === id);

export function initialState(): State {
  const base: State = {
    effectId: EFFECT_LIST[0].id,
    genomes: per(defaultGenome),
    past: per(() => []),
    future: per(() => []),
    lineage: per(() => []),
    locks: per(() => []),
    strength: 0.45,
    ringNonce: 0,
    aspect: 0,
    lastKey: null,
    lastTime: 0,
  };
  try {
    const saved = JSON.parse(localStorage.getItem("lumen.session") || "null");
    if (saved && typeof saved === "object") {
      if (isForge(saved.effectId)) base.effectId = saved.effectId;
      for (const { id } of EFFECT_LIST) {
        const g = saved.genomes?.[id];
        if (g && g.effect === id && g.params && g.gradient?.stops?.length) {
          base.genomes[id] = { ...g, params: { ...defaultGenome(id).params, ...g.params } };
        }
        if (Array.isArray(saved.locks?.[id])) base.locks[id] = saved.locks[id];
      }
      if (typeof saved.strength === "number") base.strength = saved.strength;
      if (typeof saved.aspect === "number" && ASPECTS[saved.aspect]) base.aspect = saved.aspect;
    }
  } catch {
    /* storage unavailable or corrupt: start fresh */
  }
  return base;
}

export function persist(s: State) {
  try {
    localStorage.setItem(
      "lumen.session",
      JSON.stringify({ effectId: s.effectId, genomes: s.genomes, locks: s.locks, strength: s.strength, aspect: s.aspect }),
    );
  } catch {
    /* ignore */
  }
}

function push(s: State, genome: Genome, key: string | null): State {
  // A genome goes to its own effect: a stroke can end just after a switch to another one.
  const id = EFFECTS[genome.effect] ? genome.effect : s.effectId;
  const now = performance.now();
  const merge = key !== null && key === s.lastKey && now - s.lastTime < 1000;
  const past = merge ? s.past[id] : [...s.past[id], s.genomes[id]].slice(-HISTORY);
  return {
    ...s,
    genomes: { ...s.genomes, [id]: genome },
    past: { ...s.past, [id]: past },
    future: { ...s.future, [id]: [] },
    lastKey: key,
    lastTime: now,
  };
}

export function reducer(s: State, a: Action): State {
  const id = s.effectId;
  switch (a.type) {
    case "effect":
      return isForge(a.id) ? { ...s, effectId: a.id, lastKey: null } : s;
    case "set":
      return push(s, a.genome, a.key ?? null);
    case "pick": {
      const next = push(s, a.genome, null);
      return {
        ...next,
        lineage: { ...s.lineage, [id]: [...s.lineage[id], s.genomes[id]].slice(-LINEAGE) },
        ringNonce: s.ringNonce + 1,
      };
    }
    case "undo": {
      const past = s.past[id];
      if (!past.length) return s;
      return {
        ...s,
        genomes: { ...s.genomes, [id]: past[past.length - 1] },
        past: { ...s.past, [id]: past.slice(0, -1) },
        future: { ...s.future, [id]: [s.genomes[id], ...s.future[id]] },
        lastKey: null,
      };
    }
    case "redo": {
      const fut = s.future[id];
      if (!fut.length) return s;
      return {
        ...s,
        genomes: { ...s.genomes, [id]: fut[0] },
        past: { ...s.past, [id]: [...s.past[id], s.genomes[id]] },
        future: { ...s.future, [id]: fut.slice(1) },
        lastKey: null,
      };
    }
    case "strength":
      return { ...s, strength: a.value };
    case "remutate":
      return { ...s, ringNonce: s.ringNonce + 1 };
    case "toggleLock": {
      const cur = s.locks[id];
      const locks = cur.includes(a.key) ? cur.filter((k) => k !== a.key) : [...cur, a.key];
      return { ...s, locks: { ...s.locks, [id]: locks } };
    }
    case "setLocks":
      return s.locks[a.id] ? { ...s, locks: { ...s.locks, [a.id]: a.locks } } : s;
    case "aspect":
      return { ...s, aspect: a.index };
  }
}
