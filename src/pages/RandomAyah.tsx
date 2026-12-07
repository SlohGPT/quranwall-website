import { Fragment, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import { Shuffle, Copy, Share2, Check, ExternalLink, Undo2 } from 'lucide-react';
import Navigation from '../components/Navigation';
import Footer from '../components/Footer';
import StickyInstallBar from '../components/StickyInstallBar';
import Breadcrumbs from '../components/Breadcrumbs';
import AppStoreButton from '../components/AppStoreButton';
import NotFound from './NotFound';
import { CAMPAIGNS } from '../lib/app-store';
import { breadcrumbSchema } from '../lib/breadcrumbs';
import facts from '../data/facts.json';
import quran from '../data/quranSurahs.json';
import { shortMax as SHORT_MAX } from '../data/quranEditions.json';
import enText from '../data/i18n/en/random-verse.json';
import { SITE } from '../i18n/langs';
import { fill, localNumber, parts } from '../i18n/format';
import { useRich } from '../i18n/Rich';
import { displayAyah } from '../i18n/verses';
import {
  useAppStoreUrl,
  useCopy,
  useIsLocalized,
  useLang,
  useLangSite,
  useNumberFormat,
  usePagePath,
} from '../i18n/LangContext';

/*
 * Random Quran verse generator (2026-12-03, docs/journal/08, queue p31). Text: src/data/i18n/en/random-verse.json
 * (and one file per language, the same keys). One component for the English page and every translated page.
 *
 * Data: public/quran/surah/<n>.json, built and checked by scripts/quran-data.mjs (never edit by hand).
 *  - Arabic: Tanzil Quran Text (Uthmani 1.1), CC BY 3.0: verbatim, Tanzil named, link to tanzil.net (credit line below).
 *  - English page: Marmaduke Pickthall, The Meaning of the Glorious Koran (1930), public domain; text as on quran.com.
 *  - Translated page: the edition the QuranWall app ships for the language (site.json), from
 *    public/quran/<edition>/surah/<n>.json, built and checked by scripts/quran-editions.mjs; drawn through
 *    displayAyah(). The Arabic page (edition "ar") shows the Arabic only.
 * The app's own English editions are different (Saheeh International, Khattab); never present Pickthall as the app's.
 * Campaign: qw-web-pillar (routes.json `ct` on a translated page). No pillar page is live, so every qw-web-pillar
 * install comes from this tool.
 */

const ENGLISH_NUMBER = { group: ',', decimal: '.' };
const TOTAL = quran.total;
const SURAHS = quran.surahs;
const LINK = 'text-brand underline underline-offset-4 hover:text-white';
const CREDIT_LINK = 'underline underline-offset-2 hover:text-white/70';

/** First global index (0-based) of each surah. */
const OFFSETS: number[] = [];
SURAHS.reduce((acc, s) => {
  OFFSETS.push(acc);
  return acc + s.ayahs;
}, 0);

/** `tr` is the translation as drawn (empty on the Arabic page). */
type Ayah = { s: number; a: number; ar: string; tr: string };
type Rows = [string, string][];

/**
 * Tanzil prints the basmala at the start of ayah 1 of each surah but Al-Fatihah and At-Tawbah. The page lays those four
 * words on their own line; the text itself is unchanged (scripts/quran-data.mjs checks the four words are the basmala).
 */
function splitBasmala(ayah: Ayah): { basmala: string | null; text: string } {
  if (ayah.a !== 1 || ayah.s === 1 || ayah.s === 9) return { basmala: null, text: ayah.ar };
  const words = ayah.ar.split(' ');
  return { basmala: words.slice(0, 4).join(' '), text: words.slice(4).join(' ') };
}

/** Uniform integer in [0, n), from the browser's cryptographic generator (rejection sampling, so no ayah is favoured). */
function randomInt(n: number): number {
  const c = typeof globalThis !== 'undefined' ? globalThis.crypto : undefined;
  if (c?.getRandomValues) {
    const limit = Math.floor(0x100000000 / n) * n;
    const buf = new Uint32Array(1);
    do c.getRandomValues(buf);
    while (buf[0] >= limit);
    return buf[0] % n;
  }
  return Math.floor(Math.random() * n);
}

function toGlobal(s: number, a: number): number {
  return OFFSETS[s - 1] + a - 1;
}

function fromGlobal(g: number): { s: number; a: number } {
  let s = 1;
  while (s < SURAHS.length && OFFSETS[s] <= g) s++;
  return { s, a: g - OFFSETS[s - 1] + 1 };
}

/**
 * A space just before a link becomes its own text node, which is how the page's JSX always wrote it (a space child
 * between the text and the link): the prerendered English page stays byte for byte the same.
 */
function spaceBeforeLinks(nodes: ReactNode): ReactNode {
  if (!Array.isArray(nodes)) return nodes;
  return nodes.flatMap((n, i) =>
    typeof n === 'string' && n.endsWith(' ') && i + 1 < nodes.length && typeof nodes[i + 1] !== 'string' ? [n.slice(0, -1), ' '] : [n],
  );
}

function getJson<T>(url: string): Promise<T> {
  return fetch(url).then((r) => {
    if (!r.ok) throw new Error(`${url}: ${r.status}`);
    return r.json() as Promise<T>;
  });
}

/**
 * The rows of one surah: [Arabic, translation]. `edition` is null on the English page (Pickthall sits next to the
 * Arabic in public/quran/surah), "ar" on the Arabic page (no translation), and any other code is the app's edition
 * of that language (public/quran/<edition>/surah), drawn through displayAyah().
 */
const surahCache = new Map<string, Promise<Rows>>();
function loadSurah(s: number, edition: string | null): Promise<Rows> {
  const key = `${edition ?? 'en'}:${s}`;
  let p = surahCache.get(key);
  if (!p) {
    const arabic = getJson<{ a: Rows }>(`/quran/surah/${s}.json`);
    if (edition === null) p = arabic.then((j) => j.a);
    else if (edition === 'ar') p = arabic.then((j) => j.a.map((row): [string, string] => [row[0], '']));
    else {
      p = Promise.all([arabic, getJson<{ t: string[] }>(`/quran/${edition}/surah/${s}.json`)]).then(([ar, tr]) => {
        if (ar.a.length !== tr.t.length) throw new Error(`surah ${s}: ${ar.a.length} Arabic ayahs, ${tr.t.length} in ${edition}`);
        return ar.a.map((row, i): [string, string] => [row[0], displayAyah(tr.t[i], edition)]);
      });
    }
    p.catch(() => surahCache.delete(key));
    surahCache.set(key, p);
  }
  return p;
}

/** Ayahs short enough to read at a glance: English and Arabic pages use public/quran/short.json, an edition has its own. */
const shortCache = new Map<string, Promise<number[]>>();
function loadShort(edition: string | null): Promise<number[]> {
  const url = edition && edition !== 'ar' ? `/quran/${edition}/short.json` : '/quran/short.json';
  let p = shortCache.get(url);
  if (!p) {
    p = getJson<{ i: number[] }>(url).then((j) => j.i);
    p.catch(() => shortCache.delete(url));
    shortCache.set(url, p);
  }
  return p;
}

function parseAyahParam(v: string | null): { s: number; a: number } | null {
  const m = /^(\d{1,3}):(\d{1,3})$/.exec(v ?? '');
  if (!m) return null;
  const s = +m[1];
  const a = +m[2];
  if (s < 1 || s > SURAHS.length || a < 1 || a > SURAHS[s - 1].ayahs) return null;
  return { s, a };
}

export default function RandomAyah() {
  const t = useCopy('random-verse', enText);
  const lang = useLang();
  const site = useLangSite();
  const localized = useIsLocalized();
  const numberFormat = useNumberFormat();
  const pathOf = usePagePath();
  const appStore = useAppStoreUrl();
  const rich = useRich();
  const richCredit = useRich(CREDIT_LINK);

  // English page: edition null (Pickthall). Translated page: the language's edition code; "ar" = Arabic only.
  const edition = localized ? site.edition.id : null;
  const rtl = lang.dir === 'rtl';
  const arabicOnly = edition === 'ar';
  const path = localized ? pathOf('random-verse') : '/random-quran-verse';
  const homePath = localized ? pathOf('home') : '/';
  const url = `${SITE}${path ?? ''}`;
  const nameOf = (n: number) => (arabicOnly ? SURAHS[n - 1].nameAr : SURAHS[n - 1].name);

  // Shared by every text that names the numbers and the edition.
  const vars = {
    total: localNumber(TOTAL, 0, numberFormat ?? ENGLISH_NUMBER),
    shortMax: SHORT_MAX,
    brand: facts.brand,
    edition: t.defaultAyah.translationName,
  };

  // The prerendered ayah, written into the text file by scripts (never type Arabic by hand: see scripts/quran-data.mjs).
  const [defaultS, defaultA] = t.defaultAyah.key.split(':').map(Number);
  const defaultAyah: Ayah = {
    s: defaultS,
    a: defaultA,
    ar: t.defaultAyah.arabic,
    tr: displayAyah(t.defaultAyah.translation, site.edition.id),
  };

  const [ayah, setAyah] = useState<Ayah>(defaultAyah);
  const [surah, setSurah] = useState(0); // 0 = any surah
  const [shortOnly, setShortOnly] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [note, setNote] = useState('');
  const [copied, setCopied] = useState(false);
  const [canShare, setCanShare] = useState(false);
  const [history, setHistory] = useState<number[]>([]);
  const seq = useRef(0);
  const loadFailed = t.tool.loadFailed;

  const show = useCallback(
    async (s: number, a: number, pushCurrent: boolean, current: Ayah) => {
      const my = ++seq.current;
      setLoading(true);
      setError('');
      try {
        const rows = await loadSurah(s, edition);
        if (my !== seq.current) return;
        const [ar, tr] = rows[a - 1];
        if (pushCurrent) setHistory((h) => [...h.slice(-19), toGlobal(current.s, current.a)]);
        setAyah({ s, a, ar, tr });
        // Written by hand so the link reads ?ayah=2:255, not ?ayah=2%3A255 (both parse the same).
        window.history.replaceState(window.history.state, '', `${window.location.pathname}?ayah=${s}:${a}`);
      } catch {
        if (my === seq.current) setError(loadFailed);
      } finally {
        if (my === seq.current) setLoading(false);
      }
    },
    [edition, loadFailed],
  );

  // A shared link (?ayah=2:255) opens on that ayah; otherwise the prerendered ayah stays until the reader asks for one.
  useEffect(() => {
    setCanShare(typeof navigator !== 'undefined' && typeof navigator.share === 'function');
    const p = parseAyahParam(new window.URL(window.location.href).searchParams.get('ayah'));
    if (p && !(p.s === defaultS && p.a === defaultA)) void show(p.s, p.a, false, { s: defaultS, a: defaultA, ar: '', tr: '' });
  }, [show, defaultS, defaultA]);

  async function next() {
    setNote('');
    const current = toGlobal(ayah.s, ayah.a);
    let pool: number[] | null = null; // explicit list of global indexes, or null for a range
    const start = surah ? OFFSETS[surah - 1] : 0;
    const size = surah ? SURAHS[surah - 1].ayahs : TOTAL;
    if (shortOnly) {
      try {
        const all = await loadShort(edition);
        const inRange = all.filter((g) => g >= start && g < start + size);
        if (inRange.length) pool = inRange;
        else setNote(t.tool.noShort);
      } catch {
        setNote(t.tool.shortFailed);
      }
    }
    const count = pool ? pool.length : size;
    let g = pool ? pool[randomInt(count)] : start + randomInt(count);
    if (count > 1) {
      while (g === current) g = pool ? pool[randomInt(count)] : start + randomInt(count);
    }
    const { s, a } = fromGlobal(g);
    await show(s, a, true, ayah);
  }

  function previous() {
    const g = history[history.length - 1];
    if (g === undefined) return;
    setHistory((h) => h.slice(0, -1));
    const { s, a } = fromGlobal(g);
    void show(s, a, false, ayah);
  }

  const meta = SURAHS[ayah.s - 1];
  const name = nameOf(ayah.s);
  const ayahVars = { s: ayah.s, a: ayah.a, name, edition: vars.edition };
  const { basmala, text } = splitBasmala(ayah);

  async function copy() {
    const body = [ayah.ar, ayah.tr, fill(t.tool.copyRef, ayahVars)].filter(Boolean).join('\n\n');
    try {
      await navigator.clipboard.writeText(body);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setError(t.tool.copyFailed);
    }
  }

  async function share() {
    try {
      await navigator.share({
        title: fill(t.tool.shareTitle, ayahVars),
        text: fill(t.tool.shareText, { ...ayahVars, text: ayah.tr || ayah.ar }),
        url: `${url}?ayah=${ayah.s}:${ayah.a}`,
      });
    } catch {
      /* the reader closed the share sheet */
    }
  }

  if (!path) return <NotFound />;

  const title = fill(t.meta.title, vars);
  const description = fill(t.meta.description, vars);
  const crumbs = [...(homePath ? [{ name: t.crumbHome, path: homePath }] : []), { name: t.crumb, path }];
  const breadcrumbs = breadcrumbSchema(crumbs);
  const webAppSchema = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: t.schema.name,
    url,
    description: fill(t.schema.description, vars),
    applicationCategory: 'ReferenceApplication',
    operatingSystem: 'Any',
    browserRequirements: t.schema.browserRequirements,
    inLanguage: [...new Set([lang.htmlLang, 'ar'])],
    isAccessibleForFree: true,
    publisher: { '@type': 'Organization', name: facts.brand, url: 'https://quranwall.com' },
  };

  // The closing links: English points at its own pages; a translated page links the pages its language has.
  const more: { key: 'lockScreen' | 'translit' | 'features'; to: string }[] = [];
  const addMore = (key: 'lockScreen' | 'translit' | 'features', to: string | null) => to && more.push({ key, to });
  addMore('lockScreen', localized ? null : '/blog/quran-verse-iphone-lock-screen');
  addMore('translit', localized ? null : '/blog/quran-transliteration-iphone-lock-screen');
  addMore('features', localized ? pathOf('home') : '/features');

  // Credit line: *title of a work* becomes <cite>, [[https://…|text]] a link.
  const credit = fill(t.credit, vars)
    .split(/\*([^*]+)\*/)
    .map((piece, i) => (i % 2 ? <cite key={i}>{piece}</cite> : <Fragment key={i}>{spaceBeforeLinks(richCredit(piece))}</Fragment>));

  const caps = rtl ? '' : ' uppercase tracking-widest';

  return (
    <div className="min-h-screen bg-surface">
      <Helmet>
        <title>{title}</title>
        <meta name="description" content={description} />
        <link rel="canonical" href={url} />
        <meta property="og:type" content="website" />
        <meta property="og:title" content={title} />
        <meta property="og:description" content={description} />
        <meta property="og:url" content={url} />
        <meta property="og:image" content="https://quranwall.com/og-image.png" />
        <meta name="twitter:title" content={title} />
        <meta name="twitter:description" content={description} />
        <meta name="twitter:image" content="https://quranwall.com/og-image.png" />
        <script type="application/ld+json">{JSON.stringify(webAppSchema)}</script>
        <script type="application/ld+json">{JSON.stringify(breadcrumbs)}</script>
      </Helmet>
      <Navigation />

      <main>
        <section className="relative overflow-hidden">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1100px] h-[1100px] rounded-full pointer-events-none bg-[radial-gradient(closest-side,rgba(217,185,104,0.07),transparent)]" />
          <div className="container-main relative z-10 pt-28 md:pt-36 pb-6 text-center">
            <div className="mb-6 flex justify-center">
              <Breadcrumbs
                crumbs={[...(homePath ? [{ label: t.crumbHome, to: homePath }] : []), { label: t.crumb }]}
              />
            </div>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-white tracking-tight leading-[1.08]">
              {t.h1}
            </h1>
            <p className="mt-4 text-base sm:text-lg text-white/60 leading-relaxed max-w-2xl mx-auto">
              {fill(t.intro, vars)}
            </p>
          </div>
        </section>

        {/* The tool */}
        <section aria-label={t.tool.label} className="container-main pb-10">
          <div className="max-w-3xl mx-auto">
            <div className="flex flex-col sm:flex-row sm:items-end gap-3 sm:gap-4">
              <label className={`flex-1 ${rtl ? 'text-right' : 'text-left'}`}>
                <span className={`block text-xs font-semibold${caps} text-white/50 mb-1.5`}>{t.tool.drawFrom}</span>
                <select
                  value={surah}
                  onChange={(e) => setSurah(Number(e.target.value))}
                  className="w-full h-12 rounded-xl bg-surface-card border border-white/15 px-3 text-base text-white focus:outline-none focus:ring-2 focus:ring-brand/60"
                >
                  <option value={0}>{fill(t.tool.anySurah, vars)}</option>
                  {SURAHS.map((s) => (
                    <option key={s.n} value={s.n}>
                      {localized
                        ? parts(t.tool.surahOption, { n: s.n, name: nameOf(s.n), ayahs: s.ayahs })
                        : parts(t.tool.$surahOptionMeaning, { n: s.n, name: s.name, meaning: s.meaning, ayahs: s.ayahs })}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex items-center gap-2.5 h-12 px-1 text-sm text-white/80 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={shortOnly}
                  onChange={(e) => setShortOnly(e.target.checked)}
                  className="w-5 h-5 accent-[#d9b968]"
                />
                {t.tool.shortOnly}
              </label>
            </div>

            <article
              className="mt-5 relative rounded-3xl border border-brand/25 bg-gradient-to-b from-surface-elevated to-surface-card px-5 py-7 sm:px-10 sm:py-10 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]"
              aria-busy={loading}
            >
              <p
                className={`text-center text-brand text-xs sm:text-sm font-semibold${rtl ? '' : ' uppercase tracking-[0.18em]'}`}
              >
                {parts(t.tool.surahLine, ayahVars)}
              </p>
              <p className="mt-1 text-center text-white/45 text-sm">
                {localized
                  ? parts(t.tool.ayahLine, { a: ayah.a, ayahs: meta.ayahs })
                  : parts(t.tool.$ayahLineMeaning, { meaning: meta.meaning, a: ayah.a, ayahs: meta.ayahs })}
              </p>

              <div className={`transition-opacity duration-200 ${loading ? 'opacity-40' : 'opacity-100'}`}>
                {basmala && (
                  <p
                    lang="ar"
                    dir="rtl"
                    className="mt-6 text-center text-white/70 text-xl sm:text-2xl leading-[2.1]"
                    style={{ fontFamily: "'Amiri Quran Tool', 'Amiri Quran', serif" }}
                  >
                    {basmala}
                  </p>
                )}
                <p
                  lang="ar"
                  dir="rtl"
                  className="mt-6 text-center text-white text-[1.7rem] sm:text-[2.1rem] leading-[2.15] break-words"
                  style={{ fontFamily: "'Amiri Quran Tool', 'Amiri Quran', serif" }}
                >
                  {text}
                </p>
                {!arabicOnly && (
                  <p lang={lang.htmlLang} className="mt-6 text-center font-serif text-lg sm:text-xl text-white/85 leading-relaxed">
                    {ayah.tr}
                  </p>
                )}
                <p className="mt-4 text-center text-sm text-white/50">{fill(t.tool.reference, ayahVars)}</p>
              </div>

              <div className="sr-only" aria-live="polite">
                {loading ? '' : fill(t.tool.liveRegion, ayahVars)}
              </div>
            </article>

            {error && <p role="alert" className="mt-3 text-center text-sm text-red-300">{error}</p>}
            {note && <p className="mt-3 text-center text-sm text-white/60">{note}</p>}

            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => void next()}
                disabled={loading}
                className="inline-flex items-center justify-center gap-2 h-12 px-7 rounded-full bg-brand text-surface font-semibold text-base hover:brightness-110 disabled:opacity-60 transition"
              >
                <Shuffle size={18} aria-hidden="true" />{` ${t.tool.next}`}
              </button>
              <button
                type="button"
                onClick={previous}
                disabled={!history.length || loading}
                className="inline-flex items-center justify-center gap-2 h-12 px-5 rounded-full border border-white/15 text-white/85 hover:bg-white/5 disabled:opacity-40 transition"
              >
                <Undo2 size={17} aria-hidden="true" />{` ${t.tool.previous}`}
              </button>
              <button
                type="button"
                onClick={() => void copy()}
                className="inline-flex items-center justify-center gap-2 h-12 px-5 rounded-full border border-white/15 text-white/85 hover:bg-white/5 transition"
              >
                {copied ? <Check size={17} aria-hidden="true" /> : <Copy size={17} aria-hidden="true" />}
                {copied ? t.tool.copied : t.tool.copy}
              </button>
              {canShare && (
                <button
                  type="button"
                  onClick={() => void share()}
                  className="inline-flex items-center justify-center gap-2 h-12 px-5 rounded-full border border-white/15 text-white/85 hover:bg-white/5 transition"
                >
                  <Share2 size={17} aria-hidden="true" />{` ${t.tool.share}`}
                </button>
              )}
              <a
                href={`https://quran.com/${ayah.s}/${ayah.a}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 h-12 px-5 rounded-full border border-white/15 text-white/85 hover:bg-white/5 transition"
              >
                {`${t.tool.context} `}<ExternalLink size={15} aria-hidden="true" />
              </a>
            </div>

            <p className="mt-6 text-center text-xs text-white/45 leading-relaxed max-w-2xl mx-auto">{credit}</p>
          </div>
        </section>

        {/* Answer-first passage */}
        <section aria-labelledby="what-it-does" className="container-main pb-6">
          <div className="max-w-3xl mx-auto rounded-2xl border border-white/10 bg-surface-card p-6 sm:p-8">
            <h2 id="what-it-does" className={`text-brand text-sm font-semibold${caps}`}>
              {t.what.heading}
            </h2>
            <p className="mt-3 text-lg text-white/75 leading-relaxed">{fill(t.what.text, vars)}</p>
          </div>
        </section>

        {/* Lock Screen install card */}
        <section aria-labelledby="keep-it" className="container-main pb-6" data-hides-sticky>
          <div className="max-w-3xl mx-auto rounded-2xl border border-brand/25 bg-gradient-to-b from-surface-elevated to-surface p-6 sm:p-8 text-center">
            <h2 id="keep-it" className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
              {t.install.heading}
            </h2>
            <p className="mt-3 text-white/70 leading-relaxed max-w-xl mx-auto">{parts(t.install.text, vars)}</p>
            <div className="mt-6 flex flex-col items-center gap-2">
              <AppStoreButton href={appStore(localized ? undefined : CAMPAIGNS.pillar)} size="lg" />
              <p className="text-sm text-white/50">{t.install.line}</p>
            </div>
          </div>
        </section>

        {/* FAQ (visible; no FAQPage markup, see SEO-STRATEGY §5) */}
        <section aria-labelledby="faq" className="container-main py-10">
          <div className="max-w-3xl mx-auto">
            <h2 id="faq" className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
              {t.faqHeading}
            </h2>
            <div className="mt-6 divide-y divide-white/10">
              {t.faq.map((f) => (
                <div key={f.q} className="py-5">
                  <h3 className="text-lg font-semibold text-white">{fill(f.q, vars)}</h3>
                  <p className="mt-2 text-white/70 leading-relaxed">{rich(fill(f.a, vars))}</p>
                </div>
              ))}
            </div>
            {more.length > 0 && (
              <p className="mt-8 text-white/70 leading-relaxed">
                {t.more.lead}{' '}
                {more.map((m, i) => (
                  <Fragment key={m.key}>
                    {i > 0 &&
                      (i === more.length - 1 ? (
                        <>
                          {' '}
                          {t.more.and}{' '}
                        </>
                      ) : (
                        <>
                          {t.more.comma}{' '}
                        </>
                      ))}
                    <Link to={m.to} className={LINK}>
                      {parts(t.more[m.key], vars)}
                    </Link>
                  </Fragment>
                ))}
                {t.more.end}
              </p>
            )}
          </div>
        </section>
      </main>

      <Footer />
      {!localized && <StickyInstallBar kind="pillar" />}
    </div>
  );
}
