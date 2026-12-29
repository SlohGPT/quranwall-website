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
    <figure className="qa-page">
      <p className="t">{section.title}</p>
      {section.basmala && (
        <p lang="ar" dir="rtl" className="bas" style={ARABIC_FONT}>
          {section.basmala}
        </p>
      )}
      <div className="rows">
        {section.rows.map((row) => (
          <blockquote key={row.n} cite={`https://quran.com/${surah}/${row.n}`}>
            <p lang="ar" dir="rtl" className="ar" style={ARABIC_FONT}>
              {row.arabic}
            </p>
            {row.transliteration && (
              <p lang="ar-Latn" className="la">
                {row.transliteration}
              </p>
            )}
            {row.translation && (
              <p lang={lang} dir="auto" className="tr font-serif">
                {displayAyah(row.translation, section.edition)}
              </p>
            )}
            {/* the number in its rosette; the surah's number is read out and copied, not shown */}
            {many && (
              <p className="n">
                <span className="qa-sr">{surah}:</span>
                {row.n}
              </p>
            )}
          </blockquote>
        ))}
      </div>
      <figcaption>
        {parts(t.source, { ref: section.ref })}{' '}
        <a href="https://tanzil.net" target="_blank" rel="noopener noreferrer">
          tanzil.net
        </a>
        {t.license}
        {hasTranslation && parts(t.translation, { name: section.editionName })}
        {hasTranslit && t.translit}
      </figcaption>
    </figure>
  );
}
