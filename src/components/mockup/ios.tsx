import type { CSSProperties, ReactNode } from 'react';
import { useRtl } from '../copyVars';

/*
 * What iOS itself draws on every iPhone of this site: status bar, Dynamic Island, the Lock Screen's date and clock, the two
 * round buttons, the home bar. One place, so that all phones agree. Measured on captures of an iPhone 17 Pro with iOS 26
 * (docs/journal/32; the round buttons are Apple's layout values). Sizes are points of its 402 x 874 screen; `u` scales them to
 * the drawn phone: --u is one point, set by <Points> (or by whoever draws a phone of its own).
 */
export const u = (n: number) => `calc(var(--u) * ${n})`;
export const POINT = 'calc(100cqw / 402)';

export const PLAIN = "-apple-system,system-ui,sans-serif";
export const ROUNDED = "ui-rounded,'SF Pro Rounded',system-ui,-apple-system,sans-serif"; // the app's own face

export const IOS = {
  /** the island: width, height, distance from the top edge of the screen */
  island: { w: 125, h: 36.67, top: 14 },
  /** the three symbols as one drawing, and the time of the status bar beside the island */
  symbols: { w: 78.33, h: 13, top: 26, right: 35.33 },
  time: { size: 17, left: 51 },
  /** Lock Screen: top of the line (line height = size) and text size */
  date: { top: 84.2, size: 22 },
  clock: { top: 101.1, size: 118 },
  /** torch and camera: diameter, distance from the side and from the bottom, glyph */
  button: { d: 50, side: 46, bottom: 50, glyph: 24 },
  /** the home bar sits higher on the Lock Screen than in an app */
  bar: { w: 144, h: 5, bottom: 8, onLock: 23 },
} as const;

/** A box in points: everything inside may use `u`. */
export function Points({ children, className = '', style, dir }: { children?: ReactNode; className?: string; style?: CSSProperties; dir?: 'rtl' | 'ltr' }) {
  return (
    <div className="absolute inset-0" style={{ containerType: 'inline-size' }}>
      <div dir={dir} className={`absolute inset-0 overflow-hidden ${className}`} style={{ ['--u' as string]: POINT, ...style }}>{children}</div>
    </div>
  );
}

export function Island() {
  const { w, h, top } = IOS.island;
  return <span aria-hidden="true" className="absolute left-1/2 z-30 bg-black" style={{ top: u(top), width: u(w), height: u(h), marginLeft: u(-w / 2), borderRadius: u(h / 2) }} />;
}

/** Signal, Wi-Fi, battery: one unit is one pixel of the real screen. */
const SYMBOLS = (
  <svg viewBox="0 -1 235 39" fill="currentColor" className="block h-full w-full">
    <rect x="0" y="23" width="10" height="14" rx="3" /><rect x="16" y="16" width="10" height="21" rx="3" /><rect x="32" y="8" width="10" height="29" rx="3" /><rect x="48" y="0" width="10" height="37" rx="3" />
    <path d="M79.73 10.56A36.88 36.88 0 0 1 131.15 10.56L125.92 15.93A29.38 29.38 0 0 0 84.96 15.93ZM88.63 19.71A24.12 24.12 0 0 1 122.25 19.71L117.03 25.08A16.63 16.63 0 0 0 93.85 25.08ZM105.44 37L97.51 28.85A11.37 11.37 0 0 1 113.37 28.85Z" />
    <rect x="154.5" y=".5" width="72" height="36" rx="12" fill="none" stroke="currentColor" strokeWidth="3" opacity=".4" /><rect x="159" y="5" width="63" height="27" rx="9" /><path d="M231 12c2.4 1 4 3.6 4 6.5s-1.6 5.5-4 6.5z" opacity=".4" />
  </svg>
);

/** The status bar. On an Arabic page it is mirrored, like the app under it. The Lock Screen has no time in it. */
export function StatusBar({ dark = false, time = true }: { dark?: boolean; time?: boolean }) {
  const rtl = useRtl();
  const { symbols: m, time: t } = IOS;
  const [start, end] = rtl ? (['right', 'left'] as const) : (['left', 'right'] as const);
  return (
    <div dir="ltr" aria-hidden="true" className="pointer-events-none absolute inset-0 z-30" style={{ color: dark ? '#000' : '#fff' }}>
      {time && <span className="absolute" style={{ [start]: u(t.left), top: u(m.top + m.h / 2 - t.size / 2), fontFamily: PLAIN, fontSize: u(t.size), fontWeight: 600, lineHeight: 1, letterSpacing: 0 }}>9:41</span>}
      <span className="absolute" style={{ [end]: u(m.right), top: u(m.top), width: u(m.w), height: u(m.h) }}>{SYMBOLS}</span>
    </div>
  );
}

export function HomeBar({ color = '#fff', lock = false }: { color?: string; lock?: boolean }) {
  const { w, h, bottom, onLock } = IOS.bar;
  return <span aria-hidden="true" className="absolute left-1/2 z-30" style={{ bottom: u(lock ? onLock : bottom), width: u(w), height: u(h), marginLeft: u(-w / 2), borderRadius: u(h / 2), background: color }} />;
}

/** The glass of iOS' clock: the wallpaper shows through, most in the middle; a thin light on top, a soft shadow under it. */
const GLASS: CSSProperties = {
  color: 'transparent',
  background: 'linear-gradient(176deg,rgba(255,255,255,.97) 8%,rgba(250,247,255,.92) 42%,rgba(246,242,255,.88) 66%,rgba(255,255,255,.95) 94%)',
  WebkitBackgroundClip: 'text',
  backgroundClip: 'text',
  filter: `drop-shadow(0 ${u(-0.5)} 0 rgba(255,255,255,.55)) drop-shadow(0 ${u(2)} ${u(7)} rgba(16,6,44,.3))`,
};

/** The Lock Screen's date and clock. `top`: another height for a picture without an island. */
export function LockClock({ date, className = '', top = IOS.date.top }: { date: string; className?: string; top?: number }) {
  const { date: d, clock: c } = IOS;
  return (
    <div className={`${className} absolute inset-x-0 text-center`} style={{ top: u(top), height: u(c.top - d.top + c.size), fontFamily: PLAIN, fontWeight: 600 }}>
      <p className="whitespace-nowrap" style={{ fontSize: u(d.size), lineHeight: 1, letterSpacing: 0, color: '#f4eeff', textShadow: `0 ${u(0.8)} ${u(7)} rgba(16,6,44,.28)` }}>{date}</p>
      <p dir="ltr" className="absolute inset-x-0" style={{ top: u(c.top - d.top), fontSize: u(c.size), lineHeight: 1, letterSpacing: '-.022em', paddingLeft: '.022em', ...GLASS }}>9:41</p>
    </div>
  );
}

/** Torch and camera. */
export function LockButtons() {
  const { d, side, bottom, glyph } = IOS.button;
  return (
    <div aria-hidden="true" dir="ltr" className="absolute inset-x-0 flex justify-between" style={{ bottom: u(bottom), padding: `0 ${u(side)}` }}>
      {[
        <path key="t" d="M7 2.5h10v2.2H7zM7 6h10v1.2c0 1.1-.5 2-1.3 2.9-.6.7-.9 1.3-.9 2.2V20a1.6 1.6 0 0 1-1.6 1.6h-2.4A1.6 1.6 0 0 1 9.2 20v-7.7c0-.9-.3-1.5-.9-2.2C7.5 9.2 7 8.3 7 7.2z" />,
        <path key="c" fillRule="evenodd" d="M9.3 4.5h5.4c.6 0 1 .3 1.3.8l.9 1.5h2.4A2.2 2.2 0 0 1 21.5 9v8.3a2.2 2.2 0 0 1-2.2 2.2H4.7a2.2 2.2 0 0 1-2.2-2.2V9a2.2 2.2 0 0 1 2.2-2.2h2.4L8 5.3c.3-.5.7-.8 1.3-.8zM12 8.8a4.1 4.1 0 1 0 0 8.2 4.1 4.1 0 0 0 0-8.2zm0 1.5a2.6 2.6 0 1 1 0 5.2 2.6 2.6 0 0 1 0-5.2z" />,
      ].map((p, i) => (
        <span key={i} className="grid place-items-center" style={{ width: u(d), height: u(d), borderRadius: '50%', background: 'rgba(14,8,34,.34)', boxShadow: `inset 0 ${u(0.5)} 0 rgba(255,255,255,.14)`, WebkitBackdropFilter: 'blur(8px) saturate(1.4)', backdropFilter: 'blur(8px) saturate(1.4)' }}>
          <svg viewBox="0 0 24 24" fill="#fff" style={{ width: u(glyph), height: u(glyph) }}>{p}</svg>
        </span>
      ))}
    </div>
  );
}
