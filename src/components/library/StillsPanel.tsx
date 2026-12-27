import { useEffect, useRef, useState } from "react";
import { DEVICE } from "../../device";
import { EFFECTS } from "../../effects";
import type { Look } from "../../library/looks";
import { ASPECTS } from "../../state";
import type { Settings } from "../../settings";
import { downloadsFolder, folderKind, folderLabel, handleFolder, pickBrowserFolder, pickTauriFolder, testFolder, type StillsFolder } from "../../stills/folder";
import { exportBlocker, parseStills, STILL_EDGES, stillSize, type StillsChoice } from "../../stills/plan";
import type { Lumen } from "../../useLumen";

interface Props {
  lumen: Lumen;
  /** The looks the grid shows: what a batch exports. */
  looks: Look[];
  /** The filters in words, under the title. */
  description: string;
  settings: Settings;
  setSettings: (patch: Partial<Settings>) => void;
  onClose: () => void;
  /** Focus Change… on open: the last batch was refused by the folder. */
  focusChange?: boolean;
  /** The batch ended because the folder refused or went away. */
  onPermission?: () => void;
}

/** The Windows app's folder picked this session (picking adds it to the fs scope; a stored path alone doesn't). */
let sessionFolder: StillsFolder | null = null;

const reason = (e: unknown) => (e instanceof Error ? e.message : String(e));
/** The panel's notes when a folder can't be had or kept. */
const folderFailed = (e: unknown) => `Couldn't use that folder: ${reason(e)}`;
const FOLDER_NOT_KEPT = "This browser can't remember the folder: the next batch asks for it again";

/** Export stills… (docs/review-stills.md): long edge, file, shape and folder for the batch of looks the grid shows. */
export function StillsPanel({ lumen, looks, description, settings, setSettings, onClose, focusChange, onPermission }: Props) {
  const { library, stills } = lumen;
  const kind = folderKind();
  const choice = parseStills(settings.stills, false, lumen.state.aspect);
  const choose = (patch: Partial<StillsChoice>) => setSettings({ stills: { ...choice, ...patch } });
  const [handle, setHandle] = useState<FileSystemDirectoryHandle | null>(null);
  const [note, setNote] = useState("");
  const change = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (kind !== "picker") return;
    let alive = true;
    void library.getMeta("stillsFolder").then((h) => alive && h && setHandle(h as FileSystemDirectoryHandle));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kind]);
  useEffect(() => {
    if (focusChange) change.current?.focus();
  }, [focusChange]);

  // Esc and a press outside close it; Esc is marked handled so the Library drawer behind stays open.
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      onClose();
    };
    const onDown = (e: PointerEvent) => {
      const el = e.target as Element;
      if (root.current?.contains(el) || el.closest("[data-stills-toggle]")) return;
      onClose();
    };
    window.addEventListener("keydown", onKey, true);
    window.addEventListener("pointerdown", onDown, true);
    return () => {
      window.removeEventListener("keydown", onKey, true);
      window.removeEventListener("pointerdown", onDown, true);
    };
  }, [onClose]);

  const blocked = looks.filter((l) => exportBlocker(l, lumen.canOpen, EFFECTS));
  const ready = looks.filter((l) => !blocked.includes(l));
  const n = ready.length;
  const word = (k: number) => `${k} ${k === 1 ? "still" : "stills"}`;
  const label = `Export ${word(n)}${blocked.length ? ` · ${blocked.length} can't be exported here` : ""}`;
  const [w, h] = stillSize(choice.edge, ASPECTS[choice.aspect]);
  const busy = !!stills.job || lumen.exportBusy;

  const folderName = testFolder()?.label ?? (kind === "tauri" ? (settings.stillsFolder ? folderLabel(settings.stillsFolder) : "Not chosen yet") : kind === "picker" ? (handle?.name ?? "Not chosen yet") : downloadsFolder.label);

  /** Asks for a folder; null when dismissed. */
  const pick = async (): Promise<StillsFolder | null> => {
    if (kind === "tauri") {
      const p = await pickTauriFolder(settings.stillsFolder);
      if (!p) return null;
      sessionFolder = p.folder;
      setSettings({ stillsFolder: p.path });
      return p.folder;
    }
    const picked = await pickBrowserFolder();
    if (!picked) return null;
    setHandle(picked);
    // Not kept (a private window, say): it still works for this batch.
    await library.putMeta("stillsFolder", picked).catch(() => setNote(FOLDER_NOT_KEPT));
    return handleFolder(picked);
  };
  /** Change…: a folder that can't be had says why in the panel. */
  const changeFolder = async () => {
    setNote("");
    try {
      await pick();
    } catch (e) {
      setNote(folderFailed(e));
    }
  };

  const run = async () => {
    if (!n) return;
    setNote("");
    let folder = testFolder();
    if (!folder) {
      try {
        if (kind === "downloads") folder = downloadsFolder;
        else if (kind === "tauri") folder = sessionFolder ?? (await pick());
        else if (handle) folder = await handleFolder(handle);
        else folder = await pick();
      } catch (e) {
        setNote(folderFailed(e));
        return;
      }
      if (!folder) {
        // Dismissed the dialog: nothing starts. A refused permission says so.
        if (kind === "picker" && handle) {
          setNote(`Can't write to ${handle.name}: choose the folder again`);
          change.current?.focus();
        }
        return;
      }
    }
    const p = stills.start(ready, choice, folder);
    onClose();
    if (await p) onPermission?.();
  };

  return (
    <div className="popover lib-stills" role="dialog" aria-label={`Export ${word(n)}`} ref={root}>
      <h4>Export {word(n)}</h4>
      {description && <p className="hint">{description}</p>}
      <label>Long edge</label>
      <div className="seg">
        {STILL_EDGES.map((e) => (
          <button key={e} className={choice.edge === e ? "on" : ""} aria-pressed={choice.edge === e} onClick={() => choose({ edge: e })}>
            {e / 1024}K
          </button>
        ))}
      </div>
      <label>File</label>
      <div className="seg">
        {(["png", "jpeg"] as const).map((t) => (
          <button key={t} className={choice.type === t ? "on" : ""} aria-pressed={choice.type === t} onClick={() => choose({ type: t })}>
            {t === "png" ? "PNG" : "JPEG"}
          </button>
        ))}
      </div>
      <label htmlFor="stills-shape">Shape</label>
      <select id="stills-shape" value={choice.aspect} onChange={(e) => choose({ aspect: +e.target.value })}>
        {ASPECTS.map((a, i) => (
          <option key={a.label} value={i}>
            {a.label}
          </option>
        ))}
      </select>
      <p className="dims">
        {w} × {h} px
      </p>
      <label>Folder</label>
      <div className="stills-folder">
        <span className="stills-folder-name" title={kind === "tauri" ? settings.stillsFolder : undefined}>
          {folderName}
        </span>
        {kind !== "downloads" && (
          <button className="small" ref={change} onClick={() => void changeFolder()}>
            Change…
          </button>
        )}
      </div>
      {!DEVICE.canSaveFiles ? (
        <p className="hint">This preview runs in a sandbox that can't save files. Export works in the Windows app or a regular browser tab.</p>
      ) : (
        <button className="primary wide" onClick={() => void run()} disabled={!n || busy} title={!n ? "Nothing here can be exported" : busy ? "Another export is running" : undefined}>
          {label}
        </button>
      )}
      {note && (
        <p className="hint" role="status">
          {note}
        </p>
      )}
    </div>
  );
}
