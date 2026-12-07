# 15 — The language layer (ar, fr, de, tr, id) — 2026-12-07 night

## What Karol asked
All sites go multi-language, no paid reviewer, pages named with the words locals really type. "Don't remove any
translations from now on from any apps. Keep everything like it is." FaithWall built the shared layer first; QuranWall
is the next port. Goal for this site: Arabic (right to left), French, German, Turkish and Indonesian, wave by wave.

## State when this entry was first written (22:15)
**Nothing is live in another language yet.** The layer is built and all five languages are switched to `held`
(`src/data/i18n/languages.json`), so the site builds exactly the English pages it built before: 21 HTML files compared
with the build of `b1cb2df`, 0 differences in `<head>`, in `#root` and in the inlined CSS.
Weekly Fable usage was 97 % at 22:10, so each piece is committed as it is finished.

## What was built
Branch `claude/languages-layer-f36c5a` (worktree `.claude/worktrees/languages-layer-f36c5a`).

1. `9ef0c51` — engines, data, runtime, routing
   - The seven shared engines are byte-for-byte copies of FaithWall `origin/main` (`bda2d62`), with their tests
     (`npm run test:engines`: 140 pass, 0 fail). sha256:
     ```
     50a497113189cbb7a0b221c93805b2bbc92ddd9786b718dd9d293379cfb0d7a8  scripts/seo-lang.mjs
     76b94ecd6495300388c55fc6cdd21be7d4d05d2079f66df9cd7654c4f2c3228d  scripts/index-governor.mjs
     d62ff3d04bfc2a67cca369a0df2a773b29592ff879ef08e2e73e94fb29cdd228  scripts/dedupe-check.mjs
     f4f58ef959eab8ae40aba49d4de93c0c7c496ee83779d4537b90b25ce97b2ff7  scripts/page-checks.mjs
     996ed0e0a7eeef3ece2b6c49bdc79d797cc169d31c1cea145153b014d5bb0d31  scripts/keyword-research.mjs
     4b9fcebc97707019d5900837d2340a1f28f99668e4151a16581e17bcde9ca237  scripts/lint-i18n.mjs
     9772194f53dbc468a0d1d9b33fab3757a871984610588ee10adeb6480869a207  scripts/link-graph.mjs
     ```
     `link-graph.mjs` moved from the older copy (sha prefix `ba7513f71128`) to FaithWall's 1.1.0.
   - Data in `src/data/i18n/`: `languages.json` (en + ar with `dir: "rtl"`, fr, de, tr, id), `routes.json` (page ids and
     their path per language; today only `home`), `site.json` (storefront URL and listing name, the app's edition and
     the number style per language), `ppid.json` (empty: no custom product pages yet), `price-words.json` (the
     no-price word lists, with new lists for ar, tr and id), `untranslated-allow.json` (brand and product names).
   - Runtime in `src/i18n/` (FaithWall's, adapted): `langs.ts`, `routes.ts`, `LangContext.tsx`, `bundles.ts`,
     `format.ts`, `Rich.tsx`. One route per language prefix renders `src/pages/Localized.tsx`.
   - `src/lib/app-store.ts`: `appStoreUrl(campaign, { lang, storeUrl, page })`. A translated page links to its own
     storefront with the token plus the language code (`qw-web-home-fr`; the longest is `qw-web-smart-banner-ar`,
     22 characters, the limit is 30). English links are unchanged.
   - `scripts/prerender.mjs`: translated routes from `routes.json`, `<html lang>` and `dir="rtl"`, `og:locale`, the Smart
     App Banner token per language, hreflang with every twin and `x-default` (English), a route that renders a
     `noindex` page fails the build.
2. `6c3ddd7` — checks
   - `scripts/generate-sitemap.mjs`: translated URLs and `xhtml:link` alternates.
   - `scripts/check-i18n.mjs` (first step of `npm run build`): every live language has every text file, the same keys,
     list lengths, `{placeholders}` and `[[link targets]]` as English; guide pages `pillar-<id>.json`; `site.json` rows.
   - `scripts/i18n-verses.mjs fill|check` (second build step): a verse in a language file is `{"$v": "94:6", …}`; the
     script writes the Arabic (Tanzil) and the translation of the edition the app ships for that language
     (`src/data/appAyahs.json`). Nobody types verse text.
   - `scripts/ayah-data.mjs`: also reads `src/data/i18n/<lang>/pillar-*.json`. The store now has 94:5-6, 13:28, 2:152,
     93:3, 93:5, 3:139, 55:13, 16:128 and 2:255 in fr, de, tr and id.
   - `scripts/lint-facts.mjs`: token plus language suffix, storefront per language (`dist-link-store`), one
     `MobileApplication` node per language home page, the no-price rule per language (`--i18n`, also inside `--all` and
     `--diff`). The English prose rules do not read translated text files; on a built translated page only the price
     rules, the email check, the links and the structured data run. Self-test 488/488.

## Decisions (and why)
- **Languages are `held` until their pages are ready.** `held` is the build-out switch: not routed, not built, not
  linked. A language is switched to `live` in the same commit that brings its translated home page.
- **Ayatul Kursi twins are guide pages, not posts:** `/<lang>/<local word>` with the text in
  `src/data/i18n/<lang>/pillar-ayatul-kursi.json`. The shared no-price lint reads `pillar-*.json`, and a guide page
  needs no cover image or SERP brief. Planned paths: ar `/ar/ayat-al-kursi`, fr `/fr/ayat-al-kursi`,
  de `/de/ayatul-kursi`, tr `/tr/ayetel-kursi`, id `/id/ayat-kursi`.
- **Home page verses on translated pages are whole short ayahs** (94:6, 16:128, 3:139, 55:13, 93:5), because the app's
  editions hold whole ayahs only and the English page shows single sentences of longer ones. The Arabic page shows
  Arabic only.
- **Indonesian footnote marks** (the app's Kemenag file has 601 ayahs with marks such as `Kursi-Nya96)`, some with an
  opening bracket before the noted phrase, as in 2:152): the stored text is never changed. The site hides the mark when
  it draws the text. The five home page ayahs were chosen without marks. Before an Indonesian page shows *any* ayah
  (a random verse tool), the bracket cases need a rule checked against the printed Kemenag text.
- **Arabic font on translated pages:** the home page font file covers only the English showcase ayahs. Translated
  pages must use `Amiri Quran Tool` (covers every character of the Tanzil text) for mockup Arabic.

## App Store listings (read-only check of the ASO database, 2026-12-07)
A listing exists in all five languages (ar-SA, fr-FR, de-DE, tr, id), version 1.2. None is missing. The German title is
still the English one ("Quran Widget: QuranWall") with a German subtitle.

## How it was checked
`npm run typecheck` 0, `npm run build` 0 (20 routes), English pages equal to the build of `b1cb2df` (21 same, 0 differ),
`node scripts/lint-facts.mjs --self-test` 488/488, `--all` 0 FAIL, `--dist` 0 FAIL, `npm run gates` 0 FAIL,
`npm run test:engines` 140/140, `node scripts/keyword-research.mjs check --self-test` 108/108.

## Usage
Weekly · Fable: 89 % at the start (22:00, from the parent session), 97 % at 22:10.

## Still open
See `docs/languages-handover.md`: it lists what is left, step by step, and the prompt changes the three scheduled
tasks will need.
