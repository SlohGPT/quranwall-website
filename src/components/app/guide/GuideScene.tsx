import type { ReactNode } from 'react';
import PhoneFrame from '../../mockup/PhoneFrame';
import { PLAIN, type, u } from '../kit';
import { appData } from '../data';
import { LockScreenReal, lookSrc } from '../LockWall';
import { alpha, CSS, DAY, Finger, Line, NIGHT, Page, type Tone } from './ui';
import { centered, near, Stage, Wallpaper } from './phone';
import { AddSheet, DailySteps, Gallery, Question, Switches } from './apple';
import Tour from './tour';

/*
 * The set-up and help screens of QuranWall 3.0 as pictures, drawn after the app's Swift code (SetupGuide/, Support/). English,
 * an island iPhone on iOS 27. Each stands on the moment the app's film rests on when motion is off; only the finger presses.
 */
export type SceneId = 'look' | 'add' | 'allow' | 'there' | 'lock' | 'always-on' | 'another' | 'daily-switch' | 'tour';

const sample = () => appData('en').ayah('2:152');

// In the order of the app's suggested pictures; the first one is chosen.
const THUMBS = [lookSrc(18), lookSrc(15), '/app/photo-new-crescent.webp', '/app/photo-medina-blue-hour.webp', '/app/photo-the-white-dome.webp'];

/** The little pictures to choose from, and "Leave room for widgets". */
function LookStrip({ tone }: { tone: Tone }) {
  const tile = { width: u(44), height: u(66), borderRadius: u(11), flex: 'none' } as const;
  return (
    <div className="flex flex-col items-center" style={{ gap: u(10) }}>
      <div className="flex" style={{ gap: u(10), padding: `${u(4)} 0` }}>
        <span className="grid place-items-center" style={{ ...tile, background: alpha(tone.accent, 0.1), color: tone.accent }}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ width: u(23), height: u(23) }}>
            <path d="M13 5H5a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-6M4 17l4.500-4.500 5 5M13 15l2.500-2.500L19 16M18 2v7M14.500 5.500h7" />
          </svg>
        </span>
        <span style={{ ...tile, background: 'linear-gradient(#5B3FB8,#2A1F5C)' }} />
        {THUMBS.map((src, i) => (
          <span key={src} className="relative" style={tile}>
            <img src={src} alt="" width={44} height={66} decoding="async" className="h-full w-full object-cover" style={{ borderRadius: u(11) }} />
            {i === 0 && <span className="absolute" style={{ inset: u(-4), borderRadius: u(14), border: `${u(2.5)} solid ${tone.accent}` }} />}
          </span>
        ))}
      </div>
      <div className="flex items-center" style={{ gap: u(8), height: u(30) }}>
        <span style={{ width: u(21), height: u(21), borderRadius: '50%', border: `${u(1.8)} solid ${alpha(tone.accent, 0.45)}` }} />
        <span style={{ ...type(15, 500, 20, PLAIN), color: tone.soft }}>Leave room for widgets</span>
      </div>
    </div>
  );
}

function scene(id: SceneId): ReactNode {
  const ayah = sample();
  const picture = <Wallpaper ayah={ayah} />;
  switch (id) {
    case 'lock':
      return <LockScreenReal ayah={ayah} look={18} date="Mon, Dec 28" />;
    case 'tour':
      return <Tour ayah={ayah} />;
    case 'look': {
      const room = 400;
      const scale = Math.min((402 * 0.74) / 428, centered(room).scale * 1.3, Math.max(centered(room).scale, (room - 4 - 72) / (0.8 * 900)));
      return (
        <Page tone={DAY} header={{ help: true, step: 1 }} title={['Pick your look']}
          words={<Line tone={DAY} lines={['Your words stay. Only the picture changes.']} />}
          foot={{ tone: DAY, button: 'Looks good', later: true, extra: <LookStrip tone={DAY} /> }}>
          <Stage top={200} room={room} shot={{ scale, top: 4 }}>{picture}</Stage>
        </Page>
      );
    }
    case 'add':
      return (
        <Page tone={DAY} header={{ back: true, help: true, step: 2 }} title={['Add the shortcut']}
          words={(
            <>
              <div style={type(17, 600, 20.3, PLAIN)}>
                <p>1. Tap “Add Shortcut”.</p>
                <p style={{ marginTop: u(7) }}>2. Tap “QuranWall”, top left.</p>
              </div>
              <p className="whitespace-nowrap" style={{ ...type(15, 500, 18, PLAIN), color: DAY.soft, paddingTop: u(3) }}>Asked about one you already have? Tap “Cancel”.</p>
            </>
          )}
          foot={{ tone: DAY, button: 'Add it', later: true }}>
          <Stage top={254} room={472} shot={centered(472)}>
            {picture}
            <AddSheet />
            <Finger x={341.7} y={833} />
          </Stage>
        </Page>
      );
    case 'allow':
      return (
        <Page tone={DAY} header={{ back: true, help: true, step: 3 }} title={['Tap “Allow” each time']}
          words={<Line tone={DAY} lines={['Your iPhone asks at the top.']} />}
          foot={{ tone: DAY, button: 'Put it on my Lock Screen', later: true }}>
          <Stage top={200} room={526} shot={{ scale: near(526), top: 6 }}>
            {picture}
            <Question />
            <Finger x={349.7} y={198.5} />
          </Stage>
        </Page>
      );
    case 'there':
      return (
        <Page tone={NIGHT} header={{ step: 5 }} title={['There it is']}
          words={<Line tone={NIGHT} lines={['With you every time you look.']} />}
          foot={{ tone: NIGHT, button: 'Continue' }}>
          <Stage top={200} room={560} shot={centered(560)} glow={NIGHT.accent}>{picture}</Stage>
        </Page>
      );
    case 'another':
      return (
        <Page tone={NIGHT} header={{ back: true, step: 4 }} title={['Another Lock Screen is', 'in front']}
          words={<Line tone={NIGHT} lines={['Lock. Hold the screen. Swipe to yours. Tap.', 'Messages in the way? Pull down once more.']} />}
          foot={{ tone: NIGHT, button: 'I did it', quiet: ['Write to Karol', 'All answers'], caption: 'I\'m Karol, I built QuranWall.', later: true }}>
          <Stage top={258} room={388} shot={centered(388)}>
            <Gallery theirs={picture} />
            {/* lower than in the app (489), so that it never lies on the words */}
            <Finger x={169} y={600} />
          </Stage>
        </Page>
      );
    case 'always-on':
      return (
        <Page tone={NIGHT} header={{ help: true, step: 5 }} title={['Keep it sharp while', 'it rests']}
          words={<Line tone={NIGHT} lines={['Settings\u00A0› Display & Brightness\u00A0›', 'Always On Display', '“Show Wallpaper” on', '“Blur Wallpaper Photo” off']} />}
          foot={{ tone: NIGHT, button: 'Done', quiet: ['Skip'] }}>
          <Stage top={298} room={428} shot={{ scale: near(428), top: 6 }}>
            {picture}
            <Switches />
            <Finger x={348} y={293} />
          </Stage>
        </Page>
      );
    case 'daily-switch': {
      const room = 523;
      const scale = 402 / 388;
      return (
        <Page tone={NIGHT} header={{ help: true, step: 5 }} title={['A new ayah every day?']}
          words={<p style={type(20, 600, 24, PLAIN)}>3. Switch on “Enabled”.</p>}
          foot={{ tone: NIGHT, button: 'Switch it on', quiet: ['Not now'] }}>
          <Stage top={203} room={room} fadeTop={34} shot={{ scale, top: Math.min(12, room * 0.66 - (13 + 346) * scale) }}>
            {picture}
            <DailySteps />
            <Finger x={341} y={346} scale={0.68} />
          </Stage>
        </Page>
      );
    }
  }
}

/** A whole iPhone with that screen. Its size comes from the parent's width. */
export default function GuideScene({ id }: { id: SceneId }) {
  return (
    <PhoneFrame>
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <div aria-hidden="true" className="absolute inset-0 select-none">
        {scene(id)}
      </div>
    </PhoneFrame>
  );
}
