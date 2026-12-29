import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import Navigation from '../components/Navigation';
import Hero from '../components/Hero';
import TryApp from '../components/TryApp';
import Features from '../components/Features';
import Reveal from '../components/ui/Reveal';
import Line from '../components/ui/Lines';
import HowItWorksAndPreview from '../components/HowItWorksAndPreview';
import TestimonialsAndFAQ from '../components/TestimonialsAndFAQ';
import FinalCTA from '../components/FinalCTA';
import ExploreMore from '../components/ExploreMore';
import { faqPageSchemaOf } from '../data/faqs';
import Footer from '../components/Footer';
import facts from '../data/facts.json';
import ramadan from '../data/homeRamadan.json';
import en from '../data/i18n/en/home.json';
import { fill, parts } from '../i18n/format';
import { SITE } from '../i18n/langs';
import { useCopy, useIsLocalized, useLang, useLangSite, usePagePath } from '../i18n/LangContext';
import { useFactVars } from '../components/copyVars';

export default function Home() {
    const t = useCopy('home', en);
    const localized = useIsLocalized();
    const lang = useLang();
    const site = useLangSite();
    const pagePath = usePagePath();
    const vars = useFactVars();

    // English: the home page is "/". A translated page is at its own path (src/data/i18n/routes.json).
    const homePath = localized ? (pagePath('home') ?? '/') : '/';
    const homeUrl = `${SITE}${homePath}`;
    const howToUrl = `${homeUrl}#how-it-works`;

    // The how-to steps are the four storyboard steps of the page plus the widget step: the same strings are shown and put in the schema.
    const howSteps = [
        ...t.how.steps.map((s) => ({ name: s.title, text: s.description })),
        { name: t.how.widget.title, text: t.how.widget.text },
    ];

    // HowTo schema targets "how to put Quran on iPhone lock screen" style queries,
    // which is exactly what AI answer engines extract step lists for.
    const howToSchema = {
        '@context': 'https://schema.org',
        '@type': 'HowTo',
        name: t.schema.howToName,
        description: t.schema.howToDescription,
        tool: [{ '@type': 'HowToTool', name: fill(t.schema.howToTool, vars) }],
        step: howSteps.map((s, i) => ({
            '@type': 'HowToStep',
            position: i + 1,
            name: s.name,
            text: s.text,
            url: howToUrl,
        })),
    };

    // One MobileApplication node, on Home only, read from src/data/facts.json. No aggregateRating or review:
    // facts.rating.show is false, and Google bars ratings copied from another site (the App Store).
    // A translated page names its own storefront listing and language; the English node keeps its keys as they were.
    const storeUrl = localized ? site.store.url : facts.storeUrl;
    const appSchema = {
        '@context': 'https://schema.org',
        '@type': 'MobileApplication',
        name: 'QuranWall',
        alternateName: localized ? [site.store.name] : [facts.storeName, 'Quran Verse Lock Screen'],
        operatingSystem: facts.minIOSText,
        applicationCategory: 'LifestyleApplication',
        ...(localized ? { inLanguage: lang.htmlLang } : {}),
        description: t.schema.appDescription,
        url: storeUrl,
        installUrl: storeUrl,
        downloadUrl: storeUrl,
        offers: {
            '@type': 'Offer',
            price: '0',
            priceCurrency: 'USD',
        },
        screenshot: [1, 2, 3, 4, 5].map((n) => `https://quranwall.com/app/screens/${n}.webp`),
        author: {
            '@type': 'Person',
            name: 'Karol Billik',
            url: 'https://quranwall.com/about/karol-billik',
        },
    };

    return (
        <div className="min-h-screen">
            <Helmet>
                <title>{t.meta.title}</title>
                <meta name="description" content={t.meta.description} />
                <link rel="canonical" href={homeUrl} />
                <meta property="og:type" content="website" />
                <meta property="og:url" content={homeUrl} />
                <meta property="og:title" content={t.meta.title} />
                <meta property="og:description" content={t.meta.description} />
                <meta property="og:image" content="https://quranwall.com/og-image.png" />
                <meta property="og:image:width" content="1200" />
                <meta property="og:image:height" content="630" />
                <meta property="og:image:alt" content={t.meta.ogImageAlt} />
                <meta name="twitter:title" content={t.meta.title} />
                <meta name="twitter:description" content={t.meta.description} />
                <meta name="twitter:image" content="https://quranwall.com/og-image.png" />
                <meta name="twitter:image:alt" content={t.meta.ogImageAlt} />
                <script type="application/ld+json">{JSON.stringify(howToSchema)}</script>
                <script type="application/ld+json">{JSON.stringify(faqPageSchemaOf(t.faq.items))}</script>
                <script type="application/ld+json">{JSON.stringify(appSchema)}</script>
            </Helmet>
            <Navigation />
            <Hero />
            {/* Answer-first passage (SEO queue p11): one self-contained, quotable paragraph near the top for AI answers
                and snippets. Facts only from src/data/facts.json and the live listing; no pricing, no new feature claims. */}
            <section aria-labelledby="what-is-quranwall" className="bg-surface pt-16 sm:pt-20">
                <div className="container-main">
                    <Reveal variant="lines" className="mx-auto max-w-3xl text-center">
                        <h2 id="what-is-quranwall" className="text-sm font-semibold uppercase tracking-widest text-brand">
                            <Line>{t.whatIs.heading}</Line>
                        </h2>
                        <p className="m-fade mt-4 text-lg leading-relaxed text-white/70 sm:text-xl">
                            {parts(t.whatIs.text, vars)}
                        </p>
                    </Reveal>
                </div>
            </section>
            {/* Seasonal answer-first passage (SEO queue p17): English page only, because the language files are frozen
                (fixes only). Text in src/data/homeRamadan.json; refresh its date line each year. */}
            {!localized && (
                <section aria-labelledby="ramadan-lock-screen" className="bg-surface pt-10 sm:pt-12">
                    <div className="container-main">
                        <Reveal variant="lines" className="mx-auto max-w-3xl text-center">
                            <h2 id="ramadan-lock-screen" className="text-sm font-semibold uppercase tracking-widest text-brand">
                                <Line>{ramadan.heading}</Line>
                            </h2>
                            <p className="m-fade mt-4 text-base leading-relaxed text-white/70 sm:text-lg">{ramadan.text}</p>
                            <p className="m-fade mt-3 text-base leading-relaxed text-white/70 sm:text-lg">
                                {ramadan.linkLead}{' '}
                                <Link to={ramadan.href} className="text-brand underline underline-offset-4 hover:text-white">
                                    {ramadan.linkText}
                                </Link>
                                .
                            </p>
                        </Reveal>
                    </div>
                </section>
            )}
            <TryApp />
            <Features />
            <HowItWorksAndPreview />
            <TestimonialsAndFAQ />
            <ExploreMore />
            <FinalCTA />
            <Footer />
        </div>
    );
}
