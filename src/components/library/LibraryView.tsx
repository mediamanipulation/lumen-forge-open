import { useCallback, useEffect, useRef, useState } from "react";
import type { KeyboardEvent, ReactNode } from "react";
import { DEVICE } from "../../device";
import { EFFECT_LIST, EFFECTS } from "../../effects";
import { stirSource } from "../../engine/picture";
import { STUDIO_ID } from "../../engine/studio";
import type { Genome } from "../../engine/types";
import { describeFilter, emptyFilterNote, filterCounts, inFilter, inTab, NO_FILTER, tabCounts, validTab, type LibraryTab, type Look, type LookFilter } from "../../library/looks";
import { UNDO_MS } from "../../library/useLibrary";
import { openText, saveBytes } from "../../platform";
import type { Lumen } from "../../useLumen";
import type { Settings } from "../../settings";
import { timeLeft } from "../../stills/plan";
import { StarIcon } from "../icons";
import { FilterRow } from "./FilterRow";
import { LookCard } from "./LookCard";
import { StillsPanel } from "./StillsPanel";
import { LookMenu } from "./LookMenu";
import "./library.css";

/** A button in a phone toast. */
export interface ToastAction {
  label: string;
  run: () => void;
}

interface Props {
  size: "drawer" | "gallery" | "sheet";
  lumen: Lumen;
  tab: LibraryTab;
  onTab: (t: LibraryTab) => void;
  filter: LookFilter;
  onFilter: (f: LookFilter) => void;
  /** The desktop's Export stills… panel needs the settings it remembers its choices in; absent on the phone. */
  stillsSettings?: { settings: Settings; setSettings: (patch: Partial<Settings>) => void };
  /** After a look opens: the drawer, gallery or sheet closes. */
  onOpened: () => void;
  onExport?: (g: Genome, lookId?: string) => void;
  onShare?: (g: Genome, lookId?: string) => void;
  /** The phone's Share stills: gets the looks the grid shows. */
  onShareStills?: (looks: Look[]) => void;
  /** A look whose name opens for editing. */
  editId?: string | null;
  /** Shown at the end of the header, e.g. the drawer's ✕. */
  closer?: ReactNode;
  /** The phone's toast: a delete's Undo goes there instead of the undo bar. */
  notify?: (text: string, ms?: number, action?: ToastAction) => void;
}

const IDS = EFFECT_LIST.map((e) => e.id);
const TABS: [LibraryTab, string][] = [["all", "All"], ["fav", "★ Favourites"], ...EFFECT_LIST.map((e): [string, string] => [e.id, e.name])];

function emptyNote(tab: LibraryTab): string {
  if (tab === "all") return "Saved looks appear here. Save the main image with ☆ or S, or a ring tile with its ★.";
  if (tab === "fav") return "Hover a look and press ☆ to keep it here.";
  return `No ${EFFECT_LIST.find((e) => e.id === tab)?.name} looks yet.`;
}

/** The Library's header, tabs and grid (docs/library.md): the desktop drawer and gallery and the
 *  phone sheet all show this. */
export function LibraryView({ size, lumen, tab: rawTab, onTab, filter, onFilter, stillsSettings, onOpened, onExport, onShare, onShareStills, editId = null, closer, notify }: Props) {
  const { library } = lumen;
  const tab = validTab(rawTab, IDS);
  const counts = tabCounts(library.looks, IDS);
  const filtered = filter.verdict !== NO_FILTER.verdict || filter.notExported;
  const fcounts = filterCounts(library.looks, tab, filter);
  const shown = library.looks.filter((l) => inTab(l, tab) && inFilter(l, filter));
  const [note, setNote] = useState("");
  const [panel, setPanel] = useState<{ focusChange: boolean } | null>(null);
  const { job, message } = lumen.stills;
  const left = job ? timeLeft(Date.now() - job.started, job.i + job.tile, job.n) : "";
  const closePanel = useCallback(() => setPanel(null), []);
  const [editing, setEditing] = useState<string | null>(editId);
  const [menu, setMenu] = useState<{ id: string; x: number; y: number } | null>(null);
  const grid = useRef<HTMLDivElement>(null);
  // The card last focused, where Review begins (pressing the button moves the focus off it).
  const lastCard = useRef<string | null>(null);
  const menuLook = menu && shown.find((l) => l.id === menu.id);
  const closeMenu = useCallback(() => setMenu(null), []);
  // A stir plays only for the look on screen, so a look that depends on one is exported by opening it.
  const canExport = (l: Look) => lumen.canOpen(l.genome) && !stirSource(l.genome, EFFECTS);

  const touch = size === "sheet";
  const tabName = tab === "all" ? null : TABS.find(([id]) => id === tab)![1].replace("★ ", "");
  /** Opens the viewer on the looks the grid shows, starting at look. */
  const view = (look: Look | undefined) =>
    lumen.openViewer({ looks: shown, index: Math.max(0, look ? shown.indexOf(look) : 0), label: describeFilter(filter, tabName) || tabName || "", source: "look" });
  /** A new look whose name opens for editing must be in the grid: All when the tab hides it, and no
   *  verdict filter when that hides it (a new look has no verdict). */
  const showNew = (look: Look) => {
    if (!inTab(look, tab)) onTab("all");
    if (!inFilter(look, filter)) {
      const f = { ...filter, verdict: NO_FILTER.verdict };
      onFilter(inFilter(look, f) ? f : NO_FILTER);
    }
  };
  // Opened to rename a new look that the tab or the filters hide (Favourites, ✓ Kept): show it.
  useEffect(() => {
    const look = editId && library.looks.find((l) => l.id === editId);
    if (look) showNew(look);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // Leaving the desktop Library ends a delete's undo window; on a phone the toast keeps it open.
  useEffect(() => (touch ? undefined : library.settle), [touch, library.settle]);

  const open = (l: Look) => {
    lumen.openLook(l.genome);
    onOpened();
  };
  const send = (l: Look, mode: number) => {
    lumen.sendPicture(mode, l.genome);
    onOpened();
  };
  /** Deletes, then keeps the keyboard's place in the grid. */
  const remove = (l: Look) => {
    const i = shown.indexOf(l);
    library.remove(l.id);
    notify?.(`Deleted '${l.name}'`, UNDO_MS, { label: "Undo", run: library.undoRemove });
    requestAnimationFrame(() => {
      const items = grid.current?.querySelectorAll<HTMLElement>(".look-open");
      if (items?.length && document.activeElement === document.body) items[Math.min(i, items.length - 1)].focus();
    });
  };
  /** Marks a look; under a filter it may leave the grid, and focus stays at its place. */
  const mark = (l: Look, v: "keep" | "reject" | null) => {
    const i = shown.indexOf(l);
    library.setVerdict(l.id, v);
    if (!filtered) return;
    requestAnimationFrame(() => {
      const items = grid.current?.querySelectorAll<HTMLElement>(".look-open");
      if (items?.length && document.activeElement === document.body) items[Math.min(i, items.length - 1)].focus();
    });
  };
  // Arrows move between thumbnails, F2 renames, Delete deletes, and the menu key opens the menu.
  const onGridKey = (e: KeyboardEvent) => {
    const el = e.target as HTMLElement;
    // Nothing changes out of sight behind the viewer.
    if (lumen.viewer || !el.classList.contains("look-open") || !grid.current) return;
    const items = [...grid.current.querySelectorAll<HTMLElement>(".look-open")];
    const i = items.indexOf(el);
    const cols = getComputedStyle(grid.current).gridTemplateColumns.split(" ").length;
    const step = ({ ArrowRight: 1, ArrowLeft: -1, ArrowDown: cols, ArrowUp: -cols } as Record<string, number>)[e.key];
    const look = shown[i];
    if (step) items[i + step]?.focus();
    else if (e.key === "F2") setEditing(look.id);
    else if (e.key === "Delete") remove(look);
    else if (!e.ctrlKey && !e.metaKey && !e.altKey && (e.key === "k" || e.key === "K")) mark(look, "keep");
    else if (!e.ctrlKey && !e.metaKey && !e.altKey && (e.key === "x" || e.key === "X")) mark(look, "reject");
    else if (!e.ctrlKey && !e.metaKey && !e.altKey && (e.key === "u" || e.key === "U")) mark(look, null);
    else if (e.key === "ContextMenu" || (e.key === "F10" && e.shiftKey)) {
      const r = el.getBoundingClientRect();
      setMenu({ id: look.id, x: r.left + r.width / 2, y: r.top + r.height / 2 });
    } else return;
    e.preventDefault();
  };
  const saveCurrent = async () => {
    const look = await lumen.saveLook(lumen.genome);
    if (!look) return;
    showNew(look);
    setEditing(look.id);
  };
  const doImport = async () => {
    const text = await openText("Lumen Forge library", "json");
    if (text) setNote(await library.importText(text));
  };
  const doExport = async () => {
    const f = await library.exportFile(tab, filter);
    if (await saveBytes(f.name, new TextEncoder().encode(f.text), "Lumen Forge library", "json")) {
      const withImages = f.images ? ` · includes ${f.images} image${f.images === 1 ? "" : "s"} · ${Math.max(1, Math.round(f.bytes / 1e6))} MB` : "";
      setNote(`Exported ${f.count}${withImages}`);
    }
  };
  const exportable = tab === "all" && !filtered ? library.all.length > 0 : shown.length > 0;

  return (
    <div className="libview" data-size={size}>
      <div className="libview-head">
        <h3>Library</h3>
        <span className="grow" />
        <button className="small" onClick={saveCurrent} title="Save the main image">
          <StarIcon filled={false} /> Save current
        </button>
        <button className="small" onClick={doImport}>
          Import…
        </button>
        <button className="small" onClick={doExport} disabled={!exportable || !DEVICE.canSaveFiles}>
          Export…
        </button>
        {closer}
      </div>
      {!library.persistent && <p className="hint lib-memory">Saved looks can't be kept in this browser. Export… keeps a copy.</p>}
      {note && (
        <p className="hint lib-note" role="status">
          {note}
        </p>
      )}
      {stillsSettings && message && (
        <p className="hint lib-note lib-stills-note" role="status">
          <span>{message}</span>
          <button className="small" onClick={lumen.stills.clearMessage} aria-label="Dismiss">
            ✕
          </button>
        </p>
      )}
      <div className="lib-tabs" role="tablist" aria-label="Forges">
        {TABS.map(([id, label]) => (
          <button key={id} role="tab" className={`lib-tab ${counts[id] ? "" : "empty"}`} data-tab={id} aria-selected={id === tab} onClick={() => onTab(id)}>
            {label}
            <span className="n">{counts[id]}</span>
          </button>
        ))}
      </div>
      <FilterRow counts={fcounts} filter={filter} onFilter={onFilter} shown={shown.length} touch={touch} onReview={() => view(shown.find((l) => l.id === lastCard.current))}
        onStills={stillsSettings ? () => setPanel((p) => (p ? null : { focusChange: false })) : onShareStills && (() => onShareStills(shown))}
        stillsLabel={stillsSettings ? "Export stills…" : "Share stills"}
        stillsBlocked={job ? "A batch of stills is running" : lumen.exportBusy ? "Another export is running" : undefined}
        busy={
          stillsSettings && job && (
            <div className="lib-progress" role="status">
              {job.look && <img src={library.thumbUrl(job.look)} alt="" />}
              <span className="lib-progress-text">
                Exporting {Math.min(job.i + 1, job.n)} of {job.n}
                {job.look ? ` · ${job.look.name}` : ""}
                {left && <span className="lib-progress-left"> · {left}</span>}
              </span>
              <button className="small" onClick={lumen.stills.cancel}>
                Cancel
              </button>
            </div>
          )
        }
      >
        {stillsSettings && panel && (
        <StillsPanel
          lumen={lumen}
          looks={shown}
          description={describeFilter(filter, tabName) || tabName || "All looks"}
          settings={stillsSettings.settings}
          setSettings={stillsSettings.setSettings}
          onClose={closePanel}
          focusChange={panel.focusChange}
          onPermission={() => setPanel({ focusChange: true })}
        />
        )}
      </FilterRow>
      <div className="looks" role="list" ref={grid} onKeyDown={onGridKey} onFocusCapture={(e) => (lastCard.current = (e.target as HTMLElement).closest<HTMLElement>(".look")?.dataset.id ?? lastCard.current)}>
        {shown.map((l) => (
          <LookCard
            key={l.id}
            look={l}
            url={library.thumbUrl(l)}
            available={lumen.canOpen(l.genome)}
            exportable={canExport(l)}
            touch={touch}
            editing={editing === l.id}
            onEditDone={(name) => {
              if (name !== null) library.rename(l.id, name);
              setEditing(null);
            }}
            onOpen={() => open(l)}
            onFav={() => library.toggleFav(l.id)}
            onVerdict={(v) => library.setVerdict(l.id, v)}
            onExport={() => onExport?.(l.genome, l.id)}
            onMenu={(x, y) => setMenu({ id: l.id, x, y })}
            onRename={() => setEditing(l.id)}
          />
        ))}
      </div>
      {library.loaded && shown.length === 0 && <p className="hint lib-empty">{emptyFilterNote(filter, tabName) ?? emptyNote(tab)}</p>}
      {library.pending && !notify && (
        <div className="lib-undo" role="status">
          <span>Deleted '{library.pending.name}'</span>
          <button className="small" onClick={library.undoRemove}>
            Undo
          </button>
        </div>
      )}
      {menuLook && (
        <LookMenu
          look={menuLook}
          available={lumen.canOpen(menuLook.genome)}
          exportable={canExport(menuLook)}
          canSend={lumen.canSendPictureOf(menuLook.genome)}
          variant={touch ? "sheet" : "menu"}
          x={menu.x}
          y={menu.y}
          touch={touch}
          onRename={() => setEditing(menuLook.id)}
          onExport={() => onExport?.(menuLook.genome, menuLook.id)}
          onSend={(mode) => send(menuLook, mode)}
          onAddLayer={
            menuLook.genome.effect === "layers"
              ? undefined
              : () => {
                  lumen.addLayer(menuLook.genome, menuLook.name);
                  onOpened();
                }
          }
          addLayerReason={lumen.addLayerReason(menuLook.genome)}
          onAnimate={() => {
            lumen.animate(menuLook.genome, menuLook.name);
            onOpened();
          }}
          animateReason={lumen.animateReason(menuLook.genome)}
          onAddClip={
            menuLook.genome.effect === STUDIO_ID || !lumen.effects.some((e) => e.id === STUDIO_ID)
              ? undefined
              : () => {
                  const why = lumen.addClip(menuLook.genome, menuLook.name);
                  if (why) lumen.setNote(why);
                  else onOpened();
                }
          }
          addClipReason={lumen.clipReason(menuLook.genome)}
          onDelete={() => remove(menuLook)}
          onVerdict={(v) => mark(menuLook, v)}
          onUnexport={() => library.setExported(menuLook.id, null)}
          onView={() => view(menuLook)}
          onFav={() => library.toggleFav(menuLook.id)}
          onShare={
            onShare &&
            (() => {
              onShare(menuLook.genome, menuLook.id);
              onOpened();
            })
          }
          onRenamed={(name) => library.rename(menuLook.id, name)}
          onClose={closeMenu}
        />
      )}
    </div>
  );
}
