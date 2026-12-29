/**
 * Small helpers the home page components share for text that comes from the language files.
 * English pages keep exactly the values they always had (facts.json); translated pages get the language's own.
 */
import facts from '../data/facts.json';
import { BELIEVERS } from '../data/userCount';
import { localNumber } from '../i18n/format';
import { useLang, useLangSite, useNumberFormat } from '../i18n/LangContext';

/** True on a page that is written right to left (Arabic): the prerender puts dir="rtl" on <html>. */
export function useRtl(): boolean {
  return useLang().dir === 'rtl';
}

/** The number of believers with its plus ("4,529+", src/data/userCount.ts), written the way the page's language writes it. */
export function useDownloads(): string {
  const numberFormat = useNumberFormat();
  const n = numberFormat ? localNumber(BELIEVERS, 0, numberFormat) : BELIEVERS.toLocaleString('en-US');
  return `${n}+`;
}

/** The values the language files fill into their {placeholders}. */
export function useFactVars() {
  const site = useLangSite();
  const downloads = useDownloads();
  return {
    brand: facts.brand,
    storeName: site.store.name,
    minIOS: facts.minIOS,
    downloads,
  };
}
