# 17. Wallpaper library and the embeddable ayah of the day (2026-12-19)

Public repo: qualitative only, no Search Console or App Store numbers.

## What was asked
The hub asked for two growth tactics, both English only:
1. A Google Images wallpaper library: a hub at `/wallpapers` and one page per ayah or short surah, each with the Arabic, the English the app ships, a short note, two or three downloadable iPhone-size images, an install card, ImageObject schema and image sitemap entries. Start with about 15 pages, Ramadan first, and queue the rest.
2. An embeddable ayah of the day: a light page, a copy-paste iframe snippet for mosque, blog and school sites, a credit line "Daily ayah by QuranWall" with `rel` nofollow, no cookies, fixed height, lazy load.

## What was found
- No daily ayah page and no wallpaper pages existed. The random verse tool had the data for the embed (Tanzil Arabic, Pickthall English, `public/quran/short.json`).
- The app's Saheeh text for the page ayahs was only partly in `src/data/appAyahs.json`; the missing ones were added with `node scripts/ayah-data.mjs add` from the app's own files.
- The prerender fails any route with a robots noindex, so the embed frame cannot be a React route.
- `vercel.json` sent `X-Frame-Options: DENY` on every path, which would block the iframe.
- `dedupe-check` only reads posts, so the new pages were checked by hand with `--check`.

## What was decided and why
- 15 pages chosen from demand: four Ramadan pages first (2:185, 2:183, Surah Al-Qadr, 2:186), then Ayatul Kursi, the short surahs people search by name (Al-Ikhlas, Al-Fatiha, Al-Kawthar, Al-Falaq) and single ayahs about ease, hope and patience (55:13, 94:5-6, 93:3-5, 36:58, 18:10, 67:1-2). The demand bands are in the hub's report, not here.
- The Ayatul Kursi wallpaper page stays beside the Ayatul Kursi post. The post is for reading and meaning; the page is for downloading. The old keyword note (one H2 instead of a separate URL) was about two posts and is not applied to a download page. The page links to the post.
- Arabic is Tanzil Uthmani, verbatim, credited with a link. English is Saheeh International, the app's own text, credited. Karol's 2026-12-07 decision allows quoting the translations the app ships. Nothing is typed by hand: `scripts/wallpapers.mjs` reads both sources and `check` runs at the start of every build.
- Images are drawn by our own code (the cover engine's headless Chrome flow, our own night, emerald and dusk art), 1290 by 2796 JPEG, with a small WebP preview. Names are descriptive (`<slug>-wallpaper-iphone-<look>-<text>.jpg`). A style whose text is too long to read is dropped, so four long pages have two styles. New art would need a new version folder (`ART_VERSION`) because the images are cached for a year.
- Install cards use the existing `qw-web-pillar` token, the same as the random verse tool. Both pages therefore share one install number.
- The embed is a static file, `public/embed/ayah-of-the-day/index.html`, with noindex. `/ayah-of-the-day` is the normal indexed page with the preview, snippet and how-to. `vercel.json` now leaves out `X-Frame-Options` for `/embed/` only, and sets noindex and a one hour cache there.
- The embed list is 145 hand-picked short ayahs (by reference only, text read from the random tool's files), shuffled with a fixed seed, one per UTC day, so every site shows the same ayah on the same day. The frame fits its text to a fixed 300 pixel height at any width from 280 pixels up (checked at 260, 300, 360, 420 and 560 pixels with the longest ayahs).
- Footer: two links in the English branch only (the language pages are frozen).
- The rest of the library is queued as six pending items (`wallpaper-pages`, 5 pages each, one batch a week from 2026-12-26), with a new contract in SEO-STRATEGY.md section 6.

## What was built
- `scripts/wallpapers.mjs` (build, check, rows, list), `scripts/embed-data.mjs` (build, check); both checks run in `npm run build`.
- Data: `src/data/wallpapers.json` (copy), `wallpaperVerses.json` and `wallpaperImages.json` (generated), `ayahOfTheDay.json` and `public/embed/ayah-days.json` (generated, identical).
- Pages: `src/pages/Wallpapers.tsx`, `src/pages/WallpaperPage.tsx`, `src/pages/AyahOfTheDay.tsx`; helpers in `src/lib/wallpapers.ts`.
- Routes in `src/App.tsx`, `scripts/prerender.mjs` and `scripts/generate-sitemap.mjs` (the sitemap now has an image entry for each wallpaper image).
- `scripts/lint-facts.mjs` skips `dist/embed/` (a widget, not a site page).

## How it was verified
Typecheck clean. `npm run build` passes (prerender 60 of 60 routes). `npm run gates` exit 0 (0 FAIL, 0 WARN). `lint-facts --all` and `--dist dist` 0 FAIL, 0 WARN. `ayah-data check --app`, `quran-data check`, `wallpapers check` and `embed-data check` pass. `dedupe-check --check` on each wallpaper page: 0 FAIL. `link-graph` exit 0. I looked at contact sheets of the images and at built pages in headless Chrome.

## Traps for the next session
- A new `lint-facts` rule trips on "a new ayah each day" about anything but the widget: the ayah-of-the-day page says "the ayah of the day" instead.
- `seo-priorities.json` must be written with `ensure_ascii=False` if edited with Python, or the diff rewrites every curly quote.
- Link-graph needs three contextual links into each page, so `morePages` links to the next pages in the group, wrapping round.

## Open
- Read how the pages do in Google Images and web search after 28 days from the crawl (the hub reads the numbers).
- The posts `quran-wallpaper-iphone` and `ramadan-lock-screen-iphone` do not yet link to the library (they sit at the link cap); a later internal-links pass can swap one weaker link for it.
- Install token: if the wallpaper pages should be measured apart from the random tool, the hub must add a new fixed token (not done here).
