# Languages on quranwall.com: hand-over

Last update: 2026-12-08, 00:10. State: 20 translated pages live (4 per language), language pages frozen by the hub (fixes only). Journal: `docs/journal/15-languages-layer-2026-12-07.md`.
Sister document: FaithWall `docs/languages-handover.md` (the layer was built there first and is live in nine languages).

## 1. What is live
Five languages are `live` in `src/data/i18n/languages.json`: **ar, fr, de, tr, id**. Twenty translated pages:

| Page (id in `routes.json`) | ar | fr | de | tr | id |
|---|---|---|---|---|---|
| `home` | `/ar` | `/fr` | `/de` | `/tr` | `/id` |
| `ayatul-kursi` (type `pillar`) | `/ar/ayat-al-kursi` | `/fr/ayat-al-kursi` | `/de/ayatul-kursi` | `/tr/ayetel-kursi` | `/id/ayat-kursi` |
| `random-verse` (type `generator`) | `/ar/ayah-ashwaiya` | `/fr/verset-coran-au-hasard` | `/de/zufaelliger-koranvers` | `/tr/rastgele-ayet` | `/id/ayat-al-quran-random` |
| `quran-wallpaper` (type `pillar`) | `/ar/khalfiyat-ayat-quraniya` | `/fr/fond-ecran-islam` | `/de/islam-hintergrundbilder` | `/tr/ayetli-duvar-kagitlari` | `/id/wallpaper-alquran` |

Merges on main: `591cbe7` (home pages), `4ae119a` (Ayatul Kursi pages), `b26ded8` (random verse tool), `dc1877a` (Quran wallpaper guide, 2026-12-08). Every page of the site, also an English one
without a twin, links to the five language home pages in the footer (`src/components/LanguageSwitcher.tsx`).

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
- The random verse tool (`generator`): text in `src/data/i18n/<code>/random-verse.json`; the translation it draws is
  the app's edition for that language, copied by `node scripts/quran-editions.mjs build` into
  `public/quran/<code>/` (checked in every build; never edit those files). A new language for the tool = its row in
  `site.json` with the edition, `quran-editions.mjs build`, the text file, the path in `routes.json`.
- App Store links on a translated page: the language's storefront and the token plus `-<code>`
  (`useAppStoreUrl()`), never typed by hand.
- **"Fully localized" standard (Karol, 2026-12-07):** no English left on a translated page that a reader sees or a
  screen reader reads. The App Store badge is Apple's own artwork per language (`public/badges/app-store/<code>.svg`,
  widths in `src/data/i18n/badges.json`, never edited; Arabic keeps the English badge because Apple has none). Button
  words follow Apple's badge (German "Laden", not "Download"). After a build, list what a translated page shares
  with its English twin and read the list. What stays English on purpose is listed in journal 15, part "The fully
  localized fix round".
- The mobile install bar (`StickyInstallBar`) is on translated guide and tool pages since 2026-12-08. Its three
  texts are `installBar` in each `ui.json`; its link is the page's own App Store link.
- The "more guides" row of a translated guide lists the other guides of that language by the names in the `links`
  list of its `ui.json`. Every `ui.json` needs the same keys, the English one too (`check-i18n` fails the build).

## 3. What is left, in order
1. **Second read of every new translated text** (done for all twenty live pages, journal 15): a fresh
   reader gets only the language files, checks them against the English keys and `docs/app-knowledge/site-claims.md`
   and lists wrong grammar or odd wording. Check any claim about Apple's own iPhone words on Apple's support page in
   that language before changing a term, and copy Apple's button names from Apple's page (the reader was wrong twice: Indonesian "Layar Terkunci" and Arabic
   "نمط الطيران" are Apple's words).
2. **Right-to-left polish on `/ar`**: hero phone picture (fixed left/right positions), mockup status bar. Done on
   2026-12-08: list and breadcrumb arrows point left, the mobile install bar runs right to left, the mobile menu
   was looked at and is fine.
3. **No new language pages for now (hub decision, 2026-12-07).** The five languages are a base that gets fixes
   only: no new translated pages, page types, translated posts or languages (ms, ur, bn stay untouched), and nothing
   live is removed. A language gets more pages only when the hub's monthly read shows it brings buyers (the hub's
   gate and numbers: `seo-command-center/reports/who-pays/2026-12.md`). Live per language: home, Ayatul Kursi,
   random verse tool, Quran wallpaper guide. If the hub opens a language again: the private briefs
   (`~/.claude/quranwall-gsc/kw/demand/2026-12/lang/<code>.md`, part "The word for each page") name the Ramadan
   page and the daily ayah page next; pace = the governor's (`npm run governor -- --languages`). A new guide = a row
   in `routes.json` + `pillar-<id>.json` per language + its name in the `links` list of every `ui.json` (English
   too, the key check wants it) + a footer link (`Footer.tsx`, short name in `ui.json` `footer`).
4. **Turkish Lock Screen word (a decision for Karol or the hub):** Apple's Turkish pages say "kilitli ekran"; the
   site says "kilit ekranı" (the everyday word) in 47 places. Kept as it is; journal 15, Wave D, has the details.
5. **Small things:** Organization and WebSite JSON-LD of `index.html` per language; surah names per language in the tool's list; the Indonesian footnote rule checked against the printed Kemenag text
   before pages with many Indonesian ayahs; German edition name "Bubenheim and Elyas".
6. **Steps for every new translated page:** write it for the country with its own search word, `node
   scripts/i18n-verses.mjs fill`, `node scripts/ayah-data.mjs fill`, `npm run typecheck`, `npm run build`,
   `node scripts/lint-facts.mjs --all` and `--dist`, `npm run gates`, `npm run test:engines`, merge with `--no-ff`,
   push, wait for the Vercel status of the commit, check live (200, `lang`, `dir`, hreflang both ways, canonical,
   sitemap), `npm run indexnow -- --all`, then the dry merge of any waiting `claude/*` branch.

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
The five languages are live since 2026-12-07. **Since the hub's freeze of 2026-12-07 (section 3, item 3) the machine
writes no translated pages at all**; today's prompts do not ask for any, so nothing has to change for the freeze.
The list below is what the prompts need on the day the hub opens a language again:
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
