# The look of articles and guides (since 2026-12-29)

Code: `src/components/article/` (`look.ts` holds all CSS, `scenes.tsx` the photographs and phones), pictures `public/app/article/`, choices `src/data/article-pictures.json`. The words stay in the post JSON; nobody adds pictures there.

| Block in the post | What the reader sees |
|---|---|
| `callout`, first section | the one tinted panel |
| `ayat` | a book page: from 744 px up cream paper with the double gold frame of the home page, Arabic large, translation below, the ayah's number in a rosette in the margin. On phones the page stays dark, for reading at night |
| `verse` | the ayah on a drawn iPhone; steps right after it stand beside the phone |
| `steps` | brass numbers; with `"steps"` under the heading's id a phone beside them: `lock-widget`, `lock-sizes`, `home-widget`, `wallpaper`; `"on"` names the photograph behind it, without it the violet |
| `list` | with bold labels: label left, words right. `"niche"` puts a photograph in an arch beside the first list of the heading, `"list"` a phone |
| before a heading | `"view"`: a photograph from edge to edge |
| `tip`, `important` | words in a fine double gold frame |
| `highlight` | large type under a rosette |
| `stat` | one large brass figure |
| the install card | a quiet line in the middle, dusk and the lantern at the end |

Translated guides name a heading by its number (`"#3"` = the third H2). They get photographs only: the drawn phones speak English.

**Sharpness.** Wide photographs are 3000 px (AVIF) with a 1400 px copy for phones, phone wallpapers 860 px, niches 900 px. The app's originals are about 1320 px wide, so the wide ones were enlarged four times with Upscayl (on the mini, `high-fidelity-4x`) and scaled down. Check a new one at 1512 at 2x and at 2560.

**Text on the Mac:** at least 18 px for reading text; 15 to 16 px only for the contents list, dates, breadcrumbs and source lines.

**Overview** (`/blog`): `BLOG_CSS` in `look.ts`. The first article large, then open cards in three columns; where a card would stand alone in the last row, the first of the topic takes a whole row.

**Covers:** `scripts/build-covers.mjs`, skill `quranwall-covers`. Plain type, no pills. The files keep their names.

## Never
- Change, cut, cover, tilt or blur an ayah, or use one as decoration. The Arabic is only what `scripts/ayah-data.mjs` wrote. Drawn phones in posts show a translation, whole.
- A photograph with Quran writing (the Kaaba's cover, iw_00, iw_01, iw_15), a person (iw_24; small ones stand in the lower half of iw_02, iw_04 and iw_08) or a signature (iw_10).
- Small vector drawings, icons in boxes, a box around each list item, the same picture twice on a page, new text sizes on phones under 744 px.
- Remove `post-keylist` and `font-bold` from the list markup: `scripts/lint-facts.mjs` reads the labels by them.
