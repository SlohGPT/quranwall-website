import { memo, type ReactNode } from 'react';
import { ARABIC, C, CLASSIC, Glass, HomeBar, PLAIN, ROUNDED, StatusBar, type, u } from './kit';
import type { DemoAyah } from './data';

/*
 * The Lock Screen picture as the app's renderer sets it: photo, a soft shade, then Arabic, translation (0.6 of the size)
 * and reference (0.78), centred in 76 % of the width from 30 % of the height. Sizes are points of a 402 wide screen
 * (the app draws on 1290: 72 x 1.2 = 86.4 there is 26.9 here).
 */
// iw_19 (New Crescent) stays out: its small moon lands between the ayah and the reference and reads like a letter mark.
export const LOOKS = [18, 23, 29, 15] as const;
export type Look = (typeof LOOKS)[number];
export const lookSrc = (l: Look) => `/app/looks/iw_${l}.webp`;
/** The app's photographs at the size a phone in a card needs (540 px wide). */
export const photoSrc = (id: '02' | '05' | '13' | '15' | '16' | '18' | '20' | '24') => `/app/looks/iw_${id}-540.webp`;
/** The app's Settings > Qur'an > Show. */
export type Show = 'both' | 'arabic' | 'translation';

const BIG = 26.9;

type Ink = { font?: string; color?: string };

export function Words({ ayah, size = BIG, font = CLASSIC, color = '#fff', show = 'both' }: { ayah: DemoAyah; size?: number; show?: Show } & Ink) {
  // The translation alone is set at the full size; under the Arabic it is the companion at 0.6 (WallpaperRenderer.swift).
  const text = show === 'arabic' ? undefined : ayah.text;
  const alone = show === 'translation' && !!text;
  const s = size * (ayah.fit ?? 1);
  const glow = `0 0 ${u(s * 0.33)} rgba(0,0,0,.9)`;
  return (
    <div data-words className="absolute inset-x-0" style={{ top: u(257), padding: `0 ${u(48)}`, textAlign: 'center', textShadow: glow, color }}>
      <div aria-hidden="true" className="absolute inset-x-0" style={{ inset: `${u(-44)} 0`, background: 'linear-gradient(rgba(0,0,0,0),rgba(0,0,0,.2) 25%,rgba(0,0,0,.2) 75%,rgba(0,0,0,0))' }} />
      {!alone && <p lang="ar" dir="rtl" className="relative" style={{ fontFamily: ARABIC, fontSize: u(s), lineHeight: 2.6 }}>{ayah.arabic}</p>}
      {text && (
        <p lang={ayah.lang} className="relative" style={{ ...type(1), fontFamily: font, fontWeight: 700, fontSize: u(alone ? s : s * 0.6), lineHeight: 1.34, marginTop: alone ? 0 : u(s * 0.34), opacity: alone ? 1 : 0.9 }}>{text}</p>
      )}
      {text ? (
        <p className="relative" style={{ fontFamily: font, fontWeight: 700, fontSize: u(s * 0.78), lineHeight: 1.34, marginTop: u(s * 0.3), opacity: 0.78 }}>{ayah.ref}</p>
      ) : (
        <p lang="ar" dir="rtl" className="relative" style={{ fontFamily: ARABIC, fontSize: u(s * 0.78), lineHeight: 2.449, marginTop: u(s * 0.3), opacity: 0.78 }}>{ayah.ref}</p>
      )}
    </div>
  );
}

function Photo({ look, src = lookSrc(look), lazy = false }: { look: Look; src?: string; lazy?: boolean }) {
  return <img src={src} alt="" width={720} height={1564} loading={lazy ? 'lazy' : undefined} decoding="async" className="app-page absolute inset-0 h-full w-full bg-[#2b3050] object-cover" key={src} />;
}

/** The person's Lock Screen on iOS. */
export const LockScreenReal = memo(function LockScreenReal({ ayah, look = 18, date, src, size, show, font, color, children }: { ayah?: DemoAyah; look?: Look; date: string; src?: string; size?: number; show?: Show; children?: ReactNode } & Ink) {
  return (
    <Glass dir="ltr">
      <Photo look={look} src={src} lazy={!!src} />
      <StatusBar time={false} />
      <div className="absolute inset-x-0 text-center" style={{ top: u(84), color: 'rgba(255,255,255,.92)' }}>
        <p style={type(22, 600, 26, PLAIN)}>{date}</p>
        <p style={{ ...type(112, 600, 116), fontFamily: ROUNDED, letterSpacing: '-.02em', color: 'rgba(255,255,255,.82)', fontVariantNumeric: 'tabular-nums' }}>9:41</p>
      </div>
      {ayah && <div key={ayah.key} className="app-page"><Words ayah={ayah} size={size} show={show} font={font} color={color} /></div>}
      {children}
      <div aria-hidden="true" className="absolute inset-x-0 flex justify-between" style={{ bottom: u(50), padding: `0 ${u(46)}` }}>
        {[
          <path key="t" fill="#fff" d="M8 3h8v2.2H8zM8 6.5h8l-1.7 3.3V20a1 1 0 0 1-1 1h-2.6a1 1 0 0 1-1-1V9.8zM11.3 12h1.4v3h-1.4z" />,
          <path key="c" fill="#fff" fillRule="evenodd" d="M4 8.5A2 2 0 0 1 6 6.5h1.7l1-1.7a1.5 1.5 0 0 1 1.3-.8h4a1.5 1.5 0 0 1 1.3.8l1 1.7H18a2 2 0 0 1 2 2v8.5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM12 8.8a3.9 3.9 0 1 0 0 7.8 3.9 3.9 0 0 0 0-7.8zm0 1.6a2.3 2.3 0 1 1 0 4.6 2.3 2.3 0 0 1 0-4.6z" />,
        ].map((p, i) => (
          <span key={i} className="grid place-items-center" style={{ width: u(50), height: u(50), borderRadius: '50%', background: 'rgba(30,30,40,.42)' }}>
            <svg viewBox="0 0 24 24" style={{ width: u(25), height: u(25) }}>{p}</svg>
          </span>
        ))}
      </div>
      <HomeBar />
    </Glass>
  );
});

/** The picture inside the app while an ayah is being looked at (CalmLockPicture). */
export function LockPicture({ ayah, look, date, label, size, font, color }: { ayah: DemoAyah; look: Look; date: string; label: string; size?: number } & Ink) {
  return (
    <div role="img" aria-label={`${label}: ${ayah.ref}`} className="relative mx-auto h-full overflow-hidden" style={{ aspectRatio: '1290 / 2796', borderRadius: u(28), background: C.surface }}>
      <Glass dir="ltr">
        <Photo look={look} />
        <div className="absolute inset-x-0 text-center" style={{ top: u(44), textShadow: `0 0 ${u(4)} rgba(0,0,0,.35)` }}>
          <p style={type(24, 600, 29, PLAIN)}>{date}</p>
          <p style={type(96, 600, 115)}>9:41</p>
        </div>
        <Words ayah={ayah} size={size} font={font} color={color} />
      </Glass>
    </div>
  );
}
