import type { ReactNode } from "react";
import type { LookFilter, VerdictFilter } from "../../library/looks";

interface Props {
  counts: { review: number; keep: number; reject: number; notExported: number };
  filter: LookFilter;
  onFilter: (f: LookFilter) => void;
  /** How many looks the grid shows now. */
  shown: number;
  touch: boolean;
  onReview?: () => void;
  onStills?: () => void;
  stillsLabel: string;
  /** Why Export stills… can't start now (a batch or another export is running). */
  stillsBlocked?: string;
  /** Where a running export's progress goes. */
  busy?: ReactNode;
  /** Popovers that hang under the row. */
  children?: ReactNode;
}

const VERDICTS: [Exclude<VerdictFilter, "">, string, keyof Props["counts"]][] = [
  ["review", "To review", "review"],
  ["keep", "\u2713 Kept", "keep"],
  ["reject", "\u2715 Rejected", "reject"],
];

/** The chips under the forge tabs: one verdict at a time (pressing the lit one clears it), and Not
 *  exported on top. Review and Export stills… sit at the right when their callbacks are given. */
export function FilterRow({ counts, filter, onFilter, shown, touch, onReview, onStills, stillsLabel, stillsBlocked, busy, children }: Props) {
  const none = shown === 0 ? "Nothing in the grid" : undefined;
  const acts = (
    <>
      {onReview && (
        <button className="small" onClick={onReview} disabled={shown === 0} title={none ?? "Look through these full screen"}>
          Review
        </button>
      )}
      {onStills && (
        <button className="small" data-stills-toggle onClick={onStills} disabled={shown === 0 || !!stillsBlocked} title={none ?? stillsBlocked ?? "Export these as stills"}>
          {stillsLabel}
        </button>
      )}
    </>
  );
  return (
    <div className="lib-filter" role="group" aria-label="Filter" data-touch={touch || undefined}>
      <div className="lib-chips">
        {VERDICTS.map(([id, label, key]) => (
          <button key={id} className="lib-chip" data-filter={id} aria-pressed={filter.verdict === id} onClick={() => onFilter({ ...filter, verdict: filter.verdict === id ? "" : id })}>
            {label}
            <span className="n">{counts[key]}</span>
          </button>
        ))}
        <button className="lib-chip" data-filter="notExported" aria-pressed={filter.notExported} onClick={() => onFilter({ ...filter, notExported: !filter.notExported })}>
          Not exported
          <span className="n">{counts.notExported}</span>
        </button>
        {/* On a phone they are the last chips of the one scrolling row. */}
        {touch && acts}
      </div>
      {!touch && (onReview || onStills || busy) && (
        <div className="lib-filter-acts">
          {busy}
          {acts}
        </div>
      )}
      {children}
    </div>
  );
}
