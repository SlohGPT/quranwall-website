# Languages on quranwall.com: hand-over

Last update: 2026-12-07, 22:15. Journal: `docs/journal/15-languages-layer-2026-12-07.md`.
Sister document: FaithWall `docs/languages-handover.md` (the layer was built there first and is live in nine languages).

## 1. What is live
English only. The language layer is in the code, and **ar, fr, de, tr and id are `held`** in
`src/data/i18n/languages.json`: no translated page is routed, built, linked or in the sitemap.

## 2. How the layer works (short)
- A language = one row in `languages.json` (`status: "live"` or `"held"`), one row in `site.json` (storefront, edition,
  number style) and a folder `src/data/i18n/<code>/` with the same text files as `en/`.
- A page = one row in `routes.json`: an id, a type (`home`, `pillar`, `generator`, `verse`), a campaign token and its
  path per language. A language without a path does not get the page. hreflang, the sitemap and the footer links are
  all written from this file.
- Templates read text with `useCopy('<file>', en)`. On an English page that is the English JSON itself, so English
  HTML does not change.
- Text files: same keys as English, `{placeholders}` and `[[page-id|link text]]` kept, verse objects `{"$v": "94:6"}`
  filled by `node scripts/i18n-verses.mjs fill`, `ayat` blocks by `node scripts/ayah-data.mjs fill`.
- Guide pages are written per country, not translated key by key: `src/data/i18n/<code>/pillar-<id>.json`
  (`title`, `intro`, `metaTitle`, `metaDescription`, `sections`).
- App Store links on a translated page: the language's storefront and the token plus `-<code>`
  (`useAppStoreUrl()`), never typed by hand.

## 3. What is left, in order
1. **Home page text in language files.** A helper agent was moving the home page and the shared chrome (navigation,
   footer, install bar, mockup text) into `src/data/i18n/en/home.json` and `en/ui.json` on branch
   `worktree-agent-a0379e02f9bf6b1d6` (worktree `.claude/worktrees/agent-a0379e02f9bf6b1d6`). Rule: the English pages
   must come out byte for byte the same. If that branch has a finished commit, check it with a build and a page
   compare, then merge it; if not, redo the step from its brief (journal 15 names the rules).
2. **Footer language links** (`src/components/LanguageSwitcher.tsx`, one `<nav data-language-links>`): on every English
   page, also one without a twin, a row with the language home pages; on a page with twins, a row with its twins.
   FaithWall missed the first part at launch.
3. **Arabic font:** `html:not([lang="en"]) .font-quran { font-family: 'Amiri Quran Tool', 'Amiri Quran', serif }`
   (or the same by a class), because the home font file covers only the English showcase ayahs.
4. **Translate `home.json` and `ui.json`** into ar, fr, de, tr, id (search words per country from the private briefs
   in `~/.claude/quranwall-gsc/kw/demand/2026-12/lang/<code>.md`; product facts from `docs/app-knowledge/site-claims.md`),
   run `node scripts/i18n-verses.mjs fill`, then an **independent second read** per language: a fresh agent reads only
   the translated file, writes back what it says in English, and the result is compared with the facts.
5. Switch the five languages to `live`, set the real date in `routes.json`, then: `npm run typecheck`, `npm run build`,
   `node scripts/lint-facts.mjs --all`, `--dist`, `npm run gates`, `npm run test:engines`, right-to-left look of `/ar`.
6. Merge with `--no-ff`, push, wait for the Vercel status of the commit, check each language live (200, `lang`, `dir`,
   hreflang both ways, canonical, sitemap), then `npm run indexnow -- --all` once.
7. **Wave B:** `pillar-ayatul-kursi.json` in the five languages (paths in journal 15), with an `ayat` block of the
   language's edition (`"edition": "fr"`; Arabic page `"edition": "ar"`). Needs `src/pages/LocalPillar.tsx`
   (FaithWall has one), the `Tip` / `Important` labels and the credit line of `AyatBlock.tsx` moved to
   `en/article.json`, and the Indonesian footnote marks hidden at render.
8. **Wave C:** by demand per language: the random verse tool (Turkish "rastgele ayet" has real demand), Ramadan pages
   ("write now" in the briefs), then guides.

## 4. Rules that must hold
- Never remove a translation, a language or scripture text. A credit gap is fixed by adding the credit.
- No price, subscription, trial or paywall words outside the legal pages, in any language
  (`src/data/i18n/price-words.json`, `node scripts/lint-facts.mjs --i18n`). "Free to download" only where the English
  text has it. Never "no tracking". No cross-promotion of other apps.
- Verse text is never typed: scripts only. Tanzil's Arabic keeps its credit and link.
- The seven shared engines are never edited here (sha256 in journal 15).
- Raw Search Console, Bing, Keyword Planner or App Store numbers never enter this public repo.

## 5. The p34 branch
`claude/local-autopilot-20261207-p34-relanded` waits for the 11:15 gate on 2026-12-08. After every merge of language
work into main, test that it still merges cleanly (a dry merge in a scratch worktree). If it does not, replay it as
journal 14 describes.

## 6. Prompt changes the scheduled tasks will need (not made: the prompts are Karol's)
None of these is needed while the languages are held. Once a language is live:
- **`quranwall-seo-autopilot-local`**: (a) before a translated page: `npm run governor -- --languages`, and respect
  `translations.maxPerDayPerLanguage` and `maxPerDayAllLanguages` of `languages.json`; (b) a translated page is a new
  text written for that country with its own search word, never a literal translation, and never a post under
  `/blog`; (c) after writing: `node scripts/i18n-verses.mjs fill`, `node scripts/ayah-data.mjs fill`, an independent
  second read, and the page's row in `routes.json` with a real `lastmod`; (d) when an English page that has twins
  changes its facts, list the twins that need the same change in the run log; (e) never edit `price-words.json`,
  `untranslated-allow.json` or `languages.json` to make a check pass.
- **`quranwall-merge-bot`**: (a) run `node scripts/lint-facts.mjs --i18n` (it is already inside `--diff`); (b) after
  the deploy, check each new translated URL for 200, the right `<html lang>` and hreflang back to English;
  (c) send the translated URLs and their twins to IndexNow; (d) keep comparing the sha256 of the seven engines.
- **`quranwall-seo-refresh`**: (a) read Search Console per country and per language folder (`/ar/`, `/fr/` ...), words
  and bands only; (b) re-rank a queue per language; (c) keep the demand briefs per language current.
