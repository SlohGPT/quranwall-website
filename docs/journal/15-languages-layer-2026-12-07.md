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

---

## Continued the same night: both waves are live (written 22:35)

### What is live now
| Page | ar | fr | de | tr | id |
|---|---|---|---|---|---|
| Home | `/ar` | `/fr` | `/de` | `/tr` | `/id` |
| Ayatul Kursi | `/ar/ayat-al-kursi` | `/fr/ayat-al-kursi` | `/de/ayatul-kursi` | `/tr/ayetel-kursi` | `/id/ayat-kursi` |

All ten pages answer 200 on quranwall.com with the right `<html lang>` (Arabic with `dir="rtl"`), their own canonical,
the full hreflang set (`ar, de, en, fr, id, tr, x-default`, both ways: the English home page and `/blog/ayatul-kursi`
list the twins too) and a place in the sitemap (30 URLs). IndexNow took all 30 URLs (200).

### Merges to main (all authored by the repo's default identity, each with a Vercel `success` status)
- `6155be7` the layer, languages held.
- `9b3e7a0` home page and shared text in language files, the guide page type, footer language links, the Arabic font
  rule, footnote marks hidden in verse blocks; languages still held.
- `591cbe7` **Wave A**: the five languages switched to `live`, home page in each (branch commit `ebdea03`).
- `4ae119a` **Wave B**: the Ayatul Kursi page in each (branch commit `78676d8`).

### What was built after the first part of this entry
- **Home page and shared text in language files** (helper agent, commit `d21fc5a`, merged as `d4b670d`):
  `src/data/i18n/en/home.json`, `en/ui.json`, `src/i18n/verses.ts`, `src/components/copyVars.ts`. English pages come out
  the same as before.
- **Guide page type** `pillar`: `src/pages/LocalPillar.tsx` reads `src/data/i18n/<code>/pillar-<id>.json`
  (`title`, `intro`, `metaTitle`, `metaDescription`, `howToName`, `sections`) and prints it through the same
  `BlogRenderer` as English posts; `en/article.json` holds the labels (`Tip`, `Important`, the verse credit line).
- **Footer language links** (`src/components/LanguageSwitcher.tsx`): one `<nav data-language-links>` on every page.
  A page with twins lists them; every page that is not a home page also lists the language home pages. So an English
  post without a twin still links to `/ar`, `/fr`, `/de`, `/tr`, `/id` (FaithWall missed this at launch).
- **Arabic font on translated pages** (`src/index.css`): `html:not([lang='en']) .font-quran` uses the full Amiri file.
- **Indonesian footnote marks** (`96)` and the like in the Kemenag text) are hidden when the page is drawn
  (`displayAyah` in `src/i18n/verses.ts`); the stored translation is untouched.
- **Translations**: `home.json`, `ui.json`, `article.json` and `pillar-ayatul-kursi.json` in ar, fr, de, tr, id. Button
  and tab names are the ones the app itself shows in that language (read from the app's `.lproj` files). The showcase
  ayahs and the Ayatul Kursi blocks are filled by `scripts/i18n-verses.mjs` and `scripts/ayah-data.mjs` from the app's
  own edition for the language (ar Uthmani, fr Hamidullah, de Bubenheim and Elyas, tr Diyanet, id Kemenag), each with
  the Tanzil credit and link. The Arabic Ayatul Kursi page shows the Arabic text only, as the app does.
- **Names of the Ayatul Kursi pages** follow the words people type in each language, not a translation of the English
  title: tr "Ayetel Kürsi", id "Ayat Kursi", fr "Ayat al Kursi", de "Ayatul Kursi", ar "آية الكرسي".
- The hadith in the "when it is read" part are given as reports with collection and number (Sahih al-Bukhari 5010 and
  2311, Sahih Muslim 810), no direct quotes and no ruling, the same as the English page.

### How it was checked (last build, 30 routes)
`npm run typecheck` 0; `npm run build` 0 (check-i18n: 5 languages, 20 files, 0 warnings; i18n-verses: 30 verses OK;
ayah-data: 6 blocks OK); `node scripts/lint-facts.mjs --all` 0 FAIL 0 WARN; `--dist` 0 FAIL (31 html files, 172 App
Store links, 30 sitemap URLs); `npm run gates` exit 0 (0 FAIL, 4 WARN on old unchanged posts; by language en 20 and 2
each for ar, fr, de, tr, id); `npm run test:engines` exit 0. English pages against the build from before the layer,
ignoring hreflang lines, the new language links and file hashes: 21 same, 0 differ. Headless Chrome on a static server
(390 and 1280 wide): hydration kept, no console errors, no sideways scroll on all ten translated pages. Each translated
page links to its own App Store country with the token plus the language code (`qw-web-home-tr`, `qw-web-pillar-id`
and so on). No price words on any of them.

After each merge the waiting branch `origin/claude/local-autopilot-20261207-p34-relanded` was dry-merged into main in a
scratch worktree: clean both times (after `4ae119a`: 26 files, no conflict).

### Usage (as the app reported it)
Weekly · Fable read 99 % around the time of the Wave A work, so the translations were written in this session with no
helper agents. At 22:30, after Wave B, the same reading was 7 % (weekly all models 8 %, reset on 2026-12-12). The low
reading is the current one.

### Still open after Wave B
1. **No independent second read yet** of the five languages. The texts were written in one pass by the same session.
   A second read per language (a fresh reader that turns the page back into English, compared with the facts) is the
   first thing to do; see the next part of this entry if it was done later the same night.
2. Right-to-left details on `/ar`: the phone picture in the hero uses fixed left/right positions, the small icons
   inside buttons are not mirrored, the mockup status bar stays left-to-right, the mobile menu was not looked at.
3. The App Store badge picture is English in every language (its alt text is translated).
4. The Organization and WebSite JSON-LD from `index.html` stay English with the US store link on translated pages.
5. Translated guide pages have no sticky install bar; the "more guides" row needs a `links` list in `ui.json` once a
   language has two guides.
6. The Indonesian footnote rule must be checked against the printed Kemenag text before pages with many Indonesian
   ayahs (one bracket case is not covered).
7. The German edition name prints as "Bubenheim and Elyas" (the name comes from the app's data).
8. The German App Store listing title is still English (ASO, not this repo).
9. Wave C: random verse tool, Ramadan pages, more guides, per language by demand.

### Second read of the translations (done the same night, after Wave B)
Two fresh readers that had not seen the writing (one for Arabic, Turkish and Indonesian; one for French and German)
read `home.json`, `ui.json`, `article.json` and `pillar-ayatul-kursi.json` against the English keys and the product
facts. Result: no wrong fact, no forbidden word, hadith references right in all five languages.
- **Applied:** Arabic 6 (a run-on sentence in the Bukhari report, one case ending, "with search" calque, three clumsy
  double phrases), Turkish 3 (hero line "olsun" → "olur", a calque, the Bukhari report made clear), Indonesian 4
  (calques), French 9 (switch label "Non" → "Désactivé", Lock Screen put back into one feature line, lowercase date on
  the mock lock screen, "Ayat al Kursi" written the same way in menu and page, small wording), German 13 ("Laden" →
  "Download" in the menu, "Über" → "Über QuranWall", small wording).
- **One sentence fixed in all five:** the widget step ended with "your verse of the day, always in view" right after
  the three rotation times. It now says that with the daily setting it is your verse of the day (the search word
  stays, the sentence is exact).
- **Rejected after checking Apple's own support pages:** the reader wanted Indonesian "Layar Kunci" for Lock Screen
  (36 places) and Arabic "وضع الطيران" for Airplane Mode. Apple's Indonesian pages say "Layar Terkunci" and Apple's
  Arabic page says "نمط الطيران", which is what the site already had. Nothing changed there.
- Checks after the fixes: build 0 (30 routes), `lint-facts --all` 0, `--dist` 0, `npm run gates` 0.
Point 1 of "Still open after Wave B" is done by this.

## Wave C the same night: the random verse tool in five languages (written 23:00)

### What is live now
The free tool `/random-quran-verse` has a page in each of the five languages, named with the words people type there:

| Language | Page | Headline | Edition the tool draws |
|---|---|---|---|
| Arabic | `/ar/ayah-ashwaiya` | آية عشوائية من القرآن الكريم | Arabic only (Tanzil, Uthmani) |
| French | `/fr/verset-coran-au-hasard` | Verset du Coran au hasard | Hamidullah |
| German | `/de/zufaelliger-koranvers` | Zufälliger Koranvers | Bubenheim und Elyas |
| Turkish | `/tr/rastgele-ayet` | Rastgele Ayet | Diyanet |
| Indonesian | `/id/ayat-al-quran-random` | Ayat Al-Quran Random | Kemenag |

The site now has 35 pages in the sitemap (20 English, 3 per language). Merge on main: `b26ded8` (branch commit
`dadefef`; the tool code came in with helper commit `e647cba`, merged into the branch as `70dbb7f`). Vercel status
`success`, all five pages checked live (200, right `lang` and `dir`, own canonical, 7 hreflang values, in the sitemap).
IndexNow accepted all 35 URLs.

### Why this page, and why tonight
The hub plan (`seo-command-center/docs/languages-and-cpp-plan.md`) puts free tools first and names the start batch as
"tools + home + pillars" in every first-wave language. The private demand briefs show real demand for the Turkish
word "rastgele ayet"; the other four languages get the page so the tool is whole. The governor still reports one
allowed page per language after the merge (`npm run governor -- --languages`: each language `tier=new allowed=1`).
The three pages per language of this night (home, Ayatul Kursi, tool) are the start batch. From here on the pace is
the governor's: at most one translated page per language per day.

### What was built
- **The tool made ready for languages** (helper, commit `e647cba`): `src/pages/RandomAyah.tsx` is one component for the
  English and the translated pages and reads its text from `src/data/i18n/<code>/random-verse.json`; the English
  text moved to `src/data/i18n/en/random-verse.json` with the page output unchanged. Page type `generator` in
  `src/pages/Localized.tsx` and `scripts/prerender.mjs`.
- **Edition data for the tool:** new script `scripts/quran-editions.mjs` (`build`, `check`, `check --app`,
  `sync-default`). It copies the app's own edition files byte for byte into `public/quran/<fr|de|tr|id>/surah/<n>.json`
  (114 files each, about 1.2 MB per edition) with a `short.json` list and the index `src/data/quranEditions.json`
  (sha256 per edition). `check` runs in every `npm run build`. Nobody types verse text. The Arabic text stays the one
  Tanzil copy in `public/quran/surah`. The English tool keeps Pickthall.
- **Rights:** the tool shows the same translation the app ships for that language. This follows the hub plan and
  Karol's decision of 2026-12-07 (quote rights are fine, keep every credit). Each page names its edition and carries
  the Tanzil credit with the link.
- **The five text files** (this session): same keys as English, written for the country. Differences from English on
  purpose: question 3 of the FAQ says which edition the page shows (Arabic: the page shows no translation); the search
  example in the last FAQ is "2:255"; the Arabic page says its "short ayahs" switch is measured on the English text.
  The default ayah (13:28) was filled by `node scripts/i18n-verses.mjs fill --lang <code>` from each app edition.
- **The download line and the lints:** the Indonesian line was first "Gratis diunduh." The built-page lint reads
  "gratis" as the English word and failed. "Unduh tanpa biaya." failed the language price-word rule ("biaya" is on the
  Indonesian price list). The line is now "Dapat diunduh cuma-cuma." and both lints pass. Other languages: tr
  "İndirmesi ücretsiz.", fr "Téléchargement gratuit.", de "Kostenloser Download.", ar "التنزيل مجاني.". It stands only
  on the install card, a download point.
- `scripts/check-i18n.mjs` asks for `<code>/random-verse.json` only where the page has a path in that language.

### English pages touched by Wave C
`/random-quran-verse` gains the hreflang tags for its five twins. Its text now comes from a text file; the normalised
compare of all 21 English HTML files against the build before the language work says 21 same, 0 differ (only
hreflang tags, the footer language row, preload lines and asset hashes are set aside in that compare).

### How it was checked (35 routes)
- `npm run typecheck` 0; `npm run build` 0 (`check-i18n`: 5 languages, 25 files, 0 warnings; `i18n-verses`: 36
  verses; `quran-editions`: 4 editions, 456 surah files, hashes match); `node scripts/lint-facts.mjs --all` 0 and
  `--dist` 0; `npm run gates` 0 (0 FAIL, 4 WARN on old posts); `npm run test:engines` 0.
- Each built tool page: right `lang` and `dir`, own canonical, 7 hreflang values, one `h1`, the country's App Store
  and the token `qw-web-pillar-<code>`, one Tanzil link, no Pickthall on a translated page, no English button text.
- Headless Chrome on the built site, 390 and 1280 wide: all five tool pages, the English tool and `/tr` hydrate, no
  sideways scroll, no console errors.
- **Second read** by a fresh reader of the five text files: Arabic, French, German and Turkish 0 findings. Indonesian
  5, all applied ("sesuai konteks" → "dalam konteks" in three places, "setiap kali" → "sekali tampil" in the intro,
  "Latin" with a capital). No wrong fact, no forbidden word.
- Live after the deploy: the five pages 200 with the tags above; the edition files answer (`/quran/<code>/surah/13.json`
  200 for fr, de, tr, id); the older pages still 200; live sitemap 35 URLs.
- The waiting branch `origin/claude/local-autopilot-20261207-p34-relanded` still merges cleanly into main (dry merge in
  a scratch worktree, removed after).
- One row for this wave was added to `~/.claude/quranwall-gsc/annotations.csv` (outside the repo).

### Usage (as the app reported it, after Wave C)
Weekly · Fable 22 %, weekly all models 15 %, reset on 2026-12-12.

### Still open after Wave C
Points 2 to 8 of "Still open after Wave B" stand. New or changed:
1. Translated tool pages have no sticky install bar (the English tool has one); the install card is there.
2. Surah names on translated tool pages: the app has no surah names per language, so the list shows the Latin name
   (the Arabic page the Arabic name) and no meaning.
3. The Arabic page's "short ayahs" switch uses the list measured on the English text (the page says so).
4. Next pages per language, at the governor's pace: Ramadan pages ("write now" in the demand briefs), then guides.
5. Helper worktrees left in place, both merged: `.claude/worktrees/agent-a0379e02f9bf6b1d6` and
   `.claude/worktrees/agent-ab022d1efad4b240b` (branches `worktree-agent-…`). They can be removed.
