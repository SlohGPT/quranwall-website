import { useState, type ReactNode } from 'react';
import { appData, type AppLang } from './app/data';
import { CLASSIC, ROUNDED } from './app/kit';
import { LockScreenReal, WIDE_LOOKS, type Show } from './app/LockWall';
import type { DemoAyah } from './app/data';
import PhoneFrame from './mockup/PhoneFrame';
import SearchPhone from './home/SearchPhone';
import HomeWidgetPhone from './home/WidgetPhones';
import en from '../data/i18n/en/home.json';
import { fill } from '../i18n/format';
import { useCopy, useLang, useLangSite } from '../i18n/LangContext';
import { useShowcaseVerses } from '../i18n/verses';
import { useToday } from '../lib/today';

/*
 * The home page below the first screen, from 744 px up: every section is one scene (docs/journal/34). Phones keep the cards of
 * the section files; the words stand in the page once, only the pictures exist in both forms. A picture inside `.on-wide` is
 * lazy and not displayed below 744 px, so a phone never loads it.
 * --p is one pixel of the drawing: 1512 wide for a Mac (its 1240 wide middle is the page's --page, it shrinks a little in a low window),
 * 1280 for an iPad held wide, 960 for an iPad held upright, which has its own arrangement at the end. Arabic is mirrored: places
 * are written as start and end, --dir turns the rest, photographs with a side are flipped, phones and the book never.
 */
/** A flag before each of the twelve languages, in the order of home.json `features.languages.names` (the same in every language):
 * the country usually shown for the language. Decorative only (flag-icons, MIT: public/app/flags/LICENSE). */
const FLAGS = ['sa', 'gb', 'fr', 'de', 'tr', 'id', 'my', 'pk', 'bd', 'ir', 'ru', 'uz'];

export const SCENES_CSS = `
.on-wide{display:none}
.flag{display:none}
@media (min-width:744px){
  :root{--dir:1;--p:calc(100vw/960);--edge:max(2.5rem,calc((100vw - var(--page))/2));--ink:#2a1a5e;--ink2:rgba(42,26,94,.78);--sand:#fcdfce}
  [dir=rtl]{--dir:-1}
  .on-wide{display:block}
  .on-phone{display:none!important}

  /* what all scenes share */
  .wide,.wide > .container-main{max-width:none;padding:0;overflow:visible!important}
  .wide{position:relative;overflow:hidden!important}
  .scene{position:relative;overflow:hidden}
  .scene-bg{position:absolute;inset:0;pointer-events:none;isolation:isolate}
  .scene-bg img,.scene-bg picture{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
  .scene-phone{position:absolute;width:calc(var(--p)*var(--w,400))}
  .wide h2{font-size:clamp(2.75rem,calc(var(--p)*62),5rem);line-height:1.05;letter-spacing:-.032em}
  .wide h2 > span + span{color:var(--second,#efcf8f)}
  .wide .scene h3,.wide .big{font-size:clamp(2.25rem,calc(var(--p)*52),4.25rem);line-height:1.06;letter-spacing:-.03em;font-weight:700;color:#fff;text-wrap:balance}
  .wide .scene .say,.wide .lead{font-size:clamp(1.125rem,calc(var(--p)*20),1.5rem);line-height:1.5;color:rgba(255,255,255,.82);max-width:none;margin-top:calc(var(--p)*20)}
  .wide .eyebrow{font-size:.875rem;letter-spacing:.16em;color:var(--eyebrow,#efcf8f);margin-bottom:calc(var(--p)*18)}
  .wide .eyebrow > span{display:none}
  /* Arabic letters are joined: no space between them */
  [dir=rtl] .wide :is(.eyebrow,h2,h3,blockquote p,li,.say){letter-spacing:0!important}
  /* the scene itself stands still, what is in it arrives */
  .scene.reveal-pending{opacity:1;transform:none}
  .scene.reveal-pending .move{opacity:0;translate:0 24px}
  .scene.reveal-run .move{transition:opacity 700ms var(--soft),translate 700ms var(--soft)}

  /* the feature cards lose their card */
  .feat-grid{display:block!important}
  .feat-grid article{position:static;display:block;height:100%;border:0;border-radius:0;background:none;box-shadow:none;overflow:visible}
  .feat-art{position:absolute!important;inset:0;height:auto!important;min-height:0!important;-webkit-mask-image:none!important;mask-image:none!important;overflow:visible}
  .feat-text{position:absolute;z-index:3;padding:0!important}

  /* 1. three Lock Screens in the brand's indigo, lit from behind */
  .feat-head{background:#1E1338;margin:0!important;padding:calc(var(--p)*96) var(--edge) 0}
  .s-lock{height:calc(var(--p)*800);background:#1E1338}
  .s-lock::before{content:'';position:absolute;left:50%;top:calc(var(--p)*150);width:calc(var(--p)*1500);height:calc(var(--p)*900);translate:-50%;background:radial-gradient(closest-side,rgba(126,92,236,.5),rgba(92,62,196,.2) 55%,rgba(92,62,196,0))}
  .s-lock .feat-text{inset:calc(var(--p)*22) 2.5rem auto;text-align:center}
  .wide .s-lock h3{font-size:clamp(1.25rem,calc(var(--p)*26),2rem);letter-spacing:-.015em}
  .wide .s-lock .say{margin-top:calc(var(--p)*5)}
  .s-lock .scene-phone{top:calc(var(--p)*var(--t));left:calc(50% + var(--p)*var(--x)*var(--dir));translate:-50%}

  /* 2. the widget in the light of the prayer hall */
  .s-widget{height:calc(var(--p)*880);background:#0a0504}
  .s-widget .panel{inset:0 auto;width:calc(var(--p)*800 + 1px);inset-inline-start:calc(var(--edge) + var(--p)*244)}
  .s-widget .panel:first-child{inset-inline-start:calc(var(--edge) - var(--p)*556)}
  .s-widget .panel:last-child{inset-inline-start:calc(var(--edge) + var(--p)*1044)}
  .s-widget .panel:not(:nth-child(2)) img,[dir=rtl] .s-widget .panel:nth-child(2) img{scale:-1 1}
  [dir=rtl] .s-widget .panel:not(:nth-child(2)) img{scale:none}
  .s-widget .scene-bg::after{content:'';position:absolute;inset:0;background:linear-gradient(calc(90deg*var(--dir)),rgba(10,5,4,.86),rgba(10,5,4,.7) calc(var(--edge) + var(--p)*300),rgba(10,5,4,.08) calc(var(--edge) + var(--p)*520),rgba(10,5,4,.08) calc(var(--edge) + var(--p)*690),rgba(10,5,4,.88) calc(var(--edge) + var(--p)*850),rgba(10,5,4,.95))}
  [dir=rtl] :is(.s-end,.s-faq,.s-try) > .scene-bg img{scale:-1 1}
  .s-widget .scene-phone{--w:420;inset-inline-start:var(--edge);top:calc(var(--p)*84)}
  .s-widget .feat-text{inset-inline-end:var(--edge);width:calc(var(--p)*420);top:calc(var(--p)*300)}

  /* 3. twelve languages, said large */
  .s-lang{height:calc(var(--p)*860);background:linear-gradient(115deg,#170e38 0%,#241760 58%,#3a2693 100%)}
  .s-lang .scene-bg{background:radial-gradient(calc(var(--p)*620) calc(var(--p)*560) at calc(50% + 24%*var(--dir)) 62%,rgba(255,190,110,.34),rgba(214,96,86,.15) 48%,rgba(120,60,160,0))}
  .s-lang .feat-text{inset-inline-start:var(--edge);top:calc(var(--p)*126);width:calc(var(--p)*528)}
  .s-lang ul{display:grid;grid-template-columns:auto auto;justify-content:start;gap:0 calc(var(--p)*52)!important;margin-top:calc(var(--p)*44)!important;font-size:clamp(1.75rem,calc(var(--p)*50),4rem);line-height:1.34;font-weight:600;letter-spacing:-.025em;color:rgba(255,255,255,.93)}
  .s-lang li:first-child{color:#efcf8f}
  /* The list with its flags is as large as the room beside the phone allows: --lem is the width of the two columns in em, per language. */
  .s-lang{--lem:10.9}
  :lang(ar) .s-lang{--lem:9.6}
  :lang(fr) .s-lang{--lem:11.3}
  :lang(tr) .s-lang{--lem:11.8}
  :lang(id) .s-lang{--lem:10.5}
  :lang(de) .s-lang{--lem:13.4}
  .s-lang li{white-space:nowrap}
  .wide .s-lang ul{column-gap:calc(var(--p)*40)!important;font-size:min(calc(var(--p)*46),calc((100vw - var(--edge) - max(var(--p)*398,var(--edge) + var(--p)*306) - var(--p)*432 - 16px)/var(--lem)))}
  .s-lang .flag{display:inline-block;width:.84em;height:.63em;margin-inline-end:.26em;border-radius:.13em;background:50%/cover no-repeat;box-shadow:inset 0 0 0 .025em rgba(255,255,255,.28),0 .05em .2em rgba(8,4,30,.4)}
${FLAGS.map((f, i) => `  .s-lang li:nth-child(${i + 1}) .flag{background-image:url(/app/flags/${f}.svg)}`).join('\n')}
  .s-lang .one{--w:392;inset-inline-end:max(calc(var(--p)*398),calc(var(--edge) + var(--p)*306));top:calc(var(--p)*72)}
  .s-lang .two{--w:352;inset-inline-end:max(calc(var(--p)*30),calc(var(--edge) - var(--p)*62));top:calc(var(--p)*196)}

  /* 4. the whole Quran: the book on its stand, light through a carved screen */
  .s-search{height:calc(var(--p)*924);background:linear-gradient(#e2c0a8 0,#dcb79d 74%,#c39a7f 74.2%,#d8b095 100%)}
  .s-search .scene-bg picture{bottom:26%;height:auto;mix-blend-mode:soft-light}
  .s-search .scene-bg picture + picture{mix-blend-mode:normal;opacity:.5}
  .s-search .book{position:absolute;inset-inline-start:max(calc(var(--p)*6),calc(var(--edge) - var(--p)*58));bottom:calc(var(--p)*70);width:calc(var(--p)*462)}
  .s-search .book img{width:100%;height:auto;filter:drop-shadow(calc(var(--p)*26) calc(var(--p)*20) calc(var(--p)*22) rgba(72,34,20,.45))}
  .s-search .book::before{content:'';position:absolute;left:8%;right:-6%;bottom:-2%;height:16%;border-radius:50%;background:radial-gradient(closest-side,rgba(60,28,18,.55),rgba(60,28,18,0))}
  .s-search .scene-phone{--w:388;inset-inline-start:calc(var(--edge) + var(--p)*456);top:calc(var(--p)*58)}
  .s-search .feat-text{inset-inline-end:var(--edge);width:calc(var(--p)*336);top:calc(var(--p)*300)}
  .wide .s-search h3{color:var(--ink)}
  .wide .s-search .say{color:var(--ink2)}

  /* 5. full violet: the photographs are the buttons */
  .s-style{min-height:calc(var(--p)*940);background:radial-gradient(calc(var(--p)*900) calc(var(--p)*640) at 50% 62%,#7d5bea 0,#5f3fcb 52%,#4a2fac 100%)}
  .s-style .feat-text{inset:calc(var(--p)*84) 0 auto;text-align:center}
  .s-style .say{max-width:calc(var(--p)*760)!important;margin-inline:auto}
  .style-tools{position:absolute;z-index:3;inset:calc(var(--p)*262) 0 auto;display:flex;justify-content:center;gap:calc(var(--p)*56)}
  .style-tools > div{display:flex;align-items:center;gap:calc(var(--p)*14)}
  .style-tools p{font-size:1.0625rem;font-weight:600;color:rgba(255,255,255,.86)}
  .style-row{position:absolute;inset:calc(var(--p)*352) 0 0;display:flex;justify-content:center;align-items:flex-end;gap:calc(var(--p)*22)}
  .style-row > div{position:relative;width:calc(var(--p)*384);align-self:flex-start;flex:none;margin:0 calc(var(--p)*18)}
  .style-row button{flex:none;width:calc(var(--p)*218);height:calc(var(--p)*468);overflow:hidden;border-radius:calc(var(--p)*109) calc(var(--p)*109) 0 0;box-shadow:0 0 0 1px rgba(255,255,255,.22),0 calc(var(--p)*20) calc(var(--p)*50) rgba(20,8,70,.45);transition:height .4s var(--soft,ease),box-shadow .2s}
  .style-row button[aria-pressed=true]{height:calc(var(--p)*502);box-shadow:0 0 0 calc(var(--p)*4) #efcf8f,0 calc(var(--p)*20) calc(var(--p)*50) rgba(20,8,70,.45)}
  .style-row img{width:100%;height:100%;object-fit:cover}

  /* the quiet line before the night */
  .s-calm{max-width:none!important;margin:0!important;padding:calc(var(--p)*150) var(--edge) calc(var(--p)*146);background:#12153c}
  .wide .s-calm .say{font-size:clamp(1.125rem,calc(var(--p)*20),1.5rem);color:rgba(255,255,255,.82)}
  .wide .s-calm h3{font-size:clamp(2.75rem,calc(var(--p)*62),5rem);line-height:1.08;letter-spacing:-.032em;text-wrap:balance}
  .s-calm .say{margin:calc(var(--p)*20) 0 0!important}

  /* 6. Ramadan: the crescent night */
  .s-ram{border:0!important;border-radius:0!important;height:calc(var(--p)*860);background:#1b1f54!important;display:block!important}
  .s-ram .scene-bg img{object-position:50% 30%}
  .s-ram .scene-bg::before{content:'';position:absolute;z-index:1;inset:0 0 auto;height:22%;background:linear-gradient(#1b1f54,rgba(27,31,84,0))}
  .s-ram .ram-text{position:absolute;padding:0!important;left:var(--edge);top:calc(var(--p)*250);width:calc(var(--p)*600)}
  .s-ram .ram-text a{font-size:clamp(1.125rem,calc(var(--p)*20),1.5rem);margin-top:calc(var(--p)*26)}
  .s-ram .ram-phone{position:absolute;margin:0!important;height:auto!important;width:calc(var(--p)*430)!important;right:calc(var(--edge) + var(--p)*36);top:calc(var(--p)*70)}

  /* 7. dawn: the app to try */
  .s-try{background:#fbe5d4;--second:#5a3bc2;--eyebrow:#8a5a1c}
  .s-try .scene-bg img{object-position:50% 100%}
  .s-try .scene-bg::after{content:'';position:absolute;inset:0 0 auto;height:30%;background:linear-gradient(#fbe5d4,rgba(251,229,212,0))}
  .s-try > .container-main{display:grid;grid-template-columns:calc(var(--p)*400) calc(var(--p)*340) 1fr;grid-template-rows:auto 1fr;column-gap:calc(var(--p)*34);padding:calc(var(--p)*84) var(--edge) calc(var(--p)*84);align-items:start}
  .s-try .try-head{grid-area:1/3;margin:calc(var(--p)*150) 0 0!important;margin-inline-start:calc(var(--p)*30)!important;text-align:start}
  .s-try .try-head .eyebrow{justify-content:flex-start}
  .s-try h2{color:var(--ink)}
  .s-try .try-head h2 + p{font-size:clamp(1.125rem,calc(var(--p)*20),1.5rem);color:var(--ink2);margin-inline:0;max-width:19em}
  .s-try .try-demo,.s-try .demo{display:contents}
  .s-try .demo-cover{display:none}
  .s-try .demo-app{grid-area:1/1/3/2;width:100%}
  .s-try .demo-lock{display:block;grid-area:1/2/3/3;width:100%;align-self:end;margin-bottom:0}
  .s-try .demo-looks{grid-area:2/3;margin:calc(var(--p)*34) 0 0;margin-inline-start:calc(var(--p)*30);justify-self:start}
  .s-try .demo-looks p{color:var(--ink);text-align:start;font-size:1.0625rem}
  .s-try .demo-looks > div{padding:4px 0 8px;gap:calc(var(--p)*12)}
  .s-try .demo-looks button{width:calc(var(--p)*66);height:calc(var(--p)*94);border-radius:calc(var(--p)*16);opacity:1;--tw-ring-offset-color:#fbe5d4;--tw-ring-color:#5a3bc2}

  /* 8. the carved door: three steps */
  .s-how{background:#120805!important}
  .s-how .scene-bg::after{content:'';position:absolute;inset:0;background:radial-gradient(70% 62% at 50% 62%,rgba(18,8,5,0),rgba(18,8,5,.5) 92%),linear-gradient(#120805,rgba(18,8,5,.86) 30%,rgba(18,8,5,.12) 50%,rgba(18,8,5,.1) 84%,#120805)}
  /* the door's star axes stand behind the phones: a panel is as wide as a column with its gap */
  .s-how .panel{inset:0 auto auto 50%;width:calc(var(--p)*var(--door,458) + 1px);height:max(100%,calc(var(--p)*var(--door,458)*3.39));translate:calc(-50% + var(--p)*var(--door,458)*var(--i))}
  .s-how .panel img{object-position:50% 0}
  .s-how .panel:nth-child(even) img{scale:-1 1}
  .s-how .panel:nth-child(1){--i:-3}
  .s-how .panel:nth-child(2){--i:-2}
  .s-how .panel:nth-child(3){--i:-1}
  .s-how .panel:nth-child(4){--i:0}
  .s-how .panel:nth-child(5){--i:1}
  .s-how .panel:nth-child(6){--i:2}
  .s-how .panel:nth-child(7){--i:3}
  .s-how > .container-main{padding:calc(var(--p)*104) var(--edge) calc(var(--p)*100)}
  .s-how ol{max-width:none;margin:calc(var(--p)*48) 0 0;padding:0;display:grid;grid-template-columns:repeat(3,calc(var(--p)*324));grid-template-rows:auto auto auto;justify-content:space-between;gap:0;overflow:visible}
  .s-how li{width:auto;max-width:none}
  .s-how li,.s-how li > div{display:grid;grid-row:1/4;grid-template-rows:subgrid;text-align:start}
  .s-how li h3{grid-row:1;align-self:center;text-align:start;margin:0;display:flex;align-items:center;gap:calc(var(--p)*16);font-size:clamp(1.375rem,calc(var(--p)*28),2.25rem);line-height:1.1}
  .s-how li h3 > span:first-child{font-size:clamp(3rem,calc(var(--p)*76),6rem);line-height:.9;letter-spacing:-.05em;color:#efcf8f}
  .s-how li p{grid-row:2;margin:calc(var(--p)*12) 0 calc(var(--p)*28);max-width:none;font-size:clamp(1.0625rem,calc(var(--p)*18),1.375rem);line-height:1.5;color:rgba(255,255,255,.84)}
  .s-how li [role=img]{grid-row:3;max-width:none}
  .s-how .how-link a{font-size:1.125rem}

  /* 9. a manuscript page, and the questions under the white dome */
  .s-page > .container-main > div{display:block}
  .s-quotes{position:relative;background:#f3e4cb;--second:#8b5e1d;--eyebrow:#8b5e1d;padding:calc(var(--p)*140) max(var(--edge),calc(var(--p)*118)) calc(var(--p)*130)}
  .s-quotes::before{content:'';position:absolute;inset:0;opacity:.5;background:url(/assets/phone-grain.png) 0 0/64px,radial-gradient(60% 80% at 22% 10%,rgba(255,250,236,.9),rgba(255,250,236,0)),radial-gradient(50% 70% at 95% 100%,rgba(190,140,84,.35),rgba(190,140,84,0))}
  .s-quotes::after{content:'';position:absolute;pointer-events:none;inset:calc(var(--p)*44);border:calc(var(--p)*5) solid #c1933f;outline:calc(var(--p)*2) solid #3f2b94;outline-offset:calc(var(--p)*5);box-shadow:inset 0 0 0 calc(var(--p)*3) #f3e4cb,inset 0 0 0 calc(var(--p)*4.5) #c1933f}
  .s-quotes > *{position:relative;z-index:1}
  .s-quotes h2{color:var(--ink)}
  .quotes-list{display:grid;grid-template-columns:1.25fr 1fr;column-gap:calc(var(--p)*92);row-gap:calc(var(--p)*44);margin-top:calc(var(--p)*56)}
  .quotes-list > *{margin:0!important}
  .quotes-list > :first-child{grid-row:1/3}
  .quotes-list figure{padding:0;border:0;border-radius:0;background:none;box-shadow:none}
  .quotes-list blockquote p{font-family:'QW Verse Serif',Georgia,serif;font-weight:500;color:#33215f;font-size:clamp(1.25rem,calc(var(--p)*25),2rem);line-height:1.42}
  .quotes-list > :first-child blockquote p{font-size:clamp(1.875rem,calc(var(--p)*50),3.75rem);line-height:1.24;letter-spacing:-.012em}
  .quotes-list figcaption p{color:var(--ink)}
  .quotes-list figcaption p + p{color:var(--ink2)}
  .s-faq{position:relative;background:#0f0b1e;min-height:calc(var(--p)*900);padding-block:calc(var(--p)*120);padding-inline:calc(var(--p)*690) var(--edge)}
  .s-faq > .scene-bg{inset-inline-end:auto;width:calc(var(--p)*600)}
  .s-faq > .scene-bg img{object-position:50% 78%}
  .s-faq .faq-list > * + *{margin-top:0}
  .s-faq .faq-item{border:0!important;border-top:1px solid rgba(255,255,255,.16)!important;border-radius:0!important;background:none!important;box-shadow:none}
  .s-faq .faq-item button{padding:calc(var(--p)*21) 0;border-radius:0;font-size:clamp(1.125rem,calc(var(--p)*21),1.5rem)}
  .s-faq .faq-item button > span:last-child{background:none;color:#efcf8f}
  .s-faq .faq-item p{padding:0 0 calc(var(--p)*26);padding-inline-end:calc(var(--p)*60);font-size:clamp(1.0625rem,calc(var(--p)*18),1.375rem);line-height:1.6;color:rgba(255,255,255,.76)}

  /* 10. what to read first */
  .s-read{background:#1e1338;padding:calc(var(--p)*130) var(--edge) calc(var(--p)*140)!important}
  .s-read .read-head{text-align:start}
  .s-read .read-head .eyebrow{justify-content:flex-start}
  .s-read ul{display:grid!important;grid-template-columns:calc(var(--p)*640) 1fr;column-gap:calc(var(--p)*56);border:0;border-radius:0;background:none;overflow:visible}
  .s-read li{border:0!important}
  .s-read li:first-child{grid-row:1/4;height:calc(var(--p)*676)}
  .s-read li a{padding:0;gap:calc(var(--p)*28);background:none!important}
  .s-read li:first-child a{position:relative;overflow:hidden;border-radius:calc(var(--p)*26);align-items:flex-end;padding:calc(var(--p)*40)}
  .s-read li:first-child a::after{content:'';position:absolute;inset:0;background:linear-gradient(rgba(12,7,24,0) 40%,rgba(12,7,24,.86))}
  .s-read li:first-child a > span:not(.read-lead){position:relative;z-index:1}
  .s-read .read-lead{position:absolute;inset:0;margin:0}
  .s-read li:first-child svg{position:relative;z-index:1}
  .s-read .read-lead img{width:100%;height:100%;object-fit:cover}
  .s-read li:not(:first-child) img{width:calc(var(--p)*182);height:calc(var(--p)*210);border-radius:calc(var(--p)*91) calc(var(--p)*91) calc(var(--p)*12) calc(var(--p)*12)}
  .s-read li a > span > span:first-child{font-size:clamp(1.25rem,calc(var(--p)*23),1.75rem);line-height:1.25}
  .s-read li:first-child a > span > span:first-child{font-size:clamp(1.75rem,calc(var(--p)*38),3rem);line-height:1.1;letter-spacing:-.025em}
  .s-read li a > span > span + span{font-size:clamp(1rem,calc(var(--p)*18),1.375rem);line-height:1.5;margin-top:calc(var(--p)*8);color:rgba(255,255,255,.76)}

  /* 11. dusk, and the lantern once more */
  .s-end{border:0!important;border-radius:0!important;height:calc(var(--p)*900);background:#3a2673!important;display:block;--second:#ffe9b8}
  .s-end .scene-bg::before{content:'';position:absolute;z-index:1;inset:0 0 auto;height:34%;background:linear-gradient(#1e1338,rgba(30,19,56,0))}
  .s-end .scene-bg::after{content:'';position:absolute;inset:0;background:radial-gradient(calc(var(--p)*620) calc(var(--p)*420) at calc(50% + 12%*var(--dir)) 46%,rgba(62,22,92,.62),rgba(62,22,92,.34) 50%,rgba(62,22,92,0))}
  .s-end .scene-bg img{object-position:50% 100%}
  .s-end .end-in{position:absolute;inset:0;display:block;padding:0;text-align:start}
  .s-end .end-text{position:absolute;padding:0;inset-inline-start:calc(50% - var(--p)*104);top:calc(var(--p)*214);width:calc(var(--p)*590);z-index:2}
  .wide .s-end .end-text h2{font-size:clamp(3rem,calc(var(--p)*74),6rem)}
  .s-end .end-text a img{height:clamp(3.5rem,calc(var(--p)*72),5rem);width:auto}
  .s-end .end-text > *{justify-content:flex-start;margin-inline:0}
  .s-end .end-text .lead{color:#fff;max-width:23em;text-shadow:0 1px calc(var(--p)*14) rgba(60,20,70,.5)}
  .s-end .end-text p:last-child{font-size:1.125rem;color:#fff}
  .s-end .end-phone{position:absolute;margin:0;height:auto;width:calc(var(--p)*430);inset-inline-start:calc(var(--edge) + var(--p)*40);top:calc(var(--p)*88)}
  .s-end .end-lamp{position:absolute;z-index:2;inset-inline-end:calc(var(--edge) - var(--p)*4);top:0;width:calc(var(--p)*150);height:calc(var(--p)*560)}
  .s-end .end-lamp i{position:absolute;left:43.5%;top:0;width:13%;bottom:calc(var(--p)*374);background:url(/app/hero/chain.webp) 50% 100%/100% auto repeat-y}
  .s-end .end-lamp picture,.s-end .end-lamp img{position:absolute;left:0;bottom:0;width:100%;height:auto}
  .s-end .end-lamp::after{content:'';position:absolute;left:50%;bottom:calc(var(--p)*150);width:calc(var(--p)*620);height:calc(var(--p)*620);translate:-50% 50%;background:radial-gradient(closest-side,rgba(255,214,130,.5),rgba(255,176,84,.24) 34%,rgba(255,150,80,.08) 66%,rgba(255,150,80,0));mix-blend-mode:screen}
}

/* a Mac, and an iPad held wide */
@media (min-width:1024px){:root{--p:calc(100vw/1280)}.s-lock{--p:calc(100vw/1400)}.style-row{--p:calc(100vw/1400)}}
@media (min-width:1280px){
  :root{--p:calc(min(var(--page),100vw - 5rem,max(var(--page)*.82,151svh))/1240)}
  .s-lock,.style-row{--p:min(calc(100vw/1420),calc(min(var(--page),100vw - 5rem,max(var(--page)*.82,151svh))/1240))}
}
@media (min-width:1024px) and (max-width:1279px){
  .s-lang .one{--w:350;inset-inline-end:calc(var(--p)*362)}
  .s-lang .two{--w:316}
  .s-search .book{inset-inline-start:calc(var(--edge) - var(--p)*36);width:calc(var(--p)*424)}
  .s-search .scene-phone{--w:374;inset-inline-start:calc(var(--edge) + var(--p)*420)}
  .s-search .feat-text{width:calc(var(--p)*324)}
  .style-row{top:calc(var(--p)*424)}
  .s-style{min-height:calc(var(--p)*960)}
  .s-lang .feat-text{width:calc(var(--p)*440)}
  .wide .s-lang ul{font-size:min(calc(var(--p)*42),calc((100vw - var(--edge) - var(--p)*752 - 16px)/var(--lem)))}
  .s-try > .container-main{grid-template-columns:calc(var(--p)*390) calc(var(--p)*332) 1fr;column-gap:calc(var(--p)*26)}
  .s-faq{padding-inline-start:calc(var(--p)*520)}
  .s-faq > .scene-bg{width:calc(var(--p)*450)}
  .s-read ul{grid-template-columns:calc(var(--p)*560) 1fr;column-gap:calc(var(--p)*44)}
  .s-read li a{gap:calc(var(--p)*22)}
  .s-end .end-text{width:calc(var(--p)*470);inset-inline-start:calc(50% - var(--p)*40)}
}

/* an iPad held upright: words above, pictures below */
@media (min-width:744px) and (max-width:1023px){
  .s-lock{--p:calc(100vw/1370);height:calc(var(--p)*936)}
  .s-lock .feat-text{top:calc(var(--p)*34)}
  .s-lock .scene-phone{top:calc(var(--p)*(var(--t) + 134))}
  .s-widget .feat-text{width:calc(var(--p)*388)}
  .s-widget .scene-bg::after{background:linear-gradient(calc(90deg*var(--dir)),rgba(10,5,4,.7),rgba(10,5,4,.5) 40%,rgba(10,5,4,.84) 56%,rgba(10,5,4,.92))}
  .s-lang{height:calc(var(--p)*1150)}
  .s-lang .feat-text{top:calc(var(--p)*96);width:auto;inset-inline-end:var(--edge)}
  .wide .s-lang ul{grid-template-columns:repeat(3,auto);justify-content:space-between;font-size:min(calc(var(--p)*42),calc((100vw - 2*var(--edge) - var(--p)*80)/(var(--lem)*1.5)));margin-top:calc(var(--p)*30)!important}
  .s-lang .one{--w:410;inset-inline-end:auto;inset-inline-start:var(--edge);top:calc(var(--p)*520)}
  .s-lang .two{--w:390;inset-inline-end:var(--edge);top:calc(var(--p)*580)}
  .s-search{height:calc(var(--p)*1190);background:linear-gradient(#e2c0a8 0,#dcb79d 80%,#c39a7f 80.2%,#d8b095 100%)}
  .s-search .scene-bg picture{bottom:20%}
  .s-search .feat-text{top:calc(var(--p)*88);inset-inline:var(--edge);width:auto}
  .s-search .scene-phone{--w:410;inset-inline:auto var(--edge);top:calc(var(--p)*282)}
  .s-search .book{inset-inline-start:calc(var(--edge) - var(--p)*16);width:calc(var(--p)*444);bottom:calc(var(--p)*84)}
  .s-style{min-height:calc(var(--p)*1050)}
  .style-tools{top:calc(var(--p)*326)}
  .style-row{top:calc(var(--p)*430);gap:calc(var(--p)*12)}
  .style-row > div{width:calc(var(--p)*400);margin:0 calc(var(--p)*8)}
  .style-row button{width:calc(var(--p)*104);height:calc(var(--p)*430);border-radius:calc(var(--p)*52) calc(var(--p)*52) 0 0}
  .style-row button[aria-pressed=true]{height:calc(var(--p)*464)}
  .s-calm{padding-block:calc(var(--p)*120)}
  .s-ram .ram-text{width:calc(var(--p)*410);top:calc(var(--p)*340)}
  .s-ram .scene-bg img{object-position:63% 30%}
  .s-ram h2{font-size:calc(var(--p)*50)}
  /* the room beside the phone sets the size: an iPad of 744 points has little */
  .wide .s-end .end-text h2{font-size:min(calc(var(--p)*58),calc((100vw - 2*var(--edge) - var(--p)*420 - 24px)/8.2))}
  .s-ram .ram-phone{width:calc(var(--p)*420)!important;inset-inline-end:calc(var(--edge) - var(--p)*4)}
  .s-try > .container-main{grid-template-columns:calc(var(--p)*448) calc(var(--p)*386);grid-template-rows:auto auto auto;justify-content:space-between;column-gap:0}
  .s-try .try-head{grid-area:1/1/2/3;margin:0 0 calc(var(--p)*52)!important}
  .s-try .try-head h2 + p{max-width:none}
  .s-try .demo-app{grid-area:2/1}
  .s-try .demo-lock{grid-area:2/2}
  .s-try .demo-looks{grid-area:3/1/4/3;margin:calc(var(--p)*44) 0 0;justify-self:center}
  .s-try .demo-looks p{text-align:center;color:#fff}
  .s-page :is(.s-quotes,.s-faq) > :not(.scene-bg):not(.quotes-list):not(.faq-list){text-align:start}
  .s-page .eyebrow{justify-content:flex-start}
  .s-how{--door:480}
  .s-how ol{grid-template-columns:repeat(3,calc(var(--p)*270))}
  .s-how li h3{gap:calc(var(--p)*12)}
  .s-how .scene-bg::after{background:linear-gradient(#120805,rgba(18,8,5,.88) 48%,rgba(18,8,5,.2) 58%,rgba(18,8,5,.1) 84%,#120805)}
  .s-quotes{padding:calc(var(--p)*120) calc(var(--edge) + var(--p)*50)}
  .quotes-list{grid-template-columns:1fr 1fr;column-gap:calc(var(--p)*56)}
  .quotes-list > :first-child{grid-row:auto;grid-column:1/3}
  .s-faq{padding-inline-start:calc(var(--p)*350)}
  .s-faq > .scene-bg{width:calc(var(--p)*300)}
  .s-faq .faq-item p{padding-inline-end:0}
  .s-read ul{display:flex!important;flex-direction:column;gap:calc(var(--p)*34)}
  .s-read li:first-child{height:calc(var(--p)*480)}
  .s-read li a{gap:calc(var(--p)*34)}
  .s-end .end-phone{width:calc(var(--p)*420);inset-inline-start:var(--edge)}
  .s-end .end-text{inset-inline-start:auto;inset-inline-end:var(--edge);width:min(calc(var(--p)*440),calc(100vw - 2*var(--edge) - var(--p)*420 - 24px));top:calc(var(--p)*370)}
  .s-end .end-lamp{inset-inline-end:calc(var(--edge) + var(--p)*146);width:calc(var(--p)*112);height:calc(var(--p)*340)}
  .s-end .end-lamp i{bottom:calc(var(--p)*280)}
  .s-end .end-lamp::after{bottom:calc(var(--p)*112)}
}
`;

const pic = (name: string) => `/app/scenes/${name}.webp`;

/** Pictures as wide as the window have a second file for screens with 2 pixels to a point: [width, width of "-l", share of the window]. */
const TWO: Record<string, [number, number, string]> = {
  dawn: [1900, 2900, '(max-width:1023px) 220vw, 98vw'], dusk: [1900, 3000, '(max-width:1023px) 130vw, 98vw'], ramadan: [1900, 3024, '(max-width:1023px) 150vw, 98vw'],
};

/** A photograph of a scene: lazy, AVIF first. */
export function Pic({ name, w = 1900, h = 1300, className }: { name: string; w?: number; h?: number; className?: string }) {
  const two = TWO[name];
  const set = (type: string) => (two ? `/app/scenes/${name}.${type} ${two[0]}w, /app/scenes/${name}-l.${type} ${two[1]}w` : `/app/scenes/${name}.${type}`);
  return (
    <picture className={className}>
      <source type="image/avif" srcSet={set('avif')} sizes={two?.[2]} />
      <img src={pic(name)} srcSet={two && set('webp')} sizes={two?.[2]} alt="" width={w} height={h} loading="lazy" decoding="async" />
    </picture>
  );
}

/** One photograph beside itself, mirrored: it fills a wide wall at its own size instead of being blown up. */
export function Wall({ name, n, w, h }: { name: string; n: number; w: number; h: number }) {
  return <Ground>{Array.from({ length: n }, (_, i) => <Pic key={i} name={name} w={w} h={h} className="panel" />)}</Ground>;
}

export function Ground({ name, children }: { name?: string; children?: ReactNode }) {
  return <div aria-hidden="true" className="scene-bg on-wide">{name && <Pic name={name} />}{children}</div>;
}

function Lock({ photo, ayah, size = 40, show, className = '', at }: { photo: string; ayah: DemoAyah; size?: number; show?: Show; className?: string; at?: Record<string, number> }) {
  const date = useToday();
  return (
    <div className={`scene-phone move ${className}`} style={at && (Object.fromEntries(Object.entries(at).map(([k, v]) => [`--${k}`, v])) as object)}>
      <div dir="ltr"><PhoneFrame><LockScreenReal src={pic(`iw_${photo}`)} ayah={ayah} date={date} size={size} show={show} refSize={0.5} /></PhoneFrame></div>
    </div>
  );
}

export function WideLocks({ keys }: { keys: string[] }) {
  const d = appData(useLang().code as AppLang);
  return (
    <div dir="ltr" className="on-wide">
      <Lock photo="18" ayah={d.ayah(keys[1])} at={{ w: 326, x: -520, t: 226 }} />
      <Lock photo="16" ayah={d.ayah(keys[2])} at={{ w: 326, x: 520, t: 226 }} />
      <Lock photo="26" size={44} ayah={d.ayah(keys[0])} at={{ w: 388, x: 0, t: 170 }} />
    </div>
  );
}

/** The last scene's phone. */
export function EndPhone() {
  const d = appData(useLang().code as AppLang);
  return <div dir="ltr" className="on-wide"><PhoneFrame><LockScreenReal src={pic('iw_16')} ayah={d.ayah(['fr', 'de', 'id'].includes(d.lang) ? '94:5' : '93:5')} date={useToday()} size={40} refSize={0.5} /></PhoneFrame></div>;
}

/** Ramadan's phone: an evening sky, calm enough for a long ayah. */
export function RamadanPhone({ ayah }: { ayah: DemoAyah }) {
  return <div dir="ltr" className="on-wide"><PhoneFrame><LockScreenReal src={pic('iw_29')} ayah={ayah} date={useToday()} size={28} refSize={0.6} /></PhoneFrame></div>;
}

export function WideWidget() {
  return (
    <div className="on-wide">
      <Wall name="hall" n={3} w={1320} h={1452} />
      <div className="scene-phone move"><div dir="ltr"><HomeWidgetPhone verse={useShowcaseVerses()[1]} src={pic('iw_13')} /></div></div>
    </div>
  );
}

export function WideLanguages() {
  const other = useLang().code === 'fr' ? 'id' : 'fr';
  return (
    <div className="on-wide">
      <Ground />
      <Lock photo="20" ayah={appData('ar').ayah('94:5')} show="arabic" size={50} className="one" />
      <Lock photo="29" ayah={{ ...appData(other).ayah('94:5'), lang: other }} show="translation" size={36} className="two" />
    </div>
  );
}

/** A word and the first ayahs the app finds with it (appDemo.json, `search`), all whole. */
export function WideSearch() {
  const d = appData(useLang().code as AppLang);
  const { word, found } = d.search;
  return (
    <div role="img" aria-label={`${d.l('Change your ayah')}: ${word}. ${found.map((k) => d.ayah(k).ref).join(', ')}`} className="on-wide">
      <Ground><Pic name="lattice" w={2550} h={1500} /><Pic name="lattice" w={2550} h={1500} /></Ground>
      <div className="scene-phone move"><SearchPhone d={d} found={found} word={word} /></div>
      <div className="book"><Pic name="book" w={1280} h={1410} /></div>
    </div>
  );
}

const FONTS = [{ id: 'Classic', family: CLASSIC }, { id: 'Rounded', family: ROUNDED }] as const;
const COLOURS = ['#E3C46B', '#FFFFFF', '#B7E6CF'];
const RING = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white';

/** The app's Text Style page as a scene: the photographs left and right are the choice, the phone between them follows. */
export function WideStyle() {
  const t = useCopy('home', en);
  const c = t.features.customise;
  const d = appData(useLang().code as AppLang);
  const site = useLangSite();
  const date = useToday();
  const ayah = d.ayah(d.lang === 'tr' ? '94:5' : '85:14');
  const edition = site.edition.id === 'ar' ? t.app.editionArabic : site.edition.name;
  const [look, setLook] = useState<(typeof WIDE_LOOKS)[number]>(18);
  const [font, setFont] = useState(0);
  const [colour, setColour] = useState(0);
  const photo = (i: number) => (
    <button key={WIDE_LOOKS[i]} type="button" aria-label={fill(c.backgroundOption, { name: i < 3 ? t.demo.lookNames[i] : d.l('Twin Minarets') })} aria-pressed={look === WIDE_LOOKS[i]} onClick={() => setLook(WIDE_LOOKS[i])} className={RING}>
      <img src={pic(`iw_${WIDE_LOOKS[i]}`)} alt="" width={1200} height={2609} loading="lazy" decoding="async" />
    </button>
  );
  return (
    <div className="on-wide">
      <div className="style-tools">
        <div role="group" aria-label={c.font}>
          <p>{c.font}</p>
          {FONTS.map((f, i) => (
            <button key={f.id} type="button" aria-label={fill(c.fontOption, { name: f.id })} aria-pressed={font === i} onClick={() => setFont(i)} style={{ fontFamily: f.family }}
              className={`h-12 w-16 rounded-2xl text-xl font-semibold ${RING} ${font === i ? 'bg-white text-[#3a2392]' : 'bg-white/15 text-white'}`}>{c.sample}</button>
          ))}
        </div>
        <div role="group" aria-label={c.colour}>
          <p>{c.colour}</p>
          {COLOURS.map((v, i) => (
            <button key={v} type="button" aria-label={fill(c.colourOption, { number: i + 1 })} aria-pressed={colour === i} onClick={() => setColour(i)} className={`grid h-12 w-12 place-items-center rounded-full ${RING}`}>
              <span className={`block h-9 w-9 rounded-full ${colour === i ? 'ring-[3px] ring-white ring-offset-4 ring-offset-[#5f3fcb]' : ''}`} style={{ background: v }} />
            </button>
          ))}
        </div>
      </div>
      <div className="style-row" role="group" aria-label={c.background}>
        {photo(0)}{photo(1)}
        <div role="img" aria-label={fill(c.artLabel, { reference: ayah.ref, edition })}>
          <PhoneFrame><LockScreenReal ayah={ayah} src={pic(`iw_${look}`)} date={date} size={44} font={FONTS[font].family} color={COLOURS[colour]} refSize={0.5} /></PhoneFrame>
        </div>
        {photo(2)}{photo(3)}
      </div>
    </div>
  );
}

/** The lantern of the first screen, once more at the end. */
export function EndLamp() {
  return (
    <div aria-hidden="true" className="end-lamp on-wide">
      <i />
      <picture>
        <source type="image/avif" srcSet="/app/hero/lantern.avif" />
        <img src="/app/hero/lantern.webp" alt="" width={700} height={1791} loading="lazy" decoding="async" />
      </picture>
    </div>
  );
}
