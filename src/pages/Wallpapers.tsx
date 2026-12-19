import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import Navigation from '../components/Navigation';
import Footer from '../components/Footer';
import StickyInstallBar from '../components/StickyInstallBar';
import Breadcrumbs from '../components/Breadcrumbs';
import AppStoreButton from '../components/AppStoreButton';
import { CAMPAIGNS, appStoreUrl } from '../lib/app-store';
import { breadcrumbSchema } from '../lib/breadcrumbs';
import facts from '../data/facts.json';
import install from '../data/i18n/en/random-verse.json';
import {
  SITE,
  WALLPAPER_GROUPS,
  WALLPAPER_PAGES,
  imageAlt,
  imagePath,
  imageUrl,
  imagesOf,
  pagePath,
  pageUrl,
  refLabel,
} from '../lib/wallpapers';

/*
 * /wallpapers: the hub of the wallpaper library (docs/journal/17). Cards come from src/data/wallpapers.json, grouped
 * (Ramadan first); each card shows the first picture of its page. Campaign: qw-web-pillar.
 */

const TITLE = 'Quran Wallpapers for iPhone: Ayahs in Arabic and English';
const DESCRIPTION =
  'Quran wallpapers for iPhone: Ayatul Kursi, short surahs and Ramadan ayahs in Arabic and English. Each comes in two or three styles at 1290 x 2796.';
const LINK = 'text-brand underline underline-offset-4 hover:text-white';

export default function Wallpapers() {
  const url = `${SITE}/wallpapers`;
  const breadcrumbs = breadcrumbSchema([
    { name: 'Home', path: '/' },
    { name: 'Wallpapers', path: '/wallpapers' },
  ]);
  const graph = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        '@id': `${url}#webpage`,
        url,
        name: TITLE,
        description: DESCRIPTION,
        inLanguage: 'en',
        mainEntity: {
          '@type': 'ItemList',
          numberOfItems: WALLPAPER_PAGES.length,
          itemListElement: WALLPAPER_PAGES.map((p, i) => ({
            '@type': 'ListItem',
            position: i + 1,
            url: pageUrl(p.slug),
            name: p.name,
            image: imageUrl(imagesOf(p.slug)[0].file),
          })),
        },
      },
    ],
  };
  const groups = WALLPAPER_GROUPS.map((g) => ({ ...g, pages: WALLPAPER_PAGES.filter((p) => p.group === g.id) })).filter((g) => g.pages.length > 0);
  let cardIndex = 0;

  return (
    <div className="min-h-screen bg-surface">
      <Helmet>
        <title>{TITLE}</title>
        <meta name="description" content={DESCRIPTION} />
        <link rel="canonical" href={url} />
        <meta property="og:type" content="website" />
        <meta property="og:title" content={TITLE} />
        <meta property="og:description" content={DESCRIPTION} />
        <meta property="og:url" content={url} />
        <meta property="og:image" content="https://quranwall.com/og-image.png" />
        <meta name="twitter:title" content={TITLE} />
        <meta name="twitter:description" content={DESCRIPTION} />
        <meta name="twitter:image" content="https://quranwall.com/og-image.png" />
        <script type="application/ld+json">{JSON.stringify(graph)}</script>
        <script type="application/ld+json">{JSON.stringify(breadcrumbs)}</script>
      </Helmet>
      <Navigation />

      <main>
        <section className="relative overflow-hidden">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1100px] h-[1100px] rounded-full pointer-events-none bg-[radial-gradient(closest-side,rgba(217,185,104,0.07),transparent)]" />
          <div className="container-main relative z-10 pt-28 md:pt-36 pb-6 text-center">
            <div className="mb-6 flex justify-center">
              <Breadcrumbs crumbs={[{ label: 'Home', to: '/' }, { label: 'Wallpapers' }]} />
            </div>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-white tracking-tight leading-[1.08]">Quran Wallpapers for iPhone</h1>
            <p className="mt-4 text-base sm:text-lg text-white/70 leading-relaxed max-w-2xl mx-auto">
              Pick an ayah or a short surah and download it as an iPhone wallpaper, in Arabic, in English or in both. Every image is 1290 by 2796 pixels, drawn
              by QuranWall, and every page shows the exact text with its credits. The Ramadan ayahs come first.
            </p>
          </div>
        </section>

        {groups.map((g) => (
          <section key={g.id} aria-labelledby={`group-${g.id}`} className="container-main pb-10">
            <div className="mx-auto max-w-5xl">
              <h2 id={`group-${g.id}`} className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
                {g.label}
              </h2>
              <p className="mt-2 text-white/60 leading-relaxed">{g.intro}</p>
              <ul className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
                {g.pages.map((p) => {
                  const img = imagesOf(p.slug)[0];
                  const eager = cardIndex++ < 4;
                  return (
                    <li key={p.slug}>
                      <Link
                        to={pagePath(p.slug)}
                        className="group block h-full overflow-hidden rounded-2xl border border-white/10 bg-surface-card transition hover:border-brand/40"
                      >
                        <img
                          src={imagePath(img.preview)}
                          width={540}
                          height={1170}
                          alt={imageAlt(p, img)}
                          className="h-auto w-full"
                          loading={eager ? 'eager' : 'lazy'}
                          decoding="async"
                        />
                        <span className="block px-3 py-3">
                          <span className="block text-sm font-semibold text-white group-hover:text-brand">{p.name}</span>
                          <span className="mt-0.5 block text-xs text-white/50">Quran {refLabel(p.slug)}</span>
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          </section>
        ))}

        <section aria-labelledby="how" className="container-main pb-8">
          <div className="mx-auto max-w-3xl rounded-2xl border border-white/10 bg-surface-card p-6 sm:p-8">
            <h2 id="how" className="text-brand text-sm font-semibold uppercase tracking-widest">
              How the wallpapers are made
            </h2>
            <p className="mt-3 text-lg leading-relaxed text-white/75">
              The Arabic is the Uthmani text of the Tanzil Project, shown unchanged, and the English is Saheeh International, the translation the QuranWall app
              ships. Nothing is typed by hand: the text on each picture is copied from those two sources and checked on every build. The backgrounds are
              drawn by us, not stock photos. To set one, download it, open it in Photos and tap Share, then Use as Wallpaper.
            </p>
            <p className="mt-3 text-white/70 leading-relaxed">
              More ways in: the{' '}
              <Link to="/ayah-of-the-day" className={LINK}>
                ayah of the day
              </Link>{' '}
              for your own website, a{' '}
              <Link to="/random-quran-verse" className={LINK}>
                random Quran verse
              </Link>
              , or the guide to a{' '}
              <Link to="/blog/quran-wallpaper-iphone" className={LINK}>
                Quran wallpaper on iPhone
              </Link>
              .
            </p>
          </div>
        </section>

        <section aria-labelledby="keep-it" className="container-main pb-14" data-hides-sticky>
          <div className="mx-auto max-w-3xl rounded-2xl border border-brand/25 bg-gradient-to-b from-surface-elevated to-surface p-6 text-center sm:p-8">
            <h2 id="keep-it" className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
              {install.install.heading}
            </h2>
            <p className="mx-auto mt-3 max-w-xl leading-relaxed text-white/70">{install.install.text.replace('{brand}', facts.brand)}</p>
            <div className="mt-6 flex flex-col items-center gap-2">
              <AppStoreButton href={appStoreUrl(CAMPAIGNS.pillar)} size="lg" />
              <p className="text-sm text-white/50">{install.install.line}</p>
            </div>
          </div>
        </section>
      </main>

      <Footer />
      <StickyInstallBar kind="pillar" />
    </div>
  );
}
