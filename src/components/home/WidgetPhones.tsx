import type { ReactNode } from 'react';
import { BookOpen, Calendar, Camera, Heart, Mail, MessageCircle, Music, Navigation, Phone, Settings } from 'lucide-react';
import type { ShowcaseVerse } from '../../data/showcaseVerses';
import { useMockupEdition } from '../../i18n/verses';
import { useToday } from '../../lib/today';
import { Glass, HomeBar, PLAIN, StatusBar, type, u } from '../app/kit';
import { LockScreenReal, photoSrc } from '../app/LockWall';
import PhoneFrame from '../mockup/PhoneFrame';
import QuranWidget, { Crescent, referenceOf, refDir } from '../mockup/QuranWidget';

/*
 * The two places of the widget, each on a real framed phone: the Home Screen with the medium widget and the Lock Screen
 * with the two rectangular widgets under the clock ("QuranWall Ayah" shows the words only, "QuranWall Logo" the name and
 * the reference: QuranWallWidget.swift). App tiles are generic glyphs in iOS colours, no brand logos; no labels, as with
 * iOS' large icons. Decorative: the parent carries the label.
 */
const GLYPH = { width: u(32), height: u(32) };
const down = (a: string, b: string) => `linear-gradient(180deg,${a},${b})`;
const GREEN = down('#65E06F', '#1DB532');
const TILES: [string, string, ReactNode][] = [
  ['calendar', '#fff', <Calendar style={GLYPH} color="#FF3B30" strokeWidth={1.9} />],
  ['notes', down('#FFD60A 27%', '#fff 27%'), null],
  ['maps', down('#C2F2B0', '#8CDB82'), <Navigation style={GLYPH} color="#0A84FF" fill="#0A84FF" strokeWidth={1.6} />],
  ['camera', down('#E5E5EA', '#AEAEB2'), <Camera style={GLYPH} color="#2c2c2e" strokeWidth={1.8} />],
  ['books', down('#FFB340', '#FF9500'), <BookOpen style={GLYPH} color="#fff" strokeWidth={1.9} />],
  ['quranwall', '#120b2e', <img src="/icon-app-96.webp" alt="" width={96} height={96} loading="lazy" decoding="async" className="h-full w-full" />],
  ['health', '#fff', <Heart style={GLYPH} color="#FF2D55" fill="#FF2D55" strokeWidth={1.6} />],
  ['settings', down('#B4B4B9', '#6E6E73'), <Settings style={GLYPH} color="#2c2c2e" strokeWidth={1.9} />],
];
const DOCK: [string, string, ReactNode][] = [
  ['phone', GREEN, <Phone style={GLYPH} color="#fff" fill="#fff" strokeWidth={1.6} />],
  ['mail', down('#5AC8FA', '#1E7CF2'), <Mail style={GLYPH} color="#fff" strokeWidth={1.9} />],
  ['messages', GREEN, <MessageCircle style={GLYPH} color="#fff" fill="#fff" strokeWidth={1.6} />],
  ['music', down('#FF5E7A', '#FA233B'), <Music style={GLYPH} color="#fff" strokeWidth={2} />],
];

function AppTiles({ tiles }: { tiles: typeof TILES }) {
  return tiles.map(([id, background, glyph]) => (
    <span key={id} className="grid place-items-center overflow-hidden" style={{ width: u(64), height: u(64), borderRadius: u(15), background }}>
      {glyph}
    </span>
  ));
}

export function HomeWidgetPhone({ verse }: { verse: ShowcaseVerse }) {
  return (
    <PhoneFrame>
      <Glass dir="ltr">
        <img src={photoSrc('13')} alt="" width={720} height={1564} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-black/10" />
        <StatusBar />
        <div className="absolute" style={{ top: u(78), left: u(24), right: u(24) }}>
          <QuranWidget size="medium" verse={verse} />
        </div>
        <div className="absolute grid grid-cols-4 justify-items-center" style={{ top: u(278), left: u(16), right: u(16), rowGap: u(26) }}>
          <AppTiles tiles={TILES} />
        </div>
        <div className="absolute flex items-center justify-around" style={{ left: u(14), right: u(14), bottom: u(22), height: u(94), borderRadius: u(34), background: 'rgba(255,255,255,.26)' }}>
          <AppTiles tiles={DOCK} />
        </div>
        <HomeBar />
      </Glass>
    </PhoneFrame>
  );
}

export function LockWidgetPhone({ verse }: { verse: ShowcaseVerse }) {
  const date = useToday();
  const arabic = useMockupEdition('translation') === 'arabic';
  return (
    <PhoneFrame>
      <LockScreenReal src={photoSrc('13')} date={date}>
        <div className="absolute inset-0 bg-gradient-to-b from-transparent from-[18%] via-black/55 via-[30%] to-transparent to-[46%]" />
        <div className="absolute grid grid-cols-2 items-center" style={{ top: u(236), left: u(34), right: u(34), columnGap: u(14), color: '#fff' }}>
          <p {...(arabic ? { lang: 'ar', dir: 'rtl' } : {})} className={arabic ? 'font-quran' : ''} style={arabic ? { fontSize: u(17), lineHeight: 1.8 } : type(13, 600, 17, PLAIN)}>
            {arabic ? verse.arabic : verse.translation}
          </p>
          <div className="flex flex-col items-center" style={{ gap: u(6) }}>
            <span className="flex items-center" style={{ ...type(17, 700, 22, PLAIN), gap: u(6) }}>
              <Crescent width={u(18)} height={u(24)} color="#fff" />
              QuranWall
            </span>
            <span {...refDir(arabic)} style={{ ...type(13, 600, 17, PLAIN), opacity: 0.8 }}>{referenceOf(verse, arabic)}</span>
          </div>
        </div>
      </LockScreenReal>
    </PhoneFrame>
  );
}
