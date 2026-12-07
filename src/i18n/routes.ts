/**
 * Which page lives at which URL in which language (src/data/i18n/routes.json), and what is held.
 * Imported by translated pages only (src/pages/Localized.tsx and what it loads), so English pages do not
 * carry the route table. hreflang tags are written by scripts/prerender.mjs from the same data
 * (scripts/i18n-lib.mjs holds the same rules for Node: change both together).
 */
import { pages } from '../data/i18n/routes.json';
import { DEFAULT_LANG, LANGS, SITE, getLang, langOfPath, normalizePath, type Lang } from './langs';

export type PageType = 'home' | 'pillar' | 'verse' | 'generator';

interface PageEntry {
  type: PageType;
  ct: string;
  held?: string | boolean;
  heldLangs?: string[];
  lastmod?: string;
  lastmodByLang?: Record<string, string>;
  paths: Record<string, string>;
}

const PAGES = pages as unknown as Record<string, PageEntry>;

export function pageType(id: string): PageType | undefined {
  return PAGES[id]?.type;
}

/** True when the page is published in that language. The default language is always live. */
export function isLive(id: string, code: string): boolean {
  const page = PAGES[id];
  if (!page || !page.paths[code]) return false;
  if (code === DEFAULT_LANG.code) return true;
  if (page.held) return false;
  if (page.heldLangs?.includes(code)) return false;
  return getLang(code)?.status === 'live';
}

/** True when the page's language twins are held back in routes.json (its English page must not change). */
export function isHeld(id: string): boolean {
  return Boolean(PAGES[id]?.held);
}

/** Path of a page in a language, or null when it is not published there (held, or not translated). */
export function pagePath(id: string, code: string): string | null {
  return isLive(id, code) ? PAGES[id].paths[code] : null;
}

/** The page and language behind a URL path. Held twins are not found. */
export function pageOfPath(pathname: string): { id: string; lang: Lang } | null {
  const wanted = normalizePath(pathname);
  const lang = langOfPath(wanted);
  for (const [id, page] of Object.entries(PAGES)) {
    if (page.paths[lang.code] === wanted && isLive(id, lang.code)) return { id, lang };
  }
  return null;
}

/** Absolute URL of a page in a language ("" when not live). */
export function pageUrl(id: string, code: string): string {
  const p = pagePath(id, code);
  return p ? `${SITE}${p}` : '';
}

/** Every language the page is live in, with its path there (for the language switcher). */
export function liveTwins(id: string): { lang: Lang; path: string }[] {
  return LANGS.filter((l) => isLive(id, l.code)).map((lang) => ({ lang, path: PAGES[id].paths[lang.code] }));
}

/** Campaign token of a page (the language suffix is added by appStoreUrl). */
export function pageCampaign(id: string): string {
  return PAGES[id]?.ct ?? 'qw-web-footer';
}

/** Ids of the pages (optionally of one type) that are live in a language, in routes.json order. */
export function livePages(code: string, type?: PageType): string[] {
  return Object.keys(PAGES).filter((id) => isLive(id, code) && (!type || PAGES[id].type === type));
}

/** Date a page was last changed in a language (YYYY-MM-DD): the same value the sitemap gets. */
export function pageLastmod(id: string, code: string): string {
  const page = PAGES[id];
  return page?.lastmodByLang?.[code] ?? page?.lastmod ?? '';
}
