/**
 * Current language + its text bundles, for every component under a page.
 *
 * English is the default: outside a provider `useLang()` is English and `useCopy(ns, en)` returns the English
 * object the component imported itself, so English pages render exactly as before and pay for no extra data.
 * Translated pages are wrapped by src/pages/Localized.tsx, which loads the language's JSON files
 * (src/data/i18n/<lang>/<namespace>.json, one lazy chunk each) and provides them here together with the
 * route table, so this module stays small enough for the entry chunk.
 */
import { createContext, useContext, type ReactNode } from 'react';
import facts from '../data/facts.json';
import { DEFAULT_LANG, type Lang, type LangSite } from './langs';
import { appStoreUrl } from '../lib/app-store';

export interface LangState {
  lang: Lang;
  /** Store and Quran edition of the language (site.json). */
  site: LangSite;
  /** Page id from routes.json of the page being rendered ("" on pages outside the language layer). */
  pageId: string;
  /** Campaign token of the page (routes.json `ct`). */
  campaign: string;
  copy: Record<string, unknown>;
  /** Path of a page id in this language, or null when it is not published in it. */
  pathOf: (id: string) => string | null;
  /** The language twins of the current page, for the language switcher. */
  twins: { lang: Lang; path: string }[];
}

const ENGLISH: LangState = {
  lang: DEFAULT_LANG,
  site: {
    store: { country: 'us', url: facts.storeUrl, name: facts.storeName },
    edition: { id: 'en', name: 'Saheeh International' },
  },
  pageId: '',
  campaign: 'qw-web-footer',
  copy: {},
  pathOf: () => null,
  twins: [],
};

const LangCtx = createContext<LangState>(ENGLISH);

export function LangProvider({ value, children }: { value: LangState; children: ReactNode }) {
  return <LangCtx.Provider value={value}>{children}</LangCtx.Provider>;
}

/** The language of the page being rendered (English outside a translated page). */
export function useLang(): Lang {
  return useContext(LangCtx).lang;
}

/** Store and Quran edition of the current language. */
export function useLangSite(): LangSite {
  return useContext(LangCtx).site;
}

/**
 * How the current language writes numbers, or undefined on English pages: those keep the text they always had
 * (facts.userFloorText, toLocaleString('en-US')), so nothing in them moves.
 */
export function useNumberFormat(): LangSite['number'] {
  const { lang, site } = useContext(LangCtx);
  return lang.code === DEFAULT_LANG.code ? undefined : site.number;
}

/** True on a translated page. English pages must render exactly as before: branch on this, never on the code. */
export function useIsLocalized(): boolean {
  return useContext(LangCtx).lang.code !== DEFAULT_LANG.code;
}

/**
 * Text of one namespace in the current language. `en` is the English JSON the component imports statically;
 * it is returned as is on English pages and gives the translated bundle its type.
 * scripts/check-i18n.mjs fails the build when a translated file does not have the same keys as the English one.
 */
export function useCopy<T>(namespace: string, en: T): T {
  const { lang, copy } = useContext(LangCtx);
  if (lang.code === DEFAULT_LANG.code) return en;
  return (copy[namespace] as T | undefined) ?? en;
}

/**
 * Path of a page (id from routes.json) in the current language, or null when that page is not published in
 * this language (held or not translated): the caller then drops the link. Translated pages only: on English
 * pages it always answers null, and English templates keep their own links.
 */
export function usePagePath(): (id: string) => string | null {
  return useContext(LangCtx).pathOf;
}

/** The current page in every language it is live in (empty on English pages). */
export function useLanguageTwins(): { lang: Lang; path: string }[] {
  return useContext(LangCtx).twins;
}

/**
 * App Store link for the current language: the language's storefront, the campaign token with the language
 * suffix, and the page's ppid when one is set. On English pages it is exactly appStoreUrl(campaign).
 * Without an argument the page's own token from routes.json is used.
 */
export function useAppStoreUrl(): (campaign?: string) => string {
  const { lang, site, pageId, campaign: pageCampaign } = useContext(LangCtx);
  return (campaign) =>
    lang.code === DEFAULT_LANG.code
      ? appStoreUrl(campaign ?? pageCampaign)
      : appStoreUrl(campaign ?? pageCampaign, { lang: lang.code, storeUrl: site.store.url, page: pageId });
}
