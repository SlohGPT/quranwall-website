import { Suspense } from 'react';
import { Routes, Route } from 'react-router-dom';
import Home from './pages/Home';
import NotFound from './pages/NotFound';
import ScrollManager from './components/ScrollManager';
import MotionCss from './components/ui/MotionCss';
import { lazyPage } from './lib/chunk-fallback';
import { LOCAL_LANGS } from './i18n/langs';

// Home and NotFound stay in the entry chunk; every other route is its own chunk. scripts/prerender.mjs writes a
// modulepreload for the route's chunk into each page's <head>, so hydration does not wait on a second round trip.
// lazyPage is React.lazy plus a full page load when a chunk cannot be fetched (src/lib/chunk-fallback.ts).
const FeaturesPage = lazyPage(() => import('./pages/FeaturesPage'));
const Support = lazyPage(() => import('./pages/Support'));
const PrivacyPolicy = lazyPage(() => import('./pages/PrivacyPolicy'));
const TermsOfUse = lazyPage(() => import('./pages/TermsOfUse'));
const EULA = lazyPage(() => import('./pages/EULA'));
const AuthorKarol = lazyPage(() => import('./pages/AuthorKarol'));
const Blog = lazyPage(() => import('./pages/Blog'));
const BlogPost = lazyPage(() => import('./pages/BlogPost'));
const RandomAyah = lazyPage(() => import('./pages/RandomAyah'));
const Wallpapers = lazyPage(() => import('./pages/Wallpapers'));
const WallpaperPage = lazyPage(() => import('./pages/WallpaperPage'));
const AyahOfTheDay = lazyPage(() => import('./pages/AyahOfTheDay'));
const DailyAyah = lazyPage(() => import('./pages/DailyAyah'));
const SetUp = lazyPage(() => import('./pages/SetUp'));
const AyahNotShowing = lazyPage(() => import('./pages/AyahNotShowing'));
// Every translated page (src/data/i18n/routes.json) goes through one lazy route component per language prefix.
const Localized = lazyPage(() => import('./pages/Localized'));
// NOTE: Pillar and Compare page components remain in src/pages for when topic
// hubs and competitor-comparison pages are added back. Wire their routes here
// (with the matching entries in scripts/prerender.mjs + generate-sitemap.mjs)
// once the corresponding data exists in pillars.json / comparisons.json.

const pageFallback = <div className="min-h-screen bg-surface" />;

const page = (node: React.ReactNode) => <Suspense fallback={pageFallback}>{node}</Suspense>;

export default function App() {
  return (
    <>
      <MotionCss />
      <ScrollManager />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/features" element={page(<FeaturesPage />)} />
        <Route path="/support" element={page(<Support />)} />
        <Route path="/privacy-policy" element={page(<PrivacyPolicy />)} />
        <Route path="/terms-of-use" element={page(<TermsOfUse />)} />
        <Route path="/eula" element={page(<EULA />)} />
        <Route path="/about/karol-billik" element={page(<AuthorKarol />)} />
        <Route path="/random-quran-verse" element={page(<RandomAyah />)} />
        <Route path="/ayah-of-the-day" element={page(<AyahOfTheDay />)} />
        <Route path="/daily-ayah-lock-screen" element={page(<DailyAyah />)} />
        <Route path="/support/set-up" element={page(<SetUp />)} />
        <Route path="/support/ayah-not-showing" element={page(<AyahNotShowing />)} />
        <Route path="/wallpapers" element={page(<Wallpapers />)} />
        <Route path="/wallpapers/:slug" element={page(<WallpaperPage />)} />
        <Route path="/blog" element={page(<Blog />)} />
        <Route path="/blog/:slug" element={page(<BlogPost />)} />
        {LOCAL_LANGS.map((lang) => (
          <Route key={lang.code} path={`${lang.path}/*`} element={page(<Localized />)} />
        ))}
        <Route path="*" element={<NotFound />} />
      </Routes>
    </>
  );
}
