import { useEffect, useMemo, useRef, useState } from 'react';
import PhoneFrame from '../mockup/PhoneFrame';
import { useLang } from '../../i18n/LangContext';
import { useToday } from '../../lib/today';
import { appData, type AppLang, type DemoAyah } from './data';
import AppScreen from './AppScreen';
import { LOOKS, LockScreenReal, lookSrc, WIDE_LOOKS, type Look } from './LockWall';

export type DemoCopy = { region: string; lock: string; preview: string; date: string; look: string; lookNames: string[]; again: string };

/*
 * QuranWall to try on the page: the left phone is the app and answers to taps, the right phone is the Lock Screen that takes the
 * ayah. On a narrow page there is one phone: after "Make It Mine" the Lock Screen comes down over the app, as on an iPhone.
 * Nothing is stored or sent. First render is the same on the server.
 */
const CSS = `
.demo{--W:min(80vw,20.5rem);display:flex;flex-direction:column;align-items:center;gap:1.25rem}
.demo-app{width:var(--W);position:relative;z-index:2}
.demo-lock{display:none}
.demo-cover{position:absolute;inset:0;z-index:40;transform:translateY(-102%);visibility:hidden;transition:transform .55s cubic-bezier(.3,.9,.3,1),visibility 0s .55s}
.demo-cover[data-down=true]{transform:none;visibility:visible;transition:transform .55s cubic-bezier(.3,.9,.3,1)}
@media (min-width:768px){
  .demo{--W:clamp(15rem,26vw,20rem);display:grid;grid-template-columns:auto auto;align-items:center;column-gap:calc(var(--W)*.09);row-gap:0}
  .demo-app{grid-row:1 / span 2}
  .demo-lock{display:block;width:calc(var(--W)*.86);align-self:end}
  .demo{justify-content:center}
  .demo-looks{align-self:start;margin-top:1.25rem}
  .demo-cover{display:none}
}
@media (prefers-reduced-motion:reduce){.demo-cover{transition:none!important}}
`;

export default function AppDemo({ copy }: { copy: DemoCopy }) {
  const date = useToday(copy.date);
  const lang = useLang().code as AppLang;
  const d = useMemo(() => appData(lang), [lang]);
  const [set, setSet] = useState<DemoAyah>(() => d.ayah('2:152'));
  const [look, setLook] = useState<Look | 20>(18);
  const [down, setDown] = useState(false);
  const [justSet, setJustSet] = useState(false);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const take = (a: DemoAyah) => {
    setSet(a);
    setJustSet(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setDown(true), 900);
  };

  return (
    <div className="demo" role="group" aria-label={copy.region}>
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <div className="demo-app">
        <PhoneFrame>
          <AppScreen d={d} date={date} look={look} set={set} onSet={take} justSet={justSet} previewLabel={copy.preview} />
          <button type="button" className="demo-cover" data-down={down} aria-label={`${copy.again} (${set.ref})`} onClick={() => setDown(false)}>
            <LockScreenReal ayah={set} look={look} date={date} />
          </button>
        </PhoneFrame>
      </div>
      <div className="demo-lock" role="img" aria-label={`${copy.lock}: ${set.ref}`}>
        <PhoneFrame><LockScreenReal ayah={set} src={look === 15 ? lookSrc(15) : `/app/scenes/iw_${look}.webp`} date={date} /></PhoneFrame>
      </div>
      <div className="demo-looks">
        <p id="demo-look" className="text-center text-sm font-semibold text-white/70">{copy.look}</p>
        <div role="group" aria-labelledby="demo-look" className="mt-3 flex justify-center gap-2 px-1 pb-2 pt-1">
          {[...LOOKS, WIDE_LOOKS[3]].map((l, i) => (
            <button key={l} type="button" aria-label={copy.lookNames[i] ?? d.l('Twin Minarets')} aria-pressed={look === l} onClick={() => setLook(l)}
              className={`app-press h-[62px] w-[44px] overflow-hidden rounded-[11px] ${l === 15 ? 'on-phone' : l === 20 ? 'on-wide' : ''} ${look === l ? 'ring-2 ring-brand ring-offset-2 ring-offset-surface' : 'opacity-80'}`}>
              <img src={lookSrc(l)} alt="" width={44} height={62} loading={l === 20 ? 'lazy' : undefined} className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
