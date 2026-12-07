import type { BlogSection } from '../types/blog';
import en from '../data/i18n/en/article.json';
import { useCopy } from '../i18n/LangContext';
import { parts } from '../i18n/format';
import { displayAyah } from '../i18n/verses';

type Ayat = Extract<BlogSection, { type: 'ayat' }>;

/** The verse tool's full-coverage Amiri Quran subset (every character of the Tanzil text), so any ayah renders. */
const ARABIC_FONT = { fontFamily: "'Amiri Quran Tool', 'Amiri Quran', serif" };

/**
 * An ayah, or a run of ayahs: Arabic, the romanized line and one translation, with the sources named.
 *
 * Every word of the text comes from the post's data (the `rows`, written by scripts/ayah-data.mjs and checked on each
 * build): the Arabic is the Tanzil Uthmani text, the translation and romanized line are the QuranWall app's own.
 * A language twin of a post carries the same block with its own `edition`, so this component holds no verse text.
 * The block is a <figure> of <blockquote>s: quoted scripture, not the post's own prose.
 */
export default function AyatBlock({ section }: { section: Ayat }) {
  const surah = section.ref.split(':')[0];
  const many = section.rows.length > 1;
  const lang = section.edition.split('-')[0];
  const hasTranslit = section.rows.some((row) => row.transliteration);
  const hasTranslation = section.rows.some((row) => row.translation);
  const t = useCopy('article', en).ayat;
  return (
    <figure className="my-8 rounded-3xl border border-brand/25 bg-gradient-to-b from-surface-elevated to-surface-card px-4 py-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] sm:px-7 sm:py-8">
      <p className="text-center text-xs font-semibold uppercase tracking-[0.18em] text-brand sm:text-sm">{section.title}</p>
      {section.basmala && (
        <p lang="ar" dir="rtl" className="mt-5 text-center text-xl leading-[2.1] text-white/70 sm:text-2xl" style={ARABIC_FONT}>
          {section.basmala}
        </p>
      )}
      <div className={many ? 'mt-2 divide-y divide-white/10' : 'mt-2'}>
        {section.rows.map((row) => (
          <blockquote key={row.n} cite={`https://quran.com/${surah}/${row.n}`} className={many ? 'py-6 first:pt-4 last:pb-2' : 'pt-4'}>
            <p lang="ar" dir="rtl" className="break-words text-[1.55rem] leading-[2.15] text-white sm:text-[1.85rem]" style={ARABIC_FONT}>
              {row.arabic}
            </p>
            {row.transliteration && (
              <p lang="ar-Latn" className="mt-4 text-[16px] italic leading-[1.7] text-white/65 sm:text-[17px]">
                {row.transliteration}
              </p>
            )}
            {row.translation && (
              <p lang={lang} dir="auto" className="mt-3 font-serif text-[18px] leading-[1.65] text-white/90 sm:text-[19px]">
                {displayAyah(row.translation, section.edition)}
              </p>
            )}
            {many && (
              <p className="mt-3 text-[13px] font-semibold tracking-[0.08em] text-brand/80">
                {surah}:{row.n}
              </p>
            )}
          </blockquote>
        ))}
      </div>
      <figcaption className="mt-6 border-t border-white/10 pt-4 text-xs leading-relaxed text-white/50">
        {parts(t.source, { ref: section.ref })}{' '}
        <a href="https://tanzil.net" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-white/70">
          tanzil.net
        </a>
        {t.license}
        {hasTranslation && parts(t.translation, { name: section.editionName })}
        {hasTranslit && t.translit}
      </figcaption>
    </figure>
  );
}
