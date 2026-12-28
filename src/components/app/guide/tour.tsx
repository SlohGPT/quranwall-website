import { C, Glass, HomeBar, Icon, PLAIN, Speaker, StatusBar, type, u } from '../kit';
import type { DemoAyah } from '../data';
import { at } from './ui';

/*
 * The first step of the look around after buying (Support/QuranWallTour.swift, SoftTour.swift): Home, a veil in the app's own
 * ground, the ayah and "Change your ayah" left bright, the button lifted so that the words stand free under it.
 */
export default function Tour({ ayah }: { ayah: DemoAyah }) {
  return (
    <Glass dir="ltr" style={{ background: C.ground }}>
      <p style={{ ...at(16, 120), ...type(34, 700, 41) }}>QuranWall</p>
      {/* the light: everything outside is veiled */}
      <span style={{ ...at(10, 164, 382, 484), borderRadius: u(22), boxShadow: `0 0 0 ${u(900)} rgba(25,23,56,.982)` }} />
      <div className="absolute inset-x-0" style={{ top: u(192), padding: `0 ${u(20)}` }}>
        <p style={type(17, 400, 22, PLAIN)}>{ayah.text ?? ayah.arabic}</p>
        <p className="flex items-center" style={{ ...type(13, 400, 18, PLAIN), color: C.soft, marginTop: u(9), gap: u(12) }}>{ayah.ref}<Speaker /></p>
        <span className="block" style={{ height: 1, marginTop: u(25), background: 'rgba(255,255,255,.12)' }} />
        <p className="flex items-center justify-center text-center" style={{ ...type(15, 600, 20), color: C.soft, minHeight: u(44), marginTop: u(15), gap: u(9) }}>
          <span className="whitespace-nowrap">It is set. Swipe down from the top and look.</span>
          <span className="grid flex-none place-items-center" style={{ ...type(12, 800, 12), width: u(24), height: u(24), borderRadius: '50%', background: 'rgba(217,185,104,.14)', color: C.gold }}>?</span>
        </p>
      </div>
      <div className="flex items-center" style={{ ...at(16, 580, 370, 58), gap: u(10), padding: `0 ${u(20)}`, borderRadius: u(18), background: C.gold, color: C.ink }}>
        <Icon name="book" size={25} />
        <span className="flex-1" style={type(20, 700, 24)}>Change your ayah</span>
        <Icon name="chevron" size={17} weight={3} style={{ opacity: 0.6 }} />
      </div>

      <p style={{ position: 'absolute', right: u(24), top: u(73), ...type(17, 600, 22), color: 'rgba(255,255,255,.72)' }}>Skip</p>
      <div className="absolute inset-x-0 flex flex-col items-center text-center" style={{ bottom: u(34), gap: u(20) }}>
        <div className="flex flex-col" style={{ gap: u(12), padding: `0 ${u(32)}` }}>
          <p style={type(34, 700, 41)}>Your ayah lives here.</p>
          <p style={{ ...type(19, 400, 23, PLAIN), color: 'rgba(255,255,255,.72)' }}>New ayah? Tap here.</p>
        </div>
        <div className="flex" style={{ gap: u(8) }}>
          {[0, 1, 2].map((i) => <span key={i} style={{ width: u(i ? 8 : 22), height: u(8), borderRadius: u(4), background: i ? 'rgba(255,255,255,.3)' : C.gold }} />)}
        </div>
        <div className="self-stretch" style={{ padding: `0 ${u(24)}` }}>
          <div className="flex items-center justify-center" style={{ ...type(18, 600, 23), height: u(56), borderRadius: u(18), background: C.gold, color: C.ink }}>Next</div>
        </div>
      </div>
      <StatusBar />
      <HomeBar />
    </Glass>
  );
}
