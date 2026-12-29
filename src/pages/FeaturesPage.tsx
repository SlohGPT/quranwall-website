import type { ReactNode } from 'react';
import { Helmet } from 'react-helmet-async';
import Reveal from '../components/ui/Reveal';
import { Link } from 'react-router-dom';
import { CalendarDays, ListChecks, Sparkles, BookOpen, Smartphone, Heart, ShieldCheck, Check, Headphones, Languages, type LucideIcon } from 'lucide-react';
import Navigation from '../components/Navigation';
import Footer from '../components/Footer';
import FinalCTA from '../components/FinalCTA';
import { SCENES_CSS } from '../components/PcScenes';
import { featureNav } from '../data/featureNav';
import { appStoreUrl, CAMPAIGNS } from '../lib/app-store';
import AppStoreButton from '../components/AppStoreButton';
import Breadcrumbs from '../components/Breadcrumbs';
import { breadcrumbSchema } from '../lib/breadcrumbs';
import PhotoGallery from '../components/PhotoGallery';
import PhoneFrame from '../components/mockup/PhoneFrame';
import AppScreen from '../components/app/AppScreen';
import GuideScene from '../components/app/guide/GuideScene';
import { appData } from '../components/app/data';
import facts from '../data/facts.json';

const URL = 'https://quranwall.com/features';
const TITLE = 'Features | QuranWall';
const DESC =
  'Everything QuranWall does: the ayah you choose as your iPhone Lock Screen wallpaper, a Home Screen and Lock Screen widget, Arabic, a translation or both, 12 languages in all, your own background, font and colours, and no ads.';

const APP_STORE = appStoreUrl(CAMPAIGNS.features);

// Icon per feature id (kept here so the shared data file stays free of JSX).
const ICONS: Record<string, LucideIcon> = {
  'daily-verses': Sparkles,
  'daily-ayah': CalendarDays,
  'set-up': ListChecks,
  translations: BookOpen,
  recitation: Headphones,
  transliteration: Languages,
  widgets: Smartphone,
  customise: Heart,
  'no-ads': ShieldCheck,
};

const app = appData('en');
/** The drawn screen beside a feature, with what it shows. */
const ART: Record<string, { label: string; art: ReactNode }> = {
  'daily-verses': {
    label: 'The QuranWall page "Change your ayah" with two ayahs and four feelings to choose from',
    art: (
      <PhoneFrame>
        <div {...{ inert: '' }} className="absolute inset-0">
          <AppScreen d={app} date="Mon Dec 28" look={18} set={app.ayah('2:152')} onSet={() => {}} justSet={false} previewLabel="" hint={false} />
        </div>
      </PhoneFrame>
    ),
  },
  'daily-ayah': { label: 'The QuranWall page that shows the "Enabled" switch at the daily time in the Shortcuts app', art: <GuideScene id="daily-switch" /> },
  'set-up': { label: 'The QuranWall set-up page "Tap Allow each time"', art: <GuideScene id="allow" /> },
  customise: { label: 'The QuranWall page "Pick your look" with a row of backgrounds under an ayah on a Lock Screen', art: <GuideScene id="look" /> },
};

const itemListSchema = {
  '@context': 'https://schema.org',
  '@type': 'ItemList',
  name: 'QuranWall features',
  itemListElement: featureNav.map((f, i) => ({
    '@type': 'ListItem',
    position: i + 1,
    name: f.label,
    description: f.description,
    url: `${URL}#${f.id}`,
  })),
};

const breadcrumbs = breadcrumbSchema([
  { name: 'Home', path: '/' },
  { name: 'Features', path: '/features' },
]);

export default function FeaturesPage() {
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
        <script type="application/ld+json">{JSON.stringify(itemListSchema)}</script>
        <script type="application/ld+json">{JSON.stringify(breadcrumbs)}</script>
      </Helmet>
      {/* the closing scene (FinalCTA) needs it, as on the home page */}
      <style dangerouslySetInnerHTML={{ __html: SCENES_CSS }} />
      <Navigation />

      <main>
        {/* Hero */}
        <section className="relative overflow-hidden">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1100px] h-[1100px] rounded-full pointer-events-none bg-[radial-gradient(closest-side,rgba(217,185,104,0.07),transparent)]" />
          <div className="container-main relative z-10 pt-32 md:pt-40 pb-12 md:pb-16 text-center">
            <div className="mb-8 flex justify-center">
              <Breadcrumbs crumbs={[{ label: 'Home', to: '/' }, { label: 'Features' }]} />
            </div>
            <div className="animate-fade-up">
              <p className="text-brand font-medium mb-4 tracking-wide uppercase text-sm">Features</p>
              <h1 className="text-4xl sm:text-6xl lg:text-7xl font-bold text-white tracking-tight leading-[1.05]">
                Your lock screen,
                <br />
                <span className="text-white/40">full of Quran</span>
              </h1>
              <p className="mt-6 text-lg md:text-xl text-white/60 leading-relaxed max-w-2xl mx-auto">
                QuranWall puts an ayah of the Quran on the most-seen surface of your iPhone.
                Here is everything it does, and why each piece exists.
              </p>
              <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
                <AppStoreButton href={APP_STORE} size="lg" />
                <a
                  href="#daily-verses"
                  className="inline-flex items-center justify-center px-7 h-12 lg:h-14 text-lg font-semibold text-white rounded-full border border-white/15 hover:bg-white/5 transition-colors"
                >
                  Explore features
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* Answer-first passage (SEO queue p11): one self-contained, quotable paragraph for AI answers and snippets.
            Facts only from src/data/facts.json and the live listing; no pricing, no new feature claims. */}
        <section aria-labelledby="what-does-quranwall-do" className="container-main pb-4">
          <div className="max-w-3xl mx-auto rounded-2xl border border-white/10 bg-surface-card p-6 sm:p-8">
            <h2 id="what-does-quranwall-do" className="text-brand text-sm font-semibold uppercase tracking-widest">
              What does QuranWall do?
            </h2>
            <p className="mt-3 text-lg text-white/75 leading-relaxed">
              {facts.brand} turns an ayah you choose into your iPhone Lock Screen wallpaper: pick it from any of the 114
              surahs, tap Make It Mine, and Apple&apos;s Shortcuts app sets it. On iOS 27 it can also bring a new ayah once a day by itself, after you switch it on. You can also add the QuranWall widget to
              your Home Screen, and with Auto-rotate ayahs on it brings a new ayah every day, every 8 hours or every
              hour (switch it off in Settings to keep one ayah). Each ayah shows in Uthmani Arabic, in a translation or in both (12 languages in all), with the background, font
              and colours you pick, and the app shows no ads. {facts.brand} installs on {facts.minIOSText}; the wallpaper and the Lock Screen widget need {facts.wallpaperMinIOSText}.
            </p>
          </div>
        </section>

        {/* Feature sections */}
        <div className="container-main pb-8">
          <div className="max-w-5xl mx-auto divide-y divide-white/5">
            {featureNav.map((feature) => {
              const Icon = ICONS[feature.id] ?? Sparkles;
              const art = ART[feature.id];
              return (
                <Reveal
                  as="section"
                  key={feature.id}
                  id={feature.id}
                 
                  className={`-scroll-mt-4 md:-scroll-mt-6 py-12 md:py-16 grid grid-cols-[minmax(0,1fr)] gap-6 md:gap-10 ${art ? 'md:grid-cols-[auto_1fr_minmax(200px,260px)]' : 'md:grid-cols-[auto_1fr]'}`}
                >
                  <div className="flex md:block items-center gap-4">
                    <div className="w-16 h-16 rounded-2xl bg-brand/10 border border-brand/20 flex items-center justify-center shrink-0">
                      <Icon className="w-7 h-7 text-brand" aria-hidden="true" />
                    </div>
                    <span className="md:hidden text-brand text-sm font-semibold uppercase tracking-widest">
                      {feature.eyebrow}
                    </span>
                  </div>

                  <div className="min-w-0">
                    <p className="hidden md:block text-brand text-sm font-semibold uppercase tracking-widest mb-3">
                      {feature.eyebrow}
                    </p>
                    <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-white tracking-tight leading-tight">
                      {feature.title}
                    </h2>
                    <p className="mt-4 text-lg text-white/60 leading-relaxed max-w-2xl">
                      {feature.description}
                    </p>
                    {feature.link && (
                      <p className="mt-3 text-lg leading-relaxed max-w-2xl">
                        <Link to={feature.link.to} className="text-brand underline underline-offset-4 hover:text-white transition-colors">
                          {feature.link.label}
                        </Link>
                      </p>
                    )}
                    <ul className="mt-6 space-y-3">
                      {feature.points.map((point) => (
                        <li key={point} className="flex items-start gap-3">
                          <span className="flex-shrink-0 w-5 h-5 rounded-full bg-brand/10 flex items-center justify-center mt-0.5">
                            <Check size={13} className="text-brand" />
                          </span>
                          <span className="text-white/80 leading-relaxed">{point}</span>
                        </li>
                      ))}
                    </ul>
                    {feature.gallery && <PhotoGallery />}
                  </div>
                  {art && (
                    <div role="img" aria-label={art.label} className="mx-auto w-full max-w-[260px] self-start">
                      {art.art}
                    </div>
                  )}
                </Reveal>
              );
            })}
          </div>
        </div>

        <FinalCTA />
      </main>

      <Footer />
    </div>
  );
}
