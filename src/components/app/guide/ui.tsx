import type { CSSProperties, ReactNode } from 'react';
import { C, Glass, HomeBar, PLAIN, StatusBar, type, u } from '../kit';

/*
 * The guide's own page (SetupGuide/GuideView.swift): header, words, the drawn phone's room, the buttons. All sizes are points of
 * a 402 x 874 screen. Nothing here can be focused or tapped: these are pictures.
 */
export type Tone = { bg: string; ink: string; soft: string; accent: string; onAccent: string; dark: boolean };

/** GuideStyle.quranWall (QuranWallGuide.swift): day is the light onboarding, night the app's indigo and gold. */
export const DAY: Tone = { bg: '#FCFAF7', ink: '#131226', soft: '#6B697A', accent: '#5B3FC2', onAccent: '#fff', dark: false };
export const NIGHT: Tone = { bg: C.ground, ink: '#F7F4EB', soft: '#B8B4CC', accent: C.gold, onAccent: C.ink, dark: true };

export const alpha = (hex: string, a: number) => `${hex}${Math.round(a * 255).toString(16).padStart(2, '0')}`;

export const at = (x: number, y: number, w?: number, h?: number): CSSProperties => ({
  position: 'absolute', left: u(x), top: u(y), width: w === undefined ? undefined : u(w), height: h === undefined ? undefined : u(h),
});

/** A box whose middle is at x, y. */
export const mid = (x: number, y: number, w: number, h: number): CSSProperties => at(x - w / 2, y - h / 2, w, h);

export const CSS = `
@keyframes qwgPress{0%,55%,100%{transform:scale(1)}68%,80%{transform:scale(.8)}}
.qwg-finger{animation:qwgPress 2.4s ease-in-out infinite}
@media (prefers-reduced-motion:reduce){.qwg-finger{animation:none}}
`;

/** The fingertip of the guide: 62 points in the drawn phone. */
export function Finger({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <div style={{ ...mid(x, y, 62, 62), transform: scale === 1 ? undefined : `scale(${scale})`, zIndex: 20 }}>
      <div className="qwg-finger h-full w-full" style={{
        borderRadius: '50%', background: 'radial-gradient(circle closest-side,rgba(250,250,250,.92),rgba(219,219,219,.7))',
        boxShadow: `inset 0 0 0 ${u(1.5)} rgba(0,0,0,.16), 0 ${u(9)} ${u(14)} rgba(0,0,0,.4)`,
      }} />
    </div>
  );
}

export type Header = { back?: boolean; help?: boolean; step: number };

function Round({ tone, x, children }: { tone: Tone; x: number; children: ReactNode }) {
  return <div className="grid place-items-center" style={{ ...mid(x, 86, 38, 38), borderRadius: '50%', background: alpha(tone.accent, 0.11), color: tone.accent }}>{children}</div>;
}

export type FootProps = { tone: Tone; button: string; quiet?: string[]; caption?: string; later?: boolean; extra?: ReactNode };

function Foot({ tone, button, quiet, caption, later, extra }: FootProps) {
  const small = { ...type(15, 600, 20), color: tone.soft, minHeight: u(34) };
  return (
    <div className="absolute inset-x-0 flex flex-col" style={{ bottom: u(34), padding: `${u(10)} ${u(24)} ${quiet || later ? 0 : u(12)}`, gap: u(12) }}>
      {extra}
      <div className="flex items-center justify-center text-center" style={{ ...type(18, 700, 23), minHeight: u(58), borderRadius: u(18), background: tone.accent, color: tone.onAccent }}>{button}</div>
      {quiet && (
        <div className="flex items-center justify-center" style={{ gap: u(22), height: u(34) }}>
          {quiet.map((q) => <span key={q} className="flex items-center whitespace-nowrap" style={small}>{q}</span>)}
        </div>
      )}
      {caption && <p className="text-center" style={{ ...type(13, 500, 16), color: tone.soft, paddingBottom: u(6) }}>{caption}</p>}
      {later && <span className="flex items-center justify-center" style={small}>Later</span>}
    </div>
  );
}

/** One page of the guide. `children` is the stage with the drawn phone. */
export function Page({ tone, header, title, words, foot, children }: {
  tone: Tone; header: Header; title: string[]; words: ReactNode; foot: FootProps; children: ReactNode;
}) {
  return (
    <Glass dir="ltr" style={{ background: tone.bg, color: tone.ink }}>
      {children}
      <StatusBar dark={!tone.dark} />
      {header.back && (
        <Round tone={tone} x={36}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" style={{ width: u(17), height: u(17) }}><path d="M15 4.5 7.5 12l7.5 7.5" /></svg>
        </Round>
      )}
      <div className="overflow-hidden" style={{ ...at(153, 84, 96, 4), borderRadius: u(2), background: alpha(tone.accent, 0.16) }}>
        <div className="h-full" style={{ width: u((96 * header.step) / 5), borderRadius: u(2), background: tone.accent }} />
      </div>
      {header.help && <Round tone={tone} x={366}><span style={type(19, 700, 22)}>?</span></Round>}
      <div className="absolute inset-x-0 flex flex-col items-center text-center" style={{ top: u(118), padding: `0 ${u(26)}`, gap: u(7) }}>
        <p style={{ ...type(32, 700, 38), color: tone.ink }}>
          {title.map((t) => <span key={t} className="block whitespace-nowrap">{t}</span>)}
        </p>
        {words}
      </div>
      <Foot {...foot} />
      <HomeBar color={tone.dark ? '#fff' : '#000'} />
    </Glass>
  );
}

/** The sentence under the title: each entry is a line of its own. */
export function Line({ tone, lines }: { tone: Tone; lines: string[] }) {
  return (
    <p style={{ ...type(17, 500, 20.3, PLAIN), color: tone.soft }}>
      {lines.map((l) => <span key={l} className="block whitespace-nowrap">{l}</span>)}
    </p>
  );
}
