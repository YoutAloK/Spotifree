import type { ReactNode } from 'react';

export type IconProps = { size?: number; className?: string; filled?: boolean };

function Line({ size = 24, className, filled, children }: IconProps & { children: ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

function Solid({ size = 24, className, children }: IconProps & { children: ReactNode }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      {children}
    </svg>
  );
}

const SKIP = 'M5 5.6v12.8a1 1 0 0 0 1.55.83L16 13v5a1 1 0 0 0 1 1h1a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1h-1a1 1 0 0 0-1 1v5L6.55 4.77A1 1 0 0 0 5 5.6z';

export const PlayIcon = (p: IconProps) => (
  <Solid {...p}>
    <path d="M7 4.8v14.4a1 1 0 0 0 1.5.86l12-7.2a1 1 0 0 0 0-1.72l-12-7.2A1 1 0 0 0 7 4.8z" />
  </Solid>
);
export const PauseIcon = (p: IconProps) => (
  <Solid {...p}>
    <rect x="6" y="4" width="4" height="16" rx="1.2" />
    <rect x="14" y="4" width="4" height="16" rx="1.2" />
  </Solid>
);
export const NextIcon = (p: IconProps) => (
  <Solid {...p}>
    <path d={SKIP} />
  </Solid>
);
export const PrevIcon = (p: IconProps) => (
  <Solid {...p}>
    <g transform="matrix(-1 0 0 1 24 0)">
      <path d={SKIP} />
    </g>
  </Solid>
);
export const MoreIcon = (p: IconProps) => (
  <Solid {...p}>
    <circle cx="5" cy="12" r="1.8" />
    <circle cx="12" cy="12" r="1.8" />
    <circle cx="19" cy="12" r="1.8" />
  </Solid>
);
export const ShuffleIcon = (p: IconProps) => (
  <Line {...p}>
    <path d="M2 18h1.4c1.3 0 2.5-.6 3.3-1.7l6.1-8.6c.7-1.1 2-1.7 3.3-1.7H22" />
    <path d="m18 2 4 4-4 4" />
    <path d="M2 6h1.9c1.5 0 2.9.9 3.6 2.2" />
    <path d="M22 18h-5.9c-1.3 0-2.6-.7-3.3-1.8l-.5-.8" />
    <path d="m18 14 4 4-4 4" />
  </Line>
);
export const RepeatIcon = (p: IconProps) => (
  <Line {...p}>
    <path d="m17 2 4 4-4 4" />
    <path d="M3 11v-1a4 4 0 0 1 4-4h14" />
    <path d="m7 22-4-4 4-4" />
    <path d="M21 13v1a4 4 0 0 1-4 4H3" />
  </Line>
);
export const HeartIcon = (p: IconProps) => (
  <Line {...p}>
    <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
  </Line>
);
export const PlusIcon = (p: IconProps) => (
  <Line {...p}>
    <path d="M5 12h14" />
    <path d="M12 5v14" />
  </Line>
);
export const HomeIcon = (p: IconProps) => (
  <Line {...p}>
    <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z" />
  </Line>
);
export const SearchIcon = (p: IconProps) => (
  <Line {...p}>
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-3.5-3.5" />
  </Line>
);
export const LibraryIcon = (p: IconProps) => (
  <Line {...p}>
    <path d="m16 6 4 14" />
    <path d="M12 6v14" />
    <path d="M8 8v12" />
    <path d="M4 4v16" />
  </Line>
);
export const ImportIcon = (p: IconProps) => (
  <Line {...p}>
    <path d="M12 3v12" />
    <path d="m7 10 5 5 5-5" />
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
  </Line>
);
export const ChevronDownIcon = (p: IconProps) => (
  <Line {...p}>
    <path d="m6 9 6 6 6-6" />
  </Line>
);
export const ChevronLeftIcon = (p: IconProps) => (
  <Line {...p}>
    <path d="m15 18-6-6 6-6" />
  </Line>
);
export const NoteIcon = (p: IconProps) => (
  <Line {...p}>
    <path d="M9 18V5l12-2v13" />
    <circle cx="6" cy="18" r="3" />
    <circle cx="18" cy="16" r="3" />
  </Line>
);
export const TrashIcon = (p: IconProps) => (
  <Line {...p}>
    <path d="M3 6h18" />
    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
    <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
  </Line>
);
export const EditIcon = (p: IconProps) => (
  <Line {...p}>
    <path d="M12 20h9" />
    <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
  </Line>
);
export const XIcon = (p: IconProps) => (
  <Line {...p}>
    <path d="M18 6 6 18" />
    <path d="m6 6 12 12" />
  </Line>
);
