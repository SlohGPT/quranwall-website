import { useEffect, useState, type ReactNode } from 'react';
import { Ban, Image as ImageIcon, Plane, Search, WifiOff } from 'lucide-react';
import { VERSE_94_6_TRANSLATIONS, type ShowcaseVerse } from '../data/showcaseVerses';
import PhoneFrame from './mockup/PhoneFrame';
import LockScreen from './mockup/LockScreen';
import QuranWidget, { referenceOf, refDir } from './mockup/QuranWidget';
import Wallpaper, { type WallpaperVariant } from './mockup/Wallpaper';
import { usePrefersReducedMotion } from './mockup/utils';
import Reveal from './ui/Reveal';
import Icon, { type IconName } from './visuals/icons';
import en from '../data/i18n/en/home.json';
import { fill } from '../i18n/format';
import { useCopy } from '../i18n/LangContext';
import { useMockupEdition, useShowcaseVerses } from '../i18n/verses';
import { useRtl } from './copyVars';

type TileProps = {
  title: string;
  description: string;
  icon: IconName;
  className?: string;
  /** Extra classes for the title/description block (used to keep it clear of absolutely positioned art). */
  textClassName?: string;
  /** Absolutely positioned art that is allowed to bleed to the tile edges. */
  backdrop?: ReactNode;
  children?: ReactNode;
  /** Position in the grid: staggers the entrance by 60 ms per tile (the group caps at 180 ms). */
  index: number;
};

function Tile({ title, description, icon, className = '', textClassName = '', backdrop, children, index }: TileProps) {
  // The wrapper carries the grid placement and the entrance; the article keeps the card look and the hover lift.
  return (
    <Reveal delay={index * 0.06} y={16} className={`flex ${className}`}>
    <article
      className="group relative flex min-w-0 flex-1 flex-col overflow-hidden rounded-[28px] border border-white/[0.08] bg-white/[0.03] p-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] transition-[transform,border-color] duration-300 hover:-translate-y-[3px] hover:border-brand/30 sm:p-7"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{ background: 'radial-gradient(90% 60% at 0% 0%,rgba(217,185,104,0.07),transparent 70%)' }}
      />
      {backdrop}
      <div className={`relative z-10 ${textClassName}`}>
        <span aria-hidden="true" className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl border border-brand/30 bg-brand/[0.08] text-brand">
          <Icon name={icon} className="h-6 w-6" />
        </span>
        <h3 className="text-lg font-bold tracking-tight text-white sm:text-xl">{title}</h3>
        <p className="mt-1.5 max-w-md text-sm leading-relaxed text-white/55 sm:text-[15px]">{description}</p>
      </div>
      {children && <div className="relative z-10 mt-6 flex flex-1 flex-col justify-end">{children}</div>}
    </article>
    </Reveal>
  );
}

/* 1. Lock Screen ---------------------------------------------------------------- */
/** The label of a mockup that shows one verse: its reference and the edition it is in. */
function artVars(v: ShowcaseVerse, arabic: boolean, editionArabic: string) {
  return { reference: referenceOf(v, arabic), edition: arabic ? editionArabic : v.translationName };
}

function LockScreenArt({ verse }: { verse: ShowcaseVerse }) {
  const t = useCopy('home', en);
  const rtl = useRtl();
  const arabic = useMockupEdition('translation') === 'arabic';
  return (
    <>
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute bottom-0 left-1/2 h-[420px] w-[420px] -translate-x-1/2 rounded-full ${rtl ? 'md:right-auto md:left-[-60px]' : 'md:left-auto md:right-[-60px]'} md:translate-x-0 lg:left-1/2 lg:right-auto lg:-translate-x-1/2`}
        style={{ background: 'radial-gradient(closest-side,rgba(217,185,104,0.2),transparent)' }}
      />
      <div
        role="img"
        aria-label={fill(t.features.lock.artLabel, artVars(verse, arabic, t.app.editionArabic))}
        className={`absolute left-1/2 top-[214px] z-10 w-[250px] -translate-x-1/2 sm:w-[270px] ${rtl ? 'md:right-auto md:left-[7%]' : 'md:left-auto md:right-[7%]'} md:top-[44px] md:translate-x-0 lg:left-1/2 lg:right-auto lg:top-[240px] lg:w-[300px] lg:-translate-x-1/2`}
      >
        <PhoneFrame>
          <LockScreen verse={verse} wallpaper="night" edition="translation" />
        </PhoneFrame>
      </div>
    </>
  );
}

/* 2. Home Screen widget --------------------------------------------------------- */
function WidgetArt({ verses }: { verses: ShowcaseVerse[] }) {
  const t = useCopy('home', en).features.widget;
  return (
    <div
      role="img"
      aria-label={t.artLabel}
      className="relative flex flex-wrap items-center justify-center gap-3 overflow-hidden rounded-2xl border border-white/[0.08] p-4"
    >
      <Wallpaper variant="dusk" />
      {/* soft, out-of-focus home screen icons behind the widgets */}
      <div aria-hidden="true" className="absolute inset-0 flex items-end justify-between px-5 pb-4 opacity-70">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <span key={i} className="h-10 w-10 rounded-[11px] bg-white/25" style={{ opacity: 0.5 + (i % 3) * 0.15 }} />
        ))}
      </div>
      <div aria-hidden="true" className="absolute inset-0 bg-black/15 md:backdrop-blur-[6px]" />
      <div className="relative z-10 w-full max-w-[280px]">
        <QuranWidget size="medium" verse={verses[0]} />
      </div>
      <div className="relative z-10 w-[148px] shrink-0">
        <QuranWidget size="small" verse={verses[3]} />
      </div>
    </div>
  );
}

/* 3. Twelve languages --------------------------------------------------------------- */
function LanguagesArt({ verse: v }: { verse: ShowcaseVerse }) {
  const t = useCopy('home', en).features.languages;
  const [active, setActive] = useState(0);
  const [hover, setHover] = useState(false);
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    if (hover || reduced) return;
    const t = setInterval(() => setActive((i) => (i + 1) % (VERSE_94_6_TRANSLATIONS.length + 1)), 3600);
    return () => clearInterval(t);
  }, [hover, reduced]);

  // The app writes the surah name in the edition's language: Arabic script for the Arabic and Urdu editions.
  const choices = [
    { key: 'ar', lang: 'ar', dir: 'rtl', language: t.names[0], name: t.uthmani, text: v.arabic, arabic: true, arabicRef: true },
    ...VERSE_94_6_TRANSLATIONS.map((t) => ({ key: t.lang, lang: t.lang, dir: t.dir, language: t.language, name: t.name, text: t.text, arabic: false, arabicRef: t.lang === 'ur' })),
  ];
  // The tile cycles through the app's languages in the same order as the list of names under it (Arabic first, then English, French ...).

  return (
    <div className="flex flex-col gap-4" onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}>
      <div className="grid min-h-[132px] rounded-2xl border border-white/[0.08] bg-black/20 px-4 py-4">
        {choices.map((t, i) => {
          const on = i === active;
          return (
            <div
              key={t.key}
              aria-hidden={on ? undefined : true}
              className="col-start-1 row-start-1 flex flex-col items-center justify-center gap-2 text-center transition-[opacity,transform] duration-500 ease-out"
              style={{ opacity: on ? 1 : 0, transform: on ? 'translateY(0)' : 'translateY(5px)' }}
            >
              <p
                lang={t.lang}
                dir={t.dir}
                className={
                  t.arabic
                    ? 'font-quran text-[30px] leading-[2] text-brand-light sm:text-[34px]'
                    : 'font-serif text-[15px] font-medium leading-snug text-white sm:text-base'
                }
              >
                {t.text}
              </p>
              {t.arabicRef ? (
                <p lang="ar" dir="rtl" className="font-quran text-[14px] leading-[1.4] text-brand-light/80">{referenceOf(v, true)}</p>
              ) : (
                <p className="text-[12px] font-semibold text-brand-light/80">{referenceOf(v)}</p>
              )}
              <p className="flex items-center gap-2 text-[11px] text-white/50">
                <span lang={t.lang} dir={t.dir} className="font-semibold text-brand-light">{t.language}</span>
                <span aria-hidden="true">·</span>
                <span>{t.name}</span>
              </p>
            </div>
          );
        })}
      </div>

      <ul className="flex flex-wrap justify-center gap-1.5" aria-label={t.listLabel}>
        {t.names.map((name, index) => {
          const on = index === active;
          return (
            <li
              key={name}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors duration-500 ${
                on ? 'border-brand/50 bg-brand/15 text-brand-light' : 'border-white/[0.08] bg-white/[0.04] text-white/60'
              }`}
            >
              {name}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/* 4. Search ----------------------------------------------------------------------- */
function SearchArt({ verses }: { verses: ShowcaseVerse[] }) {
  const t = useCopy('home', en);
  const arabic = useMockupEdition('translation') === 'arabic';
  const results = [verses[0], verses[3]];
  return (
    <div
      role="img"
      aria-label={fill(t.features.search.artLabel, { reference1: referenceOf(results[0], arabic), reference2: referenceOf(results[1], arabic) })}
      className="flex flex-col gap-3"
    >
      <div className="flex items-center gap-2.5 rounded-xl border border-white/[0.12] bg-black/25 px-3.5 py-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]">
        <Search size={16} className="shrink-0 text-white/50" />
        <span className="min-w-0 flex-1 truncate text-sm text-white/50">{t.app.searchPlaceholder}</span>
      </div>
      <ul className="flex flex-col gap-1.5">
        {results.map((v, i) => (
          <li
            key={v.key}
            className={`rounded-xl border px-3 py-2.5 ${
              i === 0 ? 'border-brand/30 bg-brand/[0.07]' : 'border-white/[0.06] bg-white/[0.03]'
            }`}
          >
            <p {...refDir(arabic)} className="text-[12px] font-semibold text-brand-light">{referenceOf(v, arabic)}</p>
            <p {...(arabic ? ({ lang: 'ar', dir: 'rtl' } as const) : {})} className={arabic ? 'mt-1 font-quran text-[17px] leading-snug text-white/80' : 'mt-1 text-[13px] leading-snug text-white/80'}>{arabic ? v.arabic : v.translation}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* 5. Customiser -------------------------------------------------------------------- */
// The labels of the backgrounds and fonts are in the language files (features.customise), in this order.
const BACKGROUNDS: { id: WallpaperVariant }[] = [{ id: 'night' }, { id: 'emerald' }, { id: 'dusk' }, { id: 'photo' }];
const FONTS = [
  { id: 'serif', cls: 'font-serif' },
  { id: 'sans', cls: 'font-sans' },
] as const;
const COLOURS = [
  { id: 'gold', value: '#E3C46B' },
  { id: 'white', value: '#FFFFFF' },
  { id: 'mint', value: '#B7E6CF' },
] as const;

function GroupLabel({ children }: { children: ReactNode }) {
  return <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-white/45">{children}</p>;
}

function CustomiserArt({ verse }: { verse: ShowcaseVerse }) {
  const t = useCopy('home', en);
  const c = t.features.customise;
  const arabic = useMockupEdition('translation') === 'arabic';
  const [bg, setBg] = useState<WallpaperVariant>('night');
  const [font, setFont] = useState<'serif' | 'sans'>('serif');
  const [colour, setColour] = useState<(typeof COLOURS)[number]['id']>('gold');
  const accent = COLOURS.find((c) => c.id === colour)!.value;

  return (
    <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-center sm:gap-8">
      <div
        role="img"
        aria-label={fill(c.artLabel, artVars(verse, arabic, t.app.editionArabic))}
        className="relative aspect-[3/4] w-[190px] shrink-0 overflow-hidden rounded-2xl border border-white/[0.14] shadow-[0_20px_40px_-16px_rgba(0,0,0,0.7)]"
      >
        <div className="absolute inset-0 overflow-hidden rounded-[15px] isolate [clip-path:inset(0_round_15px)]">
          <div className="absolute left-0 top-0 w-full" style={{ aspectRatio: '1 / 2.17' }}>
            <LockScreen verse={verse} wallpaper={bg} edition="translation" accent={accent} serif={font === 'serif'} />
          </div>
        </div>
      </div>

      <div className="flex w-full flex-1 flex-col gap-5">
        <div role="group" aria-label={c.background}>
          <GroupLabel>{c.background}</GroupLabel>
          <div className="flex gap-2.5">
            {BACKGROUNDS.map((b, bi) => {
              const on = bg === b.id;
              return (
                <button
                  key={b.id}
                  type="button"
                  aria-label={fill(c.backgroundOption, { name: c.backgrounds[bi] })}
                  aria-pressed={on}
                  onClick={() => setBg(b.id)}
                  className="group/sw flex flex-col items-center gap-1.5 focus:outline-none"
                >
                  <span
                    className={`relative block h-[58px] w-11 overflow-hidden rounded-xl transition-all duration-200 group-focus-visible/sw:ring-2 group-focus-visible/sw:ring-brand ${
                      on ? 'ring-2 ring-brand ring-offset-2 ring-offset-[#241647]' : 'ring-1 ring-white/15 group-hover/sw:ring-white/40'
                    }`}
                  >
                    <Wallpaper variant={b.id} />
                    {b.id === 'photo' && (
                      <span className="absolute inset-0 grid place-items-center bg-black/25 text-white">
                        <ImageIcon size={16} />
                      </span>
                    )}
                  </span>
                  <span className={`text-[10px] font-medium ${on ? 'text-brand-light' : 'text-white/45'}`}>{c.backgrounds[bi]}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap gap-x-8 gap-y-5">
          <div role="group" aria-label={c.font}>
            <GroupLabel>{c.font}</GroupLabel>
            <div className="flex gap-2">
              {FONTS.map((f, fi) => {
                const on = font === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    aria-label={fill(c.fontOption, { name: c.fonts[fi] })}
                    aria-pressed={on}
                    onClick={() => setFont(f.id)}
                    className={`flex h-11 min-w-[56px] flex-col items-center justify-center rounded-xl border px-3 transition-colors duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand ${
                      on ? 'border-brand/60 bg-brand/15 text-brand-light' : 'border-white/[0.1] bg-white/[0.04] text-white/70 hover:border-white/30'
                    }`}
                  >
                    <span className={`${f.cls} text-lg font-semibold leading-none`}>{c.sample}</span>
                    <span className="mt-1 text-[9px] font-medium uppercase tracking-wider opacity-70">{c.fonts[fi]}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div role="group" aria-label={c.colour}>
            <GroupLabel>{c.colour}</GroupLabel>
            <div className="flex gap-1">
              {COLOURS.map((sw) => {
                const on = colour === sw.id;
                return (
                  <button
                    key={sw.id}
                    type="button"
                    aria-label={fill(t.features.customise.colourOption, { number: COLOURS.indexOf(sw) + 1 })}
                    aria-pressed={on}
                    onClick={() => setColour(sw.id)}
                    className="grid h-11 w-11 place-items-center rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand"
                  >
                    <span
                      className={`block h-7 w-7 rounded-full transition-all duration-200 ${
                        on ? 'ring-2 ring-white ring-offset-2 ring-offset-[#241647]' : 'ring-1 ring-white/20'
                      }`}
                      style={{ background: sw.value }}
                    />
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* 6. No ads, offline ----------------------------------------------------------------- */
function OfflineArt({ verse }: { verse: ShowcaseVerse }) {
  const t = useCopy('home', en).features.offline;
  const rtl = useRtl();
  const auto = rtl ? 'mr-auto' : 'ml-auto';
  return (
    <div
      role="img"
      aria-label={t.artLabel}
      className="flex flex-col gap-3"
    >
      <div className="flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-brand/40 bg-brand/15 px-3 py-1 text-xs font-bold text-brand-light">
          <Ban size={13} strokeWidth={2.4} />
          {t.noAds}
        </span>
      </div>
      <div className="overflow-hidden rounded-2xl border border-white/[0.08] bg-black/25">
        <div className="flex items-center gap-3 px-3.5 py-2.5">
          <span className="grid h-7 w-7 place-items-center rounded-lg bg-[#FF9F0A] text-white">
            <Plane size={15} />
          </span>
          <span className="text-sm font-medium text-white">{t.airplaneMode}</span>
          <span className={`${auto} flex h-6 w-10 items-center justify-end rounded-full bg-[#34C759] p-0.5`}>
            <span className="h-5 w-5 rounded-full bg-white shadow" />
          </span>
        </div>
        <div className="flex items-center gap-3 border-t border-white/[0.06] px-3.5 py-2.5">
          <span className="grid h-7 w-7 place-items-center rounded-lg bg-white/10 text-white/70">
            <WifiOff size={15} />
          </span>
          <span className="text-sm font-medium text-white/80">{t.wifi}</span>
          <span className={`${auto} text-xs text-white/45`}>{t.off}</span>
        </div>
      </div>
      <QuranWidget size="medium" verse={verse} />
    </div>
  );
}

/* Section ------------------------------------------------------------------------------ */
export default function Features() {
  const t = useCopy('home', en).features;
  const verses = useShowcaseVerses();
  return (
    <section id="features" className="section-space relative bg-surface">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[520px]"
        style={{ background: 'radial-gradient(60% 100% at 50% 0%,rgba(217,185,104,0.06),transparent 70%)' }}
      />
      <div className="container-main relative">
        <>
          <div className="mb-14 text-center sm:mb-16">
            <Reveal>
              <p className="mb-3 text-sm font-medium uppercase tracking-[0.2em] text-brand">{t.eyebrow}</p>
              <h2 className="text-4xl font-bold leading-[1.1] tracking-tight text-white sm:text-5xl lg:text-6xl">
                {t.titleLine1}
                <br />
                <span className="text-white/40">{t.titleLine2}</span>
              </h2>
            </Reveal>
          </div>

          <div
            className="grid grid-cols-[minmax(0,1fr)] gap-4 sm:gap-5 md:grid-cols-2 md:grid-flow-dense lg:auto-rows-[minmax(280px,auto)] lg:grid-cols-4"
          >
            <Tile index={0} icon="setup"
              title={t.lock.title}
              description={t.lock.description}
              className="min-h-[594px] md:col-span-2 md:min-h-[480px] lg:row-span-2 lg:min-h-[645px]"
              // md only: the phone sits at right-[7%] w-[270px]; stop the text 16px short of its left edge (93% of the tile minus 270 + 28 padding + 16)
              textClassName="md:max-w-[calc(93%-262px)] lg:max-w-none"
              backdrop={<LockScreenArt verse={verses[0]} />}
            />

            <Tile index={1} icon="widget"
              title={t.widget.title}
              description={t.widget.description}
              className="lg:col-span-2"
            >
              <WidgetArt verses={verses} />
            </Tile>

            <Tile index={2} icon="globe" title={t.languages.title} description={t.languages.description} className="lg:col-span-2">
              <LanguagesArt verse={verses[0]} />
            </Tile>

            <Tile index={3} icon="search" title={t.search.title} description={t.search.description}>
              <SearchArt verses={verses} />
            </Tile>

            <Tile index={4} icon="palette"
              title={t.customise.title}
              description={t.customise.description}
              className="md:col-span-2 lg:col-span-2"
            >
              <CustomiserArt verse={verses[0]} />
            </Tile>

            <Tile index={5} icon="offline" title={t.offline.title} description={t.offline.description}>
              <OfflineArt verse={verses[4]} />
            </Tile>
          </div>
        </>
      </div>
    </section>
  );
}
