import { useMemo, type CSSProperties } from 'react';
import { SHOWCASE_VERSES, type ShowcaseVerse } from '../../data/showcaseVerses';
import Wallpaper, { type WallpaperVariant } from './Wallpaper';
import { referenceOf, refDir } from './QuranWidget';
import { useLayers } from './utils';
import FadeLayer from './FadeLayer';
import { HomeBar, LockButtons, LockClock, POINT, StatusBar, u } from './ios';
import en from '../../data/i18n/en/home.json';
import { useCopy } from '../../i18n/LangContext';
import { useMockupEdition } from '../../i18n/verses';

type Props = {
  verse?: ShowcaseVerse;
  wallpaper?: WallpaperVariant;
  /**
   * Which text the mockup carries: the Arabic or the translation. (The app's Show setting, since 1.4, can also draw the
   * Arabic with the translation underneath; the site's phone art shows the ayah once.)
   */
  edition?: Edition | 'both';
  /**
   * The home hero's phone layout: the ayah larger and close under the clock, so all of it is on the first screen.
   */
  compact?: boolean;
  /** The date line (default: the language file's). */
  date?: string;
  /** Text colour (the user picks one in the app). Default: gold for Arabic, white for a translation. */
  accent?: string;
  /** Translation face: the verse serif (default) or the page sans. */
  serif?: boolean;
  /** Reference line override (blog verse figures pass "Quran 13:28"); default: surah name and ayah number. */
  reference?: string;
  /** The picture alone, as the app previews it: date and clock, nothing else of iOS. */
  preview?: boolean;
  className?: string;
};

export type Edition = 'arabic' | 'translation';

const GOLD = '#E3C46B';
const shadow = '0 0.25cqw 1.4cqw rgba(0,0,0,0.4)';

/** The phone Lock Screen as the app sets it: clock, then the ayah (Arabic or a translation) and its reference. */
export default function LockScreen({ verse = SHOWCASE_VERSES[0], wallpaper = 'night', edition: editionProp = 'translation', accent, serif = true, reference, compact = false, preview = false, date, className = '' }: Props) {
  const t = useCopy('home', en).app;
  // 'both' = the Arabic with the translation underneath (the app's Show: Both); the Arabic site has the Arabic only.
  const single = useMockupEdition(editionProp === 'both' ? 'translation' : editionProp);
  const edition = editionProp === 'both' && single !== 'arabic' ? 'both' : single;
  const text = useMemo(() => ({ verse, edition, accent }), [verse, edition, accent]);
  const verseLayers = useLayers(text);
  const wallLayers = useLayers(wallpaper);

  const textStyle: CSSProperties = { textShadow: shadow };

  return (
    <div className={`absolute inset-0 overflow-hidden text-white ${className}`} style={{ containerType: 'inline-size' }}>
      <div className="absolute inset-0" style={{ ['--u' as string]: POINT }}>
      {wallLayers.map((l) => (
        <FadeLayer key={l.id} show initiallyVisible={l.id === 0} seconds={0.9} className="absolute inset-0">
          <Wallpaper variant={l.value} moon={!reference} />
        </FadeLayer>
      ))}
      {!preview && <StatusBar time={false} />}
      <LockClock date={date ?? t.lockDate} className="ls-clock" />

      {/* the ayah, as the app sets it under the clock */}
      <div className="absolute inset-x-0" style={{ top: u(compact ? 220 : 248), padding: '0 7cqw' }}>
        {verseLayers.map((l, i) => {
          const latest = i === verseLayers.length - 1;
          return (
            <FadeLayer
              key={l.id}
              show={latest}
              initiallyVisible={l.id === 0}
              seconds={0.9}
              ariaHidden={!latest}
              className={`${l.id === 0 ? 'ls-verse ' : ''}absolute inset-x-0 flex flex-col items-center text-center`}
              style={{ padding: '0 7cqw', ...textStyle }}
            >
              {l.value.edition !== 'translation' && (
                <p lang="ar" dir="rtl" className="font-quran" style={{ fontSize: compact ? '11.5cqw' : '8.4cqw', lineHeight: compact ? 1.6 : 1.75, color: l.value.accent ?? GOLD, marginBottom: l.value.edition === 'both' ? '3.2cqw' : undefined }}>
                  {l.value.verse.arabic}
                </p>
              )}
              {l.value.edition !== 'arabic' && (
                <p className={`${serif ? 'font-serif' : 'font-sans'} font-medium`} style={{ fontSize: '5.6cqw', lineHeight: compact ? 1.35 : 1.4, color: l.value.accent ?? 'rgba(255,255,255,0.96)' }}>
                  {l.value.verse.translation}
                </p>
              )}
              {/* the app draws the reference in the text colour at 78 %; on an Arabic edition it is the Arabic surah name in
                  the same Arabic face (Amiri Quran) at 0.78 x the verse size (WallpaperRenderer.referenceFontScale) */}
              {l.value.edition === 'arabic' ? (
                <p
                  {...refDir(true)}
                  className="font-quran"
                  style={{ marginTop: compact ? '-0.6cqw' : '2cqw', fontSize: compact ? '8cqw' : '6.55cqw', lineHeight: 1.6, color: l.value.accent ?? GOLD, opacity: 0.78 }}
                >
                  {referenceOf(l.value.verse, true)}
                </p>
              ) : (
                <p className="font-semibold" style={{ marginTop: compact ? '0.2cqw' : '4cqw', fontSize: '4.4cqw', color: l.value.accent ?? '#fff', opacity: 0.78 }}>
                  {reference ?? referenceOf(l.value.verse)}
                </p>
              )}
            </FadeLayer>
          );
        })}
      </div>

      {!preview && <LockButtons />}
      {!preview && <HomeBar lock />}
      </div>
    </div>
  );
}
