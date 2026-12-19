import { useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import { Check, Copy } from 'lucide-react';
import Navigation from '../components/Navigation';
import Footer from '../components/Footer';
import StickyInstallBar from '../components/StickyInstallBar';
import Breadcrumbs from '../components/Breadcrumbs';
import AppStoreButton from '../components/AppStoreButton';
import { CAMPAIGNS, appStoreUrl } from '../lib/app-store';
import { breadcrumbSchema } from '../lib/breadcrumbs';
import facts from '../data/facts.json';
import install from '../data/i18n/en/random-verse.json';

/*
 * /ayah-of-the-day (2026-12-19, docs/journal/17): the page that explains and shows the embeddable ayah of the day.
 * The widget itself is the static file public/embed/ayah-of-the-day/index.html (not a React route: it has noindex, and
 * the prerender fails a route with noindex). Its data is public/embed/ayah-days.json, built and checked by
 * scripts/embed-data.mjs from the random verse tool's files. No cookies, no storage, no script from anyone else.
 * Campaign: qw-web-pillar (the same fixed token as the verse tool).
 */

const TITLE = 'Ayah of the Day: a Daily Quran Verse for Your Website';
const DESCRIPTION =
  'The ayah of the day in Arabic and English, ready to add to a mosque, school or blog website with one line of code. No cookies, no sign-up.';
const SRC = 'https://quranwall.com/embed/ayah-of-the-day/';
const SNIPPET = `<iframe src="${SRC}" title="Ayah of the day by QuranWall" width="100%" height="300" style="border:0;max-width:560px" loading="lazy" referrerpolicy="no-referrer"></iframe>`;
const SNIPPET_LIGHT = SNIPPET.replace(SRC, `${SRC}?theme=light`);
const LINK = 'text-brand underline underline-offset-4 hover:text-white';

function CopyBox({ label, code }: { label: string; code: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard blocked: the code stays selectable in the box */
    }
  };
  return (
    <div className="mt-4">
      <p className="mb-2 text-sm font-semibold text-white">{label}</p>
      <pre className="overflow-x-auto whitespace-pre-wrap break-all rounded-xl border border-white/10 bg-black/40 p-4 text-[13px] leading-relaxed text-white/85 select-all">
        <code>{code}</code>
      </pre>
      <button
        type="button"
        onClick={copy}
        className="mt-3 inline-flex h-11 items-center gap-2 rounded-full bg-brand px-5 text-sm font-semibold text-surface transition hover:brightness-110"
      >
        {copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
        {copied ? 'Copied' : 'Copy the code'}
      </button>
    </div>
  );
}

export default function AyahOfTheDay() {
  const url = 'https://quranwall.com/ayah-of-the-day';
  const breadcrumbs = breadcrumbSchema([
    { name: 'Home', path: '/' },
    { name: 'Ayah of the day', path: '/ayah-of-the-day' },
  ]);
  const graph = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    '@id': `${url}#webpage`,
    url,
    name: TITLE,
    description: DESCRIPTION,
    inLanguage: 'en',
  };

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
              <Breadcrumbs crumbs={[{ label: 'Home', to: '/' }, { label: 'Ayah of the day' }]} />
            </div>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-white tracking-tight leading-[1.08]">Ayah of the Day</h1>
            <p className="mt-4 text-base sm:text-lg text-white/70 leading-relaxed max-w-2xl mx-auto">
              The ayah of the day in Arabic and English, as it will look on your own website. Copy one line of code to add it to a mosque, school or blog
              page.
            </p>
          </div>
        </section>

        <section aria-labelledby="preview" className="container-main pb-8">
          <h2 id="preview" className="sr-only">
            Today&apos;s ayah
          </h2>
          <div className="mx-auto w-full max-w-[560px]">
            <iframe
              src={SRC}
              title="Ayah of the day by QuranWall"
              width="100%"
              height="300"
              loading="lazy"
              referrerPolicy="no-referrer"
              style={{ border: 0, maxWidth: 560, width: '100%', height: 300 }}
            />
          </div>
          <p className="mx-auto mt-3 max-w-xl text-center text-sm text-white/50">
            Everyone who adds the widget sees the same ayah on the same day. The day changes at midnight UTC.
          </p>
        </section>

        <section aria-labelledby="add" className="container-main pb-8">
          <div className="mx-auto max-w-3xl">
            <h2 id="add" className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
              Add this to your website
            </h2>
            <p className="mt-3 text-lg leading-relaxed text-white/75">
              Paste this line where you want the ayah to appear. It works on any page that lets you add HTML.
            </p>
            <CopyBox label="Dark card (default)" code={SNIPPET} />
            <CopyBox label="Light card, for a white page" code={SNIPPET_LIGHT} />
            <ul className="mt-6 list-disc space-y-2 pl-6 text-white/70 leading-relaxed marker:text-brand">
              <li>The widget has a fixed height of 300 pixels and a fixed look, so it never moves the rest of your page. Keep the width at 280 pixels or more.</li>
              <li>It loads only when a visitor scrolls near it, sets no cookies and stores nothing in the browser. It makes no request to anyone but quranwall.com.</li>
              <li>
                The line &quot;Daily ayah by QuranWall&quot; at the bottom is part of the widget and links to quranwall.com. Please leave it in place. Under the Arabic and English you will also
                see the sources.
              </li>
            </ul>
          </div>
        </section>

        <section aria-labelledby="how" className="container-main pb-8">
          <div className="mx-auto max-w-3xl">
            <h2 id="how" className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
              How to add it
            </h2>
            <div className="mt-5 space-y-5 text-lg leading-relaxed text-white/75">
              <div>
                <h3 className="text-xl font-semibold text-white">A mosque or school website</h3>
                <p className="mt-1">
                  Open the page editor and look for a block called &quot;Custom HTML&quot;, &quot;Embed&quot; or &quot;Code&quot;. Paste the line there and save. If your editor only lets you paste a link, ask the
                  person who looks after your website to add the line.
                </p>
              </div>
              <div>
                <h3 className="text-xl font-semibold text-white">WordPress</h3>
                <p className="mt-1">Add a Custom HTML block to the post, page or sidebar widget area, paste the line, and update the page.</p>
              </div>
              <div>
                <h3 className="text-xl font-semibold text-white">Wix, Squarespace, Webflow and Blogger</h3>
                <p className="mt-1">
                  Use the Embed, Code or HTML element, choose &quot;Embed code&quot;, and paste the line. In Blogger, switch the post to the HTML view first.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section aria-labelledby="source" className="container-main pb-8">
          <div className="mx-auto max-w-3xl rounded-2xl border border-white/10 bg-surface-card p-6 sm:p-8">
            <h2 id="source" className="text-brand text-sm font-semibold uppercase tracking-widest">
              Where the text comes from
            </h2>
            <p className="mt-3 text-lg leading-relaxed text-white/75">
              The ayahs are short, so they fit a small card. The Arabic is the Uthmani text of the{' '}
              <a href="https://tanzil.net" target="_blank" rel="noopener noreferrer" className={LINK}>
                Tanzil Project
              </a>
              , shown unchanged. The English is Marmaduke Pickthall&apos;s 1930 translation, the same as on our{' '}
              <Link to="/random-quran-verse" className={LINK}>
                random Quran verse
              </Link>{' '}
              page. A one-line card cannot teach a whole ayah, so read it with the ayahs around it and ask a qualified teacher when you have a question.
            </p>
            <p className="mt-3 text-white/70 leading-relaxed">
              Want one for your own phone? Pick a{' '}
              <Link to="/wallpapers" className={LINK}>
                Quran wallpaper
              </Link>{' '}
              and set it as your Lock Screen.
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
