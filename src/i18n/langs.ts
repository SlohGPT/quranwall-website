/**
 * The site's languages (src/data/i18n/languages.json). This small module is in the entry chunk of every page:
 * it only knows the language list. Which page lives where is in ./routes.ts, loaded with translated pages only.
 * The same rules exist for the Node build scripts in scripts/i18n-lib.mjs: change both together.
 * The shared language layer (docs/languages-handover.md), with `dir` added for Arabic.
 */
// Named imports: the bundler then leaves the file's `_note` text out of the bundle.
import { languages, defaultLang } from '../data/i18n/languages.json';

export const SITE = 'https://quranwall.com';

export interface Lang {
  /** Language code as used in data folders and campaign tokens, e.g. "fr", "ar". */
  code: string;
  /** URL prefix: "" for the default language, "/fr" for the others. */
  path: string;
  hreflang: string;
  htmlLang: string;
  ogLocale: string;
  /** The language's own name, for the language links. */
  name: string;
  /** Writing direction: "rtl" for Arabic. */
  dir: string;
  wordSplit: string;
  status: string;
}

/** Site facts of a language (src/data/i18n/site.json): its App Store storefront, its Quran edition, how it writes numbers. */
export interface LangSite {
  store: { country: string; url: string; name: string };
  edition: { id: string; name: string };
  number?: { group: string; decimal: string; groupFrom?: number };
}

export const LANGS = languages as Lang[];
export const DEFAULT_LANG = LANGS.find((l) => l.code === defaultLang) ?? LANGS[0];
/** Languages other than the default one that are switched on. */
export const LOCAL_LANGS = LANGS.filter((l) => l.code !== DEFAULT_LANG.code && l.status === 'live');

export function getLang(code: string): Lang | undefined {
  return LANGS.find((l) => l.code === code);
}

export const normalizePath = (pathname: string) => (pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname) || '/';

/** Language of a URL path, from its first segment. Unknown prefix = the default language. */
export function langOfPath(pathname: string): Lang {
  const first = `/${normalizePath(pathname).split('/')[1] ?? ''}`;
  return LANGS.find((l) => l.path !== '' && l.path === first) ?? DEFAULT_LANG;
}
