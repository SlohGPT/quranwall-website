import { useCallback, useEffect, useRef, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import { Shuffle, Copy, Share2, Check, ExternalLink, Undo2 } from 'lucide-react';
import Navigation from '../components/Navigation';
import Footer from '../components/Footer';
import StickyInstallBar from '../components/StickyInstallBar';
import Breadcrumbs from '../components/Breadcrumbs';
import AppStoreButton from '../components/AppStoreButton';
import { appStoreUrl, CAMPAIGNS } from '../lib/app-store';
import { breadcrumbSchema } from '../lib/breadcrumbs';
import facts from '../data/facts.json';
import quran from '../data/quranSurahs.json';
import defaultAyah from '../data/quranDefaultAyah.json';

/*
 * Random Quran verse generator (2026-12-03, docs/journal/08, queue p31).
 * Data: public/quran/surah/<n>.json, built and checked by scripts/quran-data.mjs (never edit by hand).
 *  - Arabic: Tanzil Quran Text (Uthmani 1.1), CC BY 3.0: verbatim, Tanzil named, link to tanzil.net (credit line below).
 *  - English: Marmaduke Pickthall, The Meaning of the Glorious Koran (1930), public domain; text as on quran.com.
 * The app's own editions are different (Uthmani Arabic and ten translations); never present Pickthall as the app's.
 * Campaign: qw-web-pillar. No pillar page is live, so every qw-web-pillar install comes from this tool.
 */

const URL = 'https://quranwall.com/random-quran-verse';
const TITLE = 'Random Quran Verse Generator: Random Ayah with Meaning';
const DESC =
  "Get a random ayah from all 6,236 verses of the Quran, or from one surah, in Uthmani Arabic with Pickthall's English translation. Copy it, share it or read it in context.";
const APP_STORE = appStoreUrl(CAMPAIGNS.pillar);
const TOTAL = quran.total;
const SURAHS = quran.surahs;

/** First global index (0-based) of each surah. */
const OFFSETS: number[] = [];
SURAHS.reduce((acc, s) => {
  OFFSETS.push(acc);
  return acc + s.ayahs;
}, 0);

/** The prerendered ayah, generated from the data by scripts/quran-data.mjs (never type Arabic by hand: see that script). */
const DEFAULT_AYAH: Ayah = defaultAyah;

type Ayah = { s: number; a: number; ar: string; en: string };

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

const surahCache = new Map<number, Promise<[string, string][]>>();
function loadSurah(s: number): Promise<[string, string][]> {
  let p = surahCache.get(s);
  if (!p) {
    p = fetch(`/quran/surah/${s}.json`).then((r) => {
      if (!r.ok) throw new Error(`surah ${s}: ${r.status}`);
      return r.json().then((j: { a: [string, string][] }) => j.a);
    });
    p.catch(() => surahCache.delete(s));
    surahCache.set(s, p);
  }
  return p;
}

let shortPromise: Promise<number[]> | null = null;
function loadShort(): Promise<number[]> {
  if (!shortPromise) {
    shortPromise = fetch('/quran/short.json')
      .then((r) => r.json())
      .then((j: { i: number[] }) => j.i);
    shortPromise.catch(() => (shortPromise = null));
  }
  return shortPromise;
}

function parseAyahParam(v: string | null): { s: number; a: number } | null {
  const m = /^(\d{1,3}):(\d{1,3})$/.exec(v ?? '');
  if (!m) return null;
  const s = +m[1];
  const a = +m[2];
  if (s < 1 || s > SURAHS.length || a < 1 || a > SURAHS[s - 1].ayahs) return null;
  return { s, a };
}

const breadcrumbs = breadcrumbSchema([
  { name: 'Home', path: '/' },
  { name: 'Random Quran Verse', path: '/random-quran-verse' },
]);

const webAppSchema = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: 'Random Quran Verse Generator',
  url: URL,
  description:
    "Shows a random ayah from all 6,236 verses of the Quran, or from one chosen surah, in Uthmani Arabic (Tanzil) with Marmaduke Pickthall's 1930 English translation.",
  applicationCategory: 'ReferenceApplication',
  operatingSystem: 'Any',
  browserRequirements: 'Requires JavaScript',
  inLanguage: ['en', 'ar'],
  isAccessibleForFree: true,
  publisher: { '@type': 'Organization', name: facts.brand, url: 'https://quranwall.com' },
};

const FAQ: { q: string; a: string }[] = [
  {
    q: 'Is every ayah equally likely?',
    a: 'Yes. With "Any surah" selected, the generator draws one number from 1 to 6,236 with your browser\'s cryptographic random generator and shows the ayah at that position, so each ayah has the same chance, whichever surah it is in. It never shows the same ayah twice in a row, and it keeps no record of what you saw.',
  },
  {
    q: 'Can I get a random ayah from one surah?',
    a: 'Yes. Choose a surah in the list and every press of New ayah stays inside it. Turn on "Short ayahs only" to keep to ayahs whose English runs to 100 characters or fewer, which are easier to read at a glance. Some surahs have no short ayah; the generator then says so and draws from the whole surah.',
  },
  {
    q: 'Which translation is this, and why not Saheeh International?',
    a: "The English is Marmaduke Pickthall's The Meaning of the Glorious Koran, first published in 1930. Pickthall died in 1936, so his translation is in the public domain, and we can show all of it here. Saheeh International and most modern translations are under copyright. The quran.com link under each ayah opens it in context, where you can switch to other translations.",
  },
  {
    q: 'Where does the Arabic text come from?',
    a: 'The Arabic is the Uthmani text of the Tanzil Project (version 1.1), shown exactly as Tanzil publishes it under a Creative Commons Attribution 3.0 licence. In every surah except Al-Fatihah and At-Tawbah, ayah 1 begins with the basmala, and the page shows the basmala as a separate line above the rest of the ayah. Ayahs are numbered as in the standard Hafs count of 6,236.',
  },
  {
    q: 'Does the ayah I get carry a message meant for me?',
    a: 'The pick is random and this page makes no claim about what an ayah means for you. To understand an ayah, read it with the ayahs around it (the quran.com link opens the whole surah) and, for questions of meaning or practice, ask a qualified scholar.',
  },
  {
    q: 'Can I copy or share the ayah?',
    a: 'Yes. Copy puts the Arabic, the English and the reference on your clipboard, and Share sends a link that opens this page on the same ayah. Please keep the reference and the translator\'s name with the text when you pass it on.',
  },
  {
    q: 'How do I put an ayah on my iPhone Lock Screen?',
    a: `QuranWall, our iPhone app, turns an ayah you choose into your Lock Screen wallpaper. Search its reference (for example Al-Baqarah 255) or browse to it by surah, tap Make It Mine, and Apple's Shortcuts app sets the wallpaper. The ayah shows in the edition you pick in the app, Arabic or one translation, not the Pickthall text on this page. QuranWall installs on ${facts.minIOSText}; the wallpaper and Lock Screen widgets need ${facts.wallpaperMinIOSText}.`,
  },
];

export default function RandomAyah() {
  const [ayah, setAyah] = useState<Ayah>(DEFAULT_AYAH);
  const [surah, setSurah] = useState(0); // 0 = any surah
  const [shortOnly, setShortOnly] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [note, setNote] = useState('');
  const [copied, setCopied] = useState(false);
  const [canShare, setCanShare] = useState(false);
  const [history, setHistory] = useState<number[]>([]);
  const seq = useRef(0);

  const show = useCallback(async (s: number, a: number, pushCurrent: boolean, current: Ayah) => {
    const my = ++seq.current;
    setLoading(true);
    setError('');
    try {
      const rows = await loadSurah(s);
      if (my !== seq.current) return;
      const [ar, en] = rows[a - 1];
      if (pushCurrent) setHistory((h) => [...h.slice(-19), toGlobal(current.s, current.a)]);
      setAyah({ s, a, ar, en });
      // Written by hand so the link reads ?ayah=2:255, not ?ayah=2%3A255 (both parse the same).
      window.history.replaceState(window.history.state, '', `${window.location.pathname}?ayah=${s}:${a}`);
    } catch {
      if (my === seq.current) setError('The ayah could not load. Check your connection and press New ayah again.');
    } finally {
      if (my === seq.current) setLoading(false);
    }
  }, []);

  // A shared link (?ayah=2:255) opens on that ayah; otherwise the prerendered ayah stays until the reader asks for one.
  useEffect(() => {
    setCanShare(typeof navigator !== 'undefined' && typeof navigator.share === 'function');
    const p = parseAyahParam(new window.URL(window.location.href).searchParams.get('ayah'));
    if (p && !(p.s === DEFAULT_AYAH.s && p.a === DEFAULT_AYAH.a)) void show(p.s, p.a, false, DEFAULT_AYAH);
  }, [show]);

  async function next() {
    setNote('');
    const current = toGlobal(ayah.s, ayah.a);
    let pool: number[] | null = null; // explicit list of global indexes, or null for a range
    const start = surah ? OFFSETS[surah - 1] : 0;
    const size = surah ? SURAHS[surah - 1].ayahs : TOTAL;
    if (shortOnly) {
      try {
        const all = await loadShort();
        const inRange = all.filter((g) => g >= start && g < start + size);
        if (inRange.length) pool = inRange;
        else setNote('This surah has no short ayah, so the pick comes from the whole surah.');
      } catch {
        setNote('The short-ayah list could not load, so the pick comes from every ayah.');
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
  const reference = `Quran ${ayah.s}:${ayah.a} (Pickthall)`;
  const { basmala, text } = splitBasmala(ayah);

  async function copy() {
    const body = `${ayah.ar}\n\n${ayah.en}\n\nQuran ${ayah.s}:${ayah.a}, Surah ${meta.name} (English: Pickthall; Arabic: tanzil.net)`;
    try {
      await navigator.clipboard.writeText(body);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setError('Copy did not work in this browser. Select the text and copy it instead.');
    }
  }

  async function share() {
    try {
      await navigator.share({
        title: `Quran ${ayah.s}:${ayah.a}`,
        text: `${ayah.en} (Quran ${ayah.s}:${ayah.a}, Pickthall)`,
        url: `${URL}?ayah=${ayah.s}:${ayah.a}`,
      });
    } catch {
      /* the reader closed the share sheet */
    }
  }

  return (
    <div className="min-h-screen bg-surface">
      <Helmet>
        <title>{TITLE}</title>
        <meta name="description" content={DESC} />
        <link rel="canonical" href={URL} />
        <meta property="og:type" content="website" />
        <meta property="og:title" content={TITLE} />
        <meta property="og:description" content={DESC} />
        <meta property="og:url" content={URL} />
        <meta property="og:image" content="https://quranwall.com/og-image.png" />
        <meta name="twitter:title" content={TITLE} />
        <meta name="twitter:description" content={DESC} />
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
              <Breadcrumbs crumbs={[{ label: 'Home', to: '/' }, { label: 'Random Quran Verse' }]} />
            </div>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-white tracking-tight leading-[1.08]">
              Random Quran Verse Generator
            </h1>
            <p className="mt-4 text-base sm:text-lg text-white/60 leading-relaxed max-w-2xl mx-auto">
              One ayah at a time, drawn from all 6,236 verses of the Quran or from the surah you choose, in Uthmani
              Arabic with Pickthall&apos;s English translation.
            </p>
          </div>
        </section>

        {/* The tool */}
        <section aria-label="Random ayah" className="container-main pb-10">
          <div className="max-w-3xl mx-auto">
            <div className="flex flex-col sm:flex-row sm:items-end gap-3 sm:gap-4">
              <label className="flex-1 text-left">
                <span className="block text-xs font-semibold uppercase tracking-widest text-white/50 mb-1.5">Draw from</span>
                <select
                  value={surah}
                  onChange={(e) => setSurah(Number(e.target.value))}
                  className="w-full h-12 rounded-xl bg-surface-card border border-white/15 px-3 text-base text-white focus:outline-none focus:ring-2 focus:ring-brand/60"
                >
                  <option value={0}>Any surah (all 6,236 ayahs)</option>
                  {SURAHS.map((s) => (
                    <option key={s.n} value={s.n}>
                      {s.n}. {s.name} ({s.meaning}), {s.ayahs} ayahs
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
                Short ayahs only
              </label>
            </div>

            <article
              className="mt-5 relative rounded-3xl border border-brand/25 bg-gradient-to-b from-surface-elevated to-surface-card px-5 py-7 sm:px-10 sm:py-10 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]"
              aria-busy={loading}
            >
              <p className="text-center text-brand text-xs sm:text-sm font-semibold uppercase tracking-[0.18em]">
                Surah {meta.name} · {ayah.s}:{ayah.a}
              </p>
              <p className="mt-1 text-center text-white/45 text-sm">
                {meta.meaning} · ayah {ayah.a} of {meta.ayahs}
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
                <p lang="en" className="mt-6 text-center font-serif text-lg sm:text-xl text-white/85 leading-relaxed">
                  {ayah.en}
                </p>
                <p className="mt-4 text-center text-sm text-white/50">{reference}</p>
              </div>

              <div className="sr-only" aria-live="polite">
                {loading ? '' : `Surah ${meta.name}, ayah ${ayah.a}`}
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
                <Shuffle size={18} aria-hidden="true" /> New ayah
              </button>
              <button
                type="button"
                onClick={previous}
                disabled={!history.length || loading}
                className="inline-flex items-center justify-center gap-2 h-12 px-5 rounded-full border border-white/15 text-white/85 hover:bg-white/5 disabled:opacity-40 transition"
              >
                <Undo2 size={17} aria-hidden="true" /> Previous
              </button>
              <button
                type="button"
                onClick={() => void copy()}
                className="inline-flex items-center justify-center gap-2 h-12 px-5 rounded-full border border-white/15 text-white/85 hover:bg-white/5 transition"
              >
                {copied ? <Check size={17} aria-hidden="true" /> : <Copy size={17} aria-hidden="true" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
              {canShare && (
                <button
                  type="button"
                  onClick={() => void share()}
                  className="inline-flex items-center justify-center gap-2 h-12 px-5 rounded-full border border-white/15 text-white/85 hover:bg-white/5 transition"
                >
                  <Share2 size={17} aria-hidden="true" /> Share
                </button>
              )}
              <a
                href={`https://quran.com/${ayah.s}/${ayah.a}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 h-12 px-5 rounded-full border border-white/15 text-white/85 hover:bg-white/5 transition"
              >
                Read in context <ExternalLink size={15} aria-hidden="true" />
              </a>
            </div>

            <p className="mt-6 text-center text-xs text-white/45 leading-relaxed max-w-2xl mx-auto">
              Arabic: Tanzil Quran Text (Uthmani, version 1.1) from{' '}
              <a href="https://tanzil.net" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-white/70">
                tanzil.net
              </a>
              , Creative Commons Attribution 3.0, shown unchanged. English: Marmaduke Pickthall, <cite>The Meaning of the
              Glorious Koran</cite> (1930), public domain. Ayah numbering: Hafs, 6,236 ayahs.
            </p>
          </div>
        </section>

        {/* Answer-first passage */}
        <section aria-labelledby="what-it-does" className="container-main pb-6">
          <div className="max-w-3xl mx-auto rounded-2xl border border-white/10 bg-surface-card p-6 sm:p-8">
            <h2 id="what-it-does" className="text-brand text-sm font-semibold uppercase tracking-widest">
              What this generator does
            </h2>
            <p className="mt-3 text-lg text-white/75 leading-relaxed">
              This random Quran verse generator picks one ayah at random from all 6,236 ayahs of the Quran and shows
              it in Uthmani Arabic with Marmaduke Pickthall&apos;s 1930 English translation, the surah&apos;s name and
              the reference. Every ayah has the same chance. You can keep the pick inside one surah or to short ayahs,
              go back to the previous ayah, copy it, share a link to it, or open it on quran.com to read the ayahs
              around it. It runs in your browser, with no sign-up.
            </p>
          </div>
        </section>

        {/* Lock Screen install card */}
        <section aria-labelledby="keep-it" className="container-main pb-6" data-hides-sticky>
          <div className="max-w-3xl mx-auto rounded-2xl border border-brand/25 bg-gradient-to-b from-surface-elevated to-surface p-6 sm:p-8 text-center">
            <h2 id="keep-it" className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
              Keep an ayah on your Lock Screen
            </h2>
            <p className="mt-3 text-white/70 leading-relaxed max-w-xl mx-auto">
              Found an ayah you want to see every time you pick up your iPhone? {facts.brand} turns the ayah you choose
              into your Lock Screen wallpaper, in Uthmani Arabic or one of its translations, and its widget can bring a
              new ayah every day once you turn on auto-rotate.
            </p>
            <div className="mt-6 flex flex-col items-center gap-2">
              <AppStoreButton href={APP_STORE} size="lg" />
              <p className="text-sm text-white/50">{facts.installLine}</p>
            </div>
          </div>
        </section>

        {/* FAQ (visible; no FAQPage markup, see SEO-STRATEGY §5) */}
        <section aria-labelledby="faq" className="container-main py-10">
          <div className="max-w-3xl mx-auto">
            <h2 id="faq" className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
              Questions about the generator
            </h2>
            <div className="mt-6 divide-y divide-white/10">
              {FAQ.map((f) => (
                <div key={f.q} className="py-5">
                  <h3 className="text-lg font-semibold text-white">{f.q}</h3>
                  <p className="mt-2 text-white/70 leading-relaxed">{f.a}</p>
                </div>
              ))}
            </div>
            <p className="mt-8 text-white/70 leading-relaxed">
              More on the Lock Screen side:{' '}
              <Link to="/blog/quran-verse-iphone-lock-screen" className="text-brand underline underline-offset-4 hover:text-white">
                how to put a Quran verse on your iPhone Lock Screen
              </Link>
              ,{' '}
              <Link to="/blog/quran-transliteration-iphone-lock-screen" className="text-brand underline underline-offset-4 hover:text-white">
                a romanized ayah under the Arabic
              </Link>{' '}
              and{' '}
              <Link to="/features" className="text-brand underline underline-offset-4 hover:text-white">
                everything {facts.brand} does
              </Link>
              .
            </p>
          </div>
        </section>
      </main>

      <Footer />
      <StickyInstallBar kind="pillar" />
    </div>
  );
}
