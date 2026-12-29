import { Helmet } from 'react-helmet-async';
import type { CSSProperties } from 'react';
import { useLang } from '../i18n/LangContext';
import { useToday } from '../lib/today';
import { appData, type AppLang } from './app/data';
import { LockScreenReal } from './app/LockWall';
import PhoneFrame from './mockup/PhoneFrame';

/*
 * The picture of the home page's first screen from 744 px up (tablets and computers). The rules are those of the App Store pictures: one real thing
 * (a brass lantern) that gives the light, the phone big and running off the bottom edge, three planes (ground, phone, lantern in
 * front of its edge), and the warm light seen on the phone's rim, its glass and the ground.
 * Layout and colours are in PC_CSS; sizes hang on --pw (width of the big phone) and --lw (width of the lantern).
 */
export const PC_CSS = `
.pc{display:none}
@media (min-width:744px){
  .hero{--beam:calc(var(--nav) + 1.5rem);--wide:min(var(--page),calc(100vw - 5rem));--ly:calc(var(--pw)*.17);--fy:calc(var(--ly) + var(--lw)*1.55);background:#1E1338}
  .hero > .absolute,.hero-phone{display:none}
  .hero > .container-main{max-width:var(--page);width:calc(100% - 5rem);padding-inline:0;overflow:visible;z-index:2;pointer-events:none}
  .hero-text > *{pointer-events:auto}
  .hero-proof{font-size:1rem;color:rgba(255,255,255,.78)}
  .hero-faces img{box-shadow:0 0 0 2px #33246f}
  .hero-h1{font-size:var(--fs);line-height:1.02;letter-spacing:-.035em}
  .hero-h1:lang(ar){line-height:1.25;letter-spacing:0}
  .hero-accent{color:#efcf8f}
  .hero-sub{color:rgba(255,255,255,.82)}

  .pc{display:block;position:absolute;inset:0;overflow:hidden;background:linear-gradient(#3c2b8a 0%,#352577 34%,#281a59 72%,#1E1338 100%)}
  .pc-in{position:absolute;inset:0;margin-inline:auto;max-width:var(--page);width:calc(100% - 5rem)}
  /* the lamp's light on the ground: gold, amber, rose, into the violet; gone before the bottom edge, where the next section starts */
  .pc-ground{position:absolute;width:calc(var(--pw)*3.9);height:calc(var(--pw)*3.9);inset-inline-end:calc(var(--end) + var(--pw) + var(--lw)*.2);top:calc(var(--pt) + var(--fy));translate:calc(var(--away)*50%) -50%;background:radial-gradient(closest-side,rgba(255,206,116,.98) 0,rgba(255,182,84,.9) 10%,rgba(246,146,62,.72) 19%,rgba(222,104,60,.53) 30%,rgba(182,74,88,.36) 43%,rgba(134,58,126,.24) 58%,rgba(98,50,146,.12) 75%,rgba(78,48,150,.04) 89%,rgba(70,46,150,0) 100%)}
  .pc-floor{position:absolute;inset:auto 0 0;height:34%;background:linear-gradient(rgba(30,19,56,0),rgba(30,19,56,.55) 55%,#1E1338)}
  .pc-grain{position:absolute;inset:0;background:url(/assets/phone-grain.png) 0 0/64px}

  .pc-phone{position:absolute;width:var(--pw);top:var(--pt);inset-inline-end:var(--end)}
  .pc-phone > div > .absolute.inset-0{box-shadow:inset 0 0 0 .22cqw rgba(255,255,255,.42),0 0 0 .1cqw rgba(0,0,0,.5)}
  .pc-shadow,.pc-glass,.pc-rim{position:absolute;pointer-events:none}
  /* the phone's shadow falls away from the lamp */
  .pc-shadow{inset:2% 0 0;border-radius:calc(var(--pw)*.1833);box-shadow:calc(var(--away)*var(--pw)*.05) calc(var(--pw)*.05) calc(var(--pw)*.08) rgba(11,6,38,.55),calc(var(--away)*var(--pw)*.2) calc(var(--pw)*.16) calc(var(--pw)*.26) rgba(11,6,38,.6)}
  .pc-glass{inset:1.77% 3.7%;border-radius:calc(var(--pw)*.1463);mix-blend-mode:screen;background:radial-gradient(calc(var(--pw)*.44) calc(var(--pw)*.66) at var(--side) var(--fy),rgba(255,184,92,.6),rgba(255,160,70,.2) 50%,rgba(255,160,70,0))}
  .pc-rim{inset:0;border-radius:calc(var(--pw)*.1833);padding:calc(var(--pw)*.0165);background:radial-gradient(calc(var(--pw)*.62) calc(var(--pw)*.98) at var(--side) var(--fy),#fff0cc 0,#ffd084 22%,rgba(255,168,72,.85) 48%,rgba(236,130,60,.4) 72%,rgba(236,130,60,0) 100%);-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask:linear-gradient(#000 0 0) content-box exclude,linear-gradient(#000 0 0)}

  /* The menu stands on a beam and the lantern hangs under it, so the chain never comes near a word, at any width, in any language. */
  .pc-beam{position:absolute;inset:0 0 auto;height:var(--beam);background:rgba(20,11,52,.3);box-shadow:inset 0 -1px 0 rgba(239,207,143,.26)}
  .pc-lantern{position:absolute;width:var(--lw);inset-inline-start:calc(var(--lw)*-.7);top:calc(var(--beam) - var(--pt));transform-origin:50% 0;--ly2:calc(var(--ly) + var(--pt) - var(--beam))}
  .pc-hook{position:absolute;left:50%;top:-1px;width:1.75rem;height:.5rem;margin-left:-.875rem;border-radius:0 0 .5rem .5rem;background:linear-gradient(90deg,#6d5426,#e9cb87 42%,#b18e4a 62%,#5e471f)}
  .pc-chain{position:absolute;left:43.5%;width:13%;top:.25rem;height:calc(var(--ly2) - .25rem + var(--lw)*.03);background:url(/app/hero/chain.webp) 50% 100%/100% auto repeat-y}
  .pc-brass{position:absolute;left:0;top:var(--ly2);width:100%;height:auto;aspect-ratio:700/1790;filter:drop-shadow(calc(var(--away)*var(--lw)*.07) calc(var(--lw)*.1) calc(var(--lw)*.09) rgba(11,6,38,.5))}
  .pc-flame{position:absolute;left:50%;top:calc(var(--ly2) + var(--lw)*1.55);width:calc(var(--lw)*2.2);height:calc(var(--lw)*2.6);translate:-50% -50%;mix-blend-mode:screen;background:radial-gradient(calc(var(--lw)*.52) calc(var(--lw)*.76) at 50% 50%,rgba(255,230,170,.9) 0,rgba(255,190,98,.5) 42%,rgba(255,170,76,.16) 74%,rgba(255,170,76,0) 100%)}
}

/*
 * Tablets held upright, and every window that is taller than wide: the text in the middle, the phone and its lantern under it.
 * The chain runs .71 of the phone's width beside the middle and the headline is never wider than 1.28 of it: they cannot meet.
 */
@media (min-width:744px) and (max-width:1023.98px),(min-width:744px) and (max-aspect-ratio:1/1){
  .hero{--fs:min(7.8vw,5rem,calc(min(100vw - 17rem,var(--pw)*1.28)/(var(--chars)*.485)));--pt:calc(var(--beam) + 17.5rem + var(--fs)*2.05);--pw:min(56vw,40rem);--lw:calc(var(--pw)*.4);--end:calc((100vw - 5rem - var(--pw))/2 + var(--lw)*.27)}
  .hero-fold{height:max(min(calc(var(--svh)*100),82rem),calc(var(--pt) + var(--pw)*1.25));min-height:0;padding:calc(var(--beam) + 1.25rem) 0 0}
  .hero-h1{margin-top:.25rem;white-space:nowrap}
  .hero-sub{margin-top:1rem;font-size:1.125rem;max-width:33rem}
  .hero-action{margin-top:1.75rem}
}

/*
 * Wide windows: text left, phone right. Everything grows with the window's width AND height: --pw, --fs and --btn are the smaller
 * of a share of the width and a share of the height, written for 1512 x 823 (a MacBook Pro 14).
 */
@media (min-width:1024px) and (min-aspect-ratio:1/1){
  .hero{--pw:min(34vw,calc(var(--svh)*57.5),44rem);--lw:calc(var(--pw)*.47);--pt:calc(var(--beam) + min(2.5vw,calc(var(--svh)*3)));--end:0px;--col:calc(var(--wide) - var(--pw) - var(--lw)*.78);--fs:min(5.6vw,calc(var(--svh)*10),7.75rem,calc(var(--col)/(var(--long)*.57)));--btn:clamp(3rem,min(3.7vw,calc(var(--svh)*6.8)),5.25rem)}
  .hero-fold{height:min(calc(var(--svh)*100),82rem,calc(var(--pt) + var(--pw)*1.9));min-height:0;flex-direction:row;align-items:center;padding:var(--beam) 0 .5rem}
  .hero-text{flex:none;width:var(--col);padding:0;text-align:start}
  .hero-text > .hero-proof{height:auto;font-size:calc(var(--btn)*.3)}
  .hero-faces img{width:calc(var(--btn)*.46);height:calc(var(--btn)*.46)}
  .hero-h1{margin:calc(var(--btn)*.26) 0 0 -.04em}
  .hero-h1:lang(ar){margin-left:0}
  .hero-accent{max-width:calc(var(--long)*.62em);text-wrap:balance}
  .hero-sub{font-size:max(1.0625rem,calc(var(--btn)*.37));line-height:1.5;margin:calc(var(--btn)*.38) 0 0;max-width:25em}
  .hero-action{margin-top:calc(var(--btn)*.52)}
  .hero-ctas,.hero-rating{justify-content:flex-start}
  .hero-ctas{gap:calc(var(--btn)*.28)}
  .hero .hero-ctas > a:first-child > img{height:var(--btn)}
  .hero .hero-ctas > a:last-child{height:var(--btn);padding-inline:calc(var(--btn)*.55);font-size:calc(var(--btn)*.33);border-radius:calc(var(--btn)*.22)}
  .hero .hero-rating{margin-top:calc(var(--btn)*.24);font-size:max(.875rem,calc(var(--btn)*.26));gap:.55em}
  .hero .hero-rating > svg{width:1.55em;height:1.55em}
  .hero .hero-rating > span:first-of-type :is(span:not(.absolute),svg){width:1.07em;height:1.07em}
}
@media (min-width:744px) and (prefers-reduced-motion:no-preference){
  @keyframes swing{0%{transform:rotate(1.2deg)}22%{transform:rotate(-.8deg)}44%{transform:rotate(.48deg)}64%{transform:rotate(-.24deg)}82%{transform:rotate(.09deg)}100%{transform:none}}
  .pc-lantern{animation:swing 7s cubic-bezier(.45,.05,.55,.95) both}
  .seen .pc-lantern{animation:none}
}
`;

const NONE = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';

/** The swinging lantern, drawn only from 744 px up: smaller screens never load the picture. */
function Lantern() {
  return (
    <div className="pc-lantern">
      <span className="pc-hook" />
      <span className="pc-chain" />
      <picture>
        <source media="(min-width:744px)" type="image/avif" srcSet="/app/hero/lantern.avif" />
        <source media="(min-width:744px)" srcSet="/app/hero/lantern.webp" />
        <img src={NONE} alt="" className="pc-brass" decoding="async" />
      </picture>
      <span className="pc-flame" />
    </div>
  );
}

export default function PcHero({ label }: { label: string }) {
  const { code, dir } = useLang();
  const date = useToday();
  const rtl = dir === 'rtl';
  // the side the light comes from, and the way the shadows fall
  const light = { '--away': rtl ? -1 : 1, '--side': rtl ? '100%' : '0%' } as CSSProperties;
  return (
    <div role="img" aria-label={label} className="pc" style={light}>
      <Helmet>
        {['lantern', 'lock-sunset'].map((f) => (
          <link key={f} rel="preload" as="image" type="image/avif" media="(min-width:744px)" href={`/app/hero/${f}.avif`} {...{ fetchpriority: 'high' }} />
        ))}
      </Helmet>
      <div className="pc-in"><span className="pc-ground" /></div>
      <span className="pc-floor" />
      <span className="pc-grain" />
      <span className="pc-beam" />
      <div className="pc-in">
        <div className="pc-phone">
          <span className="pc-shadow" />
          <PhoneFrame>
            {/* Turkish: its 85:14 carries words of 85:15 too, so another ayah, as in Features.tsx */}
            <LockScreenReal src="/app/hero/lock-sunset.webp" from={744} ayah={appData(code as AppLang).ayah(code === 'tr' ? '94:5' : '85:14')} date={date} size={code === 'tr' ? 40 : 44} refSize={0.48} />
          </PhoneFrame>
          <span className="pc-glass" />
          <span className="pc-rim" />
          <Lantern />
        </div>
      </div>
    </div>
  );
}
