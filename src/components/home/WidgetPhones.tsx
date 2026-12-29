import type { ReactNode } from 'react';
import { BookOpen, Calendar, Camera, Heart, Mail, MessageCircle, Music, Navigation, Phone, Settings } from 'lucide-react';
import type { ShowcaseVerse } from '../../data/showcaseVerses';
import { Glass, HomeBar, StatusBar, u } from '../app/kit';
import { photoSrc } from '../app/LockWall';
import PhoneFrame from '../mockup/PhoneFrame';
import QuranWidget from '../mockup/QuranWidget';

/*
 * The Home Screen with the medium widget on a real framed phone (QuranWallWidget.swift). App tiles are generic glyphs in iOS
 * colours, no brand logos; no labels, as with iOS' large icons. Decorative: the parent carries the label.
 */
const GLYPH = { width: u(32), height: u(32) };
const down = (a: string, b: string) => `linear-gradient(180deg,${a},${b})`;
const GREEN = down('#65E06F', '#1DB532');
/** iOS' Notes: a pad with its yellow head, the row of holes and grey lines. */
const Notes = () => (
  <svg viewBox="0 0 64 64" className="h-full w-full" aria-hidden="true">
    <path d="M0 0h64v17.500H0z" fill="#FFD21F" />
    <path d="M0 17.500h64" stroke="#E0AC00" strokeWidth=".8" />
    <path d="M3.500 22.500h58" stroke="#B9B9BE" strokeWidth="1.700" strokeLinecap="round" strokeDasharray="0 3.800" />
    <path d="M0 33.500h64M0 43.500h64M0 53.500h64" stroke="#C9C9CE" strokeWidth="1.300" />
  </svg>
);
const TILES: [string, string, ReactNode][] = [
  ['calendar', '#fff', <Calendar style={GLYPH} color="#FF3B30" strokeWidth={1.9} />],
  ['notes', '#fff', <Notes />],
  ['maps', down('#C2F2B0', '#8CDB82'), <Navigation style={GLYPH} color="#0A84FF" fill="#0A84FF" strokeWidth={1.6} />],
  ['camera', down('#E5E5EA', '#AEAEB2'), <Camera style={GLYPH} color="#2c2c2e" strokeWidth={1.8} />],
  ['books', down('#FFB340', '#FF9500'), <BookOpen style={GLYPH} color="#fff" strokeWidth={1.9} />],
  ['quranwall', '#120b2e', <picture className="contents"><source className="hidden" media="(min-width:744px)" srcSet="/icon-app-224.webp" /><img src="/icon-app-96.webp" alt="" width={96} height={96} loading="lazy" decoding="async" className="h-full w-full" /></picture>],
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

export default function HomeWidgetPhone({ verse, src = photoSrc('13') }: { verse: ShowcaseVerse; src?: string }) {
  return (
    <PhoneFrame>
      <Glass dir="ltr">
        <img src={src} alt="" width={720} height={1564} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" />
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
