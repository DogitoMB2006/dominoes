// One stroke set (1.8 on a 24 grid), colored with currentColor; states come from CSS.
export type IconProps = { size?: number }
type P = IconProps

function Svg({ size = 20, children }: P & { children: React.ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {children}
    </svg>
  )
}

export const IconPlay = (p: P) => <Svg {...p}><rect x="4" y="5" width="7" height="14" rx="2" /><rect x="13" y="5" width="7" height="14" rx="2" /><path d="M4 12h7M13 12h7" /><circle cx="7.5" cy="8.5" r=".6" fill="currentColor" /><circle cx="16.5" cy="15.5" r=".6" fill="currentColor" /></Svg>
export const IconUser = (p: P) => <Svg {...p}><circle cx="12" cy="8.5" r="3.5" /><path d="M5 19.5c1.2-3.3 3.9-5 7-5s5.8 1.7 7 5" /></Svg>
export const IconBrush = (p: P) => <Svg {...p}><path d="M19.5 4.5c-2.6 1.4-6.3 5-8.4 7.9l2.5 2.5c2.9-2.1 6.5-5.8 7.9-8.4a1.4 1.4 0 0 0-2-2z" /><path d="M10.2 13.5c-2 0-3.5 1.4-3.6 3.4-.1 1.4-.9 2.3-2.1 2.6 3.4 1.2 7.6.4 8.2-3.5z" /></Svg>
export const IconCrown = (p: P) => <Svg {...p}><path d="M4.5 18L3 8l5 4 4-6 4 6 5-4-1.5 10z" /></Svg>
export const IconPlayCircle = (p: P) => <Svg {...p}><circle cx="12" cy="12" r="8.5" /><path d="M10.2 8.8v6.4l5-3.2z" fill="currentColor" /></Svg>
export const IconSliders = (p: P) => <Svg {...p}><path d="M4 7h10M18 7h2M4 17h2M10 17h10" /><circle cx="16" cy="7" r="2.2" /><circle cx="8" cy="17" r="2.2" /></Svg>
export const IconChevron = (p: P) => <Svg {...p}><path d="M7 10l5 5 5-5" /></Svg>
export const IconPlus = (p: P) => <Svg {...p}><path d="M12 5v14M5 12h14" /></Svg>
export const IconHash = (p: P) => <Svg {...p}><path d="M9 4L7 20M17 4l-2 16M4.5 9h15M4 15h15" /></Svg>
export const IconPeople = (p: P) => <Svg {...p}><circle cx="9" cy="9" r="3" /><path d="M3.5 19c.9-2.8 3-4.3 5.5-4.3s4.6 1.5 5.5 4.3" /><path d="M15.5 6.3a3 3 0 0 1 0 5.4M17.5 14.9c1.4.6 2.4 1.9 3 4.1" /></Svg>
export const IconRefresh = (p: P) => <Svg {...p}><path d="M19 12a7 7 0 1 1-2.1-5M19 4.5V8h-3.5" /></Svg>
export const IconLogout = (p: P) => <Svg {...p}><path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4M10 16l-4-4 4-4M6 12h10" /></Svg>
export const IconGrid = (p: P) => <Svg {...p}><rect x="4" y="4" width="6.5" height="6.5" rx="1.5" /><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5" /><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5" /><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5" /></Svg>
export const IconDuel = (p: P) => <Svg {...p}><circle cx="7" cy="12" r="3" /><circle cx="17" cy="12" r="3" /><path d="M11 12h2" /></Svg>
export const IconPairs = (p: P) => <Svg {...p}><circle cx="6.5" cy="8" r="2.3" /><circle cx="6.5" cy="16" r="2.3" /><circle cx="17.5" cy="8" r="2.3" /><circle cx="17.5" cy="16" r="2.3" /><path d="M11 12h2" /></Svg>
export const IconTrio = (p: P) => <Svg {...p}><circle cx="12" cy="6.5" r="2.5" /><circle cx="6" cy="17" r="2.5" /><circle cx="18" cy="17" r="2.5" /></Svg>
export const IconGamepad = (p: P) => <Svg {...p}><path d="M7.5 7h9a4.5 4.5 0 0 1 4.4 5.5l-.9 3.9a2.3 2.3 0 0 1-3.9 1.1L14.4 15H9.6l-1.7 2.5A2.3 2.3 0 0 1 4 16.4l-.9-3.9A4.5 4.5 0 0 1 7.5 7z" /><path d="M8 10v3M6.5 11.5h3" /><circle cx="15.5" cy="10.5" r=".6" fill="currentColor" /><circle cx="17" cy="12.5" r=".6" fill="currentColor" /></Svg>
export const IconTrophy = (p: P) => <Svg {...p}><path d="M8 4h8v5a4 4 0 0 1-8 0z" /><path d="M8 6H5v1.5A3.5 3.5 0 0 0 8.5 11M16 6h3v1.5a3.5 3.5 0 0 1-3.5 3.5M12 13v4M8.5 20h7M10 17h4" /></Svg>
export const IconScale = (p: P) => <Svg {...p}><path d="M12 4v16M8 20h8M5 7h14M12 4.5l-.01 0" /><path d="M5 7l-2.5 6a3 3 0 0 0 5 0zM19 7l-2.5 6a3 3 0 0 0 5 0z" /></Svg>
export const IconDie = (p: P) => <Svg {...p}><rect x="4" y="4" width="16" height="16" rx="3.5" /><circle cx="9" cy="9" r=".9" fill="currentColor" /><circle cx="15" cy="15" r=".9" fill="currentColor" /><circle cx="15" cy="9" r=".9" fill="currentColor" /></Svg>
export const IconRun = (p: P) => <Svg {...p}><circle cx="15" cy="4.8" r="1.8" /><path d="M7 11l3.5-3 3.5 1 2 3h3M10.5 8l-1.5 6 4 2.5V21M9 14l-3 4H3M3 9h3M2 12h3" /></Svg>
export const IconLock = (p: P) => <Svg {...p}><rect x="5" y="10.5" width="14" height="10" rx="2.5" /><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" /></Svg>
export const IconGlobe = (p: P) => <Svg {...p}><circle cx="12" cy="12" r="8.5" /><path d="M3.5 12h17M12 3.5c2.4 2.4 3.5 5.2 3.5 8.5s-1.1 6.1-3.5 8.5c-2.4-2.4-3.5-5.2-3.5-8.5S9.6 5.9 12 3.5z" /></Svg>
export const IconKey = (p: P) => <Svg {...p}><circle cx="15" cy="9" r="4.5" /><path d="M11.8 12.2L4 20M7 17l2 2M5.5 18.5l1.5 1.5" /><circle cx="16" cy="8" r=".8" fill="currentColor" /></Svg>
export const IconInfo = (p: P) => <Svg {...p}><circle cx="12" cy="12" r="8.5" /><path d="M12 11v5.5" /><circle cx="12" cy="7.8" r=".7" fill="currentColor" /></Svg>
export const IconCards = (p: P) => <Svg {...p}><rect x="4" y="6" width="10" height="14" rx="2" transform="rotate(-10 9 13)" /><path d="M13.5 5.5l4.2.9a2 2 0 0 1 1.5 2.4L17 18.6" /><circle cx="8.6" cy="10.5" r=".8" fill="currentColor" /><circle cx="10" cy="16" r=".8" fill="currentColor" /></Svg>
export const IconPlayTri = (p: P) => <Svg {...p}><path d="M8 5.5v13l10-6.5z" /></Svg>
