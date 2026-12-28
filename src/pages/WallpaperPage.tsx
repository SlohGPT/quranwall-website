import { Fragment } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link, useParams } from 'react-router-dom';
import { Download } from 'lucide-react';
import Navigation from '../components/Navigation';
import Footer from '../components/Footer';
import StickyInstallBar from '../components/StickyInstallBar';
import Breadcrumbs from '../components/Breadcrumbs';
import AppStoreButton from '../components/AppStoreButton';
import NotFound from './NotFound';
import { CAMPAIGNS, appStoreUrl } from '../lib/app-store';
import { breadcrumbSchema } from '../lib/breadcrumbs';
import facts from '../data/facts.json';
import install from '../data/i18n/en/random-verse.json';
import {
  findPage,
  imageAlt,
  imageObject,
  imagePath,
  imageUrl,
  imagesOf,
  morePages,
  pagePath,
  pageUrl,
  refLabel,
  styleLabel,
  versesOf,
} from '../lib/wallpapers';

/*
 * One page of the wallpaper library (docs/journal/17): an ayah or a short surah as two or three iPhone wallpapers.
 * Everything comes from src/data/wallpapers.json (copy), src/data/wallpaperVerses.json (verse rows, from Tanzil and the
 * app's Saheeh text) and src/data/wallpaperImages.json (the pictures), all built and checked by scripts/wallpapers.mjs.
 * Campaign: qw-web-pillar (an existing fixed token; the verse tool uses it too).
 */

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const longDate = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
};

const LINK = 'text-brand underline underline-offset-4 hover:text-white';
const ARABIC_FONT = { fontFamily: "'Amiri Quran Tool', 'Amiri Quran', serif" };

export default function WallpaperPage() {
  const { slug } = useParams();
  const page = findPage(slug);
  if (!page) return <NotFound />;

  const v = versesOf(page.slug);
  const imgs = imagesOf(page.slug);
  const label = refLabel(page.slug);
  const url = pageUrl(page.slug);
  const more = morePages(page, 4);
  const first = imgs[0];
  const many = v.rows.length > 1;
  const allStyles = 3;

  const breadcrumbs = breadcrumbSchema([
    { name: 'Home', path: '/' },
    { name: 'Wallpapers', path: '/wallpapers' },
    { name: page.name, path: pagePath(page.slug) },
  ]);
  const graph = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebPage',
        '@id': `${url}#webpage`,
        url,
        name: page.title,
        description: page.description,
        inLanguage: 'en',
        datePublished: page.published,
        dateModified: page.lastmod,
        primaryImageOfPage: { '@id': `${imageUrl(first.file)}#image` },
        image: imgs.map((i) => ({ '@id': `${imageUrl(i.file)}#image` })),
      },
      ...imgs.map((i, n) => ({ ...imageObject(page, i), representativeOfPage: n === 0 })),
    ],
  };

  return (
    <div className="min-h-screen bg-surface">
      <Helmet>
        <title>{page.title}</title>
        <meta name="description" content={page.description} />
        <link rel="canonical" href={url} />
        <meta property="og:type" content="website" />
        <meta property="og:title" content={page.title} />
        <meta property="og:description" content={page.description} />
        <meta property="og:url" content={url} />
        <meta property="og:image" content={imageUrl(first.file)} />
        <meta property="og:image:width" content={String(first.width)} />
        <meta property="og:image:height" content={String(first.height)} />
        <meta property="og:image:alt" content={imageAlt(page, first)} />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={page.title} />
        <meta name="twitter:description" content={page.description} />
        <meta name="twitter:image" content={imageUrl(first.file)} />
        <script type="application/ld+json">{JSON.stringify(graph)}</script>
        <script type="application/ld+json">{JSON.stringify(breadcrumbs)}</script>
      </Helmet>
      <Navigation />

      <main>
        <section className="relative overflow-hidden">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1100px] h-[1100px] rounded-full pointer-events-none bg-[radial-gradient(closest-side,rgba(217,185,104,0.07),transparent)]" />
          <div className="container-main relative z-10 pt-28 md:pt-36 pb-6 text-center">
            <div className="mb-6 flex justify-center">
              <Breadcrumbs crumbs={[{ label: 'Home', to: '/' }, { label: 'Wallpapers', to: '/wallpapers' }, { label: page.name, truncate: true }]} />
            </div>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-white tracking-tight leading-[1.08]">{page.h1}</h1>
            <p className="mt-4 text-base sm:text-lg text-white/70 leading-relaxed max-w-2xl mx-auto">{page.lead}</p>
            <p className="mt-3 text-sm text-white/50">Last updated {longDate(page.lastmod)}</p>
          </div>
        </section>

        {/* The downloads */}
        <section aria-labelledby="downloads" className="container-main pb-10">
          <h2 id="downloads" className="sr-only">
            Download the wallpaper
          </h2>
          <ul className={`mx-auto grid max-w-4xl gap-6 ${imgs.length === 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-2 max-w-2xl'}`}>
            {imgs.map((img, i) => (
              <li key={img.id}>
                <figure className="flex h-full flex-col items-center">
                  <div className="w-full max-w-[260px] overflow-hidden rounded-[1.6rem] border border-white/15 bg-surface-card shadow-lg shadow-black/30">
                    <img
                      src={imagePath(img.preview)}
                      width={540}
                      height={1170}
                      alt={imageAlt(page, img)}
                      className="h-auto w-full"
                      loading={i === 0 ? 'eager' : 'lazy'}
                      decoding="async"
                      {...(i === 0 ? ({ fetchpriority: 'high' } as Record<string, string>) : {})}
                    />
                  </div>
                  <figcaption className="mt-3 text-center">
                    <span className="block text-sm font-semibold text-white">{styleLabel(img)}</span>
                    <a
                      href={imagePath(img.file)}
                      download={img.file}
                      aria-label={`Download ${page.name}, ${styleLabel(img)}, JPG, ${img.width} by ${img.height} pixels`}
                      className="mt-2 inline-flex h-11 items-center justify-center gap-2 rounded-full bg-brand px-5 text-sm font-semibold text-surface transition hover:brightness-110"
                    >
                      <Download size={16} aria-hidden="true" />
                      {' Download JPG'}
                    </a>
                    <span className="mt-1.5 block text-xs text-white/45">
                      {img.width} x {img.height}, {Math.round(img.bytes / 1024)} KB
                    </span>
                  </figcaption>
                </figure>
              </li>
            ))}
          </ul>
          {imgs.length < allStyles && (
            <p className="mx-auto mt-6 max-w-2xl text-center text-sm text-white/50">
              This text is long, so it comes in {imgs.length} styles. With the Arabic and the English together it would be too small to read on a Lock Screen.
            </p>
          )}
        </section>

        {/* The text */}
        <section aria-labelledby="text" className="container-main pb-8">
          <div className="mx-auto max-w-3xl">
            <h2 id="text" className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
              {page.name}: the text on the wallpaper
            </h2>
            <figure className="mt-5 rounded-3xl border border-brand/25 bg-gradient-to-b from-surface-elevated to-surface-card px-4 py-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] sm:px-7 sm:py-8">
              <p className="text-center text-xs font-semibold uppercase tracking-[0.18em] text-brand sm:text-sm">Quran {label}</p>
              {v.basmala && (
                <p lang="ar" dir="rtl" className="mt-5 text-center text-xl leading-[2.1] text-white/70 sm:text-2xl" style={ARABIC_FONT}>
                  {v.basmala}
                </p>
              )}
              <div className={many ? 'mt-2 divide-y divide-white/10' : 'mt-2'}>
                {v.rows.map((row) => (
                  <blockquote
                    key={row.n}
                    cite={`https://quran.com/${v.ref.split(':')[0]}/${row.n}`}
                    className={many ? 'py-6 first:pt-4 last:pb-2' : 'pt-4'}
                  >
                    <p lang="ar" dir="rtl" className="break-words text-[1.55rem] leading-[2.15] text-white sm:text-[1.85rem]" style={ARABIC_FONT}>
                      {row.arabic}
                    </p>
                    <p lang="en" className="mt-3 font-serif text-[18px] leading-[1.65] text-white/90 sm:text-[19px]">
                      {row.translation}
                    </p>
                    {many && <p className="mt-3 text-[13px] font-semibold tracking-[0.08em] text-brand/80">{`${v.ref.split(':')[0]}:${row.n}`}</p>}
                  </blockquote>
                ))}
              </div>
              <figcaption className="mt-6 border-t border-white/10 pt-4 text-xs leading-relaxed text-white/50">
                Arabic: Tanzil Quran Text (Uthmani, version 1.1) from{' '}
                <a href="https://tanzil.net" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-white/70">
                  tanzil.net
                </a>
                , Creative Commons Attribution 3.0, shown unchanged. Translation: {v.editionName}, as in the QuranWall app. Ayah numbering: Hafs.
              </figcaption>
            </figure>
          </div>
        </section>

        {/* Meaning and when it is read */}
        <section aria-labelledby="about" className="container-main pb-8">
          <div className="mx-auto max-w-3xl rounded-2xl border border-white/10 bg-surface-card p-6 sm:p-8">
            <h2 id="about" className="text-brand text-sm font-semibold uppercase tracking-widest">
              About {page.name}
            </h2>
            <p className="mt-3 text-lg leading-relaxed text-white/75">{page.meaning}</p>
            <p className="mt-3 text-lg leading-relaxed text-white/75">{page.when}</p>
            <p className="mt-3 text-sm leading-relaxed text-white/50">
              This is a short note, not a commentary. To understand an ayah, read it with the ayahs around it on{' '}
              <a
                href={`https://quran.com/${v.ref.split(':')[0]}/${v.rows[0].n}`}
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-2 hover:text-white/70"
              >
                quran.com
              </a>{' '}
              and ask a qualified teacher.
            </p>
            {page.links && page.links.length > 0 && (
              <p className="mt-4 text-white/70 leading-relaxed">
                Read more:{' '}
                {page.links.map((l, i) => (
                  <Fragment key={l.to}>
                    {i > 0 && ', '}
                    <Link to={l.to} className={LINK}>
                      {l.label}
                    </Link>
                  </Fragment>
                ))}
                .
              </p>
            )}
          </div>
        </section>

        {/* How to set it */}
        <section aria-labelledby="set-it" className="container-main pb-8">
          <div className="mx-auto max-w-3xl">
            <h2 id="set-it" className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
              How to set it as your iPhone wallpaper
            </h2>
            <ol className="mt-5 list-decimal space-y-3 pl-6 text-lg leading-relaxed text-white/75 marker:text-brand">
              <li>Tap Download under the style you like. If the image opens in the browser instead, press and hold it and choose Add to Photos.</li>
              <li>In Photos, open the image, tap the Share button, then tap Use as Wallpaper.</li>
              <li>Check the preview and tap Add. The clock sits over the top of the image, and the text sits below it, so the two do not meet.</li>
            </ol>
            <p className="mt-4 text-white/60 leading-relaxed">
              The images are {imgs[0].width} by {imgs[0].height} pixels, the size QuranWall draws for iPhones with Face ID. On another model iOS fits the picture to the
              screen, and you can move and scale it in the preview.
            </p>
          </div>
        </section>

        {/* Install card */}
        <section aria-labelledby="keep-it" className="container-main pb-8" data-hides-sticky>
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

        {/* More wallpapers */}
        <section aria-labelledby="more" className="container-main pb-14">
          <div className="mx-auto max-w-3xl">
            <h2 id="more" className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
              More Quran wallpapers
            </h2>
            <ul className="mt-5 grid gap-3 sm:grid-cols-2">
              {more.map((m) => (
                <li key={m.slug}>
                  <Link
                    to={pagePath(m.slug)}
                    className="block rounded-2xl border border-white/10 bg-surface-card px-5 py-4 transition hover:border-brand/40"
                  >
                    <span className="block font-semibold text-white">{m.name}</span>
                    <span className="mt-1 block text-sm text-white/60">{m.title}</span>
                  </Link>
                </li>
              ))}
            </ul>
            <p className="mt-5 text-white/70">
              <Link to="/wallpapers" className={LINK}>
                See every Quran wallpaper
              </Link>
              , or open a{' '}
              <Link to="/random-quran-verse" className={LINK}>
                random Quran verse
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
