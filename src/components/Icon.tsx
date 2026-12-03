const PATHS = {
  check: 'M5 12.5l4.5 4.5L19 7.5',
  x: 'M6 6l12 12M18 6L6 18',
  undo: 'M9 14L4 9l5-5M4 9h10.5a5.5 5.5 0 010 11H11',
  hold: 'M12 7v5l3 2M12 21a9 9 0 100-18 9 9 0 000 18z',
  doc: 'M7 3h7l5 5v13H7zM14 3v5h5',
  db: 'M4 6c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3zm0 0v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3',
  shield: 'M12 3l7 3v6c0 4.4-3 7.8-7 9-4-1.2-7-4.6-7-9V6z',
  ticket: 'M4 8V5h16v3a2 2 0 000 4v3H4v-3a2 2 0 000-4zM10 5v10',
  bolt: 'M13 3L5 14h6l-1 7 8-11h-6z',
  chevron: 'M9 6l6 6-6 6',
  back: 'M15 6l-6 6 6 6',
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 16 }: { name: IconName; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}

export const SOURCE_ICON = {
  'Help center': 'doc',
  'Account record': 'db',
  Policy: 'shield',
  'Past ticket': 'ticket',
} as const satisfies Record<string, IconName>;
