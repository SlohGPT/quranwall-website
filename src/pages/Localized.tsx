/**
 * One route component for every translated page. The URL decides the page (src/data/i18n/routes.json) and the
 * language; the language's text files are loaded as lazy chunks (the server render waits for them) and handed
 * to the same page templates the English site uses, through LangProvider.
 * A path that is not a live page of this language (unknown, held, not translated) is a 404.
 */
import { Helmet } from 'react-helmet-async';
import { useLocation } from 'react-router-dom';
import Home from './Home';
import LocalPillar from './LocalPillar';
import NotFound from './NotFound';
import { lazyPage } from '../lib/chunk-fallback';
import { languages as siteLanguages } from '../data/i18n/site.json';
import type { LangSite } from '../i18n/langs';
import { liveTwins, pageCampaign, pageOfPath, pagePath, pageType, type PageType } from '../i18n/routes';
import { LangProvider } from '../i18n/LangContext';
import { readCopy } from '../i18n/bundles';

// The tool is its own chunk (scripts/prerender.mjs preloads it for a generator page), so the other translated pages stay light.
const RandomAyah = lazyPage(() => import('./RandomAyah'));

const SITES = siteLanguages as Record<string, LangSite>;

/** Text files each page type needs (src/data/i18n/<lang>/<name>.json). */
function namespaces(type: PageType, id: string): string[] {
  switch (type) {
    case 'home':
      return ['ui', 'home'];
    case 'pillar':
      return ['ui', 'article', `pillar-${id}`];
    case 'generator':
      // The page's text file is named after its id: random-verse -> random-verse.json.
      return ['ui', id];
    default:
      return ['ui'];
  }
}

export default function Localized() {
  const { pathname } = useLocation();
  const hit = pageOfPath(pathname);
  const type = hit ? pageType(hit.id) : undefined;
  const code = hit?.lang.code ?? '';
  const site = SITES[code];
  if (!hit || !type || !site) return <NotFound />;

  const copy = readCopy(code, namespaces(type, hit.id));
  // A language without its text file must never fall back to English silently: treat it as not published.
  if (Object.values(copy).some((bundle) => bundle == null)) return <NotFound />;

  return (
    <LangProvider
      value={{
        lang: hit.lang,
        site,
        pageId: hit.id,
        campaign: pageCampaign(hit.id),
        copy,
        pathOf: (id) => pagePath(id, code),
        twins: liveTwins(hit.id),
      }}
    >
      {/* The prerendered file already has this (scripts/prerender.mjs); this keeps it right after a client-side move. */}
      <Helmet>
        <html lang={hit.lang.htmlLang} dir={hit.lang.dir} />
      </Helmet>
      {type === 'home' && <Home />}
      {type === 'pillar' && <LocalPillar id={hit.id} />}
      {type === 'generator' && <RandomAyah />}
    </LangProvider>
  );
}
