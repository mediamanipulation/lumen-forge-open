import { useEffect, useMemo, useRef, useState } from "react";
import type { MutableRefObject } from "react";
import { EFFECTS } from "../../effects";
import { getRenderer } from "../../engine/scheduler";
import type { Look } from "../../library/looks";
import { canShareFiles, saveBytes } from "../../platform";
import type { Settings } from "../../settings";
import { ASPECTS } from "../../state";
import { exportBlocker, parseStills, shareGroups, stillName, stillSize, type StillsChoice } from "../../stills/plan";
import { renderStills } from "../../stills/render";
import type { Lumen } from "../../useLumen";
import type { ToastAction } from "../library/LibraryView";

/** Phones stop at 4K: a canvas of 8K is more than a phone's memory allows. */
const EDGES = [1024, 2048, 4096];

interface Props {
  lumen: Lumen;
  /** The looks the grid shows. */
  looks: Look[];
  settings: Settings;
  setSettings: (patch: Partial<Settings>) => void;
  notify: (text: string, ms?: number, action?: ToastAction) => void;
  /** The layout's "something is being drawn" flag, shared with its single share. */
  busy: MutableRefObject<boolean>;
  onClose: () => void;
}

interface Made {
  look: Look;
  name: string;
  blob: Blob;
}

const word = (k: number) => `${k} ${k === 1 ? "still" : "stills"}`;

/** Share stills (docs/review-stills.md, Phones): step 1 renders the grid's looks into memory, step 2 hands
 *  them to the share sheet a group at a time, because a share has to start straight from a tap. */
export function PhoneStills({ lumen, looks, settings, setSettings, notify, busy, onClose }: Props) {
  const { library } = lumen;
  const choice = parseStills(settings.stills, true, lumen.state.aspect);
  const choose = (patch: Partial<StillsChoice>) => setSettings({ stills: { ...choice, ...patch } });
  const [made, setMade] = useState<Made[] | null>(null);
  /** Index ranges (into `made`) still to share. */
  const [groups, setGroups] = useState<[number, number][]>([]);
  const [working, setWorking] = useState(false);
  const job = useRef<AbortController | null>(null);
  const lib = useRef(library);
  lib.current = library;
  // Closing the sheet mid-render stops the batch, and nothing further happens: unlike Cancel, no stills
  // are offered, downloaded or marked.
  const gone = useRef(false);
  useEffect(() => {
    gone.current = false; // StrictMode runs the cleanup once before the real mount
    return () => {
      gone.current = true;
      job.current?.abort();
    };
  }, []);

  const blocked = useMemo(() => looks.filter((l) => exportBlocker(l, lumen.canOpen, EFFECTS)), [looks, lumen.canOpen]);
  const ready = looks.filter((l) => !blocked.includes(l));
  const n = ready.length;
  const [w, h] = stillSize(choice.edge, ASPECTS[choice.aspect]);
  const mark = (l: Look) => lib.current.setExported(l.id, { at: Date.now(), edge: choice.edge, type: choice.type, aspect: choice.aspect });
  const mime = choice.type === "png" ? "image/png" : "image/jpeg";
  const ext = choice.type === "png" ? "png" : "jpg";

  const render = async () => {
    const r = getRenderer();
    if (!r || !n || busy.current) return;
    busy.current = true;
    setWorking(true);
    const ac = new AbortController();
    job.current = ac;
    const cancel = { label: "Cancel", run: () => ac.abort() };
    const taken = new Set<string>();
    const out: Made[] = [];
    notify(`Rendering 1 of ${n}…`, 0, cancel);
    try {
      const res = await renderStills(r, ready, choice, {
        signal: ac.signal,
        alive: (id) => lib.current.all.some((l) => l.id === id),
        blocker: (l) => exportBlocker(l, lumen.canOpen, EFFECTS),
        onLook: (i, total, look) => !ac.signal.aborted && notify(`Rendering ${i + 1} of ${total} · ${look.name}`, 0, cancel),
        sink: async (look, blob) => {
          out.push({ look, name: stillName(look.name, choice.type, taken), blob });
        },
      });
      if (gone.current) {
        notify("");
        return;
      }
      const said = res.error
        ? `Stopped after ${res.saved} of ${res.total} at ${res.error.look}: ${res.error.message}`
        : res.cancelled
          ? `Cancelled after ${res.saved} of ${res.total}`
          : res.skipped.length
            ? `Rendered ${res.saved} · ${res.skipped.length} skipped`
            : "";
      if (!out.length) {
        notify(said || "Nothing could be rendered", 4000);
        return;
      }
      if (!canShareFiles(mime, ext)) {
        // No share sheet here: save them one by one.
        let saved = 0;
        for (const m of out) {
          if (gone.current) break;
          try {
            if (await saveBytes(m.name, m.blob, choice.type === "png" ? "PNG image" : "JPEG image", ext)) {
              mark(m.look);
              saved++;
            }
          } catch {
            break;
          }
        }
        notify(`Saved ${word(saved)}${said ? ` · ${said}` : ""}`, 4000);
        onClose();
        return;
      }
      setMade(out);
      setGroups(shareGroups(out.map((m) => m.blob.size), 10, 100e6));
      notify(said, said ? 4000 : 0);
    } catch {
      notify(gone.current ? "" : "Couldn't render the stills", 4000);
    } finally {
      job.current = null;
      busy.current = false;
      setWorking(false);
    }
  };

  /** Straight from the tap: navigator.share runs before anything is awaited. */
  const share = (g: [number, number]) => {
    if (!made) return;
    const part = made.slice(g[0], g[1]);
    const files = part.map((m) => new File([m.blob], m.name, { type: m.blob.type || mime }));
    navigator
      .share({ files })
      .then(() => {
        part.forEach((m) => mark(m.look));
        const rest = groups.filter((x) => x !== g);
        setGroups(rest);
        if (!rest.length) {
          notify(`Shared ${word(made.length)}`, 3000);
          onClose();
        }
      })
      .catch((e) => {
        if (!(e instanceof Error && e.name === "AbortError")) notify("Couldn't share them", 3000);
      });
  };

  if (made) {
    const single = groups.length === 1 && groups[0][0] === 0 && groups[0][1] === made.length;
    return (
      <div className="phone-stills">
        <h3>Share {word(made.length)}</h3>
        <p className="hint">
          {w} × {h} px · {choice.type === "png" ? "PNG" : "JPEG"}
        </p>
        {groups.map((g) => (
          <button key={g[0]} className="primary" onClick={() => share(g)}>
            {single ? `Share ${word(made.length)}` : g[1] - g[0] === 1 ? `Share ${g[0] + 1}` : `Share ${g[0] + 1}–${g[1]}`}
          </button>
        ))}
        <button onClick={onClose}>Done</button>
      </div>
    );
  }

  return (
    <div className="phone-stills">
      <h3>Share stills</h3>
      <p className="hint">Renders them here first, then hands them to the share sheet.</p>
      <label>Long edge</label>
      <div className="seg">
        {EDGES.map((e) => (
          <button key={e} className={choice.edge === e ? "on" : ""} aria-pressed={choice.edge === e} disabled={working} onClick={() => choose({ edge: e })}>
            {e / 1024}K
          </button>
        ))}
      </div>
      <label>File</label>
      <div className="seg">
        {(["png", "jpeg"] as const).map((t) => (
          <button key={t} className={choice.type === t ? "on" : ""} aria-pressed={choice.type === t} disabled={working} onClick={() => choose({ type: t })}>
            {t === "png" ? "PNG" : "JPEG"}
          </button>
        ))}
      </div>
      <label htmlFor="phone-stills-shape">Shape</label>
      <select id="phone-stills-shape" value={choice.aspect} disabled={working} onChange={(e) => choose({ aspect: +e.target.value })}>
        {ASPECTS.map((a, i) => (
          <option key={a.label} value={i}>
            {a.label}
          </option>
        ))}
      </select>
      <p className="hint">
        {w} × {h} px
      </p>
      <button className="primary" onClick={() => void render()} disabled={!n || working} title={!n ? "Nothing here can be exported" : undefined}>
        Render {word(n)}
        {blocked.length ? ` · ${blocked.length} can't be exported here` : ""}
      </button>
    </div>
  );
}
