import type { ReactNode } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import Navigation from '../components/Navigation';
import Footer from '../components/Footer';
import Breadcrumbs from '../components/Breadcrumbs';
import StickyInstallBar from '../components/StickyInstallBar';
import AppStoreButton from '../components/AppStoreButton';
import { CAMPAIGNS, appStoreUrl } from '../lib/app-store';
import { LOOK_CSS } from '../components/article/look';
import { Lantern, Photo } from '../components/article/scenes';
import GuideScene from '../components/app/guide/GuideScene';
import { breadcrumbSchema } from '../lib/breadcrumbs';
import { faqPageSchemaOf } from '../data/faqs';
import type { AppGuide, Block } from '../data/appGuides';

/*
 * One page for the app guides in src/data/appGuides.ts (docs/journal/22): the daily ayah, the set-up per iOS version and the help
 * that finds the reason. Everything is plain text in the prerendered HTML; every picture has its size, so nothing moves on load.
 */

const LINK = 'text-brand underline underline-offset-4 hover:text-white';
const SITE = 'https://quranwall.com';

/** **bold** and [label](/path) in the data, nothing else. */
function rich(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\))/g).map((part, i) => {
    const bold = /^\*\*(.+)\*\*$/.exec(part);
    if (bold) return <strong key={i} className="font-semibold text-white">{bold[1]}</strong>;
    const link = /^\[(.+)\]\((.+)\)$/.exec(part);
    if (link)
      return link[2].startsWith('/') ? (
        <Link key={i} to={link[2]} className={LINK}>{link[1]}</Link>
      ) : (
        <a key={i} href={link[2]} className={LINK}>{link[1]}</a>
      );
    return part;
  });
}

function BlockView({ block }: { block: Block }) {
  switch (block.kind) {
    case 'p':
      return <p className="p">{rich(block.text)}</p>;
    case 'steps':
      return (
        <ol className="qa-steps">
          {block.items.map((s) => (
            <li key={s.title}>
              <div>
                <h3>{s.title}</h3>
                <p className="mt-1">{rich(s.text)}</p>
              </div>
            </li>
          ))}
        </ol>
      );
    case 'list':
      return (
        <ul className="qa-list">
          {block.items.map((t) => (
            <li key={t}>{rich(t)}</li>
          ))}
        </ul>
      );
    case 'table':
      // Rows of blocks on a phone, a table from 744 px up: one <table> either way.
      return (
        <table className="qg-table">
          <thead>
            <tr>
              {block.head.map((h) => (
                <th key={h} scope="col">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {block.rows.map((row) => (
              <tr key={row[0]}>
                {row.map((cell, i) =>
                  i === 0 ? (
                    <th key={i} scope="row">{cell}</th>
                  ) : (
                    <td key={i}>
                      <span>{block.head[i]}</span>
                      {cell}
                    </td>
                  ),
                )}
              </tr>
            ))}
          </tbody>
        </table>
      );
    case 'shots':
      return (
        <div className={`qg-shots ${block.items.length > 2 ? 'many' : ''}`}>
          {block.items.map((s) => (
            <figure key={s.id}>
              <div role="img" aria-label={s.alt}><GuideScene id={s.id} /></div>
              <figcaption>{s.caption}</figcaption>
            </figure>
          ))}
        </div>
      );
    case 'fixes':
      return (
        <div className="qg-fixes">
          {block.items.map((f) => (
            <div key={f.title}>
              <h3>{f.title}</h3>
              <p>{f.why}</p>
              <p>{f.fix}</p>
            </div>
          ))}
        </div>
      );
  }
}

/** Two phones stand beside the steps; a section of words alone has its heading beside them. */
const shapeOf = (blocks: Block[]) => (blocks.some((b) => b.kind === 'shots' && b.items.length < 3) ? 'shots' : blocks.some((b) => b.kind !== 'p' && b.kind !== 'list') ? '' : 'text');

export default function AppGuidePage({ guide }: { guide: AppGuide }) {
  const url = `${SITE}${guide.path}`;
  const inSupport = guide.path.startsWith('/support/');
  const crumbs = [
    { name: 'Home', path: '/' },
    ...(inSupport ? [{ name: 'Support', path: '/support' }] : []),
    { name: guide.crumb, path: guide.path },
  ];
  const page = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    '@id': `${url}#webpage`,
    url,
    name: guide.title,
    description: guide.description,
    dateModified: guide.updated,
    inLanguage: 'en',
  };

  return (
    <div className="min-h-screen bg-surface">
      <Helmet>
        <title>{guide.title}</title>
        <meta name="description" content={guide.description} />
        <link rel="canonical" href={url} />
        <meta property="og:type" content="website" />
        <meta property="og:title" content={guide.title} />
        <meta property="og:description" content={guide.description} />
        <meta property="og:url" content={url} />
        <meta property="og:image" content="https://quranwall.com/og-image.png" />
        <meta name="twitter:title" content={guide.title} />
        <meta name="twitter:description" content={guide.description} />
        <meta name="twitter:image" content="https://quranwall.com/og-image.png" />
        <link rel="preload" as="image" type="image/avif" href="/app/article/dusk-1400.avif" media="(max-width: 743px)" />
        <link rel="preload" as="image" type="image/avif" href="/app/article/dusk.avif" media="(min-width: 744px)" />
        <script type="application/ld+json">{JSON.stringify(page)}</script>
        <script type="application/ld+json">{JSON.stringify(breadcrumbSchema(crumbs))}</script>
        <script type="application/ld+json">{JSON.stringify(faqPageSchemaOf(guide.faq))}</script>
      </Helmet>
      <Navigation />

      <main className="qa">
        <style dangerouslySetInnerHTML={{ __html: LOOK_CSS }} />
        <div className="qa-in">
          <section className="qa-wide qg-hero">
            <Photo name="dusk" first />
            <Lantern />
            <Breadcrumbs crumbs={crumbs.map((c, i) => (i === crumbs.length - 1 ? { label: c.name } : { label: c.name, to: c.path }))} />
            <h1 className="text-4xl sm:text-5xl font-bold text-white tracking-tight leading-[1.08]">{guide.h1}</h1>
            <p className="i mt-4 text-lg text-white/85 leading-relaxed max-w-2xl mx-auto">{guide.intro}</p>
          </section>

          <section aria-labelledby="answer" className="qa-answer qg-answer">
            <h2 id="answer">{guide.answer.heading}</h2>
            <p className="qa-txt text-lg leading-relaxed text-white/90">{rich(guide.answer.text)}</p>
          </section>

          {guide.sections.map((s) => (
            <section key={s.id} aria-labelledby={s.id} className={`qg-sec ${shapeOf(s.blocks)}`}>
              <h2 id={s.id} className="h scroll-mt-3 text-2xl sm:text-3xl font-bold text-white tracking-tight">{s.heading}</h2>
              {s.blocks.map((b, i) => (
                <BlockView key={i} block={b} />
              ))}
            </section>
          ))}

          <section aria-labelledby="questions" className="qg-sec">
            <h2 id="questions" className="h scroll-mt-3 text-2xl sm:text-3xl font-bold text-white tracking-tight">Questions</h2>
            <div className="qg-faq mt-6">
              {guide.faq.map((f) => (
                <div key={f.question}>
                  <h3>{f.question}</h3>
                  <p>{f.answer}</p>
                </div>
              ))}
            </div>
          </section>

          <section aria-label="Read next" className="qg-next">
            {guide.next.map((n) => (
              <Link key={n.to} to={n.to}>
                <b>{n.label}</b>
                <span>{n.text}</span>
              </Link>
            ))}
          </section>

          {guide.install && (
            <section aria-labelledby="get" className="qa-wide qa-end qa-night" data-hides-sticky>
              <Photo name="ramadan" />
              <h2 id="get" className="h text-2xl sm:text-3xl font-bold text-white tracking-tight">Put an ayah where you look first</h2>
              <p className="d mx-auto mt-3 max-w-xl text-lg leading-relaxed text-white/85">Choose an ayah in QuranWall, and it is on your Lock Screen each time you pick up your iPhone.</p>
              <div className="mt-6 flex justify-center">
                <AppStoreButton href={appStoreUrl(CAMPAIGNS.pillar)} size="lg" />
              </div>
            </section>
          )}
        </div>
      </main>

      <Footer />
      {guide.install && <StickyInstallBar kind="pillar" />}
    </div>
  );
}
