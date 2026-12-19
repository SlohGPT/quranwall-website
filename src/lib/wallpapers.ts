import data from '../data/wallpapers.json';
import versesData from '../data/wallpaperVerses.json';
import imagesData from '../data/wallpaperImages.json';

/*
 * The wallpaper library (docs/journal/17): data helpers shared by /wallpapers and /wallpapers/<slug>, the sitemap
 * script and the prerender. The pages and their copy are in src/data/wallpapers.json; the verse rows and the pictures
 * are generated and checked by scripts/wallpapers.mjs (never edit src/data/wallpaperVerses.json or
 * src/data/wallpaperImages.json by hand).
 */

export const SITE = 'https://quranwall.com';

export interface WallpaperLink {
  to: string;
  label: string;
}

export interface WallpaperPageData {
  slug: string;
  ref: string;
  group: string;
  name: string;
  title: string;
  h1: string;
  description: string;
  lead: string;
  meaning: string;
  when: string;
  published: string;
  lastmod: string;
  links?: WallpaperLink[];
  styles?: string[];
}

export interface WallpaperGroup {
  id: string;
  label: string;
  intro: string;
}

export interface VerseRow {
  n: number;
  arabic: string;
  translation: string;
}

export interface PageVerses {
  ref: string;
  editionName: string;
  basmala?: string;
  rows: VerseRow[];
}

export interface WallpaperImage {
  id: string;
  wallpaper: 'night' | 'emerald' | 'dusk';
  text: 'en' | 'ar' | 'both';
  file: string;
  preview: string;
  width: number;
  height: number;
  bytes: number;
  look: string;
  says: string;
}

export const WALLPAPER_GROUPS = data.groups as WallpaperGroup[];
export const WALLPAPER_PAGES = data.pages as WallpaperPageData[];

const verses = versesData.pages as unknown as Record<string, PageVerses>;
const images = imagesData.pages as unknown as Record<string, WallpaperImage[]>;
const IMAGE_DIR = imagesData.dir;

export const pagePath = (slug: string) => `/wallpapers/${slug}`;
export const pageUrl = (slug: string) => `${SITE}${pagePath(slug)}`;
export const imagePath = (file: string) => `/${IMAGE_DIR}/${file}`;
export const imageUrl = (file: string) => `${SITE}${imagePath(file)}`;

export const findPage = (slug: string | undefined) => WALLPAPER_PAGES.find((p) => p.slug === slug);
export const versesOf = (slug: string): PageVerses => {
  const v = verses[slug];
  if (!v) throw new Error(`no verse rows for wallpaper page ${slug} (run: node scripts/wallpapers.mjs build)`);
  return v;
};
export const imagesOf = (slug: string): WallpaperImage[] => {
  const i = images[slug];
  if (!i?.length) throw new Error(`no images for wallpaper page ${slug} (run: node scripts/wallpapers.mjs build)`);
  return i;
};

/** "112" -> "112:1-4", "2:255" -> "2:255": the reference as printed (from the stored rows, so it is always the ayahs shown). */
export const refLabel = (slug: string) => {
  const v = versesOf(slug);
  const surah = v.ref.split(':')[0];
  const first = v.rows[0].n;
  const last = v.rows[v.rows.length - 1].n;
  return first === last ? `${surah}:${first}` : `${surah}:${first}-${last}`;
};

const WALLPAPER_WORD = { night: 'Night sky', emerald: 'Emerald', dusk: 'Dusk' } as const;
const TEXT_WORD = { en: 'English', ar: 'Arabic', both: 'Arabic and English' } as const;

/** "Night sky, English": what the person sees on the download button. */
export const styleLabel = (img: WallpaperImage) => `${WALLPAPER_WORD[img.wallpaper]}, ${TEXT_WORD[img.text]}`;

/** Alt text: says what the picture is and what it shows, with the reference. */
export const imageAlt = (page: WallpaperPageData, img: WallpaperImage) =>
  `${page.name} as an iPhone wallpaper: Quran ${refLabel(page.slug)} ${img.says}, on ${img.look}`;

/**
 * Neighbours in the same group first (the next pages in list order, wrapping round, so every page is linked from the
 * same number of pages), then the next pages of the other groups. Never the page itself.
 */
export function morePages(page: WallpaperPageData, count = 4): WallpaperPageData[] {
  const at = WALLPAPER_PAGES.findIndex((p) => p.slug === page.slug);
  const after = [...WALLPAPER_PAGES.slice(at + 1), ...WALLPAPER_PAGES.slice(0, at)];
  const same = after.filter((p) => p.group === page.group);
  const rest = after.filter((p) => p.group !== page.group);
  return [...same, ...rest].slice(0, count);
}

/** schema.org ImageObject for one downloadable wallpaper. */
export function imageObject(page: WallpaperPageData, img: WallpaperImage) {
  return {
    '@type': 'ImageObject',
    '@id': `${imageUrl(img.file)}#image`,
    contentUrl: imageUrl(img.file),
    url: imageUrl(img.file),
    thumbnailUrl: imageUrl(img.preview),
    name: `${page.name}: iPhone wallpaper, ${styleLabel(img)}`,
    description: imageAlt(page, img),
    caption: imageAlt(page, img),
    width: { '@type': 'QuantitativeValue', value: img.width, unitCode: 'E37' },
    height: { '@type': 'QuantitativeValue', value: img.height, unitCode: 'E37' },
    encodingFormat: 'image/jpeg',
    contentSize: `${Math.round(img.bytes / 1024)} KB`,
    inLanguage: img.text === 'en' ? 'en' : img.text === 'ar' ? 'ar' : ['ar', 'en'],
    creator: { '@type': 'Organization', name: 'QuranWall', url: SITE },
    creditText: 'Arabic: Tanzil Project (tanzil.net), CC BY 3.0. Translation: Saheeh International. Image: QuranWall.',
    copyrightNotice: 'Arabic text: Tanzil Project, Creative Commons Attribution 3.0. Translation: Saheeh International.',
    representativeOfPage: false,
    isPartOf: { '@id': `${pageUrl(page.slug)}#webpage` },
  };
}
