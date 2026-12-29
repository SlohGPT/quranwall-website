// How the page arrives: one small thing, the same everywhere. Every part fades in and glides up a few pixels, on one curve, once.
// The values are shared with faithwall.app and notewall.info (docs/journal/29). Opacity and transform only. Everything is visible in
// the HTML: sections are hidden only by JS, below the fold (Reveal.tsx), the first screen is pure CSS that ends at the normal state,
// and all of it sits under no-preference. Coming back in the browser (.seen on <html>) shows the page as it was left.
// Kept out of index.css on purpose: the shared stylesheet is inlined only up to 16 KB gzip (scripts/prerender.mjs).
// Rendered once, at the top of App, so it is in every prerendered page before the content it styles.
const CSS = `
/* lists that fold open: the phone menu's groups, the questions, the footer's guide lists on phones */
.fold { display: grid; grid-template-rows: 0fr; opacity: 0; visibility: hidden; transition: grid-template-rows 260ms cubic-bezier(.22,1,.36,1), opacity 200ms ease-out, visibility 0s 260ms; }
.fold[data-open] { grid-template-rows: 1fr; opacity: 1; visibility: inherit; transition-delay: 0s; }
.fold > * { min-height: 0; overflow: hidden; }
.fold-arrow { transition: transform 260ms cubic-bezier(.22,1,.36,1); }
@media (min-width: 640px) { .fold-phone { grid-template-rows: 1fr; opacity: 1; visibility: inherit; } .fold-phone > * { overflow: visible; } }

a, button { -webkit-tap-highlight-color: transparent; }

@media (prefers-reduced-motion: no-preference) {
  :root { --soft: cubic-bezier(.22, 1, .36, 1); }

  /* sections and cards */
  .reveal-pending { opacity: 0; transform: translateY(14px); }
  .reveal-run { transition: opacity 700ms var(--soft) var(--d, 0s), transform 700ms var(--soft) var(--d, 0s); will-change: opacity, transform; }

  /* the first screen: from top to bottom 70 ms apart, the phone last, then clock and ayah on it (the ayah as one whole). The words
     start faint and not invisible, so they can be read, and count as painted, from the first frame. */
  @keyframes enter { from { opacity: var(--from, .2); translate: 0 var(--by, 12px); } }
  .hero :is(.hero-proof, .hero-h1, .hero-sub, .hero-ctas, .hero-rating) { animation: enter 800ms var(--soft) backwards; }
  .hero .hero-h1 { animation-delay: 70ms; }
  .hero .hero-sub { animation-delay: 140ms; }
  .hero .hero-ctas { animation-delay: 210ms; }
  .hero .hero-rating { animation-delay: 280ms; }
  .hero :is(.hero-phone-frame, .hero-stage) { --from: 0; --by: 20px; animation: enter 800ms var(--soft) 350ms backwards; }
  .hero :is(.ls-clock, .ls-verse) { --from: 0; --by: 0px; animation: enter 500ms ease-out 650ms backwards; }
  .hero .ls-verse { animation-delay: 750ms; }
  .seen .hero :is(.hero-proof, .hero-h1, .hero-sub, .hero-ctas, .hero-rating, .hero-phone-frame, .hero-stage, .ls-clock, .ls-verse) { animation: none; }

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
