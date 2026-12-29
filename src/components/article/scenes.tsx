import type { ReactNode } from 'react';
import PhoneFrame from '../mockup/PhoneFrame';
import { LockScreenReal } from '../app/LockWall';
import { CLASSIC, Glass, StatusBar, u } from '../app/kit';
import { HomeBar, LockButtons, LockClock } from '../mockup/ios';
import { Crescent } from '../mockup/QuranWidget';
import HomeWidgetPhone from '../home/WidgetPhones';
import { SHOWCASE_VERSES } from '../../data/showcaseVerses';
import { useToday } from '../../lib/today';

/* Pictures of articles and guides: photographs in public/app/article, iPhones drawn with real text. All of them are decoration. */

export function Photo({ name, w = 2200, h = 1300, className, first = false }: { name: string; w?: number; h?: number; className?: string; /** on the first screen: loaded at once */ first?: boolean }) {
  return (
    <picture className={className}>
      <source type="image/avif" srcSet={`/app/article/${name}.avif`} />
      <img src={`/app/article/${name}.webp`} alt="" width={w} height={h} loading={first ? 'eager' : 'lazy'} decoding="async" {...(first ? { fetchpriority: 'high' } : {})} />
    </picture>
  );
}

/** A photograph in the shape of a mosque's niche. */
export const Niche = ({ name }: { name: string }) => (
  <div aria-hidden="true" className="qa-niche"><Photo name={`niche-${name}`} w={900} h={1200} /></div>
);

const src = (wall: string) => `/app/article/wall-${wall}.webp`;

/** So large that the whole ayah stands on the screen, never a part of it. */
const sizeFor = (text: string) => (text.length <= 70 ? 31 : text.length <= 110 ? 27 : text.length <= 170 ? 23 : text.length <= 240 ? 20 : 17);

/** The ayah of the text on a Lock Screen. */
export function AyahPhone({ text, reference, wall }: { text: string; reference: string; wall: string }) {
  return (
    <PhoneFrame>
      <LockScreenReal src={src(wall)} ayah={{ key: reference, arabic: '', text, ref: reference }} show="translation" date={useToday()} size={sizeFor(text)} refSize={0.62} font={CLASSIC} />
    </PhoneFrame>
  );
}

/** The app's two Lock Screen rectangles side by side: the ayah, and the one that names it (QuranWallWidget.swift). */
export function LockWidgetPhone({ wall }: { wall: string }) {
  const v = SHOWCASE_VERSES[0];
  const box = { width: u(160), height: u(72), padding: u(4) } as const;
  return (
    <PhoneFrame>
      <Glass dir="ltr">
        <img src={src(wall)} alt="" width={720} height={1564} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" />
        <StatusBar time={false} />
        <LockClock date={useToday()} />
        <div className="absolute flex items-center justify-center" style={{ top: u(238), left: u(34), right: u(34), gap: u(14), color: '#fff', textShadow: `0 ${u(1)} ${u(6)} rgba(10,6,30,.45)` }}>
          <div className="flex items-center" style={box}><p style={{ fontSize: u(14.5), lineHeight: 1.24, fontWeight: 600 }}>{v.translation}</p></div>
          <div className="flex items-center" style={{ ...box, gap: u(8) }}>
            <Crescent width={u(24)} height={u(30)} color="#fff" />
            <p style={{ fontSize: u(14.5), lineHeight: 1.24, fontWeight: 600 }}>{v.surah}<br />{v.key.split(':')[1]}</p>
          </div>
        </div>
        <LockButtons />
        <HomeBar lock />
      </Glass>
    </PhoneFrame>
  );
}

/** A phone of the page's pictures: nothing in it is read out, quoted or counted as text of the page. */
export const Drawn = ({ children }: { children: ReactNode }) => (
  <div aria-hidden="true" data-drawn data-nosnippet="" dir="ltr" className="qa-phone">{children}</div>
);

export type StepsPicture = 'lock-widget' | 'home-widget';
export function StepsPhone({ kind, wall }: { kind: StepsPicture; wall: string }) {
  return <Drawn>{kind === 'home-widget' ? <HomeWidgetPhone verse={SHOWCASE_VERSES[1]} /> : <LockWidgetPhone wall={wall} />}</Drawn>;
}

/** The lantern of the first screen, once more. */
export function Lantern() {
  return (
    <div aria-hidden="true" className="qa-lamp">
      <i />
      <picture><source type="image/avif" srcSet="/app/hero/lantern.avif" /><img src="/app/hero/lantern.webp" alt="" width={360} height={900} loading="lazy" decoding="async" /></picture>
    </div>
  );
}
