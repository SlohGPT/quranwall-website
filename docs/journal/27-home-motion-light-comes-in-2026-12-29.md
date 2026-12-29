# 27 - Home page motion: "light comes in" (2026-12-29)

## Asked
Karol: "Also, please use cooler animations on the home page to reveal stuff, on FaithWall and QuranWall."
This entry covers QuranWall; FaithWall is done separately with the same motion language.

## Built (branch site/motion, on top of the live main 61180ef; not merged, not pushed)
- One curve, cubic-bezier(.16,1,.3,1), 500-800 ms; transform, opacity and clip-path only; no new library.
- Hero, once, under 1.2 s: title lines rise out of a soft mask, buttons follow, the phone glides up and settles,
  then the screen brightens, clock, the whole ayah (one block, never split), translation, reference.
- Sections: headings line by line; cards rise with a small tilt, staggered 70-80 ms; the widget card and the
  closing card are uncovered behind an edge of light (mirrored in Arabic); icons and hairlines draw; the star
  lattice draws outward.
- Showpiece: in Features the chosen ayah moves onto the Lock Screen with the scroll (CSS view timeline; where
  unsupported, once on arrival). No scroll hijacking.
- Without JavaScript everything is in the HTML and visible; reduced motion removes all of it.
- Code: src/index.css (the motion block), ui/Reveal.tsx (variants), ui/Lines.tsx (new), ui/StarPattern.tsx,
  mockup/LockScreen.tsx (class hooks only).
- The motion CSS is in ui/MotionCss.tsx, one inline style rendered once in App, not in index.css.

## Verified
- **Trap found on the way:** with the motion CSS in index.css the stylesheet reached 16.95 KB gzip, over the 16 KB
  inline limit (journal 23): the page painted unstyled first, which even looked like a faster LCP. After the move it is
  inlined at 15.5 KB (15.6 before).
- LCP, local build, 7 loads each, 150 ms / 1.6 Mbit / 4x CPU, gzip: `/` 588 -> 528 ms, `/ar` 780 -> 732 ms. CLS
  unchanged (0.0020 and 0.0012). The LCP element is now the hero paragraph; the title lines are separate blocks.
- Section and hero positions and page height are identical to before, en and ar, 390 and 1280.
- Scroll test, en and ar at 390 and 1280: slow scroll, jump to end, #anchor, reload mid-page, back, reduced motion,
  no JavaScript: nothing left hidden, no sideways scroll (the one hidden node is the desktop demo loop's inactive
  verse). /features, /support and /blog share the components and were checked at 390.
- Arabic titles looked at next to the old build: the first soft mask cut the bottom of the letters, fixed.
- Gates: build, typecheck, lint (38 warnings, 0 errors), gates, engines, lint-facts in all six modes: all pass.

## Open
- Not merged or pushed.
- Speed is measured locally, not on Vercel. Only Chrome was tried: not Safari, not a real iPhone, and not the
  fallback for browsers without CSS view timelines.
- "Drawing" of icons and the star lattice is a clip-path uncover, not a stroke drawing.
- Other pages using Reveal or SectionHeading get the same entrances.
