import { useState, type ReactNode } from 'react';
import { appData, type AppLang } from './app/data';
import { CLASSIC, ROUNDED } from './app/kit';
import { LockScreenReal, LOOKS, lookSrc, type Look } from './app/LockWall';
import PhotoPhone, { type PhotoId } from './home/PhotoPhone';
import SearchPhone from './home/SearchPhone';
import { HomeWidgetPhone, LockWidgetPhone } from './home/WidgetPhones';
import PhoneFrame from './mockup/PhoneFrame';
import Reveal from './ui/Reveal';
import SectionHeading from './ui/SectionHeading';
import en from '../data/i18n/en/home.json';
import { fill } from '../i18n/format';
import { useCopy, useLang, useLangSite } from '../i18n/LangContext';
import { useShowcaseVerses } from '../i18n/verses';
import { useToday } from '../lib/today';

/*
 * Every card leads with a picture that differs from its neighbours, then one title and one short text (the shape of
 * faithwall.app). Bento: >= 1024 px [1 1 2] / [3 4 5]; 768 to 1023 px [1 1] [2 3] [4 5]; phones one column.
 */
const FADE = 'linear-gradient(to bottom,#000 72%,transparent 100%)';

type TileProps = {
  title: string;
  /** The picture: its own box, cropped by the bottom edge. */
  art: ReactNode;
  artClassName: string;
  /** What the picture shows, for people who do not see it. */
  label?: string;
  fade?: boolean;
  className?: string;
  /** Position in its row: staggers the entrance. */
  index?: number;
  children: ReactNode;
};

function Tile({ title, art, artClassName, label, fade = true, className = '', index = 0, children }: TileProps) {
  return (
    <Reveal variant="card" delay={index * 0.08} className={className}>
      <article className="flex h-full flex-col overflow-clip rounded-[28px] border border-white/[0.08] bg-white/[0.03] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
        <div
          {...(label ? { role: 'img', 'aria-label': label } : {})}
          className={`relative overflow-clip ${artClassName}`}
          style={fade ? { WebkitMaskImage: FADE, maskImage: FADE } : undefined}
        >
          {art}
        </div>
        <div className="px-6 pb-7 pt-2 sm:px-7">
          <h3 className="text-xl font-bold tracking-tight text-white sm:text-[1.375rem]">{title}</h3>
          <div className="mt-2 max-w-xl text-[15px] leading-relaxed text-white/60">{children}</div>
        </div>
      </article>
    </Reveal>
  );
}

const ROW1 = 'h-[272px] sm:h-[340px]';
const ROW2 = 'h-[284px] sm:h-[300px]';

/* 1. Three Lock Screens on the app's photographs --------------------------------- */
// Short whole ayahs without a word in square brackets; two editions bracket a word in one of the usual three.
const TRIO: Record<string, [string, string, string]> = { fr: ['85:14', '94:5', '97:3'], tr: ['94:5', '93:5', '97:3'] };
const TRIO_PHOTOS: [PhotoId, PhotoId, PhotoId] = ['18', '15', '16'];

function LockScreensArt() {
  const d = appData(useLang().code as AppLang);
  const keys = TRIO[d.lang] ?? ['85:14', '93:5', '97:3'];
  return (
    <div dir="ltr" className="absolute inset-0 flex items-start justify-center px-[2%] sm:gap-[3%]">
      {keys.map((key, i) => (
        <div key={key} className={`w-[36%] max-w-[240px] sm:w-[30%] ${i === 1 ? 'm-showpiece relative z-10 -mx-[3%] mt-5 sm:mx-0' : 'mt-11 sm:mt-14'}`}>
          <PhotoPhone photo={TRIO_PHOTOS[i]} ayah={d.ayah(key)} size={31} />
        </div>
      ))}
    </div>
  );
}

/* 2. The widget on the Home Screen and on the Lock Screen ------------------------- */
function WidgetsArt() {
  const d = appData(useLang().code as AppLang);
  const verse = useShowcaseVerses()[1];
  // The surah's name as the app writes it, like on every other drawn phone here.
  const own = { ...verse, surah: d.ayah(verse.key).ref.replace(/ \d+$/, '') };
  return (
    <div dir="ltr" className="absolute inset-0 mx-auto flex max-w-[420px] items-start justify-center gap-[3%] px-4 pt-5">
      <div className="w-1/2"><HomeWidgetPhone verse={own} /></div>
      <div className="w-1/2"><LockWidgetPhone verse={own} /></div>
    </div>
  );
}

/* 3. One ayah, three languages --------------------------------------------------- */
function LanguagesArt() {
  const side = 'absolute top-[15%] w-[35%] max-w-[150px]';
  return (
    <div dir="ltr" className="absolute inset-0 mx-auto max-w-[420px]">
      <div className={`${side} left-[3%] -rotate-[9deg]`}><PhotoPhone photo="24" ayah={{ ...appData('fr').ayah('94:5'), lang: 'fr' }} show="translation" size={28} /></div>
      <div className={`${side} right-[3%] rotate-[9deg]`}><PhotoPhone photo="20" ayah={{ ...appData('id').ayah('94:5'), lang: 'id' }} show="translation" size={28} /></div>
      <div className="absolute left-1/2 top-[7%] z-10 w-[36%] max-w-[156px] -translate-x-1/2"><PhotoPhone photo="02" ayah={appData('ar').ayah('94:5')} show="arabic" size={44} /></div>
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
    <div className="absolute inset-0 mx-auto flex max-w-[400px] items-start justify-center gap-5 px-5 pt-6">
      <div role="img" aria-label={fill(c.artLabel, { reference: ayah.ref, edition })} className="w-[112px] flex-none sm:w-[118px]">
        <PhoneFrame>
          <LockScreenReal ayah={ayah} src={lookSrc(look)} date={date} size={40} font={FONTS.find((f) => f.id === font)!.family} color={COLOURS.find((x) => x.id === colour)!.value} />
        </PhoneFrame>
      </div>
      <div className="flex min-w-0 flex-col gap-4">
        <div role="group" aria-label={c.background}>
          <GroupLabel>{c.background}</GroupLabel>
          <div className="flex gap-1.5">
            {LOOKS.map((l, i) => (
              <button
                key={l}
                type="button"
                aria-label={fill(c.backgroundOption, { name: t.demo.lookNames[i] })}
                aria-pressed={look === l}
                onClick={() => setLook(l)}
                className={`block h-[52px] w-9 overflow-hidden rounded-[10px] ${RING} ${look === l ? 'ring-2 ring-brand ring-offset-2 ring-offset-[#241a3f]' : 'ring-1 ring-white/20'}`}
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
    <section id="features" className="section-space relative bg-surface">
      <div className="container-main relative !overflow-clip">
        <SectionHeading align="center" eyebrow={t.eyebrow} title={t.titleLine1} muted={t.titleLine2} className="mb-10 sm:mb-14" />

        <div className="grid grid-cols-[minmax(0,1fr)] gap-5 md:grid-cols-2 lg:grid-cols-3">
          <Tile title={t.lock.title} art={<LockScreensArt />} artClassName={`${ROW1} lg:h-auto lg:min-h-[340px] lg:flex-1`} label={t.lock.title} className="md:col-span-2">
            <p>{t.lock.description}</p>
          </Tile>

          <Tile title={t.widget.title} art={<WidgetsArt />} artClassName={ROW1} label={t.widget.artLabel} index={1}>
            {/* The sentence the widget had in "How it works" */}
            <p>{home.how.widget.text}</p>
          </Tile>

          <Tile title={t.languages.title} art={<LanguagesArt />} artClassName={ROW2} label={t.languages.description}>
            <p>{t.languages.description}</p>
            <ul aria-label={t.languages.listLabel} className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-sm text-white/60">
              {t.languages.names.map((name) => <li key={name}>{name}</li>)}
            </ul>
          </Tile>

          <Tile
            title={t.search.title}
            art={<div className="absolute left-1/2 top-5 w-[66%] max-w-[250px] -translate-x-1/2"><SearchPhone d={d} found="97:3" /></div>}
            artClassName={ROW2}
            label={fill(t.search.artLabel, { reference: d.ayah('97:3').ref })}
            index={1}
          >
            <p>{t.search.description}</p>
          </Tile>

          <Tile title={t.customise.title} art={<CustomiserArt />} artClassName={ROW2} fade={false} index={2}>
            <p>{t.customise.description}</p>
          </Tile>
        </div>

        <Reveal className="mx-auto mt-12 max-w-xl text-center">
          <h3 className="text-xl font-bold tracking-tight text-white sm:text-[1.375rem]">{t.offline.title}</h3>
          <p className="mt-2 text-[15px] leading-relaxed text-white/60 [text-wrap:balance]">{t.offline.description}</p>
        </Reveal>
      </div>
    </section>
  );
}
