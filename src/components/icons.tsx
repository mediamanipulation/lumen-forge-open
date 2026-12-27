const base = { width: 14, height: 14, viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

export const LockIcon = ({ closed }: { closed: boolean }) => (
  <svg {...base} aria-hidden>
    <rect x="3" y="7" width="10" height="7" rx="1.5" />
    {closed ? <path d="M5 7V5a3 3 0 0 1 6 0v2" /> : <path d="M5 7V5a3 3 0 0 1 5.7-1.3" />}
  </svg>
);
export const UndoIcon = () => (
  <svg {...base} aria-hidden>
    <path d="M6 4 3 7l3 3" />
    <path d="M3 7h6.5a3.5 3.5 0 0 1 0 7H7" />
  </svg>
);
export const RedoIcon = () => (
  <svg {...base} aria-hidden>
    <path d="m10 4 3 3-3 3" />
    <path d="M13 7H6.5a3.5 3.5 0 0 0 0 7H9" />
  </svg>
);
export const DiceIcon = () => (
  <svg {...base} aria-hidden>
    <rect x="2.5" y="2.5" width="11" height="11" rx="2.5" />
    <circle cx="5.7" cy="5.7" r=".6" fill="currentColor" />
    <circle cx="10.3" cy="10.3" r=".6" fill="currentColor" />
    <circle cx="8" cy="8" r=".6" fill="currentColor" />
  </svg>
);
export const SparkIcon = () => (
  <svg {...base} aria-hidden>
    <path d="M8 1.5v3M8 11.5v3M1.5 8h3M11.5 8h3M3.4 3.4l2 2M10.6 10.6l2 2M3.4 12.6l2-2M10.6 5.4l2-2" />
  </svg>
);
export const StarIcon = ({ filled }: { filled: boolean }) => (
  <svg {...base} aria-hidden>
    <path d="m8 1.8 1.9 3.9 4.3.6-3.1 3 .7 4.3L8 11.6l-3.8 2 .7-4.3-3.1-3 4.3-.6z" fill={filled ? "currentColor" : "none"} />
  </svg>
);
export const ExportIcon = () => (
  <svg {...base} aria-hidden>
    <path d="M8 2v8M5 7l3 3 3-3" />
    <path d="M3 11v2.5h10V11" />
  </svg>
);
export const LibraryIcon = () => (
  <svg {...base} aria-hidden>
    <rect x="2" y="2" width="5" height="5" rx="1" />
    <rect x="9" y="2" width="5" height="5" rx="1" />
    <rect x="2" y="9" width="5" height="5" rx="1" />
    <rect x="9" y="9" width="5" height="5" rx="1" />
  </svg>
);
export const MoreIcon = () => (
  <svg {...base} aria-hidden>
    <circle cx="3.5" cy="8" r="0.6" fill="currentColor" />
    <circle cx="8" cy="8" r="0.6" fill="currentColor" />
    <circle cx="12.5" cy="8" r="0.6" fill="currentColor" />
  </svg>
);
/** ▶, or ❚❚ while playing (docs/animation.md); filled, unlike the outlined icons above. */
export const PlayIcon = ({ playing }: { playing: boolean }) =>
  playing ? (
    <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden>
      <rect x="3.5" y="3" width="3" height="10" rx="0.8" />
      <rect x="9.5" y="3" width="3" height="10" rx="0.8" />
    </svg>
  ) : (
    <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden>
      <path d="M5 3.2v9.6a.6.6 0 0 0 .9.5l7.6-4.8a.6.6 0 0 0 0-1L5.9 2.7a.6.6 0 0 0-.9.5z" />
    </svg>
  );
export const EyeIcon = ({ open }: { open: boolean }) => (
  <svg {...base} aria-hidden>
    <path d="M1.5 8s2.4-4.5 6.5-4.5S14.5 8 14.5 8 12.1 12.5 8 12.5 1.5 8 1.5 8Z" />
    {open ? <circle cx="8" cy="8" r="2" /> : <path d="M3 13 13 3" />}
  </svg>
);
