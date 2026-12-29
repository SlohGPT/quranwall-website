/*
 * The look of articles and guides (docs/ARTICLE-LOOK.md). A string and not index.css: the shared stylesheet is inlined only up to
 * 16 KB gzip (scripts/prerender.mjs), and only these pages need it.
 * Phones (under 744 px) keep the text sizes they had; from 744 px up the same words are set like a magazine.
 * --col is the text column, --grid the text and the contents list, --out what is left beside them: a scene takes it back to reach
 * the edges of the window. Arabic pages are mirrored: places are written as start and end.
 */
const rosette = (line: string, fill: string) =>
  `url("data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64' fill='none' stroke='${line}'><g fill='${fill}' stroke-width='1.500'><path d='M12 12h40v40H12z'/><path d='M32 3.700 60.300 32 32 60.300 3.700 32z'/></g><path d='M12 12h40v40H12z' stroke-width='1.500'/><circle cx='32' cy='32' r='18.500' fill='${fill}' stroke-width='1.200'/></svg>`,
  )}")`;

export const LOOK_CSS = `
.qa{--col:calc(100vw - 2rem);--grid:var(--col);--out:calc((100vw - var(--grid))/2);--brass:#e3c07a;--soft-white:rgba(255,255,255,.82);position:relative;overflow-x:clip}
.qa-in{width:var(--grid);margin-inline:auto}
.qa-wide{position:relative;z-index:1;width:100vw;margin-inline-start:calc(-1*var(--out));overflow:hidden;isolation:isolate}
.qa-wide>picture,.qa-wide>picture>img,.qa-ground,.qa-ground img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.qa-wide>picture,.qa-ground{z-index:-1}
.qa-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.qa-only-wide{display:none}

/* distances, below everything that sets its own */
.post-prose>*+*{margin-top:22px}
.qa .post-prose>h2{margin:3.5rem 0 1rem}
.qa .post-prose>h3{margin:2.25rem 0 .5rem}
.qa .post-prose>:is(h2,h3)+:not(h2,h3,.qa-wide,.qa-page){margin-top:0!important}
.qa-quote{padding-inline-start:1.5rem;border-inline-start:3px double var(--brass);margin-block:2rem;color:#fff}
.qa-quote cite{display:block;margin-top:.625rem;font-size:14px;font-style:normal;font-weight:600;color:var(--brass)}
.qa-view{height:16rem;margin-block:2.5rem}

/* the answer: the one tinted panel */
.qa-answer{padding:1.125rem 1.25rem 1.25rem;border-radius:1rem;background:linear-gradient(120deg,#3d2a83,#33226c)}
.qa-answer>p:first-child{color:var(--brass);font-size:1.125rem;font-weight:700;margin-bottom:.375rem}

/* advice: words inside a fine double gold frame, like the margin of a manuscript */
.qa-note{position:relative;margin:2.25rem 0!important;padding:1.375rem 1.375rem 1.5rem;border:2px solid #b8934a;outline:1px solid rgba(217,185,104,.6);outline-offset:4px}
.qa-note>p{color:var(--brass);font-size:.875rem;font-weight:700;margin-bottom:.375rem}

/* the sentence to keep */
.qa-keep{margin:2.5rem 0!important;padding-top:3.25rem;background:${rosette('#d9b968', 'none')} 0 0/2.25rem no-repeat}
[dir=rtl] .qa-keep{background-position:100% 0}

/* one figure */
.qa-figure{margin:2.5rem 0!important}
.qa-figure>p:first-child{font-size:4.5rem;line-height:.95;font-weight:700;letter-spacing:-.05em;color:var(--brass)}
.qa-figure>p:nth-child(2){margin-top:.75rem;font-weight:700;color:#fff}
.qa-figure>p:nth-child(3){margin-top:.375rem;font-size:15px;line-height:1.6;color:rgba(255,255,255,.7)}

/* steps: brass numbers */
.qa-steps{list-style:none;margin:1.25rem 0;padding:0;counter-reset:s}
.qa-steps>li{display:grid;grid-template-columns:2.75rem 1fr;align-items:baseline;padding:.875rem 0;counter-increment:s;color:var(--soft-white)}
.qa-steps>li::before{content:counter(s);font-size:2.25rem;line-height:1;font-weight:700;letter-spacing:-.05em;color:var(--brass)}
.qa-steps>li+li{border-top:1px solid rgba(255,255,255,.1)}

/* lists */
.qa-rows{list-style:none;margin:1.25rem 0;padding:0;position:relative}
.qa-rows>li{padding:1rem 0}
.qa-rows>li+li{border-top:1px solid rgba(255,255,255,.1)}
.qa-rows .lab{display:block;font-size:17px;line-height:1.35;font-weight:700;color:#fff}
.qa-rows :is(.lab,.say) p{color:inherit}
.qa-rows .num{color:var(--brass);font-variant-numeric:tabular-nums}
.qa-rows .say{font-size:16px;line-height:1.6;color:rgba(255,255,255,.78);margin-top:.25rem}
.qa-list{list-style:none;margin:1rem 0;padding:0}
.qa-list>li{position:relative;padding-inline-start:1.5rem;color:var(--soft-white)}
.qa-list>li+li{margin-top:.75rem}
.qa-list>li::before{content:'';position:absolute;inset-inline-start:.125rem;top:.72em;width:.4375rem;height:.4375rem;rotate:45deg;background:var(--brass)}
.qa-niche{margin:1.5rem 0 0;border-radius:14rem 14rem .75rem .75rem;overflow:hidden;height:min(112vw,34rem)}
.qa-niche img{width:100%;height:100%;object-fit:cover}

/* a scene: the ground is a photograph or the violet of the app, on it a phone and words */
.qa-scene{margin-block:3rem!important;padding:3.25rem calc(var(--out)) 3.5rem;background:#1b1034}
.qa-scene .qa-phone{width:min(72vw,300px);margin:0 auto}
.qa-scene figcaption{margin-top:1.25rem;text-align:center;font-size:14px;line-height:1.5;color:rgba(255,255,255,.86)}
.qa-scene .qa-steps{margin-top:2.25rem;margin-bottom:0}
.qa-violet{background:radial-gradient(70% 80% at 26% 52%,#7d5bea,#5f3fcb 52%,#4a2fac)}
.qa-violet .qa-steps>li+li{border-color:rgba(255,255,255,.22)}
.qa-violet .qa-steps>li{color:rgba(255,255,255,.94)}
.qa-violet .qa-steps>li::before{color:#ffe0a0}
.qa-shade::after{content:'';position:absolute;inset:0;z-index:-1;background:linear-gradient(rgba(14,8,28,.2),rgba(14,8,28,.72) 46%,rgba(14,8,28,.86))}
.qa-light figcaption{color:#3a2a68}
.qa-dark::after{content:'';position:absolute;inset:0;z-index:-1;background:linear-gradient(rgba(14,8,28,.62),rgba(14,8,28,.2) 40%,rgba(14,8,28,.35))}

/* the quiet line to the App Store in the middle, the last scene at the end */
.qa-mid{margin:3rem 0!important;padding:2rem 0;border-block:1px solid rgba(227,192,122,.45);text-align:center}
.qa-end{margin-block:4rem 0!important;padding:4.5rem calc(var(--out)) 6rem;text-align:center;background:#3a2673}
.qa-end::before{content:'';position:absolute;inset:0 0 auto;height:40%;z-index:-1;background:linear-gradient(#1e1338,rgba(30,19,56,0))}
.qa-end::after{content:'';position:absolute;inset:0;z-index:-1;background:radial-gradient(60% 50% at 50% 50%,rgba(52,18,84,.6),rgba(52,18,84,0))}
.qa-night{padding-top:12rem}
.qa-night>picture>img{object-position:50% 0}
.qa-lamp{display:none}

/* the pages of the Quran: a book page. On a phone the page stays dark, for reading at night. */
.qa-page{position:relative;z-index:1;margin:2.5rem -.5rem;padding:2.75rem 1.25rem 1.75rem;background:linear-gradient(#2b1c5a,#251850);--line:rgba(217,185,104,.75)}
.qa-page::after{content:'';position:absolute;inset:.4375rem;pointer-events:none;border:2px solid var(--line);outline:1px solid var(--line);outline-offset:3px}
.qa-page>p:first-child{text-align:center}
.qa-page .t{font-size:.75rem;font-weight:600;letter-spacing:.18em;text-transform:uppercase;color:var(--brass)}
.qa-page .bas{margin-top:1.25rem;font-size:1.25rem;line-height:2.1;text-align:center;color:rgba(255,255,255,.8)}
.qa-page blockquote{position:relative;padding:1.5rem 0}
.qa-page .ar{font-size:1.55rem;line-height:2.15;color:#fff}
.qa-page .la{margin-top:1rem;font-size:16px;font-style:italic;line-height:1.7;color:rgba(255,255,255,.66)}
.qa-page .tr{margin-top:.75rem;font-size:18px;line-height:1.65;color:rgba(255,255,255,.92)}
.qa-page .n{display:grid;place-items:center;width:3rem;height:3rem;margin:1.75rem auto -.5rem;font-size:13px;font-weight:700;line-height:1;color:var(--brass);background:${rosette('#d9b968', '#291a57')} 50%/contain no-repeat;font-variant-numeric:tabular-nums}
.qa-page figcaption{padding:1.25rem 0 .75rem;font-size:.75rem;line-height:1.65;color:rgba(255,255,255,.62)}
.qa-page figcaption a{text-decoration:underline;text-underline-offset:2px}
@media (min-width:640px) and (max-width:743px){.qa{--col:calc(100vw - 3rem)}.qa-page .ar{font-size:1.85rem}.qa-page .la{font-size:17px}.qa-page .tr{font-size:19px}.qa-page .t{font-size:.875rem}.qa-page .bas{font-size:1.5rem}}

/* who wrote it, what comes next */
.qa-who{display:flex;gap:1.25rem;align-items:center;margin-top:3rem;padding-top:1.75rem;border-top:1px solid rgba(255,255,255,.12)}
.qa-next{display:grid;margin-top:1rem}
.qa-next a{display:block;padding:1rem 0;border-top:1px solid rgba(255,255,255,.12);font-size:16px;line-height:1.4;font-weight:600;color:#fff}
.qa-next a:hover{color:var(--brass)}
.qa-next span{display:block;font-size:14px;font-weight:400;color:rgba(255,255,255,.7);margin-bottom:.125rem}

@media (min-width:744px){
  .qa{--col:640px}
  .qa-only-wide{display:block}
  .qa-top{position:relative;padding:6.5rem 0 0}
  .qa-top::before{content:'';position:absolute;inset:0 0 auto;height:44rem;background:radial-gradient(46rem 34rem at calc(50% + 21rem) 24rem,rgba(238,158,84,.4),rgba(190,84,110,.2) 45%,rgba(120,60,160,0) 75%),linear-gradient(#3a2885,#1e1338);-webkit-mask-image:linear-gradient(#000 60%,transparent);mask-image:linear-gradient(#000 60%,transparent)}
  [dir=rtl] .qa-top::before{scale:-1 1}
  .qa-top>*{position:relative}
  .qa h1{font-size:clamp(2.75rem,3.45vw,4rem);line-height:1.06;letter-spacing:-.035em;font-weight:700}
  .qa .qa-lead{font-size:1.3125rem;line-height:1.5;color:rgba(255,255,255,.86)}
  .qa-cover img{border-radius:1.25rem}
  .qa-body{padding-top:3.5rem}
  .qa .qa-txt{font-size:1.1875rem;line-height:1.72}
  .post-prose>*+*{margin-top:1.625rem}
  .qa-view{height:34rem;margin-block:5rem 0}
  .qa-view img[src*=dawn]{object-position:50% 90%}
  .qa-quote{margin-block:3rem;padding-inline-start:2rem}
  .qa .qa-quote p{font-size:1.75rem;line-height:1.45}
  .qa .post-prose>h2{position:relative;font-size:2.5rem;line-height:1.12;letter-spacing:-.03em;margin:6rem 0 1.75rem!important;padding:0;border:0}
  .qa .post-prose>h2::before{font-size:1.25rem;letter-spacing:0;margin-bottom:.875rem;color:var(--brass)}
  .qa .post-prose>h3{font-size:1.625rem;line-height:1.25;letter-spacing:-.015em;margin:3.25rem 0 .75rem!important}
  .qa .post-prose>.qa-wide+h2,.qa .post-prose>.qa-page+h2{margin-top:5rem!important}

  .qa-answer{display:grid;grid-template-columns:9.5rem 1fr;gap:1.5rem;padding:2.25rem 2.5rem;border-radius:1.25rem}
  .qa-answer>p:first-child{font-size:1.25rem;line-height:1.6;margin:0}
  .qa-answer .qa-txt{font-size:1.25rem;line-height:1.6;color:#fff}
  .qa-answer>:only-child{grid-column:1/-1}
  .qa-note{margin:3.25rem 0!important;padding:2rem 2.25rem 2.125rem;outline-offset:5px}
  .qa-note>p{font-size:1.125rem}
  .qa-keep{margin:4.5rem 0!important;padding-top:4.5rem;background-size:3rem}
  .qa-keep .qa-txt{font-size:1.75rem;line-height:1.42;letter-spacing:-.015em;color:#fff}
  .qa-figure{display:grid;grid-template-columns:auto 1fr;column-gap:2.75rem;align-content:center;margin:4.5rem 0!important}
  .qa-figure>p:first-child{grid-row:1/3;font-size:10rem;line-height:.8}
  .qa-figure>p:nth-child(2){align-self:end;margin:0;font-size:1.5rem;line-height:1.25;letter-spacing:-.015em}
  .qa-figure>p:nth-child(3){font-size:1.125rem;color:rgba(255,255,255,.76)}
  .qa-figure>p:nth-child(2):last-child{grid-row:1/3;align-self:center}
  .qa-figure.long{display:block}.qa-figure.long>p:first-child{font-size:5rem;line-height:1;margin-bottom:1.25rem}

  .qa-steps{margin:2rem 0 2.5rem}
  .qa-steps>li{grid-template-columns:5.25rem 1fr;padding:1.5rem 0;align-items:center}
  .qa-steps>li::before{font-size:4.25rem;line-height:.95}
  .qa-rows{margin:2.25rem 0 2.5rem}
  .qa-rows>li{display:grid;grid-template-columns:12.5rem 1fr;column-gap:2rem;padding:1.5rem 0}
  .qa-rows>li>:only-child{grid-column:1/3}
  .qa-rows .lab{font-size:1.3125rem;line-height:1.35;letter-spacing:-.01em}
  .qa-rows .num{font-size:1.75rem;line-height:1.05;letter-spacing:-.03em}
  .qa-rows .say{font-size:1.125rem;line-height:1.6;margin:0}
  .qa-list>li+li{margin-top:1.125rem}
  .qa-list>li{padding-inline-start:2.25rem}
  .qa-list>li::before{width:.5625rem;height:.5625rem;inset-inline-start:.25rem;top:.78em}
  .qa-niche{width:27rem;height:36rem;margin:3rem auto 0}

  .qa-scene{margin-block:5.5rem!important;padding-block:5.5rem 0}
  .qa-scene .qa-phone{width:380px}
  .qa-scene figcaption{font-size:1.125rem}
  .qa-pair{display:grid;grid-template-columns:330px 1fr;column-gap:3.25rem;align-items:center;padding-inline:3rem}
  .qa-pair .qa-phone{width:330px;margin:0 0 -9rem}
  .qa-pair>.qa-side{padding-bottom:5rem}
  .qa-pair .qa-steps{margin:0}
  .qa-pair .qa-steps>li{grid-template-columns:4.25rem 1fr}
  .qa-pair .qa-steps>li::before{font-size:3.5rem}
  .qa-pair>figure{display:contents}
  .qa-pair .qa-phone{grid-column:1;grid-row:1/3}
  .qa-pair>.qa-side{grid-column:2}
  .qa-pair:has(figcaption){row-gap:0}
  .qa-pair:has(figcaption)>.qa-side{grid-row:1;padding-bottom:0;align-self:end}
  .qa-pair figcaption{grid-column:2;grid-row:2;align-self:start;margin:1.75rem 0 5rem;text-align:start}
  .qa-pair .qa-rows{margin:0}
  .qa-pair .qa-rows>li{display:block;border-color:rgba(255,255,255,.22)}
  .qa-pair .qa-rows .say{margin-top:.375rem;color:rgba(255,255,255,.9)}
  .qa-flip{grid-template-columns:1fr 330px}
  .qa-flip .qa-phone{grid-column:2}
  .qa-flip>.qa-side,.qa-flip figcaption{grid-column:1}
  .qa-solo figure{display:flex;flex-direction:column}
  .qa-solo figcaption{order:-1;margin:0 0 2.25rem}
  .qa-solo .qa-phone{margin-bottom:-9rem}
  .qa-solo{padding-top:3.5rem}
  .qa-shade::after{background:linear-gradient(to right,rgba(14,8,28,.1),rgba(14,8,28,.72) 46%,rgba(14,8,28,.88))}
  [dir=rtl] .qa-shade::after,.qa-flip::after{scale:-1 1}
  .qa-arch{padding-block:0;background:#fcdfce;height:900px}
  .qa-arch>picture>img{width:2600px;max-width:none;left:50%;translate:-50%;inset:auto;left:50%;top:0;height:930px;object-fit:fill}
  .qa-arch .qa-phone{width:390px;padding-top:150px}
  .qa-arch figcaption{position:absolute;inset:44px 0 auto;margin:0;font-size:1.125rem;font-weight:500}

  .qa-mid{display:grid;grid-template-columns:5rem 1fr auto;column-gap:1.75rem;align-items:center;margin:5rem 0!important;padding:2.25rem 0;text-align:start}
  .qa-mid>*{margin:0!important}
  .qa-mid>img{grid-row:1/4;width:5rem;height:5rem;border-radius:1.25rem}
  .qa-mid>.badge{grid-column:3;grid-row:1/4}
  .qa-mid>:is(ul,p){grid-column:2;justify-content:flex-start!important;max-width:none}
  .qa-mid>details{grid-column:1/4;margin-top:1.25rem!important}
  .qa-end{margin-top:7rem!important;padding-block:20rem 7rem}
  .qa-end .h{font-size:clamp(2.75rem,3.7vw,4.25rem);line-height:1.06;letter-spacing:-.032em;max-width:16em;margin-inline:auto;text-wrap:balance}
  .qa-end .d{font-size:1.3125rem;max-width:33rem;color:#fff;margin-top:1.25rem}
  .qa-mid ul,.qa-mid .r{font-size:1rem}
  .qa-end ul,.qa-end .r{font-size:1.125rem;color:rgba(255,255,255,.86)}
  .qa-end summary{color:rgba(255,255,255,.86)}
  .qa-lamp{display:block;position:absolute;left:50%;top:0;width:150px;height:300px;translate:-50%}
  .qa-lamp i{position:absolute;left:43.5%;top:0;width:13%;height:52px;background:url(/app/hero/chain.webp) 50% 100%/100% auto repeat-y}
  .qa-lamp picture{position:absolute;inset:40px 0 auto;width:100px;margin:auto}
  .qa-lamp img{width:100px;height:auto}
  .qa-lamp::after{content:'';position:absolute;left:50%;top:160px;width:520px;height:520px;translate:-50% -50%;background:radial-gradient(closest-side,rgba(255,214,130,.5),rgba(255,176,84,.22) 34%,rgba(255,150,80,.07) 66%,rgba(255,150,80,0));mix-blend-mode:screen}

  .qa-page{width:calc(100vw - 4rem);max-width:1120px;margin:4rem 0 5rem;margin-inline-start:calc((min(100vw - 4rem,1120px) - var(--grid))/-2);padding:6rem calc((min(100vw - 4rem,1120px) - 720px)/2) 4.5rem;color:#2a1a5e;background:url(/assets/phone-grain.png) 0 0/64px,linear-gradient(#f6e9d2,#f1e0c3);--line:#bd9142;box-shadow:0 2rem 5rem rgba(6,2,20,.4)}
  .qa-page::after{inset:1.75rem;border-width:4px;outline:1.5px solid #3f2b94;outline-offset:6px;box-shadow:inset 0 0 0 4px #f4e5ca,inset 0 0 0 5.5px #bd9142}
  .qa-page .t{font-size:1.875rem;line-height:1.2;font-weight:700;letter-spacing:-.02em;text-transform:none;color:#3a2578}
  .qa-page .bas{margin-top:1.75rem;font-size:2.625rem;line-height:2;color:#7a5518}
  .qa-page .rows{margin-top:1.5rem}
  .qa-page blockquote{padding:2.75rem 0}
  .qa-page blockquote+blockquote{border-top:1px solid rgba(160,112,40,.32)}
  .qa-page .ar{font-size:2.75rem;line-height:2.12;color:#24154f}
  .qa-page .la{margin-top:1.5rem;font-size:1.125rem;line-height:1.7;color:#6d5a86}
  .qa-page .tr{margin-top:.875rem;font-size:1.4375rem;line-height:1.6;color:#33215f}
  .qa-page .n{position:absolute;margin:0;inset-inline-start:-6rem;top:4.25rem;width:3.75rem;height:3.75rem;font-size:1.0625rem;color:#6b4710;background-image:${rosette('#b07f2c', '#faf0dc')}}
  .qa-page figcaption{padding-top:2rem;border-top:1px solid rgba(160,112,40,.32);font-size:1rem;color:#6a5470}

  .qa-next{grid-template-columns:1fr 1fr;column-gap:2.5rem;margin-top:1.5rem}
  .qa-next a{font-size:1.1875rem;padding:1.25rem 0}
  .qa-next span{font-size:.9375rem;margin-bottom:.375rem}
  .qa-more{width:min(100vw - 4rem,1240px);margin-inline:auto}
}
/* app guides: title in the evening light under the lantern, each section a heading beside its words */
.qg-hero{background:#2b1b5c;padding:7rem calc(var(--out)) 3rem;text-align:center}
.qg-hero::after{content:'';position:absolute;inset:0;z-index:-1;background:linear-gradient(rgba(30,19,56,.72),rgba(30,19,56,.35) 60%,#1e1338)}
.qg-hero>nav{display:flex;justify-content:center;margin-bottom:1.5rem}
.qg-hero>nav,.qg-hero>nav a{color:rgba(255,255,255,.85)}
.qg-sec{padding-top:3.5rem}
.qg-sec .p,.qg-sec .qa-steps p,.qg-sec .qa-list,.qg-faq p{font-size:1.125rem;line-height:1.625;color:var(--soft-white)}
.qg-sec .p{margin-top:1rem}
.qg-sec .qa-steps h3{font-size:1.125rem;line-height:1.375;font-weight:600;color:#fff}
.qg-sec .qa-steps>li{align-items:start}
.qg-table{width:100%;margin-top:1.25rem;text-align:start}
.qg-table tr{display:block;padding:1rem 0;border-top:1px solid rgba(255,255,255,.14)}
.qg-table th[scope=row]{display:block;text-align:start;font-size:1.125rem;font-weight:700;color:var(--brass);padding-bottom:.25rem}
.qg-table td{display:block;padding:.25rem 0;color:var(--soft-white)}
.qg-table td span{display:block;font-size:.875rem;color:rgba(255,255,255,.65)}
.qg-table thead{display:none}
.qg-shots{display:grid;grid-template-columns:1fr 1fr;gap:1.25rem;margin:2rem auto 0;max-width:28rem}
.qg-shots.many{max-width:none}
.qg-shots:has(>:only-child){grid-template-columns:min(100%,15rem);justify-content:center}
.qg-shots figcaption{margin-top:.75rem;text-align:center;font-size:.875rem;line-height:1.4;color:rgba(255,255,255,.76)}
.qg-faq>div{padding:1.25rem 0;border-top:1px solid rgba(255,255,255,.14)}
.qg-faq h3{font-size:1.125rem;font-weight:600;color:#fff}
.qg-faq p{margin-top:.25rem}
.qg-fixes>div{padding:1.5rem 0;border-top:1px solid rgba(255,255,255,.14)}
.qg-fixes h3{font-size:1.125rem;line-height:1.375;font-weight:700;color:#fff}
.qg-fixes p{margin-top:.5rem;font-size:1rem;line-height:1.625;color:rgba(255,255,255,.76)}
.qg-fixes p+p{color:#fff}
.qg-next{padding-top:3.5rem;display:grid}
.qg-next a{padding:1.125rem 0;border-top:1px solid rgba(255,255,255,.14)}
.qg-next b{display:block;font-weight:600;color:var(--brass)}
.qg-next span{display:block;margin-top:.25rem;font-size:.875rem;line-height:1.6;color:rgba(255,255,255,.76)}
.qg-answer{margin-top:1.5rem}
.qg-answer h2{font-size:1.25rem;font-weight:600;color:var(--brass);margin-bottom:.75rem}
@media (min-width:744px){
  .qg-hero{padding:25rem calc(var(--out)) 7rem;margin-top:0}
  .qg-hero .qa-lamp{top:4.75rem}
  .qg-hero>nav{position:absolute;inset:7rem auto auto var(--out);margin:0}
  .qa .qg-hero h1{font-size:clamp(3rem,4.5vw,5rem);line-height:1.03;max-width:13em;margin-inline:auto}
  .qg-hero .i{font-size:1.375rem;max-width:34rem;margin-top:1.5rem;color:#fff}
  .qg-answer{margin-top:0}
  .qg-answer h2{line-height:1.6;margin:0}
  .qg-sec{padding-top:6.5rem}
  .qg-sec h2.h{font-size:2.75rem;line-height:1.08;letter-spacing:-.032em}
  .qg-sec .p,.qg-sec .qa-steps p,.qg-sec .qa-list,.qg-faq p{font-size:1.1875rem;line-height:1.7}
  .qg-sec .p{margin-top:1.75rem}
  .qg-sec .qa-steps h3,.qg-faq h3{font-size:1.4375rem;line-height:1.3;letter-spacing:-.015em}
  .qg-sec .qa-steps>li{align-items:center}
  .qg-table{margin-top:2.5rem;border-collapse:collapse}
  .qg-table thead{display:table-header-group}
  .qg-table tr{display:table-row;border-top:1px solid rgba(255,255,255,.16)}
  .qg-table thead tr{border:0}
  .qg-table thead th{padding:0 2rem 1rem 0;text-align:start;font-size:1rem;font-weight:500;color:rgba(255,255,255,.7)}
  .qg-table th[scope=row]{display:table-cell;width:30%;vertical-align:top;padding:1.5rem 2rem 1.625rem 0;font-size:1.875rem;line-height:1.15;letter-spacing:-.03em}
  .qg-table td{display:table-cell;vertical-align:top;padding:1.625rem 2rem 1.625rem 0;font-size:1.1875rem;line-height:1.5}
  .qg-table td span{display:none}
  .qg-shots{gap:2.5rem;max-width:36rem;margin-top:3.5rem}
  .qg-shots.many{grid-template-columns:repeat(4,1fr);gap:1.75rem}
  .qg-shots figcaption{margin-top:1.25rem;font-size:1.125rem}
  .qg-faq{margin-top:2.5rem}
  .qg-faq>div{display:grid;grid-template-columns:2fr 3fr;column-gap:3rem;padding:1.75rem 0}
  .qg-faq p{margin:0}
  .qg-fixes{display:grid;grid-template-columns:1fr 1fr;column-gap:3.5rem;margin-top:2.5rem}
  .qg-fixes h3{font-size:1.3125rem}.qg-fixes p{font-size:1.125rem}
  .qg-next{grid-template-columns:repeat(3,1fr);column-gap:2.5rem;padding-top:6rem}
  .qg-next a{padding:1.5rem 0}
  .qg-next b{font-size:1.3125rem;letter-spacing:-.01em}.qg-next span{font-size:1.125rem}
}
@media (min-width:1180px){
  .qg-sec.shots{display:grid;grid-template-columns:minmax(0,500px) minmax(0,1fr);column-gap:5rem;align-items:start}
  .qg-sec.shots>:is(h2,.p,ol,ul){grid-column:1}
  .qg-sec.shots>h2{grid-column:1/3}
  .qg-sec.shots>.qg-shots{grid-column:2;grid-row:2/20;margin:1.5rem 0 0;max-width:none;gap:1.75rem}
  .qg-sec.text{display:grid;grid-template-columns:18rem minmax(0,1fr);column-gap:4rem}
  .qg-sec.text>:not(h2){grid-column:2}
  .qg-sec.text>h2{grid-row:1/20;font-size:2.25rem!important}
  .qg-sec.text>:nth-child(2){margin-top:.25rem}
}
@media (min-width:744px) and (max-width:899px){
  .qa-page{padding-inline:8rem 4rem}
  .qa-page .n{inset-inline-start:-4.75rem;width:3.25rem;height:3.25rem;font-size:.9375rem}
  .qa-pair{grid-template-columns:290px 1fr;column-gap:2.25rem;padding-inline:2.25rem}
  .qa-flip{grid-template-columns:1fr 290px}
  .qa-pair .qa-phone{width:290px}
  .qa-pair .qa-steps>li{grid-template-columns:3.25rem 1fr}
  .qa-pair .qa-steps>li::before{font-size:2.75rem}
}
@media (min-width:1180px){
  .qa{--col:700px;--grid:1060px}
  .qa-cols{display:grid;grid-template-columns:var(--col) 250px;justify-content:space-between}
  .qa-top.qa-two .qa-in{width:min(100vw - 6rem,1240px);display:grid;grid-template-columns:1fr minmax(0,48%);column-gap:4rem}
  .qa-two .qa-in>nav{grid-column:1/3;margin-bottom:3rem}
  .qa-two header{align-self:center}
  .qa-two .qa-cover{grid-column:2;grid-row:2;margin:0;align-self:center}
  .qa-two .qa-answer{grid-column:1/3;margin-top:3.5rem;grid-template-columns:12rem 1fr;padding:2.5rem 3rem}
  .qa-pair{grid-template-columns:380px 520px;justify-content:center;column-gap:6.5rem}
  .qa-flip{grid-template-columns:520px 380px}
  .qa-pair .qa-phone{width:380px}
  .qa-pair .qa-steps>li{grid-template-columns:5.25rem 1fr}
  .qa-pair .qa-steps>li::before{font-size:4.25rem}
  /* a niche stands beside its list; the ground behind it hides the contents list while it passes */
  .qa-beside{position:relative;z-index:1}
  .qa-beside>.qa-niche{position:absolute;margin:0;inset-inline-start:calc(100% + 4rem);top:0;width:min(var(--out) + 250px,25rem);height:min(100%,34rem)}
  .qa-beside::after{content:'';position:absolute;z-index:-1;inset-block:-1px;inset-inline-start:calc(100% + 3rem);width:calc(var(--out) + 21rem);background:#1e1338}
}

@media (min-width:1700px){.qa{--col:760px;--grid:1140px}.qa .qa-txt{font-size:1.25rem}.qa-keep .qa-txt{font-size:1.875rem}}
`;

/* The overview of the articles, from 768 px up: a title in the evening light, one article large, the rest open in three columns. */
export const BLOG_CSS = `
@media (min-width:768px){
  .qb{position:relative;isolation:isolate}
  .qb::before{content:'';position:absolute;z-index:-1;top:0;left:50%;width:100vw;height:48rem;translate:-50%;background:linear-gradient(90deg,#1e1338 18%,rgba(30,19,56,.78) 42%,rgba(30,19,56,0) 78%),linear-gradient(rgba(30,19,56,.55),rgba(30,19,56,0) 24%,rgba(30,19,56,0) 52%,#1e1338 96%),url(/app/article/arches-night.avif) 50% 30%/cover}
  .qb-top{max-width:60rem!important;margin-block:3.5rem 2.5rem!important}
  .qb-top p:first-child{font-size:1.125rem;letter-spacing:0;text-transform:none}
  .qb-top h1{font-size:clamp(3.25rem,5.2vw,5.25rem)!important;line-height:1.03!important;letter-spacing:-.04em;font-weight:700;text-wrap:balance}
  .qb-top h1+p{font-size:1.375rem;line-height:1.5;color:rgba(255,255,255,.86);max-width:40rem;margin-top:1.5rem}
  .qb-chip{border:0!important;border-radius:0;padding:0;margin-inline-end:1.75rem;font-size:1.0625rem;font-weight:500;color:rgba(255,255,255,.86)}
  .qb nav+section,.qb nav{margin-bottom:3.5rem}
  .qb-topic{margin-bottom:7rem!important}.qb-topic:last-of-type{margin-bottom:3rem!important}
  .qb-topic>h2{font-size:2.5rem;line-height:1.1;letter-spacing:-.03em;margin-bottom:2.25rem}
  .qb-grid{grid-template-columns:repeat(6,1fr);gap:3.75rem 2rem}
  .qb-card{grid-column:span 2;flex-direction:column;gap:1.375rem}
  .qb-half{grid-column:span 3}
  .qb-cover{width:100%;border-radius:1rem}
  .qb-label{display:none}
  .qb-title{font-size:1.4375rem;line-height:1.25;letter-spacing:-.018em}
  .qb-say{margin-top:.75rem;font-size:1.125rem;line-height:1.55;color:rgba(255,255,255,.76)}
  .qb-meta{margin-top:.875rem;font-size:.9375rem}
  .qb-large{grid-column:1/-1;flex-direction:row;align-items:center;gap:clamp(2rem,4vw,4rem)}
  .qb-large .qb-cover{width:57%;border-radius:1.25rem}
  .qb-large .qb-title{font-size:clamp(1.75rem,2.9vw,2.75rem);line-height:1.1;letter-spacing:-.032em}
  .qb-large .qb-say{font-size:1.25rem}
}
@media (min-width:768px) and (max-width:1023px){.qb-card:not(.qb-large){grid-column:span 3}}
`;
