import type { CSSProperties, ReactNode } from 'react';

/*
 * Parts of the drawn QuranWall app. Every size is in points of a 402 x 874 iPhone screen, the numbers of the app's own
 * code; `u` scales them to the drawn phone (--u is set by <Glass>). Colours: the app's indigo look (ThemeManager).
 */
export const u = (n: number) => `calc(var(--u) * ${n})`;

export const C = {
  ground: '#191738',
  surface: '#252358',
  gold: '#D9B968',
  ink: '#0C0D24',
  text: '#fff',
  soft: 'rgba(235,235,245,.6)',
  faint: 'rgba(235,235,245,.36)',
  hair: 'rgba(84,84,88,.65)',
  tabOff: '#8E8E93',
};
export const ROUNDED = "ui-rounded,'SF Pro Rounded',system-ui,-apple-system,sans-serif";
export const PLAIN = "-apple-system,system-ui,sans-serif";
/** The app's own Quran face. */
export const ARABIC = "'Amiri Quran App','Amiri Quran Tool'";
/** The app's "Classic" wallpaper face is Apple's serif; elsewhere the site's own serif stands in. */
export const CLASSIC = "ui-serif,'New York','QW Verse Serif',Georgia,serif";

/** text style: size, weight, line height (points, as iOS sets them) */
export const type = (size: number, weight = 400, line = Math.round(size * 1.28), family = ROUNDED): CSSProperties => ({
  fontSize: u(size), fontWeight: weight, lineHeight: u(line), fontFamily: family, letterSpacing: size < 20 ? '-.012em' : undefined,
});

/** The inside of the drawn phone: sets the point size. */
export function Glass({ children, style, dir }: { children: ReactNode; style?: CSSProperties; dir?: 'rtl' | 'ltr' }) {
  return (
    <div className="absolute inset-0" style={{ containerType: 'inline-size' }}>
      <div className="absolute inset-0 overflow-hidden" dir={dir} style={{ ['--u' as string]: 'calc(100cqw / 402)', color: C.text, ...style }}>
        {children}
      </div>
    </div>
  );
}

const PATHS: Record<string, ReactNode> = {
  book: <path fill="currentColor" d="M11.3 5.6C9.6 4.3 7.2 3.6 4.3 3.6c-.9 0-1.7.1-2.4.2-.5.1-.9.5-.9 1v13.4c0 .7.6 1.1 1.2 1 .7-.1 1.4-.2 2.2-.2 2.7 0 5 .6 6.9 1.9V5.6Zm1.4 0v15.3c1.9-1.3 4.2-1.9 6.9-1.9.8 0 1.5.1 2.2.2.6.1 1.2-.300 1.2-1V4.8c0-.5-.4-.9-.9-1-.7-.1-1.5-.2-2.4-.2-2.9 0-5.3.7-7 2Z" />,
  chevron: <path d="m8.5 4.5 7.5 7.5-7.5 7.5" />,
  back: <path d="M15.5 4.5 8 12l7.5 7.5" />,
  close: <path d="m5 5 14 14M19 5 5 19" />,
  search: <><circle cx="10.3" cy="10.3" r="6.6" /><path d="m15.3 15.3 5.2 5.2" /></>,
  house: <path fill="currentColor" stroke="none" d="M11 3.3 2.2 10.8c-.7.6-.3 1.5.5 1.5h1.5v7.2c0 1 .7 1.7 1.7 1.7h3.6v-5.6c0-.6.4-1 1-1h3c.6 0 1 .4 1 1v5.6h3.6c1 0 1.7-.7 1.7-1.7v-7.2h1.5c.8 0 1.2-.9.5-1.5L13 3.3a1.5 1.5 0 0 0-2 0Z" />,
  gear: <><circle cx="12" cy="12" r="3.2" /><circle cx="12" cy="12" r="7" /><path strokeWidth="2.6" strokeLinecap="butt" d="M12 2v3M12 19v3M2 12h3M19 12h3M4.930 4.930l2.120 2.120M16.950 16.950l2.120 2.120M4.930 19.070l2.120-2.120M16.950 7.050l2.120-2.120" /></>,
};

export function Icon({ name, size, weight = 2, style }: { name: keyof typeof PATHS | string; size: number; weight?: number; style?: CSSProperties }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke={name === 'book' ? 'none' : 'currentColor'} strokeWidth={weight} strokeLinecap="round" strokeLinejoin="round"
      style={{ width: u(size), height: u(size), flex: 'none', ...style }}>
      {PATHS[name]}
    </svg>
  );
}

/** The gold round speaker beside the reference. */
export function Speaker({ size = 20 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" style={{ width: u(size), height: u(size), flex: 'none' }}>
      <circle cx="12" cy="12" r="12" fill={C.gold} />
      <path fill={C.ground} d="M5.5 10.3v3.4c0 .4.3.7.7.7h1.7l2.9 2.5c.4.3.9 0 .9-.5V7.6c0-.5-.5-.8-.9-.5L7.9 9.6H6.2c-.4 0-.7.3-.7.7Z" />
      <path fill="none" stroke={C.ground} strokeWidth="1.3" strokeLinecap="round" d="M13.7 9.9a3.2 3.2 0 0 1 0 4.2M15.7 8.2a5.8 5.8 0 0 1 0 7.6" />
    </svg>
  );
}

export function StatusBar({ dark = false, time = true }: { dark?: boolean; time?: boolean }) {
  const c = dark ? '#000' : '#fff';
  return (
    <div dir="ltr" aria-hidden="true" className="absolute inset-x-0 top-0 z-30 flex items-center justify-between" style={{ height: u(62), padding: `${u(8)} ${u(32)} 0 ${u(50)}`, color: c }}>
      <span style={type(17, 600, 22, PLAIN)}>{time ? '9:41' : ''}</span>
      <span className="flex items-center" style={{ gap: u(6) }}>
        <svg viewBox="0 0 18 12" style={{ width: u(18), height: u(12) }} fill={c}><rect y="8" width="3" height="4" rx=".8" /><rect x="5" y="5.5" width="3" height="6.5" rx=".8" /><rect x="10" y="3" width="3" height="9" rx=".8" /><rect x="15" width="3" height="12" rx=".8" /></svg>
        <svg viewBox="0 0 17 12" style={{ width: u(17), height: u(12) }} fill={c}><path d="M8.5 2.4c2.4 0 4.5.9 6.1 2.4l1.2-1.2A10.4 10.4 0 0 0 8.5.7C5.7.7 3.1 1.8 1.2 3.6l1.2 1.2a8.8 8.8 0 0 1 6.1-2.4Zm0 3.9c1.3 0 2.5.5 3.4 1.3l1.2-1.2a6.6 6.6 0 0 0-9.2 0l1.2 1.2c.9-.8 2.1-1.3 3.4-1.3Zm2.1 2.6L8.5 11 6.4 8.9a3 3 0 0 1 4.2 0Z" /></svg>
        <svg viewBox="0 0 27 13" style={{ width: u(27), height: u(13) }}><rect x=".5" y=".5" width="23" height="12" rx="3.8" fill="none" stroke={c} strokeOpacity=".4" /><rect x="2" y="2" width="20" height="9" rx="2.5" fill={c} /><path d="M25 4.5v4c.8-.3 1.3-1.1 1.3-2s-.5-1.7-1.3-2Z" fill={c} fillOpacity=".5" /></svg>
      </span>
    </div>
  );
}

export function HomeBar({ color = '#fff' }: { color?: string }) {
  return <span aria-hidden="true" className="absolute left-1/2 z-30 -translate-x-1/2" style={{ bottom: u(8), width: u(139), height: u(5), borderRadius: u(3), background: color }} />;
}

/** CalmButton / the gold button: 56 high. */
export function GoldButton({ children, onClick, radius = 20, tabIndex }: { children: ReactNode; onClick: () => void; radius?: number; tabIndex?: number }) {
  return (
    <button type="button" onClick={onClick} tabIndex={tabIndex} className="app-press block w-full text-center" style={{ ...type(17, 600, 22), minHeight: u(56), borderRadius: u(radius), background: C.gold, color: 'rgba(0,0,0,.85)' }}>
      {children}
    </button>
  );
}
