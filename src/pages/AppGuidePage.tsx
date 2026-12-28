import type { ReactNode } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import Navigation from '../components/Navigation';
import Footer from '../components/Footer';
import Breadcrumbs from '../components/Breadcrumbs';
import StickyInstallBar from '../components/StickyInstallBar';
import AppStoreButton from '../components/AppStoreButton';
import { CAMPAIGNS, appStoreUrl } from '../lib/app-store';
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
      return <p className="mt-4 text-lg leading-relaxed text-white/75">{rich(block.text)}</p>;
    case 'steps':
      return (
        <ol className="mt-6 space-y-5">
          {block.items.map((s, i) => (
            <li key={s.title} className="flex gap-4">
              <span aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-brand/30 bg-brand/10 text-base font-semibold text-brand">
                {i + 1}
              </span>
              <div className="pt-1">
                <h3 className="text-lg font-semibold leading-snug text-white">{s.title}</h3>
                <p className="mt-1 text-lg leading-relaxed text-white/75">{rich(s.text)}</p>
              </div>
            </li>
          ))}
        </ol>
      );
    case 'list':
      return (
        <ul className="mt-5 list-disc space-y-3 pl-6 text-lg leading-relaxed text-white/75 marker:text-brand">
          {block.items.map((t) => (
            <li key={t}>{rich(t)}</li>
          ))}
        </ul>
      );
    case 'table':
      // Cards on a phone, a table from md up: one <table> either way, the header cells move into the rows with data-label.
      return (
        <div className="mt-6 overflow-hidden rounded-2xl border border-white/10 bg-surface-card">
          <table className="w-full text-left text-base leading-relaxed">
            <thead className="hidden md:table-header-group">
              <tr>
                {block.head.map((h) => (
                  <th key={h} scope="col" className="px-5 py-4 font-semibold text-white">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row) => (
                <tr key={row[0]} className="block border-t border-white/10 px-5 py-4 first:border-t-0 md:table-row md:px-0 md:py-0">
                  {row.map((cell, i) =>
                    i === 0 ? (
                      <th key={i} scope="row" className="block pb-1 text-lg font-semibold text-brand md:table-cell md:px-5 md:py-4 md:align-top md:text-base">
                        {cell}
                      </th>
                    ) : (
                      <td key={i} className="block py-1 text-white/75 md:table-cell md:px-5 md:py-4 md:align-top">
                        <span className="block text-sm text-white/65 md:hidden">{block.head[i]}</span>
                        {cell}
                      </td>
                    ),
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    case 'shots':
      return (
        <div className={`mt-8 grid gap-5 ${block.items.length > 2 ? 'grid-cols-2 sm:grid-cols-4' : block.items.length === 2 ? 'mx-auto max-w-md grid-cols-2' : 'mx-auto max-w-[220px] grid-cols-1'}`}>
          {block.items.map((s) => (
            <figure key={s.src}>
              <img
                src={s.src}
                alt={s.alt}
                width={s.w}
                height={s.h}
                loading="lazy"
                decoding="async"
                className="aspect-[409/893] h-auto w-full rounded-[1.6rem] border border-white/15 object-cover"
              />
              <figcaption className="mt-2 text-center text-sm leading-snug text-white/70">{s.caption}</figcaption>
            </figure>
          ))}
        </div>
      );
    case 'fixes':
      return (
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {block.items.map((f) => (
            <div key={f.title} className="rounded-3xl border border-white/5 bg-surface-card p-6">
              <h3 className="text-lg font-bold leading-snug text-white">{f.title}</h3>
              <p className="mt-2 text-base leading-relaxed text-white/70">{f.why}</p>
              <p className="mt-3 text-base leading-relaxed text-white/90">{f.fix}</p>
            </div>
          ))}
        </div>
      );
  }
}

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
        <script type="application/ld+json">{JSON.stringify(page)}</script>
        <script type="application/ld+json">{JSON.stringify(breadcrumbSchema(crumbs))}</script>
        <script type="application/ld+json">{JSON.stringify(faqPageSchemaOf(guide.faq))}</script>
      </Helmet>
      <Navigation />

      <main>
        <section className="relative overflow-hidden">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1100px] h-[1100px] rounded-full pointer-events-none bg-[radial-gradient(closest-side,rgba(217,185,104,0.07),transparent)]" />
          <div className="container-main relative z-10 pt-28 md:pt-36 pb-8 text-center">
            <div className="mb-6 flex justify-center">
              <Breadcrumbs crumbs={crumbs.map((c, i) => (i === crumbs.length - 1 ? { label: c.name } : { label: c.name, to: c.path }))} />
            </div>
            <h1 className="mx-auto max-w-3xl text-4xl sm:text-5xl lg:text-6xl font-bold text-white tracking-tight leading-[1.08]">{guide.h1}</h1>
            <p className="mt-4 text-lg text-white/70 leading-relaxed max-w-2xl mx-auto">{guide.intro}</p>
          </div>
        </section>

        <section aria-labelledby="answer" className="container-main pb-4">
          <div className="mx-auto max-w-3xl rounded-2xl border border-white/10 bg-surface-card p-6 sm:p-8">
            <h2 id="answer" className="text-xl font-semibold text-white">{guide.answer.heading}</h2>
            <p className="mt-3 text-lg leading-relaxed text-white/75">{rich(guide.answer.text)}</p>
          </div>
        </section>

        {guide.sections.map((s) => (
          <section key={s.id} aria-labelledby={s.id} className="container-main py-8 md:py-10">
            <div className="mx-auto max-w-3xl">
              <h2 id={s.id} className="scroll-mt-28 text-2xl sm:text-3xl font-bold text-white tracking-tight">{s.heading}</h2>
              {s.blocks.map((b, i) => (
                <BlockView key={i} block={b} />
              ))}
            </div>
          </section>
        ))}

        <section aria-labelledby="questions" className="container-main py-8 md:py-10">
          <div className="mx-auto max-w-3xl">
            <h2 id="questions" className="scroll-mt-28 text-2xl sm:text-3xl font-bold text-white tracking-tight">Questions</h2>
            <div className="mt-6 space-y-6">
              {guide.faq.map((f) => (
                <div key={f.question}>
                  <h3 className="text-lg font-semibold text-white">{f.question}</h3>
                  <p className="mt-1 text-lg leading-relaxed text-white/75">{f.answer}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section aria-label="Read next" className="container-main pb-14">
          <div className="mx-auto grid max-w-3xl gap-3 sm:grid-cols-3">
            {guide.next.map((n) => (
              <Link key={n.to} to={n.to} className="flex items-start justify-between gap-2 rounded-2xl border border-white/10 bg-surface-card p-5 transition-colors hover:border-white/25">
                <span>
                  <span className="block font-semibold text-white">{n.label}</span>
                  <span className="mt-1 block text-sm leading-relaxed text-white/70">{n.text}</span>
                </span>
                <ChevronRight size={18} className="mt-1 shrink-0 text-brand" aria-hidden="true" />
              </Link>
            ))}
          </div>
        </section>

        {guide.install && (
          <section aria-labelledby="get" className="container-main pb-14" data-hides-sticky>
            <div className="mx-auto max-w-3xl rounded-2xl border border-brand/25 bg-gradient-to-b from-surface-elevated to-surface p-6 text-center sm:p-8">
              <h2 id="get" className="text-2xl sm:text-3xl font-bold text-white tracking-tight">Put an ayah where you look first</h2>
              <p className="mx-auto mt-3 max-w-xl text-lg leading-relaxed text-white/70">Choose an ayah in QuranWall, and it is on your Lock Screen each time you pick up your iPhone.</p>
              <div className="mt-6 flex justify-center">
                <AppStoreButton href={appStoreUrl(CAMPAIGNS.pillar)} size="lg" />
              </div>
            </div>
          </section>
        )}
      </main>

      <Footer />
      {guide.install && <StickyInstallBar kind="pillar" />}
    </div>
  );
}
