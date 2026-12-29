# 35 - Articles and guides, a look of their own (2026-12-29)

## Asked
Karol: the blogs "could be designed a bit better ... it feels a bit too cheap in some places where you use the vector graphics". After NoteWall's articles: the same quality here, in QuranWall's own world. The surah pages matter most and must read like a beautiful book page. First step: Surah Mulk, the Islamic widgets article, one guide (`/daily-ayah-lock-screen`).

## Decided
- **The surah is a page of a book:** the cream paper and double gold frame of the home page (journal 34, branch `site/pc-sections`), Arabic at 44 px with air, translation below it, numbers as rosettes in the margin. **On phones the page stays dark:** Surah Mulk is read in bed at night. There the rosette stands between two ayat; text sizes are the ones from before.
- Tips stand in a fine double gold frame, numbers are brass, photographs come from the app's 31 and the home page's scenes, the lantern hangs over a guide's title and over the last scene.
- The drawn phones in posts show only a translation, never extra Arabic, so the Arabic of every page is the same before and after.
- No post is on hold: neither the hub's docs nor this repo name a control page for the articles. The wallpaper pages are frozen for new ones and were not touched.

## Built (branch `site/blog-look`)
`src/components/article/`, `src/data/article-pictures.json`, `docs/ARTICLE-LOOK.md`; changed: BlogRenderer, BlogPostContent, AyatBlock, AppNudge, AuthorBio, AppGuidePage, LocalPillar. The parts are shared, so all posts and guides already have the look; only the three pages above have chosen pictures.

## Checked
- All 72 built pages against main: 1,031 runs of Arabic and every quoted ayah identical character by character; headings, ids, links, alt texts, labels, meta and structured data identical; words identical except step numbers (now drawn by CSS) and the date on the old phone drawing.
- 70 pages at 402, 820, 1280, 1512 and 1920 px: nothing sideways, no text past the edge, no script errors.
- typecheck, build, gates, lint-facts (`--dist`, `--diff main --worktree`, `--self-test`), check-facts, test:engines, eslint: exit 0.
- Layout shift 0 on the two posts (was up to .046 on phones); main paint of the posts as before (throttled, local). The guide's words appear as before; its new photograph counts as the main paint, 0.7 s against 0.35 s for the title alone.

## Open
- After a yes: pictures for the other 19 posts, `/support/*`, the translated guides' heads and the blog overview; then remove `components/visuals` where nothing uses it any more.
- When `site/pc-sections` is merged, the two copies of its photographs (`public/app/scenes`, `public/app/article`) can become one.

## The roll-out (same day, after the yes: "Approved, really good")
Asked: all posts and guides, with six fixes: caption beside the phone, complete Home Screen icons, covers without pills, a picture in the middle of the widgets article, reading text of 18 px, no soft picture.

- **Pictures** for all 21 posts and the ten translated guides (`src/data/article-pictures.json`), with new kinds: a phone beside a list, an ayah as wallpaper beside steps, a wide view before a heading. Steps right before an ayah share one scene with it.
- **Caption** under the steps, in one line. **Icons** drawn anew in `components/article/HomeScreen.tsx` (the home page's own phone was left alone, `site/pc-sections` works there). **Widgets article:** the four sizes stand beside a Lock Screen that shows the inline line and the rectangle.
- **Covers:** same words, plain type on a photograph, larger phone, the back phones without an ayah (it was half covered). Same file names, so links, share pictures and structured data do not change. The ayat of five covers had lost their check when `showcaseVerses.ts` was shortened; the script now also reads the English `home.json`.
- **Photographs** enlarged on the mini and stored at 3000 px. Left out because of small people in them: the Blue Mosque niche and the lower half of iw_02, iw_07 and iw_08.
- **Overview** and the heads of the translated guides.

Checked: 72 pages against main `ee53098`: 1,031 runs of Arabic, all ayat, headings, ids, links, alt texts, labels, meta and structured data identical; words identical but for the step numbers (CSS) and the date of the old drawing. 70 pages at five widths: nothing sideways or cut, no script errors. Overview, one post and one guide on 18 screens, the guide in six languages. Pictures at 1512 (2x) and 2560. Layout shift 0 to .003; posts paint as before; guides 0.7 to 0.8 s against 0.4 s because of the photograph in their head (throttled, local). Typecheck, eslint, build, gates (0 FAIL), lint-facts, check-facts, test:engines: exit 0.

Open: merge with the word of the hub. Then `components/visuals` can go where nothing uses it, and the photographs in `public/app/scenes` and `public/app/article` can become one set.
