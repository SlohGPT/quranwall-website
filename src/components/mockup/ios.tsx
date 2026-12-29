import type { CSSProperties, ReactNode } from 'react';
import { useRtl } from '../copyVars';

/*
 * What iOS itself draws on every iPhone of this site: status bar, Dynamic Island, the Lock Screen's date and clock, the two
 * round buttons, the home bar. One place, so that all phones agree. Sizes are points of a 402 x 874 screen (iPhone 17 Pro);
 * `u` scales them to the drawn phone: --u is one point, set by <Points> (or by whoever draws a phone of its own).
 */
export const u = (n: number) => `calc(var(--u) * ${n})`;
export const POINT = 'calc(100cqw / 402)';

export const PLAIN = "-apple-system,system-ui,sans-serif";
export const ROUNDED = "ui-rounded,'SF Pro Rounded',system-ui,-apple-system,sans-serif";

export const IOS = {
  /** the island: width, height, distance from the top edge of the screen */
  island: { w: 125, h: 36, top: 13 },
  /** the status bar: its height, the padding above its content, left and right edge, the time's text size */
  status: { h: 62, down: 8, left: 50, right: 32, gap: 6, time: 17 },
  /** Lock Screen: top of the date line, its size and line; the clock's size and line */
  date: { top: 84, size: 22, line: 26, weight: 600, opacity: 0.92 },
  clock: { size: 112, line: 116, weight: 600, spacing: '-.02em', opacity: 0.82 },
  /** torch and camera: diameter, distance from the side and from the bottom, glyph */
  button: { d: 50, side: 46, bottom: 50, glyph: 25 },
  bar: { w: 139, h: 5, bottom: 8 },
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

/** Signal, Wi-Fi, battery. */
function Symbols({ color }: { color: string }) {
  return (
    <span dir="ltr" className="flex items-center" style={{ gap: u(IOS.status.gap) }}>
      <svg viewBox="0 0 18 12" style={{ width: u(18), height: u(12) }} fill={color}><rect y="8" width="3" height="4" rx=".8" /><rect x="5" y="5.5" width="3" height="6.5" rx=".8" /><rect x="10" y="3" width="3" height="9" rx=".8" /><rect x="15" width="3" height="12" rx=".8" /></svg>
      <svg viewBox="0 0 17 12" style={{ width: u(17), height: u(12) }} fill={color}><path d="M8.5 2.4c2.4 0 4.5.9 6.1 2.4l1.2-1.2A10.4 10.4 0 0 0 8.5.7C5.7.7 3.1 1.8 1.2 3.6l1.2 1.2a8.8 8.8 0 0 1 6.1-2.4Zm0 3.9c1.3 0 2.5.5 3.4 1.3l1.2-1.2a6.6 6.6 0 0 0-9.2 0l1.2 1.2c.9-.8 2.1-1.3 3.4-1.3Zm2.1 2.6L8.5 11 6.4 8.9a3 3 0 0 1 4.2 0Z" /></svg>
      <svg viewBox="0 0 27 13" style={{ width: u(27), height: u(13) }}><rect x=".5" y=".5" width="23" height="12" rx="3.8" fill="none" stroke={color} strokeOpacity=".4" /><rect x="2" y="2" width="20" height="9" rx="2.5" fill={color} /><path d="M25 4.5v4c.8-.3 1.3-1.1 1.3-2s-.5-1.7-1.3-2Z" fill={color} fillOpacity=".5" /></svg>
    </span>
  );
}

/** The status bar. On an Arabic page it is mirrored, as on an iPhone set to Arabic. The Lock Screen has no time in it. */
export function StatusBar({ dark = false, time = true }: { dark?: boolean; time?: boolean }) {
  const rtl = useRtl();
  const color = dark ? '#000' : '#fff';
  const { h, down, left, right, time: size } = IOS.status;
  return (
    <div dir={rtl ? 'rtl' : 'ltr'} aria-hidden="true" className="absolute inset-x-0 top-0 z-30 flex items-center justify-between" style={{ height: u(h), paddingTop: u(down), paddingInlineStart: u(left), paddingInlineEnd: u(right), color }}>
      <span style={{ fontFamily: PLAIN, fontSize: u(size), fontWeight: 600, lineHeight: 1.3, letterSpacing: 0 }}>{time ? '9:41' : ''}</span>
      <Symbols color={color} />
    </div>
  );
}

export function HomeBar({ color = '#fff' }: { color?: string }) {
  const { w, h, bottom } = IOS.bar;
  return <span aria-hidden="true" className="absolute left-1/2 z-30" style={{ bottom: u(bottom), width: u(w), height: u(h), marginLeft: u(-w / 2), borderRadius: u(h / 2), background: color }} />;
}

/** The Lock Screen's date and clock. `top`: another height for a picture without an island. */
export function LockClock({ date, className = '', top = IOS.date.top }: { date: string; className?: string; top?: number }) {
  const { date: d, clock: c } = IOS;
  return (
    <div className={`${className} absolute inset-x-0 text-center`} style={{ top: u(top), color: '#fff' }}>
      <p className="whitespace-nowrap" style={{ fontFamily: PLAIN, fontSize: u(d.size), fontWeight: d.weight, lineHeight: u(d.line), letterSpacing: 0, opacity: d.opacity }}>{date}</p>
      <p dir="ltr" style={{ fontFamily: ROUNDED, fontSize: u(c.size), fontWeight: c.weight, lineHeight: u(c.line), letterSpacing: c.spacing, fontVariantNumeric: 'tabular-nums', opacity: c.opacity }}>9:41</p>
    </div>
  );
}

/** Torch and camera. */
export function LockButtons() {
  const { d, side, bottom, glyph } = IOS.button;
  return (
    <div aria-hidden="true" dir="ltr" className="absolute inset-x-0 flex justify-between" style={{ bottom: u(bottom), padding: `0 ${u(side)}` }}>
      {[
        <path key="t" d="M8 3h8v2.2H8zM8 6.5h8l-1.7 3.3V20a1 1 0 0 1-1 1h-2.6a1 1 0 0 1-1-1V9.8zM11.3 12h1.4v3h-1.4z" />,
        <path key="c" fillRule="evenodd" d="M4 8.5A2 2 0 0 1 6 6.5h1.700l1-1.700a1.500 1.500 0 0 1 1.300-.8h4a1.500 1.500 0 0 1 1.300.8l1 1.700H18a2 2 0 0 1 2 2v8.500a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM12 8.800a3.900 3.900 0 1 0 0 7.800 3.900 3.900 0 0 0 0-7.800zm0 1.600a2.300 2.300 0 1 1 0 4.600 2.300 2.300 0 0 1 0-4.600z" />,
      ].map((p, i) => (
        <span key={i} className="grid place-items-center" style={{ width: u(d), height: u(d), borderRadius: '50%', background: 'rgba(30,30,40,.42)' }}>
          <svg viewBox="0 0 24 24" fill="#fff" style={{ width: u(glyph), height: u(glyph) }}>{p}</svg>
        </span>
      ))}
    </div>
  );
}
