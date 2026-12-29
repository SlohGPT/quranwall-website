import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import { Mail } from 'lucide-react';
import Navigation from '../components/Navigation';
import Footer from '../components/Footer';
import FAQ from '../components/FAQ';
import Icon, { type IconName } from '../components/visuals/icons';
import { Scene } from '../components/visuals';
import { faqPageSchema } from '../data/faqs';

const URL = 'https://quranwall.com/support';
const TITLE = 'QuranWall Support: Lock Screen Ayah and Widget Help';
const DESC =
  'Ayah not on your Lock Screen? Find the reason. Set up QuranWall for your iOS version, switch on the daily ayah, or email us.';

const SUPPORT_EMAIL = 'iosnotewall@gmail.com';

// Plain text on purpose: visible in the prerendered HTML, no accordion. Facts: docs/app-knowledge/ (widget, wallpaper, site-claims).
const quickFixes: { title: string; body: string; link?: { to: string; label: string } }[] = [
  {
    title: 'The ayah is not on my Lock Screen',
    body: 'Open Settings in QuranWall, tap "Help & FAQ", then "Fix my lock screen". It looks for the reason and shows you what to tap. If you use only the widget, it shows the widget steps.',
    link: { to: '/support/ayah-not-showing', label: 'All the reasons, one by one' },
  },
  {
    title: 'The widget keeps the same ayah',
    body: 'Check that Auto-rotate ayahs is on. Open Settings in QuranWall, turn it on and choose every day, every 8 hours or every hour. With it off, the widget keeps the one ayah you saved.',
    link: {
      to: '/blog/quran-verse-iphone-lock-screen#why-isn-t-my-quran-widget-or-wallpaper-updating',
      label: 'More fixes for a widget that is not updating',
    },
  },
  {
    title: 'Can I get a new ayah every day?',
    body: 'On iOS 27 your Lock Screen can bring one once a day by itself, after you switch on "A new ayah each day" and the daily time. On iOS 16 to iOS 26, the first update of the day brings it.',
    link: { to: '/daily-ayah-lock-screen', label: 'The taps for your iOS version' },
  },
  {
    title: 'No Lock Screen widget or wallpaper option',
    body: 'The wallpaper and the Lock Screen widget need iOS 16 or later. QuranWall installs on iOS 15.0 or later, where you can still add the Home Screen widget.',
  },
  {
    title: 'The recitation does not play',
    body: 'The first time you play an ayah, your iPhone needs an internet connection. Connect to Wi-Fi or mobile data and play it again.',
  },
];

const helpTopics = [
  {
    icon: 'setup' as IconName,
    title: 'Setting it up',
    body: 'Every tap, for iOS 27, 26, 18 and older, and for the widget.',
    to: '/support/set-up',
  },
  {
    icon: 'questions' as IconName,
    title: 'Common questions',
    body: 'Supported iPhones, how QuranWall works, and more.',
    to: '#faq',
  },
  {
    icon: 'privacy' as IconName,
    title: 'Your privacy',
    body: 'How we handle your information.',
    to: '/privacy-policy',
  },
];

export default function Support() {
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
        <script type="application/ld+json">{JSON.stringify(faqPageSchema)}</script>
      </Helmet>
      <Navigation />

      <main>
        {/* Hero */}
        <section className="relative overflow-hidden">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1100px] h-[1100px] rounded-full pointer-events-none bg-[radial-gradient(closest-side,rgba(217,185,104,0.07),transparent)]" />
          <div className="container-main relative z-10 pt-32 md:pt-40 pb-12">
            <div className="animate-fade-up mx-auto flex max-w-5xl flex-col items-center gap-10 text-center md:flex-row md:justify-between md:gap-12 md:text-left">
              <div className="md:max-w-xl">
                <h1 className="text-4xl sm:text-6xl lg:text-7xl font-bold text-white tracking-tight leading-[1.05]">
                  Support
                </h1>
                <p className="mt-6 text-lg md:text-xl text-white/70 leading-relaxed">
                  Stuck on something, or just have a question? We read every message and we are
                  genuinely happy to help. Email us directly, or check the common questions below.
                </p>
                <div className="mt-9 flex flex-wrap items-center justify-center gap-3 md:justify-start">
                  <a
                    href={`mailto:${SUPPORT_EMAIL}`}
                    className="inline-flex items-center justify-center gap-2.5 px-7 py-3.5 bg-white text-surface text-lg font-semibold rounded-full hover:bg-white/90 transition-colors"
                  >
                    <Mail className="w-5 h-5" aria-hidden="true" />
                    Email us
                  </a>
                  <a
                    href="#faq"
                    className="inline-flex items-center justify-center px-7 py-3.5 text-lg font-semibold text-white rounded-full border border-white/15 hover:bg-white/5 transition-colors"
                  >
                    Read the FAQ
                  </a>
                </div>
                <p className="mt-5 text-sm text-white/70">
                  You can also write to{' '}
                  <a href={`mailto:${SUPPORT_EMAIL}`} className="text-primary underline underline-offset-2 hover:text-brand-light">
                    {SUPPORT_EMAIL}
                  </a>
                  .
                </p>
              </div>
              {/* Fixed 4:3 box: the scene sits below the text on phones and beside the H1 from md up, never above it. */}
              <Scene name="support" className="aspect-[4/3] w-full max-w-[280px] shrink-0 md:max-w-[320px]" />
            </div>
          </div>
        </section>

        {/* Quick fixes */}
        <section aria-labelledby="quick-fixes" className="container-main pb-10">
          <div className="mx-auto max-w-5xl">
            <h2 id="quick-fixes" className="mb-5 text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Quick fixes
            </h2>
            <div className="grid gap-5 sm:grid-cols-2">
              {quickFixes.map((fix) => (
                <div key={fix.title} className="rounded-3xl border border-white/5 bg-surface-card p-7 text-left">
                  <h3 className="mb-2 text-lg font-bold text-white">{fix.title}</h3>
                  <p className="text-base leading-relaxed text-white/70">{fix.body}</p>
                  {fix.link && (
                    <Link
                      to={fix.link.to}
                      className="mt-3 inline-block text-base text-primary underline underline-offset-2 hover:text-brand-light"
                    >
                      {fix.link.label}
                    </Link>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Quick help topics */}
        <section className="container-main pb-4">
          <div className="grid sm:grid-cols-3 gap-5 max-w-5xl mx-auto">
            {helpTopics.map((topic) => {
              const inner = (
                <>
                  <div className="w-12 h-12 rounded-2xl bg-brand/10 border border-brand/20 flex items-center justify-center mb-5">
                    <Icon name={topic.icon} className="w-6 h-6 text-brand" />
                  </div>
                  <h2 className="text-lg font-bold text-white mb-2">{topic.title}</h2>
                  <p className="text-white/70 text-sm leading-relaxed">{topic.body}</p>
                </>
              );
              const className =
                'block text-left rounded-3xl p-7 bg-surface-card border border-white/5 hover:border-white/15 transition-colors';
              return topic.to.startsWith('#') ? (
                <a key={topic.title} href={topic.to} className={className}>
                  {inner}
                </a>
              ) : (
                <Link key={topic.title} to={topic.to} className={className}>
                  {inner}
                </Link>
              );
            })}
          </div>
        </section>

        <FAQ />
      </main>

      <Footer />
    </div>
  );
}
