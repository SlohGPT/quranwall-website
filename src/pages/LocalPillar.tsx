/**
 * A guide page in a translated language. The text comes from src/data/i18n/<lang>/pillar-<id>.json (the same
 * section types the English posts use, written for that country, not word for word) and is drawn by the same
 * BlogRenderer as the English pages. A translated guide links only to pages that exist in its own language.
 */
import { Helmet } from 'react-helmet-async';
import { Calendar } from 'lucide-react';
import { Link } from 'react-router-dom';
import Navigation from '../components/Navigation';
import Footer from '../components/Footer';
import StickyInstallBar from '../components/StickyInstallBar';
import Breadcrumbs from '../components/Breadcrumbs';
import BlogRenderer from '../components/BlogRenderer';
import { LOOK_CSS } from '../components/article/look';
import NotFound from './NotFound';
import { useCopy, useLang } from '../i18n/LangContext';
import { SITE } from '../i18n/langs';
import { livePages, pageLastmod, pagePath } from '../i18n/routes';
import { fill, longDate } from '../i18n/format';
import { plain } from '../i18n/Rich';
import enArticle from '../data/i18n/en/article.json';
import type { BlogSection } from '../types/blog';

export interface PillarCopy {
  /** H1. */
  title: string;
  /** The lead paragraph under the H1. */
  intro: string;
  metaTitle: string;
  metaDescription: string;
  /** Name of the how-to in the structured data (pages with a steps block). */
  howToName?: string;
  sections: BlogSection[];
}

const OG_IMAGE = `${SITE}/og-image.png`;

export default function LocalPillar({ id }: { id: string }) {
  const lang = useLang();
  const copy = useCopy<PillarCopy | null>(`pillar-${id}`, null);
  const t = useCopy('article', enArticle);
  const path = pagePath(id, lang.code);
  if (!copy || !path) return <NotFound />;

  const url = `${SITE}${path}`;
  const home = pagePath('home', lang.code);
  const date = pageLastmod(id, lang.code);
  // Latin digits in every language, so the server and every browser print the same date.
  const dateText = longDate(date, `${lang.htmlLang}-u-nu-latn`);

  // The other guide pages of this language (routes.json order), named by their own H1.
  const more = livePages(lang.code, 'pillar')
    .filter((other) => other !== id)
    .map((other) => ({ id: other, to: pagePath(other, lang.code) as string }));

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      ...(home ? [{ '@type': 'ListItem', position: 1, name: t.crumbHome, item: `${SITE}${home}` }] : []),
      { '@type': 'ListItem', position: home ? 2 : 1, name: copy.title, item: url },
    ],
  };

  const articleSchema = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: copy.title,
    description: copy.metaDescription,
    inLanguage: lang.htmlLang,
    datePublished: date,
    dateModified: date,
    image: OG_IMAGE,
    author: {
      '@type': 'Person',
      name: 'Karol Billik',
      url: `${SITE}/about/karol-billik`,
      jobTitle: 'Founder',
      worksFor: { '@type': 'Organization', name: 'QuranWall' },
    },
    publisher: {
      '@type': 'Organization',
      name: 'QuranWall',
      logo: { '@type': 'ImageObject', url: `${SITE}/icon-app-512.png` },
    },
    mainEntityOfPage: { '@type': 'WebPage', '@id': url },
  };

  const stepSection = copy.sections.find(
    (s): s is Extract<BlogSection, { type: 'steps' }> => s.type === 'steps',
  );
  const howToSchema = stepSection
    ? {
        '@context': 'https://schema.org',
        '@type': 'HowTo',
        name: copy.howToName || copy.title,
        description: copy.metaDescription,
        inLanguage: lang.htmlLang,
        step: stepSection.items.map((text, i) => ({
          '@type': 'HowToStep',
          position: i + 1,
          name: fill(t.stepName, { n: i + 1 }),
          text: plain(text),
        })),
      }
    : null;

  return (
    <div className="min-h-screen bg-surface">
      <Helmet>
        <title>{`${copy.metaTitle} | QuranWall`}</title>
        <meta name="description" content={copy.metaDescription} />
        <link rel="canonical" href={url} />
        <meta property="og:title" content={copy.metaTitle} />
        <meta property="og:description" content={copy.metaDescription} />
        <meta property="og:url" content={url} />
        <meta property="og:type" content="article" />
        <meta property="og:image" content={OG_IMAGE} />
        <meta name="twitter:image" content={OG_IMAGE} />
        <meta property="article:published_time" content={date} />
        <meta property="article:modified_time" content={date} />
        <meta property="article:author" content="Karol Billik" />
        <script type="application/ld+json">{JSON.stringify(breadcrumbSchema)}</script>
        <script type="application/ld+json">{JSON.stringify(articleSchema)}</script>
        {howToSchema && <script type="application/ld+json">{JSON.stringify(howToSchema)}</script>}
      </Helmet>
      <Navigation />
      <main className="qa pt-28 md:pt-32 pb-20">
        <style dangerouslySetInnerHTML={{ __html: LOOK_CSS }} />
        <article className="qa-in">
          <div className="mb-8">
            <Breadcrumbs
              crumbs={[...(home ? [{ label: t.crumbHome, to: home }] : []), { label: copy.title, truncate: true }]}
            />
          </div>

          <header className="mb-10">
            <h1 className="text-3xl md:text-5xl font-black text-white tracking-tight leading-tight">{copy.title}</h1>
            <p className="mt-5 text-lg text-white/70 leading-relaxed">{copy.intro}</p>
            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-white/60">
              <span className="flex items-center gap-1.5">
                <Calendar className="w-4 h-4" aria-hidden="true" /> <time dateTime={date}>{fill(t.updated, { date: dateText })}</time>
              </span>
              <span>{t.by}</span>
            </div>
          </header>

          <BlogRenderer sections={copy.sections} pageType="pillar" />

          {more.length > 0 && (
            <nav aria-label={t.more} className="mt-14 border-t border-white/10 pt-8">
              <h2 className="text-xl font-bold text-white mb-4">{t.more}</h2>
              <ul className="space-y-2">
                {more.map((m) => (
                  <li key={m.id}>
                    <MoreLink id={m.id} to={m.to} />
                  </li>
                ))}
              </ul>
            </nav>
          )}
        </article>
      </main>
      <Footer />
      <StickyInstallBar kind="pillar" />
    </div>
  );
}

/** A link to another guide of the same language, named by the `links` list of the language's ui.json. */
function MoreLink({ id, to }: { id: string; to: string }) {
  const ui = useCopy<{ links?: Record<string, string> }>('ui', {});
  const label = ui.links?.[id];
  if (!label) return null;
  return (
    <Link to={to} className="text-brand hover:text-brand-light underline underline-offset-2">
      {label}
    </Link>
  );
}
