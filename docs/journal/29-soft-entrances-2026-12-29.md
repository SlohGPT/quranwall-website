# 29 - The page arrives softly (2026-12-29)

## Asked
Karol, on the phone: "use some really smooth animation when you get on the site. Now it's really quick, I like it, but it should be like a bit smoother ... Also in Quran and Faith something really smooth, not too chaotic, not too big, just something really smooth."

## Built (branch `site/enter-soft`)
One small movement everywhere, the same values on faithwall.app, quranwall.com and notewall.info; more was removed than added.
- **First screen:** faces, title, text, buttons, rating fade in and glide up 12 px, 800 ms, 70 ms apart; the phone last, 20 px; then clock and ayah on it, the ayah as one whole. Settled after 1.25 s. The words start at 20 % and not at zero: readable, and painted, from the first frame.
- **Sections and cards:** fade in and glide 14 px, once, 700 ms, 60 ms from card to card, when 12 % is visible. In a quick scroll, or already in the upper half of the screen, they are simply there.
- **Coming back in the browser:** no entrance again (`.seen` on `<html>`: `ScrollManager`, and one line in `index.html` for a full page load).
- **Gone** (journal 27): titles line by line out of masks, the tilt of cards and phone, pictures uncovered behind an edge of light, the drawing stars, the waking screen, the ayah that moved with the scroll. `ui/Lines.tsx` is deleted, `Reveal` has no variants any more.

Found on the way and fixed: the hero made a new ayah object on every redraw, so the drawn Lock Screen faded from the ayah to an identical copy while the page started up (live since journal 28).

## Checked
Local build against live, 390 px, 150 ms / 1.6 Mbit / four times slower processor, five loads each: largest paint about 20 ms later in English, the same in Arabic; layout shift unchanged. Slow scroll at that processor speed: no frame over 34 ms in two clean runs. Long frames in an earlier run on a busy machine also came with motion switched off. While the page starts up there is one long frame (hydration), shorter than on live. Quick scroll: no empty areas. Six pages at 390 and 1280 px: nothing left hidden, no sideways scroll, no errors. Reduced motion and no JavaScript: everything visible. All gates pass.

## Open
Chrome only this time; not tried in Safari or on a real iPhone.
