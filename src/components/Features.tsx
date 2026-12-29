import { useState, type ReactNode } from 'react';
import { appData, type AppLang } from './app/data';
import { CLASSIC, ROUNDED } from './app/kit';
import { LockScreenReal, LOOKS, lookSrc, type Look } from './app/LockWall';
import PhotoPhone, { type PhotoId } from './home/PhotoPhone';
import SearchPhone from './home/SearchPhone';
import HomeWidgetPhone from './home/WidgetPhones';
import PhoneFrame from './mockup/PhoneFrame';
import Reveal from './ui/Reveal';
import SectionHeading from './ui/SectionHeading';
import en from '../data/i18n/en/home.json';
import { fill } from '../i18n/format';
import { useCopy, useLang, useLangSite } from '../i18n/LangContext';
import { useShowcaseVerses } from '../i18n/verses';
import { useToday } from '../lib/today';
import { WideLanguages, WideLocks, WideSearch, WideStyle, WideWidget } from './PcScenes';

/*
 * Every card leads with a picture that differs from its neighbours, then one title and one short text (the shape of
 * faithwall.app). Bento: >= 1024 px [1 1 2] / [3 4 5]; 768 to 1023 px [1 1] [2 3] [4 5]; phones one column.
 */
const FADE = 'linear-gradient(to bottom,#000 86%,transparent 100%)';

type TileProps = {
  title: string;
  /** The picture: its own box, cropped by the bottom edge. */
  art: ReactNode;
  artClassName: string;
  /** What the picture shows, for people who do not see it. */
  label?: string;
  /** The wide picture shows something else and carries its own label. */
  ownLabel?: boolean;
  fade?: boolean;
  className?: string;
  /** The scene it becomes from 744 px up (PcScenes.tsx), and its picture there. */
  scene: string;
  wide: ReactNode;
  /** Position in its row: staggers the entrance. */
  index?: number;
  children: ReactNode;
};

function Tile({ title, art, artClassName, label, ownLabel, fade = true, className = '', scene, wide, index = 0, children }: TileProps) {
  return (
    <Reveal delay={index * 0.06} className={`scene ${scene} ${className}`}>
      <article className="flex h-full flex-col overflow-clip rounded-[28px] border border-white/[0.08] bg-white/[0.03] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
        <div
          {...(label && !ownLabel ? { role: 'img', 'aria-label': label } : {})}
          className={`feat-art relative overflow-clip ${artClassName}`}
          style={fade ? { WebkitMaskImage: FADE, maskImage: FADE } : undefined}
        >
          {ownLabel ? <div role="img" aria-label={label} className="on-phone absolute inset-0">{art}</div> : <div className="on-phone contents">{art}</div>}
          {wide}
        </div>
        <div className="feat-text move px-6 pb-7 pt-2 sm:px-7">
          <h3 className="text-xl font-bold tracking-tight text-white sm:text-[1.375rem]">{title}</h3>
          <div className="say mt-2 max-w-xl text-[15px] leading-relaxed text-white/60">{children}</div>
        </div>
      </article>
    </Reveal>
  );
}

const LOCKS = 'h-[410px] sm:h-[360px]';
const ROW1 = 'h-[330px] sm:h-[360px]';
const ROW2 = 'h-[330px]';

/* 1. Three Lock Screens on the app's photographs --------------------------------- */
// Short whole ayahs without a word in square brackets, short enough to be read on a phone this size: some editions need
// more words for 93:5 or bracket one. On a phone the middle one is large and the two behind it carry no ayah: it would be cut.
const TRIO: Record<string, [string, string, string]> = { en: ['85:14', '93:5', '97:3'], ar: ['85:14', '93:5', '97:3'], tr: ['94:5', '93:5', '97:3'] };
const TRIO_REST: [string, string, string] = ['85:14', '94:5', '97:3'];
const TRIO_PHOTOS: [PhotoId, PhotoId, PhotoId] = ['18', '15', '16'];

function LockScreensArt() {
  const d = appData(useLang().code as AppLang);
  const keys = TRIO[d.lang] ?? TRIO_REST;
  return (
    <div dir="ltr" className="absolute inset-0 sm:flex sm:items-start sm:justify-center sm:gap-[3%] sm:px-[2%]">
      {keys.map((key, i) => (
        <div key={key} className={i === 1
          ? 'relative z-10 mx-auto mt-5 w-[66%] sm:mx-0 sm:w-[31%] sm:max-w-[250px]'
          : `absolute top-14 w-[46%] ${i === 0 ? '-left-[7%]' : '-right-[7%]'} max-sm:[&_[data-words]]:hidden sm:static sm:mt-14 sm:w-[31%] sm:max-w-[250px]`}
        >
          <PhotoPhone photo={TRIO_PHOTOS[i]} ayah={d.ayah(key)} size={36} />
        </div>
      ))}
    </div>
  );
}

/* 2. The widget on the Home Screen: one phone, so large that the widget is as big as on a real iPhone ------------ */
function WidgetsArt() {
  return (
    <div dir="ltr" className="absolute inset-x-0 top-5 mx-auto w-[92%] max-w-[360px]"><HomeWidgetPhone verse={useShowcaseVerses()[1]} /></div>
  );
}

/* 3. One ayah, two languages ----------------------------------------------------- */
function LanguagesArt() {
  const other = useLang().code === 'fr' ? 'id' : 'fr';
  const half = 'absolute top-[8%] w-[47%] max-w-[190px]';
  return (
    <div dir="ltr" className="absolute inset-0 mx-auto max-w-[400px]">
      <div className={`${half} left-[3%] -rotate-[4deg]`}><PhotoPhone photo="02" ayah={appData('ar').ayah('94:5')} show="arabic" size={48} /></div>
      <div className={`${half} right-[3%] top-[13%] rotate-[4deg]`}><PhotoPhone photo="24" ayah={{ ...appData(other).ayah('94:5'), lang: other }} show="translation" size={34} /></div>
    </div>
  );
}

/* 5. Customiser -------------------------------------------------------------------- */
const FONTS = [
  { id: 'Classic', family: CLASSIC },
  { id: 'Rounded', family: ROUNDED },
] as const; // the app's own names and faces (WallpaperRenderer.swift)
const COLOURS = [
  { id: 'gold', value: '#E3C46B' },
  { id: 'white', value: '#FFFFFF' },
  { id: 'mint', value: '#B7E6CF' },
] as const;

function GroupLabel({ children }: { children: ReactNode }) {
  return <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-white/55">{children}</p>;
}

const RING = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand';

/** A small working version of the app's Text Style page: the phone follows the choices beside it. */
function CustomiserArt() {
  const t = useCopy('home', en);
  const c = t.features.customise;
  const d = appData(useLang().code as AppLang);
  const site = useLangSite();
  const date = useToday();
  const ayah = d.ayah(d.lang === 'tr' ? '94:5' : '85:14');
  const edition = site.edition.id === 'ar' ? t.app.editionArabic : site.edition.name;
  const [look, setLook] = useState<Look>(29);
  const [font, setFont] = useState<(typeof FONTS)[number]['id']>('Classic');
  const [colour, setColour] = useState<(typeof COLOURS)[number]['id']>('white');

  return (
    <div className="absolute inset-0 mx-auto flex max-w-[400px] items-start justify-center gap-4 px-5 pt-6">
      <div role="img" aria-label={fill(c.artLabel, { reference: ayah.ref, edition })} className="min-w-0 max-w-[176px] flex-1">
        <PhoneFrame>
          <LockScreenReal ayah={ayah} src={lookSrc(look)} date={date} size={46} font={FONTS.find((f) => f.id === font)!.family} color={COLOURS.find((x) => x.id === colour)!.value} />
        </PhoneFrame>
      </div>
      <div className="flex w-[132px] flex-none flex-col gap-4">
        <div role="group" aria-label={c.background}>
          <GroupLabel>{c.background}</GroupLabel>
          <div className="grid grid-cols-2 gap-2">
            {LOOKS.map((l, i) => (
              <button
                key={l}
                type="button"
                aria-label={fill(c.backgroundOption, { name: t.demo.lookNames[i] })}
                aria-pressed={look === l}
                onClick={() => setLook(l)}
                className={`block h-11 w-full overflow-hidden rounded-[10px] ${RING} ${look === l ? 'ring-2 ring-brand ring-offset-2 ring-offset-[#241a3f]' : 'ring-1 ring-white/20'}`}
              >
                <img src={lookSrc(l)} alt="" width={720} height={1564} loading="lazy" decoding="async" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        </div>
        <div role="group" aria-label={c.font}>
          <GroupLabel>{c.font}</GroupLabel>
          <div className="flex gap-2">
            {FONTS.map((f) => (
              <button
                key={f.id}
                type="button"
                aria-label={fill(c.fontOption, { name: f.id })}
                aria-pressed={font === f.id}
                onClick={() => setFont(f.id)}
                className={`h-11 w-14 rounded-xl border text-lg font-semibold ${RING} ${font === f.id ? 'border-brand bg-brand/15 text-brand-light' : 'border-white/15 text-white/75'}`}
                style={{ fontFamily: f.family }}
              >
                {c.sample}
              </button>
            ))}
          </div>
        </div>
        <div role="group" aria-label={c.colour}>
          <GroupLabel>{c.colour}</GroupLabel>
          <div className="-ms-2 flex">
            {COLOURS.map((sw, i) => (
              <button key={sw.id} type="button" aria-label={fill(c.colourOption, { number: i + 1 })} aria-pressed={colour === sw.id} onClick={() => setColour(sw.id)} className={`grid h-11 w-11 place-items-center rounded-full ${RING}`}>
                <span className={`block h-7 w-7 rounded-full ${colour === sw.id ? 'ring-2 ring-white ring-offset-2 ring-offset-[#241a3f]' : 'ring-1 ring-white/25'}`} style={{ background: sw.value }} />
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* Section ------------------------------------------------------------------------------ */
export default function Features() {
  const home = useCopy('home', en);
  const t = home.features;
  const d = appData(useLang().code as AppLang);
  return (
    <section id="features" className="wide section-space relative bg-surface">
      <div className="container-main relative !overflow-clip">
        <SectionHeading align="center" eyebrow={t.eyebrow} title={t.titleLine1} muted={t.titleLine2} className="feat-head mb-10 sm:mb-14" />

        <div className="feat-grid grid grid-cols-[minmax(0,1fr)] gap-5 md:grid-cols-2 lg:grid-cols-3">
          <Tile title={t.lock.title} art={<LockScreensArt />} artClassName={`${LOCKS} lg:h-auto lg:min-h-[340px] lg:flex-1`} label={t.lock.title} scene="s-lock" wide={<WideLocks keys={TRIO[d.lang] ?? TRIO_REST} />} className="md:col-span-2">
            <p>{t.lock.description}</p>
          </Tile>

          <Tile title={t.widget.title} art={<WidgetsArt />} artClassName={ROW1} label={t.widget.artLabel} scene="s-widget" wide={<WideWidget />} index={1}>
            {/* The sentence the widget had in "How it works" */}
            <p>{home.how.widget.text}</p>
          </Tile>

          <Tile title={t.languages.title} art={<LanguagesArt />} artClassName={ROW2} label={t.languages.description} scene="s-lang" wide={<WideLanguages />}>
            <p>{t.languages.description}</p>
            <ul aria-label={t.languages.listLabel} className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-sm text-white/60">
              {t.languages.names.map((name) => <li key={name}><span aria-hidden="true" className="flag" />{name}</li>)}
            </ul>
          </Tile>

          <Tile
            title={t.search.title}
            art={<div className="absolute left-1/2 top-5 w-[90%] max-w-[350px] -translate-x-1/2"><SearchPhone d={d} found={['97:3']} /></div>}
            artClassName={ROW2}
            label={fill(t.search.artLabel, { reference: d.ayah('97:3').ref })}
            ownLabel
            scene="s-search"
            wide={<WideSearch />}
            index={1}
          >
            <p>{t.search.description}</p>
          </Tile>

          <Tile title={t.customise.title} art={<CustomiserArt />} artClassName={ROW2} fade={false} scene="s-style" wide={<WideStyle />} index={2}>
            <p>{t.customise.description}</p>
          </Tile>
        </div>

        <Reveal className="s-calm scene-line mx-auto mt-12 max-w-xl text-center">
          <h3 className="text-xl font-bold tracking-tight text-white sm:text-[1.375rem]">{t.offline.title}</h3>
          <p className="say mt-2 text-[15px] leading-relaxed text-white/60 [text-wrap:balance]">{t.offline.description}</p>
        </Reveal>
      </div>
    </section>
  );
}
