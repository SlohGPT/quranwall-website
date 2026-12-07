/**
 * Language layer for the Node build scripts (prerender, sitemap, llms, checks): the same rules as
 * src/i18n/langs.ts + routes.ts, read from the same two data files. Change both together.
 *
 *   src/data/i18n/languages.json  the site's languages (code, URL prefix, hreflang, <html lang>, og:locale, store)
 *   src/data/i18n/routes.json     which page lives at which URL in which language, and what is held
 *   src/data/i18n/site.json       site facts per language (App Store storefront, Quran edition)
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => JSON.parse(readFileSync(join(root, rel), 'utf-8'));

export const SITE = 'https://quranwall.com';
export const languagesData = read('src/data/i18n/languages.json');
export const routesData = read('src/data/i18n/routes.json');
export const siteData = read('src/data/i18n/site.json');

export const LANGS = languagesData.languages;
export const DEFAULT_LANG = LANGS.find((l) => l.code === languagesData.defaultLang) ?? LANGS[0];
export const LOCAL_LANGS = LANGS.filter((l) => l.code !== DEFAULT_LANG.code && l.status === 'live');
export const PAGES = routesData.pages;

const normalize = (pathname) => (pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname) || '/';

export function getLang(code) {
  return LANGS.find((l) => l.code === code);
}

/** Language of a URL path, from its first segment. Unknown prefix = the default language. */
export function langOfPath(pathname) {
  const first = `/${normalize(pathname).split('/')[1] ?? ''}`;
  return LANGS.find((l) => l.path !== '' && l.path === first) ?? DEFAULT_LANG;
}

/** True when the page is published in that language. The default language is always live. */
export function isLive(id, code) {
  const page = PAGES[id];
  if (!page || !page.paths[code]) return false;
  if (code === DEFAULT_LANG.code) return true;
  if (page.held) return false;
  if (page.heldLangs?.includes(code)) return false;
  return getLang(code)?.status === 'live';
}

/** hreflang set of a page (live twins; empty when only the default language is live). x-default is the default language. */
export function twins(id) {
  const live = LANGS.filter((l) => isLive(id, l.code));
  if (live.length < 2) return [];
  return live.map((lang) => ({ hreflang: lang.hreflang, href: `${SITE}${PAGES[id].paths[lang.code]}`, code: lang.code }));
}

/** Page id of a default-language path that has live twins, or null. */
export function pageIdOfDefaultPath(pathname) {
  const wanted = normalize(pathname);
  for (const [id, page] of Object.entries(PAGES)) if (page.paths[DEFAULT_LANG.code] === wanted) return id;
  return null;
}

/** Every live translated page: { id, code, path, lastmod, type }. */
export function localizedRoutes() {
  const out = [];
  for (const lang of LOCAL_LANGS) {
    for (const [id, page] of Object.entries(PAGES)) {
      if (!isLive(id, lang.code)) continue;
      out.push({ id, code: lang.code, path: page.paths[lang.code], type: page.type, lastmod: page.lastmodByLang?.[lang.code] ?? page.lastmod ?? '' });
    }
  }
  return out;
}

/** <xhtml:link> lines of a sitemap <url> for a page id ('' when the page has no live twins). */
export function sitemapAlternates(id) {
  const set = twins(id);
  if (set.length === 0) return '';
  const x = set.find((t) => t.code === DEFAULT_LANG.code);
  return [...set, ...(x ? [{ hreflang: 'x-default', href: x.href }] : [])]
    .map((t) => `\n    <xhtml:link rel="alternate" hreflang="${t.hreflang}" href="${t.href}"/>`)
    .join('');
}

/** <link rel="alternate" hreflang> tags for the <head> of a page id ('' when the page has no live twins). */
export function headAlternates(id) {
  const set = twins(id);
  if (set.length === 0) return '';
  const x = set.find((t) => t.code === DEFAULT_LANG.code);
  return [...set, ...(x ? [{ hreflang: 'x-default', href: x.href }] : [])]
    .map((t) => `<link rel="alternate" hreflang="${t.hreflang}" href="${t.href}" />`)
    .join('\n');
}

/** Page id behind any live path (default language or translated), or null. */
export function pageIdOfPath(pathname) {
  const wanted = normalize(pathname);
  const lang = langOfPath(wanted);
  for (const [id, page] of Object.entries(PAGES)) if (page.paths[lang.code] === wanted && isLive(id, lang.code)) return id;
  return null;
}
