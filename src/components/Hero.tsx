import { useEffect, useState, type CSSProperties } from 'react';
import { ChevronLeft, ChevronRight, Languages, BookOpen, Smartphone, type LucideIcon } from 'lucide-react';
import AppStoreButton from './AppStoreButton';
import StoreRating from './ui/StoreRating';
import StarPattern from './ui/StarPattern';
import { CAMPAIGNS } from '../lib/app-store';
import type { ShowcaseVerse } from '../data/showcaseVerses';
import en from '../data/i18n/en/home.json';
import { fill } from '../i18n/format';
import facts from '../data/facts.json';
import { useAppStoreUrl, useCopy, useLang } from '../i18n/LangContext';
import { useMockupEdition, useShowcaseVerses } from '../i18n/verses';
import { useDownloads, useRtl } from './copyVars';
import PhoneFrame from './mockup/PhoneFrame';
import LockScreen from './mockup/LockScreen';
import { ReviewScreen } from './mockup/AppScreens';
import type { WallpaperVariant } from './mockup/Wallpaper';
import { usePrefersReducedMotion } from './mockup/utils';

// The review avatars the iOS app shows in onboarding, in the app's order (3, 2, 1). 96 px exports of the 400 px originals.
const avatars = [
  '/assets/avatars/review-3.jpg',
  '/assets/avatars/review-2.jpg',
  '/assets/avatars/review-1.jpg',
];

const WALLPAPERS: WallpaperVariant[] = ['night', 'emerald', 'dusk'];

// Demo loop (ms): the back phone shows the next ayah, a tap on "Make It Mine", the front Lock Screen takes it.
const T_TAP = 3200;
const T_RELEASE = 3550;
const T_FRONT = 3900;
const T_NEXT = 5400;
const T_PERIOD = 6500;
const editionOf = (i: number): 'arabic' | 'translation' => (i % 2 === 0 ? 'translation' : 'arabic');

/*
 * Layout. Two modes, chosen in CSS only (no JS, so the prerendered HTML is the final layout):
 *
 *  - "wide" (>= 1024px wide AND landscape-ish, aspect >= 1.1): text left, phones right, the hero is exactly one
 *    viewport tall (svh), content centred in the space under the fixed nav. The phone stage height --H comes
 *    from the viewport height (and is width-limited so the text column never gets squeezed), so the whole front
 *    phone is always visible.
 *  - "stacked" (phones, portrait tablets, narrow windows): text first, phones underneath. The stage takes the
 *    rest of the first screen (flex:1) and clips the phones at its bottom edge with a fade, so the top of the
 *    phone peeks in as a scroll invitation (or shows fully when the screen is tall enough).
 *
 * Everything inside the stage is sized from --H (stage height) so the phones, chips and pill scale together.
 * Nav bottom edge measured in the browser: 76px (< 768), 88px (md), 92px (lg+), plus safe-area / URL-bar inset.
 */
const HERO_CSS = `
.hero{--svh:1vh;--inset:calc(env(safe-area-inset-top,0px) + var(--browser-top-inset,0px));--nav:calc(4.75rem + var(--inset));--gap:clamp(.875rem,calc(var(--svh)*2.4),1.25rem)}
@supports (height:1svh){.hero{--svh:1svh}}
@media (min-width:768px){.hero{--nav:calc(5.5rem + var(--inset));--gap:clamp(1rem,calc(var(--svh)*2.4),1.5rem)}}
@media (min-width:1024px){.hero{--nav:calc(5.75rem + var(--inset))}}

.hero-fold{display:flex;flex-direction:column;min-height:calc(var(--svh)*100);padding-top:calc(var(--nav) + .75rem)}
.hero-text{text-align:center}
.hero-text > * + *{margin-top:var(--gap)}
.hero-h1{font-size:clamp(1.95rem,8.6vw,2.75rem);line-height:1.1}
.hero-sub{font-size:1rem;line-height:1.55;margin-inline:auto;text-wrap:balance}
.hero-ctas,.hero-rating{justify-content:center}
.hero-phone{display:none}

.hero-stage{--H:calc(clamp(14rem,66vw,18rem)*2.326);--cw:.43;position:relative;flex:1 1 0;min-height:9rem;margin-top:var(--gap);overflow:hidden;container-type:size}
.hero-comp{position:absolute;top:0;left:50%;width:calc(var(--H)*var(--cw));height:var(--H);transform:translateX(-50%)}
.hero-front{position:absolute;z-index:20;right:0;top:calc(var(--H)*.045);width:calc(var(--H)*.43)}
.hero-back{position:absolute;z-index:10;left:0;top:calc(var(--H)*.2);width:calc(var(--H)*.325);transform:rotate(-6deg);display:none}
.hero-chip{display:none;position:absolute;z-index:30}
.hero-chip-a{left:0;top:3%}
.hero-chip-b{left:9%;top:10.5%}
.hero-chip-c{left:0;bottom:3%}
.hero-fade{position:absolute;z-index:25;inset-inline:0;bottom:0;height:4.5rem;pointer-events:none}
.hero-pill{position:absolute;z-index:40;left:50%;bottom:.875rem;transform:translateX(-50%)}
.hero-chips-row{padding:.25rem 0 2rem}

@media (min-width:768px){
  .hero-text{padding-inline:1rem}
  .hero-h1{font-size:clamp(2.75rem,1.4rem + 3.4vw,3.5rem)}
  .hero-sub{font-size:1.125rem}
  .hero-stage{--H:clamp(34rem,calc(100cqh - .5rem),50rem);--cw:.72;min-height:18rem}
  .hero-back{display:block}
}

/*
 * Phones (the order and spacing of faithwall.app's hero): downloads pill, two-line title, narrow text, two buttons side
 * by side, rating, then one drawn iPhone at 62 % of the width that shows a whole ayah on the first screen. Spaces of 8
 * inside a group, 16 and 32 between groups. The demo stage, step pill and fact chips are for wider screens.
 */
@media (max-width:767px){
  .hero-fold{padding-top:calc(var(--nav) + 4px)}
  .hero-proof{gap:8px;border-width:1px;padding:3px 12px 3px 4px}
  .hero-proof img{width:24px;height:24px}
  .hero-proof > span{font-size:12px}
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
  .hero-stage,.hero-pill,.hero-chips-row{display:none}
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
@media (max-width:767px) and (min-height:720px){.hero-phone{margin-top:48px}}
@media (max-width:767px) and (max-height:620px){
  .hero-fold{padding-top:var(--nav)}
  .hero-h1{margin-top:8px}
  .hero-action,.hero-phone{margin-top:16px}
}

@media (min-width:1024px) and (min-aspect-ratio:11/10){
  .hero-fold{flex-direction:row;align-items:center;gap:clamp(2rem,3.5vw,4rem);padding-top:calc(var(--nav) + 1rem);padding-bottom:1.5rem}
  .hero-text{flex:1 1 0;min-width:0;padding-inline:0;text-align:left;container-type:inline-size}
  .hero-h1{font-size:max(2.25rem,min(8.4cqw,calc(var(--svh)*6.4),3.5rem))}
  .hero-sub{font-size:clamp(1rem,calc(.55rem + .55vw + var(--svh)*.4),1.3rem)}
  .hero-ctas,.hero-rating{justify-content:flex-start}
  .hero-sub{margin-inline:0}
  .hero-stage{--H:clamp(30rem,min(calc(var(--svh)*100 - var(--nav) - 2.5rem),calc(min(100vw,1600px)*.52)),46rem);flex:none;width:calc(var(--H)*.72);height:var(--H);min-height:0;margin-top:0;overflow:visible;container-type:normal}
  .hero-comp{inset:0;left:0;width:100%;height:100%;transform:none}
  .hero-fade{display:none}
  .hero-chip{display:inline-flex}
  .hero-chips-row{display:none}
  .hero-pill{left:auto;right:calc(var(--H)*.215);bottom:0;transform:translateX(50%)}
}

`;

// Right-to-left pages (Arabic) only: the text column sits on the right in the wide layout, so its text aligns right too.
const HERO_RTL_CSS = `@media (min-width:1024px) and (min-aspect-ratio:11/10){.hero-text{text-align:right}}
`;

/**
 * The truthful demo loop: the back phone shows the review sheet for the NEXT ayah, a tap lands on "Make It Mine",
 * then the front Lock Screen takes that ayah. Runs only while the back phone is visible (>= 768px), the tab is
 * visible and motion is allowed. First render is deterministic: front = 0, back = 1, not pressed, step 1.
 */
function useDemoLoop(count: number) {
  const reduced = usePrefersReducedMotion();
  const [wide, setWide] = useState(false);
  const [visible, setVisible] = useState(true);
  const [front, setFront] = useState(0);
  const [back, setBack] = useState(1);
  const [pressed, setPressed] = useState(false);
  const [tapKey, setTapKey] = useState(0);
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [cycle, setCycle] = useState(0);

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 768px)');
    const on = () => setWide(mq.matches);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);

  useEffect(() => {
    const on = () => setVisible(!document.hidden);
    on();
    document.addEventListener('visibilitychange', on);
    return () => document.removeEventListener('visibilitychange', on);
  }, []);

  const running = wide && visible && !reduced;

  useEffect(() => {
    if (!running) {
      setPressed(false);
      setStep(1);
      // Paused between the front change and the back advance: move the back phone on, so the next tap shows a change.
      setBack((b) => (b === front ? (b + 1) % count : b));
      return;
    }
    const target = back;
    const ids = [
      setTimeout(() => { setTapKey((k) => k + 1); setPressed(true); setStep(2); }, T_TAP),
      setTimeout(() => setPressed(false), T_RELEASE),
      setTimeout(() => { setFront(target); setStep(3); }, T_FRONT),
      setTimeout(() => { setBack((target + 1) % count); setStep(1); }, T_NEXT),
      setTimeout(() => setCycle((c) => c + 1), T_PERIOD),
    ];
    return () => ids.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, cycle]);

  return { front, back, pressed, tapKey, step, reduced, running };
}

type Cycle = ReturnType<typeof useDemoLoop>;

function Chip({ icon: Icon, label, className, delay, reduced, rtl }: { icon: LucideIcon; label: string; className: string; delay: number; reduced: boolean; rtl: boolean }) {
  return (
    <div
      className={`inline-flex items-center gap-2 rounded-full border border-white/[0.12] bg-[#241647]/90 py-1.5 ${rtl ? 'pr-1.5 pl-3.5' : 'pl-1.5 pr-3.5'} text-[13px] font-medium text-white/90 shadow-[0_12px_30px_-10px_rgba(0,0,0,0.7),inset_0_1px_0_rgba(255,255,255,0.08)] ${className}`}
      style={reduced ? undefined : { animation: `chipFloat 6s ease-in-out ${delay}s infinite` }}
    >
      <span className="grid h-6 w-6 place-items-center rounded-full bg-brand/15 text-brand">
        <Icon size={14} strokeWidth={2.2} />
      </span>
      {label}
    </div>
  );
}

// The chip labels are in the language files (hero.chips), in this order.
const FACTS: { icon: LucideIcon; delay: number; pos: string }[] = [
  { icon: Smartphone, delay: 0, pos: 'hero-chip-a' },
  { icon: Languages, delay: 1.5, pos: 'hero-chip-b' },
  { icon: BookOpen, delay: 3, pos: 'hero-chip-c' },
];

// Step caption (wide layout only): follows the loop. Gold step number + label, crossfading in step with the demo.
// The labels are in the language files (hero.steps).

// Outgoing label fades out first, the incoming one waits for it, so two labels never overlap mid-swap.
const swap = (on: boolean) => ({ opacity: on ? 1 : 0, transitionDelay: on ? '160ms' : '0ms' });

function StepPill({ cycle, rtl }: { cycle: Cycle; rtl: boolean }) {
  const t = useCopy('home', en).hero;
  return (
    <div
      aria-hidden="true"
      className={`hero-pill relative inline-flex items-center gap-2.5 whitespace-nowrap rounded-full border border-brand/35 bg-[#241647]/95 py-2 ${rtl ? 'pr-2.5 pl-4' : 'pl-2.5 pr-4'} text-[13px] font-semibold text-white shadow-[0_14px_34px_-10px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(255,255,255,0.08)]`}
    >
      {cycle.reduced ? (
        <span className={rtl ? 'pr-1.5' : 'pl-1.5'}>{t.stepsReduced}</span>
      ) : (
        <>
          <span className="relative grid h-5 w-5 place-items-center rounded-full bg-brand/20 text-[11px] font-bold text-brand">
            {t.steps.map((_, i) => (
              <span key={i} className="absolute inset-0 grid place-items-center transition-opacity duration-150" style={swap(cycle.step === i + 1)}>
                {i + 1}
              </span>
            ))}
          </span>
          <span className="grid">
            {t.steps.map((label, i) => (
              <span key={label} className="col-start-1 row-start-1 transition-opacity duration-150" style={swap(cycle.step === i + 1)}>
                {label}
              </span>
            ))}
          </span>
        </>
      )}
    </div>
  );
}

// Phone mockup composition: the back phone (tablet width up) is the app's review sheet with the Make It Mine
// button; the front phone is the Lock Screen that takes the ayah after the tap.
function PhoneStage({ cycle, verses, rtl }: { cycle: Cycle; verses: ShowcaseVerse[]; rtl: boolean }) {
  const { front, back, pressed, tapKey, reduced } = cycle;
  const t = useCopy('home', en).hero;
  // The Arabic site has the Arabic edition only: every phone shows it. Elsewhere the phones alternate as before.
  const arabicSite = useMockupEdition('translation') === 'arabic';
  const editionFor = (i: number) => (arabicSite ? 'arabic' : editionOf(i));

  return (
    <>
      <div
        role="img"
        aria-label={t.stageLabel}
        className="hero-stage animate-fade-in-slide"
      >
        <div className="hero-comp">
          {/* soft gold glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-1/2 h-[115%] w-[115%] -translate-x-1/2 -translate-y-1/2 rounded-full"
            style={{ background: 'radial-gradient(closest-side,rgba(217,185,104,0.22),rgba(217,185,104,0.07) 58%,transparent)' }}
          />

          {/* back phone: the review sheet with "Make It Mine" (tablet width and up) */}
          <div className="hero-back">
            <PhoneFrame>
              <ReviewScreen verse={verses[back]} edition={editionFor(back)} wallpaper={WALLPAPERS[back % WALLPAPERS.length]} pressed={pressed} tapKey={tapKey} />
              <div className="absolute inset-0 z-20 bg-black/10" aria-hidden="true" />
            </PhoneFrame>
          </div>

          {/* front phone: Lock Screen */}
          <div className="hero-front">
            <PhoneFrame>
              <LockScreen verse={verses[front]} edition={editionFor(front)} wallpaper={WALLPAPERS[front % WALLPAPERS.length]} />
            </PhoneFrame>
          </div>

          {/* floating fact chips (wide layout only; stacked layouts get a row under the first screen) */}
          {FACTS.map((f, i) => (
            <Chip key={f.pos} icon={f.icon} label={t.chips[i]} delay={f.delay} reduced={reduced} rtl={rtl} className={`hero-chip ${f.pos}`} />
          ))}
        </div>

        {/* stacked layouts: the phone melts into the page where the first screen ends */}
        <div aria-hidden="true" className="hero-fade bg-gradient-to-t from-surface to-transparent" />
        <StepPill cycle={cycle} rtl={rtl} />
      </div>
    </>
  );
}

/** "Lock Screen" in each language (German is one word): on phones it never breaks over two lines. */
const LOCK_PHRASE = /(Lock Screen|kilit ekranınıza|écran verrouillé|Layar Terkunci|شاشة القفل)/;

/**
 * The phone of the phone layout: a still Lock Screen, in the prerendered HTML, with no entrance animation. Its ayah is
 * hero.verse of the language file (written and checked like every verse there, scripts/i18n-verses.mjs).
 */
function MobilePhone() {
  const t = useCopy('home', en).hero;
  const verse = t.verse as ShowcaseVerse;
  const { htmlLang } = useLang();
  // Today's date on the drawn Lock Screen, filled in after mount: the server and the first client render hold the
  // line with a space, so there is no hydration mismatch and nothing moves.
  const [today, setToday] = useState('\u00a0');
  useEffect(() => {
    const locale = htmlLang === 'en' ? 'en-US' : htmlLang === 'ar' ? 'ar-u-ca-gregory-nu-latn' : htmlLang;
    setToday(new Date().toLocaleDateString(locale, { weekday: 'long', month: 'long', day: 'numeric' }));
  }, [htmlLang]);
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
  const verses = useShowcaseVerses();
  const cycle = useDemoLoop(verses.length);
  const rtl = useRtl();
  const downloads = useDownloads();
  // the longer of the title's two lines sets its size on phones, so neither line wraps
  const chars = Math.max(t.titleLine1.length, t.titleLine2.length);

  return (
    <section className="hero relative bg-surface overflow-hidden" style={{ '--chars': chars } as CSSProperties}>
      <style dangerouslySetInnerHTML={{ __html: rtl ? HERO_CSS + HERO_RTL_CSS : HERO_CSS }} />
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

      <div className="container-main relative">
        <div className="hero-fold">
          <div className="hero-text">
            <div className="hero-proof inline-flex items-center gap-2.5 sm:gap-4 px-3.5 sm:px-5 py-2 sm:py-3 rounded-full bg-surface-card border-2 border-brand/30 animate-fade-up-d1">
              <div className={rtl ? 'flex -space-x-2 space-x-reverse' : 'flex -space-x-2'}>
                {avatars.map((src, i) => (
                  <img
                    key={i}
                    src={src}
                    alt=""
                    className="w-6 h-6 sm:w-8 sm:h-8 rounded-full border-2 border-surface-card object-cover ring-1 ring-brand/20"
                    loading="lazy"
                  />
                ))}
              </div>
              <span className="text-sm sm:text-base whitespace-nowrap text-white/70 font-medium">{fill(t.proof, { downloads })}</span>
            </div>

            <h1 className="hero-h1 font-bold text-white tracking-tight animate-fade-up-d2">
              {t.titleLine1}
              <br />
              <span className="hero-accent text-white/40">{t.titleLine2}</span>
            </h1>

            <p className="hero-sub text-white/60 max-w-lg animate-fade-up-d3">
              {fill(t.sub, { languages: facts.editionLanguages })
                .split(LOCK_PHRASE)
                .map((part, i) => (i % 2 ? <span key={i} className="hero-keep">{part}</span> : part))}
            </p>

            <div className="hero-action animate-fade-up-d4">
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
          <PhoneStage cycle={cycle} verses={verses} rtl={rtl} />
        </div>

        {/* Stacked layouts: the fact chips sit just under the first screen (the wide layout floats them around the phones) */}
        <div className="hero-chips-row flex flex-wrap justify-center gap-2">
          {FACTS.map((f, i) => (
            <Chip key={f.pos} icon={f.icon} label={t.chips[i]} delay={f.delay} reduced rtl={rtl} className="" />
          ))}
        </div>
      </div>
    </section>
  );
}
