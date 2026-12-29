# The look of articles and guides (since 2026-12-29)

Code: `src/components/article/` (`look.ts` holds all CSS, `scenes.tsx` the photographs and phones), pictures `public/app/article/`, choices `src/data/article-pictures.json`. The words stay in the post JSON; nobody adds pictures there.

| Block in the post | What the reader sees |
|---|---|
| `callout`, first section | the one tinted panel |
| `ayat` | a book page: from 744 px up cream paper with the double gold frame of the home page, Arabic large, translation below, the ayah's number in a rosette in the margin. On phones the page stays dark, for reading at night |
| `verse` | the ayah on a drawn iPhone; steps right after it stand beside the phone |
| `steps` | brass numbers; with `"steps": "lock-widget"` or `"home-widget"` under the heading's id a phone beside them |
| `list` with bold labels | label left, words right; with `"niche"` a photograph in an arch beside it |
| `tip`, `important` | words in a fine double gold frame |
| `highlight` | large type under a rosette |
| `stat` | one large brass figure |
| the install card | a quiet line in the middle, dusk and the lantern at the end |

## Never
- Change, cut, cover, tilt or blur an ayah, or use one as decoration. The Arabic is only what `scripts/ayah-data.mjs` wrote. Drawn phones in posts show a translation, whole.
- A photograph with Quran writing (the Kaaba's cover, iw_00, iw_01, iw_15), a person (iw_24) or a signature (iw_10).
- Small vector drawings, icons in boxes, a box around each list item, the same picture twice on a page, new text sizes on phones under 744 px.
- Remove `post-keylist` and `font-bold` from the list markup: `scripts/lint-facts.mjs` reads the labels by them.
