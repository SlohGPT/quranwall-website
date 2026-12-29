import { memo, type ReactNode } from 'react';
import { HomeBar, LockButtons, LockClock, StatusBar } from '../mockup/ios';
import { ARABIC, C, CLASSIC, Glass, type, u } from './kit';
import type { DemoAyah } from './data';

/*
 * The Lock Screen picture as the app's renderer sets it: photo, a soft shade, then Arabic, translation (0.6 of the size)
 * and reference (0.78), centred in 76 % of the width from 30 % of the height. Sizes are points of a 402 wide screen
 * (the app draws on 1290: 72 x 1.2 = 86.4 there is 26.9 here).
 */
// iw_19 (New Crescent) stays out: its small moon lands between the ayah and the reference and reads like a letter mark.
export const LOOKS = [18, 23, 29, 15] as const;
export type Look = (typeof LOOKS)[number];
export const lookSrc = (l: Look | 20) => (l === 20 ? '/app/scenes/iw_20.webp' : `/app/looks/iw_${l}.webp`);
/** From 744 px up: "Twin Minarets" for the Kaaba's cover, whose woven Quran text a preview would crop. */
export const WIDE_LOOKS = [18, 23, 29, 20] as const;
/** The app's photographs at the size a phone in a card needs (540 px wide). */
export const photoSrc = (id: '02' | '05' | '13' | '15' | '16' | '18' | '20' | '24') => `/app/looks/iw_${id}-540.webp`;
/** The app's Settings > Qur'an > Show. */
export type Show = 'both' | 'arabic' | 'translation';

const BIG = 26.9;

type Ink = { font?: string; color?: string };

export function Words({ ayah, size = BIG, font = CLASSIC, color = '#fff', show = 'both', refSize = 0.78 }: { ayah: DemoAyah; size?: number; show?: Show; /** the reference beside the Arabic's size; the app has 0.78 */ refSize?: number } & Ink) {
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
        <p className="relative" style={{ fontFamily: font, fontWeight: 700, fontSize: u(s * refSize), lineHeight: 1.34, marginTop: u(s * 0.3), opacity: 0.78 }}>{ayah.ref}</p>
      ) : (
        <p lang="ar" dir="rtl" className="relative" style={{ fontFamily: ARABIC, fontSize: u(s * 0.78), lineHeight: 2.449, marginTop: u(s * 0.3), opacity: 0.78 }}>{ayah.ref}</p>
      )}
    </div>
  );
}

const EMPTY = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';

/** `from`: the photograph is loaded only on screens at least that wide. */
function Photo({ look, src = lookSrc(look), lazy = false, from }: { look: Look | 20; src?: string; lazy?: boolean; from?: number }) {
  if (from) {
    return (
      <picture>
        <source media={`(min-width:${from}px)`} type="image/avif" srcSet={src.replace(/webp$/, 'avif')} />
        <source media={`(min-width:${from}px)`} srcSet={src} />
        <img src={EMPTY} alt="" width={1080} height={2348} decoding="async" className="absolute inset-0 h-full w-full object-cover" />
      </picture>
    );
  }
  return <img src={src} alt="" width={720} height={1564} loading={lazy ? 'lazy' : undefined} decoding="async" className="app-page absolute inset-0 h-full w-full bg-[#2b3050] object-cover" key={src} />;
}

/** The person's Lock Screen on iOS. */
export const LockScreenReal = memo(function LockScreenReal({ ayah, look = 18, date, src, size, show, font, color, from, refSize, children }: { refSize?: number; ayah?: DemoAyah; look?: Look | 20; date: string; src?: string; from?: number; size?: number; show?: Show; children?: ReactNode } & Ink) {
  return (
    <Glass dir="ltr">
      <Photo look={look} src={src} lazy={!!src} from={from} />
      <StatusBar time={false} />
      <LockClock date={date} />
      {ayah && <div key={ayah.key} className="app-page"><Words ayah={ayah} size={size} show={show} font={font} color={color} refSize={refSize} /></div>}
      {children}
      <LockButtons />
      <HomeBar lock />
    </Glass>
  );
});

/** The picture inside the app while an ayah is being looked at (CalmLockPicture). */
export function LockPicture({ ayah, look, date, label, size, font, color }: { ayah: DemoAyah; look: Look | 20; date: string; label: string; size?: number } & Ink) {
  return (
    <div role="img" aria-label={`${label}: ${ayah.ref}`} className="relative mx-auto h-full overflow-hidden" style={{ aspectRatio: '1290 / 2796', borderRadius: u(28), background: C.surface }}>
      <Glass dir="ltr">
        <Photo look={look} />
        <LockClock date={date} top={44} />
        <Words ayah={ayah} size={size} font={font} color={color} />
      </Glass>
    </div>
  );
}
