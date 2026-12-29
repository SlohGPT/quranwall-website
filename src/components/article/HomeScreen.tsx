import type { ReactNode } from 'react';
import { Glass, HomeBar, StatusBar, u } from '../app/kit';
import PhoneFrame from '../mockup/PhoneFrame';
import QuranWidget from '../mockup/QuranWidget';
import type { ShowcaseVerse } from '../../data/showcaseVerses';
import { useToday } from '../../lib/today';

/*
 * The Home Screen of the articles: the medium widget over a full set of icons, each drawn whole on a 64 x 64 field in iOS' way
 * (no labels, as with large icons). Decoration: the parent hides it from readers.
 */
const FONT = "-apple-system, 'SF Pro Display', system-ui, sans-serif";
const turns = (n: number) => Array.from({ length: n }, (_, i) => (i * 360) / n);

const ICONS: Record<string, [from: string, to: string, picture: ReactNode]> = {
  notes: ['#fff', '#f6f5f1', (
    <>
      <path d="M0 0h64v18H0z" fill="#fdca2e" />
      <path d="M0 18h64" stroke="#d9a514" strokeWidth=".8" />
      <path d="M4 22.5h57" stroke="#b9b7b0" strokeWidth="1.8" strokeLinecap="round" strokeDasharray="0 3.75" />
      <path d="M0 36h64M0 50h64" stroke="#cfcdc6" strokeWidth="1.3" />
    </>
  )],
  maps: ['#f3efe4', '#e9e4d6', (
    <>
      <path d="M0 0h27L12 30 0 34z" fill="#a8dd94" />
      <path d="M40 64l8-22 16-7v29z" fill="#a8dd94" />
      <path d="M64 0v14L49 0z" fill="#8fd0f5" />
      <path d="M-4 47 68 19" stroke="#fff" strokeWidth="11" />
      <path d="M-4 47 68 19" stroke="#ffd257" strokeWidth="7" />
      <path d="M22 70 38-6" stroke="#fff" strokeWidth="12" />
      <path d="M22 70 38-6" stroke="#3d8bfd" strokeWidth="8" />
      <circle cx="30" cy="33" r="13.5" fill="#fff" />
      <circle cx="30" cy="33" r="11.5" fill="#1273f3" />
      <path d="m30 25 6 14.5-6-3-6 3z" fill="#fff" />
    </>
  )],
  camera: ['#e9e9ee', '#b9b9c0', (
    <>
      <path d="M22 20.5l2.6-4.2A3 3 0 0 1 27.2 15h9.6a3 3 0 0 1 2.6 1.3l2.6 4.2h7a5 5 0 0 1 5 5V44a5 5 0 0 1-5 5H15a5 5 0 0 1-5-5V25.5a5 5 0 0 1 5-5z" fill="#2b2b2f" />
      <circle cx="32" cy="34" r="10.5" fill="none" stroke="#d6d6dc" strokeWidth="2.2" />
      <circle cx="32" cy="34" r="6.2" fill="none" stroke="#d6d6dc" strokeWidth="1.6" />
      <circle cx="47.5" cy="26.5" r="1.9" fill="#ffcc00" />
    </>
  )],
  books: ['#ffad33', '#f97b0a', (
    <path d="M30.7 19.5C25.5 15.4 17.5 14.6 10.5 16v29.5c7-1.3 15-.5 20.2 3.5zM33.3 19.5C38.5 15.4 46.5 14.6 53.5 16v29.5c-7-1.3-15-.5-20.2 3.5z" fill="#fff" />
  )],
  health: ['#fff', '#fff', (
    <path d="M42 33.5C33.5 27.5 29.5 23.6 29.5 18.7c0-4 3-6.9 6.7-6.9 2.4 0 4.5 1.2 5.8 3.2 1.3-2 3.4-3.2 5.8-3.2 3.7 0 6.7 2.9 6.7 6.9 0 4.9-4 8.8-12.5 14.8z" fill="#ff2d62" />
  )],
  settings: ['#dcdce1', '#8f8f96', (
    <g fill="none" stroke="#3a3a3f">
      {turns(24).map((a) => <path key={a} d="M32 9.5v5" strokeWidth="2.9" transform={`rotate(${a} 32 32)`} />)}
      <circle cx="32" cy="32" r="17" strokeWidth="3.2" />
      <circle cx="32" cy="32" r="6" strokeWidth="2.6" />
      {[0, 120, 240].map((a) => <path key={a} d="M32 26V16" strokeWidth="3" transform={`rotate(${a} 32 32)`} />)}
    </g>
  )],
  phone: ['#67e36f', '#1cb82f', (
    <path transform="translate(11.5 11.5) scale(1.71)" d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" fill="#fff" />
  )],
  mail: ['#5ac4fb', '#1a72ef', (
    <>
      <rect x="9.5" y="17.5" width="45" height="30" rx="5" fill="#fff" />
      <path d="m11.5 20 17.2 15.2a5 5 0 0 0 6.6 0L52.5 20M11.5 45.5 25 32.5M52.5 45.5 39 32.5" fill="none" stroke="#2b86f3" strokeWidth="1.9" />
    </>
  )],
  messages: ['#67e36f', '#1cb82f', (
    <path d="M32 13.5c-12.4 0-22 7.7-22 17.3 0 5.7 3.4 10.7 8.7 13.8-.3 2.6-1.7 5-3.7 6.7 4 .1 7.6-1.4 10.2-3.8 2.2.4 4.4.6 6.8.6 12.4 0 22-7.7 22-17.3S44.4 13.5 32 13.5z" fill="#fff" />
  )],
  music: ['#fd6079', '#f9203a', (
    <path d="M45.5 13.2v27c0 4-2.7 6.6-6.7 7.3-3.3.6-5.6-1.2-5.6-3.9 0-2.9 2.2-4.5 5.3-5.2l2.2-.5c1.2-.3 1.6-.8 1.6-1.9V23.2l-15.4 3.3v18.2c0 4-2.7 6.6-6.7 7.3-3.3.6-5.6-1.2-5.6-3.9 0-2.9 2.2-4.5 5.3-5.2l2.2-.5c1.2-.3 1.6-.8 1.6-1.9V19.2c0-1.4.7-2.2 2.1-2.5l17.3-3.7c1.5-.3 2.4-.4 2.4.2z" fill="#fff" />
  )],
};

/** Weekday and day, the same as on the Lock Screens beside it ("Tue Dec 29"). */
function Calendar() {
  const [weekday = '', , day = ''] = useToday().split(' ');
  return (
    <g textAnchor="middle" fontFamily={FONT}>
      <text x="32" y="17.5" fontSize="10.5" fontWeight="600" fill="#ff3b30">{weekday.toUpperCase()}</text>
      <text x="32" y="51" fontSize="37" fontWeight="300" letterSpacing="-1" fill="#111">{day}</text>
    </g>
  );
}

function Icon({ name }: { name: string }) {
  const box = { width: u(64), height: u(64), borderRadius: u(15.5) };
  if (name === 'quranwall') return <img src="/icon-app-180.png" alt="" width={180} height={180} loading="lazy" decoding="async" style={box} />;
  const [from, to, picture] = name === 'calendar' ? ['#fff', '#fff', <Calendar key="c" />] : ICONS[name];
  return (
    <span className="block overflow-hidden" style={{ ...box, background: `linear-gradient(${from},${to})` }}>
      <svg viewBox="0 0 64 64" className="block h-full w-full">{picture}</svg>
    </span>
  );
}

const APPS = ['calendar', 'notes', 'maps', 'camera', 'books', 'quranwall', 'health', 'settings'];
const DOCK = ['phone', 'mail', 'messages', 'music'];

export default function HomeScreen({ verse, wall }: { verse: ShowcaseVerse; wall: string }) {
  return (
    <PhoneFrame>
      <Glass dir="ltr">
        <img src={wall} alt="" width={860} height={1869} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" />
        <StatusBar />
        <div className="absolute" style={{ top: u(78), left: u(24), right: u(24) }}>
          <QuranWidget size="medium" verse={verse} />
        </div>
        <div className="absolute grid grid-cols-4 justify-items-center" style={{ top: u(278), left: u(16), right: u(16), rowGap: u(26) }}>
          {APPS.map((n) => <Icon key={n} name={n} />)}
        </div>
        <div className="absolute flex items-center justify-around" style={{ left: u(14), right: u(14), bottom: u(22), height: u(94), borderRadius: u(34), background: 'rgba(255,255,255,.26)' }}>
          {DOCK.map((n) => <Icon key={n} name={n} />)}
        </div>
        <HomeBar />
      </Glass>
    </PhoneFrame>
  );
}
