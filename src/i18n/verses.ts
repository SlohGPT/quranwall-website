/**
 * Quran verses of the home page mockups, per language.
 *
 * English pages get SHOWCASE_VERSES (src/data/showcaseVerses.ts) unchanged. A translated page gets the five verses of
 * its own src/data/i18n/<lang>/home.json (`verses`, same shape as ShowcaseVerse plus a first key "$v": "<surah>:<ayah>"):
 * whole ayahs only, and index 3 is always a short one. English has five of its own (since 2026-12-29 not 94:6 any more).
 * The `translation` of a verse is an empty string on the Arabic site (Arabic edition only): mockups use their Arabic
 * mode there (useMockupEdition).
 */
import { useMemo } from 'react';
import appSurahs from '../data/appSurahs.json';
import en from '../data/i18n/en/home.json';
import { SHOWCASE_VERSES, type ShowcaseVerse } from '../data/showcaseVerses';
import { useCopy, useIsLocalized, useLangSite } from './LangContext';

/**
 * A translation as the page prints it. The app's Indonesian edition has raw footnote marks glued to words
 * ("kepadamu.50)", "Kursi-Nya96)"): they are removed for display, the stored text never changes.
 * Other editions come back untouched.
 */
export function displayAyah(text: string, edition: string): string {
  if (edition !== 'id') return text;
  // A run of digits after "digit:" is an ayah reference such as "(2:255)", not a footnote mark: keep it.
  return text.replace(/(?<=[\p{L}.,;:!?"”’)])\d{1,4}\)/gu, (mark, at: number, whole: string) =>
    whole[at - 1] === ':' && /\d/.test(whole[at - 2] ?? '') ? mark : '',
  );
}

/** The verse with the surah's name as the app writes it (Al-Burooj, not Al-Buruj): one spelling on the whole home page. */
export function withAppSurah(v: ShowcaseVerse): ShowcaseVerse {
  const surah = v.key.split(':')[0];
  const { latin, arabic } = appSurahs as { latin: Record<string, string>; arabic: Record<string, string> };
  return { ...v, surah: latin[surah] ?? v.surah, surahNameAr: arabic[surah] ?? v.surahNameAr };
}

/** The five showcase verses of the current page's language. */
export function useShowcaseVerses(): ShowcaseVerse[] {
  const localized = useIsLocalized();
  const copy = useCopy('home', en);
  const edition = useLangSite().edition.id;
  const own = copy.verses as unknown as ShowcaseVerse[];
  return useMemo(
    () =>
      (localized ? own.map((v) => ({ ...v, translation: displayAyah(v.translation, edition) })) : SHOWCASE_VERSES).map(withAppSurah),
    [localized, own, edition],
  );
}

/**
 * Which text a mockup shows: its own default (English pages, and translated pages with a translation edition), or the
 * Arabic edition on the Arabic site, which carries no translation at all.
 */
export function useMockupEdition<T extends 'arabic' | 'translation'>(defaultEdition: T): T | 'arabic' {
  const edition = useLangSite().edition.id;
  return edition === 'ar' ? 'arabic' : defaultEdition;
}
