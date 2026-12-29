import { useMemo, type CSSProperties } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import AppStoreButton from './AppStoreButton';
import StoreRating from './ui/StoreRating';
import StarPattern from './ui/StarPattern';
import { CAMPAIGNS } from '../lib/app-store';
import type { ShowcaseVerse } from '../data/showcaseVerses';
import en from '../data/i18n/en/home.json';
import { fill } from '../i18n/format';
import facts from '../data/facts.json';
import { useAppStoreUrl, useCopy } from '../i18n/LangContext';
import { useToday } from '../lib/today';
import { withAppSurah } from '../i18n/verses';
import BelieversText from './BelieversText';
import { useRtl } from './copyVars';
import PcHero, { PC_CSS } from './PcHero';
import PhoneFrame from './mockup/PhoneFrame';
import LockScreen from './mockup/LockScreen';

// The review avatars the iOS app shows in onboarding, in the app's order (3, 2, 1). 96 px exports of the 400 px originals.
const avatars = [
  '/assets/avatars/review-3.jpg',
  '/assets/avatars/review-2.jpg',
  '/assets/avatars/review-1.jpg',
];

/*
 * Layout, in CSS only, so the prerendered HTML is the final layout. HERO_CSS: phones (below 744 px). PcHero.tsx: everything
 * wider, tablets included. Nav bottom edge measured in the browser: 76px (< 768), 88px (md), 92px (lg+), plus safe-area / URL-bar inset.
 */
const HERO_CSS = `
.hero{--svh:1vh;--inset:env(safe-area-inset-top,0px);--nav:calc(4.75rem + var(--inset));--gap:clamp(.875rem,calc(var(--svh)*2.4),1.25rem)}
@supports (height:1svh){.hero{--svh:1svh}}
@media (min-width:768px){.hero{--nav:calc(5.5rem + var(--inset));--gap:clamp(1rem,calc(var(--svh)*2.4),1.5rem)}}
@media (min-width:1024px){.hero{--nav:calc(5.75rem + var(--inset))}}

.hero-fold{display:flex;flex-direction:column;min-height:calc(var(--svh)*100);padding-top:calc(var(--nav) + .75rem)}
.hero-text{text-align:center}
.hero-text > * + *{margin-top:var(--gap)}
.hero-proof{display:inline-flex;align-items:center;gap:10px;height:36px;font-size:15px;line-height:20px;letter-spacing:0;white-space:nowrap;font-variant-numeric:tabular-nums;color:rgba(255,255,255,.56)}
.hero-proof :is(span,bdi) > :is(span,bdi){letter-spacing:-.005em}
.hero-faces{display:flex;flex:none}
.hero-faces img{width:24px;height:24px;border-radius:50%;object-fit:cover;box-shadow:0 0 0 2px #1E1338}
.hero-faces img + img{margin-inline-start:-7px}
.hero-h1{font-size:clamp(1.95rem,8.6vw,2.75rem);line-height:1.1}
.hero-sub{font-size:1rem;line-height:1.55;margin-inline:auto;text-wrap:balance}
.hero-ctas,.hero-rating{justify-content:center}
.hero-phone{display:none}
.hero-fade{position:absolute;z-index:25;inset-inline:0;bottom:0;height:4.5rem;pointer-events:none}

/*
 * Phones (the order and spacing of faithwall.app's hero): believers line, two-line title, narrow text, two buttons side
 * by side, rating, then one drawn iPhone at 62 % of the width that shows a whole ayah on the first screen. Spaces of 8
 * inside a group, 16 and 32 between groups.
 */
@media (max-width:743.98px){
  .hero-fold{padding-top:calc(var(--nav) + 4px)}
  .hero-h1{margin-top:16px;font-size:min(2.375rem,calc((100vw - 2rem) / (var(--chars) * .5)));line-height:1.08;letter-spacing:-.03em;white-space:nowrap}
  .hero-accent{color:rgba(255,255,255,.55)}
  .hero-sub{margin-top:8px;font-size:15px;line-height:1.5;max-width:21rem}
  .hero-keep{white-space:nowrap}
  .hero-action{margin-top:32px}
  .hero-ctas{flex-wrap:nowrap;column-gap:.75rem}
  .hero-ctas > a:last-child{padding-inline:.875rem;font-size:1rem}
  .hero-ctas > a:last-child svg{display:none}
  /* Turkish has the widest badge and label: less padding, so both keep 16 px from the edges */
  :lang(tr) .hero-ctas{column-gap:.5rem}
  :lang(tr) .hero-ctas > a:last-child{padding-inline:.625rem;font-size:.9375rem}
  .hero-phone{position:relative;display:flex;justify-content:center;align-items:flex-start;flex:1 1 0;min-height:calc(min(62vw,17.5rem) * .94);margin-top:32px;overflow:hidden}
  .hero-phone-frame{flex:none;width:min(62vw,17.5rem)}
  .hero-fade{height:.75rem}
}
/* narrow phones: both buttons 44 px high, so the wider badges (Turkish, Indonesian) still sit beside the button */
@media (max-width:389px){
  .hero-ctas{column-gap:.5rem}
  .hero-ctas img{height:2.75rem}
  .hero-ctas > a:last-child{height:2.75rem;padding-inline:.625rem;font-size:.9375rem}
}
@media (max-width:743.98px) and (min-height:720px){.hero-phone{margin-top:48px}}
@media (max-width:743.98px) and (max-height:620px){
  .hero-fold{padding-top:var(--nav)}
  .hero-h1{margin-top:8px}
  .hero-action,.hero-phone{margin-top:16px}
}
`;

/** "Lock Screen" in each language (German is one word): on phones it never breaks over two lines. */
const LOCK_PHRASE = /(Lock Screen|kilit ekranınıza|écran verrouillé|Layar Terkunci|شاشة القفل)/;

/**
 * The phone of the phone layout: a still Lock Screen, in the prerendered HTML. Its ayah is
 * hero.verse of the language file (written and checked like every verse there, scripts/i18n-verses.mjs).
 */
function MobilePhone() {
  const t = useCopy('home', en).hero;
  // One object for as long as the text is the same: the Lock Screen fades to a new ayah when it gets another one.
  const verse = useMemo(() => withAppSurah(t.verse as ShowcaseVerse), [t.verse]);
  const today = useToday();
  return (
    <div role="img" aria-label={t.phoneLabel} className="hero-phone">
      <div className="hero-phone-frame">
        <PhoneFrame>
          <LockScreen verse={verse} edition="both" wallpaper="night" compact date={today} />
        </PhoneFrame>
      </div>
      <div aria-hidden="true" className="hero-fade bg-gradient-to-t from-surface to-transparent" />
    </div>
  );
}

export default function Hero() {
  const t = useCopy('home', en).hero;
  const store = useAppStoreUrl();
  const rtl = useRtl();
  // the longer of the title's two lines sets its size on phones, so neither line wraps
  const chars = Math.max(t.titleLine1.length, t.titleLine2.length);
  // wide screens set the second line on two lines: the longer of the two sets the size
  const words = t.titleLine2.split(' ');
  const long = Math.max(t.titleLine1.length, Math.min(...words.slice(1).map((_, i) => Math.max(words.slice(0, i + 1).join(' ').length, words.slice(i + 1).join(' ').length))));

  return (
    <section className="hero relative bg-surface overflow-hidden" style={{ '--chars': chars, '--long': long } as CSSProperties}>
      <style dangerouslySetInnerHTML={{ __html: HERO_CSS + PC_CSS }} />
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {/* Static ambient glow - no GPU-heavy animations */}
        <div className="hidden md:block">
          <div className="absolute top-1/4 left-1/4 w-[900px] h-[900px] rounded-full bg-[radial-gradient(closest-side,rgba(217,185,104,0.07),transparent)] animate-[pulse_20s_ease-in-out_infinite]" />
          <div className="absolute bottom-1/3 right-1/3 w-[800px] h-[800px] rounded-full bg-[radial-gradient(closest-side,rgba(217,185,104,0.05),transparent)] animate-[pulse_15s_ease-in-out_infinite_2s]" />
        </div>
        <div className="md:hidden">
          <StarPattern opacity={0.035} />
        </div>
        <div className="md:hidden absolute top-1/4 left-1/2 -translate-x-1/2 w-full h-[560px] rounded-full bg-[radial-gradient(closest-side,rgba(217,185,104,0.07),transparent)]" />
      </div>

      <PcHero label={t.phoneLabel} />

      <div className="container-main relative">
        <div className="hero-fold">
          <div className="hero-text">
            <div className="hero-proof">
              <div className="hero-faces">
                {avatars.map((src) => <img key={src} src={src} alt="" width={24} height={24} loading="lazy" />)}
              </div>
              <span><BelieversText text={t.proof} /></span>
            </div>

            <h1 className="hero-h1 font-bold text-white tracking-tight">
              <span className="block">{t.titleLine1}</span>
              {' '}
              <span className="block hero-accent text-white/40">{t.titleLine2}</span>
            </h1>

            <p className="hero-sub text-white/60 max-w-lg">
              {fill(t.sub, { languages: facts.editionLanguages })
                .split(LOCK_PHRASE)
                .map((part, i) => (i % 2 ? <span key={i} className="hero-keep">{part}</span> : part))}
            </p>

            <div className="hero-action">
              <div className="hero-ctas flex flex-row flex-wrap gap-x-4 gap-y-3 items-center">
                <AppStoreButton href={store(CAMPAIGNS.home)} size="lg" />
                <a
                  href={store(CAMPAIGNS.home)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group inline-flex shrink-0 items-center justify-center gap-2 px-6 sm:px-7 lg:px-8 h-12 lg:h-14 text-base lg:text-lg font-bold whitespace-nowrap text-brand-ink bg-brand rounded-xl shadow-[0_10px_30px_-6px_rgba(217,185,104,0.5)] transition-all duration-200 hover:bg-brand-light hover:-translate-y-0.5 hover:shadow-[0_14px_36px_-6px_rgba(217,185,104,0.6)]"
                >
                  {t.cta}
                  {rtl ? (
                    <ChevronLeft size={18} className="transition-transform duration-200 group-hover:-translate-x-1" />
                  ) : (
                    <ChevronRight size={18} className="transition-transform duration-200 group-hover:translate-x-1" />
                  )}
                </a>
              </div>
              <StoreRating className="hero-rating mt-2 md:mt-3" />
            </div>
          </div>

          <MobilePhone />
        </div>

      </div>
    </section>
  );
}
