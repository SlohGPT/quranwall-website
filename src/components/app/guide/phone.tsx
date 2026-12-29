import type { ReactNode } from 'react';
import { HomeBar, Island, LockButtons, LockClock } from '../../mockup/ios';
import { u } from '../kit';
import { lookSrc, Words } from '../LockWall';
import type { DemoAyah } from '../data';
import { at, mid } from './ui';

/*
 * The iPhone drawn inside the guide's pages (SetupGuide/GuidePhone.swift): an island iPhone on iOS 27. The camera sums are the
 * app's own: the body is 428 x 900, the screen 402 x 874 sits in it at 0.93.
 */
const BODY = { w: 428, h: 900 };
export const whole = (room: number) => Math.min((room - 8) / BODY.h, (402 * 0.86) / BODY.w);
export const near = (room: number) => Math.min((402 * 0.9) / BODY.w, whole(room) * 1.6);
export const centered = (room: number) => ({ scale: whole(room), top: (room - BODY.h * whole(room)) / 2 });

/** `top`, `room`: where the page leaves room for the phone. `shot`: the camera. */
export function Stage({ top, room, shot, fadeTop = 104, glow, children }: {
  top: number; room: number; shot: { scale: number; top: number }; fadeTop?: number; glow?: string; children: ReactNode;
}) {
  const { scale } = shot;
  const below = shot.top + BODY.h * scale > room + 1;
  const above = shot.top < -1;
  const part = Math.min(1, room / 260);
  const k = 0.93 * scale;
  const screenTop = shot.top + scale * (BODY.h / 2 - (874 * 0.93) / 2);
  const from = top - 12;
  const height = room + 12 + (below ? 0 : 90);
  const mask = `linear-gradient(to bottom, transparent 0, ${above ? `transparent ${u(12)}, #000 ${u(12 + fadeTop * part)}` : `#000 ${u(12)}`}`
    + `${below ? `, #000 calc(100% - ${u(72 * part)}), transparent 100%` : ''})`;
  return (
    <>
      {glow && (
        <div style={{ ...mid(201, top + shot.top + (BODY.h * scale) / 2, BODY.w * scale, BODY.h * scale), borderRadius: u(70 * scale), background: glow, filter: `blur(${u(38)})`, transform: 'scale(1.06)', opacity: 0.42 }} />
      )}
      <div style={{ ...at(0, from, 402, height), maskImage: mask, WebkitMaskImage: mask }}>
        <div style={{ ...at(201 - 201 * k, screenTop + 12, 402 * k, 874 * k), containerType: 'inline-size' }}>
          <div className="absolute inset-0" style={{ ['--u' as string]: 'calc(100cqw / 402)' }}>
            {/* side buttons */}
            {([[-23, 112, 38], [-23, 178, 93], [-23, 282, 103], [419, 220, 119]] as const).map(([x, y, h]) => (
              <span key={y} style={{ ...at(x, y, 6, h), borderRadius: u(2), background: '#55565a' }} />
            ))}
            {/* metal rim and black glass edge */}
            <span style={{ ...at(-19.2, -18, 440.4, 910), borderRadius: u(68), background: 'linear-gradient(135deg,#9d9d9d,#4c4c4c 35%,#66675f 65%,#7a7a7a)', boxShadow: `0 ${u(22)} ${u(34)} rgba(0,0,0,.26)` }} />
            <span style={{ ...at(-13, -12, 428, 898), borderRadius: u(61), background: '#101110' }} />
            <div className="overflow-hidden" style={{ ...at(0, 0, 402, 874), borderRadius: u(49), background: '#000', color: '#fff', clipPath: `inset(0 round ${u(49)})` }}>
              {children}
              <Island />
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

/** iOS writes the day short. */
export const Clock = () => <LockClock date="Mon Dec 28" />;

/** Their picture with the clock: what every page's phone shows behind. */
export function Wallpaper({ ayah }: { ayah: DemoAyah }) {
  return (
    <div className="absolute inset-0" style={{ background: '#1a1a1a' }}>
      <img src={lookSrc(18)} alt="" width={720} height={1564} decoding="async" className="absolute inset-0 h-full w-full object-cover" />
      <Words ayah={ayah} />
      <Clock />
      <LockButtons />
      <HomeBar lock />
    </div>
  );
}
