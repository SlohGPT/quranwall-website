import type { CSSProperties, ReactNode } from 'react';
import { PLAIN, type, u } from '../kit';
import { alpha, at, mid } from './ui';
import { Clock } from './phone';

/*
 * Apple's own screens as the guide draws them (GuideAppleSheets, GuideSettingsWay, GuideDailyScreens), light mode, iOS 27.
 * The words are Apple's English ones (GuideAppleWords).
 */
const BLUE = '#0088FF';
const QUIET = '#8C8C93';
const GROUND = '#F2F2F7';
const TILE = ['#9E66DE', '#7D4ABA'] as const;
const NAME = 'QuranWall Lock Screen';
const ink = (a: number) => `rgba(0,0,0,${a})`;
const sys = (size: number, weight = 400, line = Math.round(size * 1.22)) => type(size, weight, line, PLAIN);
const APP_ICON = '/icon-app-96.webp';

function Sym({ size, children, weight = 2, style }: { size: number; children: ReactNode; weight?: number; style?: CSSProperties }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={weight} strokeLinecap="round" strokeLinejoin="round" style={{ width: u(size), height: u(size), flex: 'none', ...style }}>
      {children}
    </svg>
  );
}

/** The two layers Apple puts on a shortcut. */
function Glyph({ scale = 1 }: { scale?: number }) {
  return (
    <svg viewBox="0 0 28 30" style={{ width: u(28 * scale), height: u(30 * scale), flex: 'none' }}>
      <path d="M14 11.5 27 19.5 14 27.5 1 19.5Z" fill="#fff" opacity=".62" stroke="#fff" strokeWidth="2" strokeLinejoin="round" />
      <path d="M14 2 27 10 14 18 1 10Z" fill="#fff" stroke="#fff" strokeWidth="2" strokeLinejoin="round" />
    </svg>
  );
}

function Tile({ x, y, w, dots, busy }: { x: number; y: number; w: number; dots?: boolean; busy?: boolean }) {
  return (
    <div style={{ ...at(x, y, w, 112), borderRadius: u(26), background: `linear-gradient(${TILE[0]},${TILE[1]})`, color: '#fff', boxShadow: dots ? `0 ${u(10)} ${u(18)} ${alpha(TILE[1], 0.22)}` : undefined }}>
      <span style={at(15, 12)}><Glyph /></span>
      {dots && <span className="grid place-items-center" style={{ ...at(w - 43, 12, 28, 28), borderRadius: '50%', background: 'rgba(255,255,255,.2)', ...sys(14, 800, 6) }}>•••</span>}
      {busy && (
        <svg viewBox="0 0 30 30" style={at(w - 44, 14, 30, 30)}>
          <circle cx="15" cy="15" r="15" fill="rgba(255,255,255,.22)" />
          <rect x="9.5" y="9.5" width="11" height="11" rx="2.5" fill="#fff" />
          <path d="M15 1.5a13.500 13.500 0 0 1 6.600 1.700" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      )}
      <p className="absolute" style={{ left: u(15), bottom: u(12), ...sys(17, 600, 21) }}><span className="block">QuranWall</span><span className="block">Lock Screen</span></p>
    </div>
  );
}

/** The page the link opens in Shortcuts, over their Lock Screen, with the way back beside the clock. */
export function AddSheet() {
  const word = { ...sys(17, 500), height: u(44), borderRadius: u(22), background: '#fcfcfc', boxShadow: `inset 0 0 0 ${u(0.7)} ${ink(0.1)}`, padding: `0 ${u(16)}` };
  const detail = (y: number, fill: string, symbol: ReactNode, text: string) => (
    <div className="flex items-center" style={{ ...at(24, y, 354, 29), gap: u(12) }}>
      <span className="grid place-items-center text-white" style={{ width: u(29), height: u(29), borderRadius: u(8), background: fill }}><Sym size={18}>{symbol}</Sym></span>
      <span style={sys(17)}>{text}</span>
    </div>
  );
  return (
    <div className="absolute inset-0" style={{ color: '#000' }}>
      <div style={{ ...at(0, 62, 402, 872), borderRadius: u(38), background: GROUND, boxShadow: `0 0 ${u(24)} rgba(0,0,0,.18)` }} />
      <span className="flex items-center" style={{ ...at(16, 78), ...word }}>Cancel</span>
      <span className="absolute flex items-center" style={{ right: u(16), top: u(78), ...word }}>Report</span>
      <p className="absolute inset-x-0 text-center whitespace-nowrap" style={{ top: u(130), ...sys(28, 700, 34) }}>{NAME}</p>
      <p className="absolute inset-x-0 text-center" style={{ top: u(174), ...sys(17), color: QUIET }}>Shared Dec 28, 2026</p>
      <Tile x={116} y={375} w={170} dots />
      <p style={{ ...at(24, 649), ...sys(17, 600, 21), color: QUIET }}>About This Shortcut</p>
      {detail(685, '#1f1f1f', <><rect x="7" y="6" width="10" height="12" rx="3" /><path d="M9 6V2.500h6V6M9 18v3.500h6V18" /></>, 'Appears on Apple Watch')}
      {detail(729, BLUE, <><rect x="6" y="2" width="12" height="20" rx="3" /><rect x="9.500" y="11" width="5" height="4" rx="1" /><path d="M10.500 11V9.800a1.500 1.500 0 0 1 3 0V11" /></>, 'Can Run When Locked')}
      <div className="flex items-center justify-center text-white" style={{ ...at(24, 788, 354, 50), borderRadius: u(25), background: BLUE, gap: u(9), ...sys(17, 600) }}>
        <svg viewBox="0 0 24 24" style={{ width: u(20), height: u(20) }}><circle cx="12" cy="12" r="11" fill="#fff" /><path d="M12 6.500v11M6.500 12h11" stroke={BLUE} strokeWidth="2.400" strokeLinecap="round" /></svg>
        Add Shortcut
      </div>
      <span className="flex items-center" style={{ ...at(10, 31), height: u(22), padding: `0 ${u(7)}`, gap: u(3), ...sys(13, 600) }}>
        <svg viewBox="0 0 10 10" style={{ width: u(9), height: u(9) }}><path d="M8.500 0v10L0 5Z" fill="currentColor" /></svg>
        QuranWall
      </span>
    </div>
  );
}

/** The first of the two questions at the top, over Shortcuts' list. */
export function Question() {
  const rest = (x: number, y: number) => (
    <div key={`${x}-${y}`} style={{ ...at(x, y, 179.5, 112), borderRadius: u(26), background: ink(0.05) }}>
      <span style={{ ...at(15, 15, 27, 27), borderRadius: u(7), background: ink(0.08) }} />
      <span style={{ ...at(15, 86, 96, 11), borderRadius: u(6), background: ink(0.08) }} />
    </div>
  );
  const pill = (x: number, fill: string, color: string, text: string) => (
    <span className="flex items-center justify-center" style={{ ...at(x, 84, 172, 53), borderRadius: u(27), background: fill, color, ...sys(17.5, 500) }}>{text}</span>
  );
  return (
    <div className="absolute inset-0 bg-white" style={{ color: '#000' }}>
      <Tile x={16} y={172} w={179.5} busy />
      {rest(206.5, 172)}
      {[1, 2, 3, 4, 5].flatMap((i) => [rest(16, 172 + i * 124), rest(206.5, 172 + i * 124)])}
      <div style={{ ...at(8, 64, 386, 151), borderRadius: u(40), background: '#f9f9f9', boxShadow: `inset 0 0 0 ${u(0.8)} ${ink(0.14)}, 0 ${u(12)} ${u(26)} rgba(0,0,0,.14)` }}>
        <span className="absolute inset-0" style={{ borderRadius: u(40), background: `radial-gradient(70% 75% at 0% 100%,${alpha(TILE[0], 0.34)},${alpha(TILE[0], 0)})` }} />
        <p className="absolute inset-x-0 flex flex-col justify-center text-center" style={{ top: u(18), height: u(56), ...sys(18.5, 400, 22) }}>
          <span className="whitespace-nowrap">Allow “{NAME}” to run</span>
          <span className="whitespace-nowrap">actions from “QuranWall”?</span>
        </p>
        {pill(15, ink(0.11), '#000', 'Don’t Allow')}
        {pill(199, BLUE, '#fff', 'Allow')}
      </div>
    </div>
  );
}

/** Some other picture: evening hills. */
function Hills() {
  return (
    <svg viewBox="0 0 402 874" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
      <defs><linearGradient id="qwg-sky" x1="0" y1="0" x2="0" y2="612" gradientUnits="userSpaceOnUse"><stop stopColor="#6B99B3" /><stop offset="1" stopColor="#E0CCAD" /></linearGradient></defs>
      <rect width="402" height="874" fill="url(#qwg-sky)" />
      <circle cx="283.400" cy="445" r="34" fill="#FFF2D1" />
      <ellipse cx="382" cy="926" rx="382" ry="437" fill="#70949C" />
      <ellipse cx="100" cy="1014" rx="362" ry="437" fill="#476E7A" />
      <ellipse cx="362" cy="1127" rx="402" ry="437" fill="#2B4A59" />
    </svg>
  );
}

/** A held Lock Screen, swiped to theirs: hold, swipe, tap. `theirs` is their picture. */
export function Gallery({ theirs }: { theirs: ReactNode }) {
  const card = (dx: number, scale: number, children: ReactNode) => (
    <div className="overflow-hidden" style={{ ...at(dx, 0, 402, 874), borderRadius: u(52), border: `${u(2)} solid rgba(255,255,255,.28)`, transform: `scale(${scale})` }}>{children}</div>
  );
  return (
    <div className="absolute inset-0" style={{ background: '#121212' }}>
      {card(-301.5, 0.679, <><Hills /><Clock /></>)}
      {card(0, 0.679, theirs)}
      <p className="absolute inset-x-0 text-center" style={{ top: u(88), ...sys(15.5, 500, 20) }}>PHOTOS</p>
      <span className="flex items-center justify-center" style={{ ...mid(201, 690.5, 92, 31), gap: u(5), borderRadius: u(16), background: 'rgba(255,255,255,.2)', border: `${u(0.7)} solid rgba(255,255,255,.3)`, ...sys(14, 600) }}>
        <Sym size={13} weight={2.6}><path d="M10 14a4 4 0 0 0 6 .4l3-3a4 4 0 0 0-5.700-5.700L12 7M14 10a4 4 0 0 0-6-.4l-3 3a4 4 0 0 0 5.700 5.700L12 17" /></Sym>
        Focus
      </span>
      {[0, 1, 2].map((i) => <span key={i} style={{ ...mid(183.5 + i * 17.5, 766, 7.5, 7.5), borderRadius: '50%', background: `rgba(255,255,255,${i === 1 ? 1 : 0.45})` }} />)}
      <span className="grid place-items-center" style={{ ...mid(340.5, 812, 50, 50), borderRadius: '50%', background: '#212121', border: `${u(0.7)} solid rgba(255,255,255,.12)` }}>
        <Sym size={24}><path d="M12 4v16M4 12h16" /></Sym>
      </span>
      <span className="flex items-center justify-center" style={{ ...mid(201, 812, 187, 50), borderRadius: u(25), background: '#1f1f1f', border: `${u(0.7)} solid rgba(255,255,255,.12)`, opacity: 0.6, ...sys(18, 600) }}>Customize</span>
    </div>
  );
}

function Switch({ x, y, off }: { x: number; y: number; off?: string }) {
  return (
    <span style={{ ...at(x, y, 62, 30), borderRadius: u(15), background: off ?? '#33C759' }}>
      <span style={{ ...at(off ? 3 : 23, 2.5, 36, 25), borderRadius: u(13), background: '#fff' }} />
    </span>
  );
}

/** Settings › Display & Brightness › Always On Display. Show Wallpaper stays on, Blur Wallpaper Photo has just been switched off. */
export function Switches() {
  const row = (y: number, name: string, strong: boolean, off?: string) => (
    <div style={{ ...at(0, y, 366, 58), opacity: strong ? 1 : 0.38 }}>
      <span className="absolute whitespace-nowrap" style={{ left: u(20), top: u(17), ...sys(19, 400, 23) }}>{name}</span>
      <Switch x={284} y={14} off={off} />
    </div>
  );
  const card = (y: number, h: number, children: ReactNode) => <div className="overflow-hidden" style={{ ...at(18, y, 366, h), borderRadius: u(26), background: '#fff' }}>{children}</div>;
  return (
    <div className="absolute inset-0" style={{ background: GROUND, color: '#000' }}>
      <p className="absolute inset-x-0 text-center" style={{ top: u(75), ...sys(20, 600, 24) }}>Always On Display</p>
      <p style={{ ...at(40, 149), ...sys(18, 600, 22), color: QUIET }}>Customize</p>
      {card(180, 174, <>{row(0, 'Show Wallpaper', true)}{row(58, 'Blur Wallpaper Photo', true, '#D9D9DE')}{row(116, 'Show Notifications', false)}</>)}
      {card(388, 58, row(0, 'Always On Display', false))}
    </div>
  );
}

/** Shortcuts: the shortcut's steps with the daily time open behind its blue arrow, "Enabled" just switched on. */
export function DailySteps() {
  const round: CSSProperties = { borderRadius: u(22), background: '#F6F6FA', boxShadow: `inset 0 0 0 ${u(0.7)} ${ink(0.14)}` };
  const cross = (
    <span className="grid flex-none place-items-center text-white" style={{ width: u(22), height: u(22), borderRadius: '50%', background: ink(0.14) }}>
      <Sym size={11} weight={3.4}><path d="m5 5 14 14M19 5 5 19" /></Sym>
    </span>
  );
  const row = (i: number, name: string, value: ReactNode) => {
    const y = 102.6 + i * 44.4;
    return (
      <div key={name}>
        {i > 0 && <span style={{ ...at(0, y, 370, 0.6), background: ink(0.07) }} />}
        <span style={{ ...at(15, y + 12), ...sys(17, 400, 21) }}>{name}</span>
        <span className="absolute flex items-center justify-end" style={{ right: u(15), top: u(y + 7), height: u(30), color: BLUE, ...sys(17, 400, 21) }}>{value}</span>
      </div>
    );
  };
  const step = (y: number, icon: ReactNode, words: ReactNode) => (
    <div className="flex items-center" style={{ ...at(16, y, 370, 55), gap: u(11), padding: `0 ${u(16)}`, borderRadius: u(28), background: '#fff', boxShadow: `0 ${u(2)} ${u(5)} rgba(0,0,0,.035)` }}>
      <span className="grid flex-none place-items-center overflow-hidden" style={{ width: u(23), height: u(23), borderRadius: u(5.5) }}>{icon}</span>
      {words}
      <span className="flex-1" />
      {cross}
    </div>
  );
  const bar = (share: number) => <span style={{ width: u(230 * share), height: u(13), borderRadius: u(7), background: ink(0.11) }} />;
  const appIcon = <img src={APP_ICON} alt="" className="h-full w-full" />;
  const flower = (
    <span className="grid h-full w-full place-items-center" style={{ background: '#33ABDB' }}>
      <Sym size={18} weight={1.4} style={{ color: '#fff' }}>{[0, 45, 90, 135].map((d) => <ellipse key={d} cx="12" cy="12" rx="4.500" ry="11" transform={`rotate(${d} 12 12)`} />)}</Sym>
    </span>
  );
  return (
    <div className="absolute inset-0" style={{ background: GROUND, color: '#000' }}>
      {/* the time, not saved as an automation yet: a dashed box */}
      <div style={at(16, 132, 370, 236)}>
        <svg viewBox="0 0 370 236" className="absolute inset-0 h-full w-full"><rect x=".85" y=".85" width="368.300" height="234.300" rx="25" fill="none" stroke={ink(0.17)} strokeWidth="1.700" strokeDasharray="7 5" /></svg>
        <div className="flex items-center" style={{ ...at(10, 10, 350, 36.6), gap: u(6), padding: `0 ${u(11)}`, borderRadius: u(19), background: ink(0.065), color: ink(0.9) }}>
          <Sym size={17}><circle cx="11" cy="11" r="8" /><path d="M11 6.500V11l3 2M16 16l5 5M21 16l-5 5" /></Sym>
          <span style={sys(13, 400, 16)}>Automation is turned off</span>
        </div>
        <div className="flex items-center" style={{ ...at(0, 46.6, 370, 54.4), gap: u(8), padding: `0 ${u(16)}` }}>
          <svg viewBox="0 0 24 24" style={{ width: u(19), height: u(19), marginInline: u(2), marginRight: u(5.5) }}><circle cx="12" cy="12" r="11" fill="#FF8C29" /><path d="M12 6v6.500H7.500" fill="none" stroke="#fff" strokeWidth="2.200" strokeLinecap="round" strokeLinejoin="round" /></svg>
          <span style={sys(20, 400, 24)}>At</span>
          <span className="flex items-center whitespace-nowrap" style={{ height: u(27.5), padding: `0 ${u(7)}`, borderRadius: u(8), background: alpha(BLUE, 0.1), color: BLUE, ...sys(20, 400, 24) }}>6:00 AM</span>
          <Sym size={23} weight={1.7} style={{ color: BLUE, marginLeft: u(3) }}><circle cx="12" cy="12" r="11" /><path d="m7 10 5 5 5-5" /></Sym>
          <span className="flex-1" />
          {cross}
        </div>
        <span style={{ ...at(0, 101, 370, 2), background: ink(0.09) }} />
        {row(0, 'Event', 'Time of Day')}
        {row(1, 'Repeat', 'Every Day')}
        {row(2, 'Enabled', null)}
        <Switch x={293} y={198.6} />
      </div>
      {step(388.6, appIcon, <span className="whitespace-nowrap" style={sys(20, 400, 24)}>Create QuranWall Wallpaper</span>)}
      {step(464.2, flower, bar(0.62))}
      <span style={{ ...at(200.2, 519.2, 1.6, 10.5), background: ink(0.35) }} />
      {step(529.7, appIcon, bar(0.5))}
      <span style={{ ...at(200.2, 584.7, 1.6, 10.5), background: ink(0.35) }} />
      {step(595.2, <span className="h-full w-full" style={{ background: ink(0.4) }} />, bar(0.7))}
      {/* tools */}
      <div style={{ ...at(20, 710, 362, 144), ...round, borderRadius: u(40), boxShadow: `inset 0 0 0 ${u(0.7)} ${ink(0.13)}, 0 ${u(5)} ${u(14)} rgba(0,0,0,.1)` }}>
        <div className="flex items-center justify-between" style={{ ...at(20, 20, 322, 43), padding: `0 ${u(15)}`, borderRadius: u(22), background: ink(0.1) }}>
          <Sym size={19} weight={2.4}><circle cx="10" cy="10" r="7" /><path d="m15 15 6 6" /></Sym>
          <Sym size={20}><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5.500 11a6.500 6.500 0 0 0 13 0M12 17.500V21" /></Sym>
        </div>
        <div className="flex items-center justify-between" style={{ ...at(34, 80, 294, 30) }}>
          <Sym size={22} style={{ opacity: 0.25 }}><path d="M8 5 3.500 9.500 8 14M3.500 9.500H15a5 5 0 0 1 0 10h-4" /></Sym>
          <Sym size={22} style={{ opacity: 0.25 }}><path d="m16 5 4.500 4.500L16 14M20.500 9.500H9a5 5 0 0 0 0 10h4" /></Sym>
          <Sym size={22}><circle cx="12" cy="12" r="9.500" /><path d="M12 11v6M12 7.500v.1" /></Sym>
          <Sym size={22}><path d="M12 15V3M8 6.500 12 2.500l4 4M8 10H5.500v11h13V10H16" /></Sym>
          <Sym size={20}><path d="M6 4v16l14-8Z" fill="currentColor" /></Sym>
        </div>
      </div>
      {/* header */}
      <span className="grid place-items-center" style={{ ...at(20, 62, 44, 44), ...round }}><Sym size={21} weight={2.6}><path d="M15 4.500 7.500 12l7.500 7.500" /></Sym></span>
      <div className="flex items-center justify-center" style={{ ...at(72, 62, 258, 44), gap: u(6) }}>
        <span className="grid flex-none place-items-center" style={{ width: u(24), height: u(24), borderRadius: u(6.5), background: `linear-gradient(${TILE[0]},${TILE[1]})` }}><Glyph scale={0.62} /></span>
        <span className="whitespace-nowrap" style={sys(17, 600, 21)}>{NAME}</span>
        <span className="grid flex-none place-items-center" style={{ width: u(17.5), height: u(17.5), borderRadius: '50%', background: ink(0.1), color: ink(0.55) }}><Sym size={11} weight={3.6}><path d="m5 9 7 7 7-7" /></Sym></span>
      </div>
      <span className="grid place-items-center" style={{ ...at(338, 62, 44, 44), ...round }}>
        <Sym size={25} weight={1.5}>{[0, 60, 120].map((d) => <rect key={d} x="6" y="3" width="12" height="18" rx="6" transform={`rotate(${d} 12 12)`} />)}</Sym>
      </span>
      {/* the clock of the status bar */}
      <div className="flex items-center" style={{ ...at(0, 5, 402, 54), padding: `0 ${u(44)}`, gap: u(8) }}>
        <span style={sys(17, 600, 22)}>9:41</span>
        <span className="flex-1" />
        <svg viewBox="0 0 17 12" style={{ width: u(17), height: u(12) }}><path d="M8.500 2.400c2.400 0 4.500.9 6.100 2.400l1.200-1.200A10.400 10.400 0 0 0 8.500.7C5.700.7 3.100 1.800 1.200 3.600l1.200 1.200a8.800 8.800 0 0 1 6.100-2.400Zm0 3.900c1.3 0 2.500.5 3.400 1.300l1.200-1.200a6.600 6.600 0 0 0-9.200 0l1.200 1.200c.9-.8 2.100-1.3 3.400-1.300Zm2.100 2.600L8.500 11 6.400 8.900a3 3 0 0 1 4.200 0Z" /></svg>
        <svg viewBox="0 0 27 13" style={{ width: u(27), height: u(13) }}><rect x=".5" y=".5" width="23" height="12" rx="3.800" fill="none" stroke="#000" strokeOpacity=".4" /><rect x="2" y="2" width="20" height="9" rx="2.500" /><path d="M25 4.500v4c.8-.3 1.3-1.1 1.3-2s-.5-1.7-1.3-2Z" fillOpacity=".5" /></svg>
      </div>
    </div>
  );
}
