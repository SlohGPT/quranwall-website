// Motion, "light comes in". One family of curves; transform, opacity and clip-path only. Everything is visible in the
// HTML: sections are hidden only by JS, below the fold (Reveal.tsx), and the hero's entrance is pure CSS that ends at
// the normal state. All of it sits under no-preference: with reduced motion nothing moves and nothing waits.
// Kept out of index.css on purpose: the shared stylesheet is inlined only up to 16 KB gzip (scripts/prerender.mjs).
// Rendered once, at the top of App, so it is in every prerendered page before the content it styles.
const CSS = `
.m-line { display: block; }
.m-line > span { display: block; }

/* lists that fold open: the phone menu's groups, the questions, the footer's guide lists on phones */
.fold { display: grid; grid-template-rows: 0fr; opacity: 0; visibility: hidden; transition: grid-template-rows 260ms cubic-bezier(.22,1,.36,1), opacity 200ms ease-out, visibility 0s 260ms; }
.fold[data-open] { grid-template-rows: 1fr; opacity: 1; visibility: inherit; transition-delay: 0s; }
.fold > * { min-height: 0; overflow: hidden; }
.fold-arrow { transition: transform 260ms cubic-bezier(.22,1,.36,1); }
@media (min-width: 640px) { .fold-phone { grid-template-rows: 1fr; opacity: 1; visibility: inherit; } .fold-phone > * { overflow: visible; } }

a, button { -webkit-tap-highlight-color: transparent; }

@media (prefers-reduced-motion: no-preference) {
  :root { --light: cubic-bezier(0.16, 1, 0.3, 1); }

  .reveal { transition: opacity 0.65s var(--light) var(--reveal-delay, 0s), transform 0.75s var(--light) var(--reveal-delay, 0s); }
  .reveal-rise.reveal-pending { opacity: 0; transform: translateY(var(--reveal-y, 16px)); }
  .reveal-card.reveal-pending { opacity: 0; transform: perspective(900px) translateY(var(--reveal-y, 26px)) rotateX(8deg) scale(0.96); }

  /* headings: line by line out of a mask, the small text around them after */
  .reveal-lines .m-line, .reveal-light .m-line { clip-path: inset(-0.35em -1em -0.45em -1em); }
  .reveal .m-line > span {
    transition: transform 0.8s var(--light) calc(var(--reveal-delay, 0s) + var(--line, 0) * 90ms),
      opacity 0.45s var(--light) calc(var(--reveal-delay, 0s) + var(--line, 0) * 90ms);
  }
  .reveal-pending .m-line > span { opacity: 0; transform: translateY(105%); }
  .reveal .m-fade {
    transition: opacity 0.6s var(--light) calc(var(--reveal-delay, 0s) + 0.18s), transform 0.7s var(--light) calc(var(--reveal-delay, 0s) + 0.18s);
  }
  .reveal-pending .m-fade { opacity: 0; transform: translateY(12px); }

  /* icons and hairlines draw from the side the page reads from */
  .reveal .m-draw { clip-path: inset(-20%); transition: clip-path 0.8s var(--light) calc(var(--reveal-delay, 0s) + 0.22s); }
  .reveal-pending .m-draw { clip-path: inset(-20% 120% -20% -20%); }
  [dir='rtl'] .reveal-pending .m-draw { clip-path: inset(-20% -20% -20% 120%); }

  /* pictures and big cards: uncovered behind a thin edge of light (the clip is on the child, so the observer still sees the box) */
  .reveal-light { position: relative; }
  .reveal-light > * { clip-path: inset(-60px -60px -60px -60px round 2rem); transition: clip-path 0.8s var(--light) var(--reveal-delay, 0s); }
  .reveal-light.reveal-pending > * { clip-path: inset(0 100% 0 0 round 2rem); }
  [dir='rtl'] .reveal-light.reveal-pending > * { clip-path: inset(0 0 0 100% round 2rem); }
  .reveal-light::after {
    content: '';
    position: absolute;
    inset: 0;
    z-index: 20;
    pointer-events: none;
    opacity: 0;
    background: linear-gradient(to right, transparent calc(100% - 90px), rgba(240, 214, 140, 0.22) calc(100% - 3px), rgba(255, 236, 180, 0.9) 100%);
  }
  .reveal-light.is-lit::after { animation: m-edge 0.8s var(--light) var(--reveal-delay, 0s); }
  [dir='rtl'] .reveal-light::after { transform: scaleX(-1); }
  [dir='rtl'] .reveal-light.is-lit::after { animation-name: m-edge-rtl; }
  @keyframes m-edge { 0% { transform: translateX(-100%); opacity: 1; } 75% { opacity: 1; } 100% { transform: translateX(0); opacity: 0; } }
  @keyframes m-edge-rtl { 0% { transform: translateX(100%) scaleX(-1); opacity: 1; } 75% { opacity: 1; } 100% { transform: translateX(0) scaleX(-1); opacity: 0; } }

  /* the star lattice draws outward */
  .m-star { clip-path: circle(150% at 50% 40%); transition: clip-path 1.6s var(--light); }
  .m-star.star-pending { clip-path: circle(0% at 50% 40%); }

  /* --- the hero, once on load, under 1.2 s. Title and buttons only move, so they paint with the first frame. --- */
  @keyframes m-up { from { transform: translateY(var(--from, 0.45em)); } }
  .hero .hero-h1 .m-line {
    padding-bottom: 0.45em;
    margin-bottom: -0.45em;
    -webkit-mask-image: linear-gradient(#000 calc(100% - 0.2em), transparent);
    mask-image: linear-gradient(#000 calc(100% - 0.2em), transparent);
  }
  .hero .hero-h1 .m-line > span { animation: m-up 0.8s var(--light) calc(var(--line, 0) * 100ms) backwards; }
  .hero .hero-proof { --from: -10px; animation: m-up 0.6s var(--light) backwards; }
  .hero .hero-sub { --from: 14px; animation: m-up 0.7s var(--light) 0.16s backwards; }
  .hero .hero-ctas { --from: 22px; animation: m-up 0.7s var(--light) 0.24s backwards; }
  .hero .hero-rating { --from: 18px; animation: m-up 0.7s var(--light) 0.32s backwards; }

  /* the phone glides up with a slight tilt that settles ... */
  @keyframes m-phone { from { transform: perspective(900px) translateY(64px) rotateX(11deg); } }
  @keyframes m-phone-back { from { transform: perspective(900px) translateY(90px) rotateX(10deg) rotate(-11deg); } }
  .hero .hero-phone-frame, .hero .hero-front { transform-origin: 50% 0; animation: m-phone 0.8s var(--light) 0.08s backwards; }
  .hero .hero-back { animation: m-phone-back 0.9s var(--light) 0.14s backwards; }

  /* ... and its Lock Screen wakes: the screen brightens, the clock, then the ayah as one piece, then the rest */
  @keyframes m-wake { from { opacity: 0.86; } }
  @keyframes m-in { from { opacity: 0; transform: translateY(10px); } }
  .hero .ls-wake { animation: m-wake 0.7s ease-out 0.22s backwards; }
  .hero .ls-clock { animation: m-in 0.5s var(--light) 0.36s backwards; }
  .hero .ls-verse { animation: m-in 0.55s var(--light) 0.6s backwards; }
  .hero-phone .ls-ar { animation: m-in 0.45s var(--light) 0.54s backwards; }
  .hero-phone .ls-tr { animation: m-in 0.45s var(--light) 0.65s backwards; }
  .hero-phone .ls-ref { animation: m-in 0.45s var(--light) 0.73s backwards; }

  /* showpiece: the chosen ayah moves onto the Lock Screen as the reader scrolls (features, first card) */
  @keyframes m-chosen { from { opacity: 0.25; transform: translateY(60px) scale(1.16); } to { opacity: 1; transform: none; } }
  @supports (animation-timeline: view()) {
    .m-showpiece { view-timeline: --chosen block; }
    .m-showpiece [data-words] { animation: m-chosen linear both; animation-timeline: --chosen; animation-range: entry 25% cover 50%; }
  }
  @supports not (animation-timeline: view()) {
    .reveal .m-showpiece [data-words] { transition: opacity 0.8s var(--light) 0.45s, transform 0.8s var(--light) 0.45s; }
    .reveal-pending .m-showpiece [data-words] { opacity: 0.25; transform: translateY(60px) scale(1.16); }
  }

  /* a pressed link or button gives way a little (scale, so it never fights a transform); the drawn app has its own */
  :where(a, button) { transition: scale 120ms ease-out; }
  .transition-colors:is(a, button) { transition-property: color, background-color, border-color, fill, stroke, scale; }
  .transition-opacity:is(a, button) { transition-property: opacity, scale; }
  :is(a, button):not(.app-press):active { scale: 0.98; transition: scale 120ms ease-out; }
}
`
  .replace(/\/\*[\s\S]*?\*\//g, '')
  .replace(/\s+/g, ' ');

export default function MotionCss() {
  return <style dangerouslySetInnerHTML={{ __html: CSS }} />;
}
