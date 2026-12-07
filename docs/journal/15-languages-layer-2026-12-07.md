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

## Wave D, after midnight (2026-12-08): the Quran wallpaper guide in five languages

### What is live now
The English guide `/blog/quran-wallpaper-iphone` has a twin in each of the five languages. Each one is written for
its country and named with the words people type there (from the private demand briefs):

| Language | Page | Headline |
|---|---|---|
| Arabic | `/ar/khalfiyat-ayat-quraniya` | خلفيات آيات قرآنية للآيفون: كيف تضعها وكيف تختارها |
| French | `/fr/fond-ecran-islam` | Fond d'écran islam pour iPhone : un verset du Coran en fond d'écran |
| German | `/de/islam-hintergrundbilder` | Islam Hintergrundbilder fürs iPhone: ein Koranvers als Hintergrundbild |
| Turkish | `/tr/ayetli-duvar-kagitlari` | Ayetli Duvar Kağıtları: iPhone'da Kur'an Duvar Kağıdı Nasıl Yapılır? |
| Indonesian | `/id/wallpaper-alquran` | Wallpaper Al-Quran untuk iPhone: Cara Memasang dan Memilihnya |

The sitemap now has 40 pages (20 English, 4 per language). Merge on main: `dc1877a` (branch commits `555860d`, `0aae63d`, `6c5c383`, `0009dbe`, `c8f3541`).

### Why this page, and the pace
It is the guide closest to what the app does, every brief names a local word for it, and it needs no hadith, so the
religious risk is low. It was built before midnight and merged after midnight, so it is the one translated page per
language of 2026-12-08 (the governor's pace). No further translated page goes out on 2026-12-08.

**It is also the last new language page for now (hub decision, 2026-12-07 late evening).** Karol asked the hub
whether the languages were picked by who pays. The hub's read: the five languages are the right ones for QuranWall,
but the site as a whole gets very little Google traffic yet, so more language pages cannot pay now; English pages
that Google shows come first. The hub's orders: ship this guide, then fixes only. No new language pages, page types,
translated posts or languages (ms, ur, bn stay untouched). Nothing live is removed, ever (Karol's rule). A language
gets more pages only when the hub's monthly read shows it brings buyers. The numbers are in the hub
(`seo-command-center/reports/who-pays/2026-12.md`), not in this public repo.

### What was built
- `src/data/i18n/<code>/pillar-quran-wallpaper.json` for ar, fr, de, tr, id (page type `pillar`, route id
  `quran-wallpaper`, token `qw-web-pillar`). Parts: quick answer; Apple's way to set any picture as wallpaper (the
  how-to block); what a verse wallpaper must get right; a short example ayah (94:6, filled by
  `node scripts/ayah-data.mjs fill` from the app's edition of that language; Arabic page Arabic only); when an app is
  better than a saved picture; the way with QuranWall; the install card.
- **Left out on purpose** from the English guide: the US survey number, the links to English-only posts, the Ayatul
  Kursi part (each language links to its own Ayatul Kursi page and its random verse tool instead), and the sentence
  about wallpaper apps "listed as free" (a price word).
- **Apple's button names** were copied the same day from Apple's own page "Change the wallpaper on iPhone" in each
  language (`support.apple.com/<locale>/guide/iphone/iph3d267104/ios`): Settings, Wallpaper, Add New Wallpaper,
  Photos, Add, Set as Wallpaper Pair, Customize Home Screen, and the name of Apple's iPhone guide.
- **"More guides" row:** each language now has two guides, so `ui.json` got a `links` list (the name of each guide).
  `check-i18n` wants the same keys in English, so `en/ui.json` has the list too; no English page prints it.
- One Indonesian capital letter fixed on the Ayat Kursi page ("baris Latin", two places), as the second reader of
  the tool texts had asked for the same word.

### Found on the way: Apple's Turkish word for the Lock Screen
Apple's Turkish pages say **"kilitli ekran"** (the wallpaper page and the guide's table of contents; "kilit ekranı"
does not appear there). The Turkish site says **"kilit ekranı"** in 47 places, the home headline included. My note
to the second reader of the tool texts called "Kilit Ekranı" Apple's word; that was wrong. Nothing was changed
tonight: "kilit ekranı" is the everyday Turkish word, and the rule is to use the words people type. The new guide
says once that Apple's menus call it "kilitli ekran". Open for Karol or the hub: keep the everyday word (my
recommendation) or switch the Turkish site to Apple's word. The private briefs hold no data for either word.

### Also in this merge: install bar, footer link and Arabic arrows (branch commits `0aae63d`, `6c5c383`)
- **Install bar.** English guide and tool pages show a small install bar at the bottom on a phone, after the first
  screen of scrolling. The translated guide and tool pages had none (the bar's words were English). Now
  `StickyInstallBar` reads its three texts from `ui.json` (`installBar`: label, dismiss, tagline) and links to the
  page's own App Store link (the country's store, the page's token with `-<code>`). `LocalPillar` and the translated
  tool page place it. In Arabic the row runs right to left (close button right, badge left).
- **Arrows in Arabic.** The fallback icon of a list row and the breadcrumb separator are arrows that point forward.
  On `/ar` pages they now point left. The class is added only when the language is right-to-left, so the HTML of
  every other page is the same as before.
- Checked in headless Chrome at 390 wide: on the five guides and `/ar/ayat-al-kursi` the bar appears after scrolling,
  with the language's texts and store link; on the tool pages it stays hidden while the page's own install part is on
  screen (as in English); the English bar has the same texts and links as before; no console errors.
- **Footer link.** The footer of every translated page now links to that language's wallpaper guide, under a short
  name (`footer.quranWallpaper` in `ui.json`: the search word of the language). So each guide is linked from all
  four pages of its language, not only from the Ayatul Kursi page. The English footer is unchanged.
- **Arabic mobile menu looked at** (one screenshot at 390 wide): logo right, close button left, links right-aligned.
  Nothing to fix. Still open on `/ar`: the fixed left/right positions of the hero phones and the mockup status bar.

### The "fully localized" fix round (branch commits `0009dbe`, `c8f3541`)
Karol set a standard tonight in the NoteWall session (his words, from the shared note): "Make sure everything will
be in that language, really working, like everything must be there if we're trying to localize." The hub asked for
one fix round on QuranWall. What was done:
- **Apple's own badge per language.** French, German, Turkish and Indonesian pages now show Apple's own "Download on
  the App Store" artwork in that language (white badge). The four files come unchanged from Apple's badge tool
  (`toolbox.marketingtools.apple.com/api/badges/download-on-the-app-store/white/<locale>`, locales fr-fr, de-de,
  tr-tr, id-id; Apple's older address `tools.applemediaservices.com` redirects there; each file's `<title>` names
  its language: DE, FR, TR, ID, none says US-UK). Karol's own yes for the download, typed in the NoteWall session
  that evening and passed on by the hub: "the CTA should be the SVG in that language. You can download it on some
  [Apple] server and actually use that", and "make sure it will be like that on every project of ours that needs it".
  The files sit in `public/badges/app-store/<code>.svg`. They are
  not one width (at height 40: de and id 119.66, fr 126.52, tr 151.29), so `src/data/i18n/badges.json` holds each
  width and `AppStoreButton` scales by height. The install bar uses the same file. **Arabic keeps Apple's English
  badge** with its Arabic alt text: Apple has no Arabic artwork (its tool answers 404 for `ar-sa` on the v2 address
  and hands out the US-UK file on the old one). Never redraw or edit a badge.
- **Indonesian alt text** now reads as Apple's Indonesian badge does ("Download di App Store").
- **German "Download"** in the top bar and the footer is now "Laden", the word on Apple's German badge.
- **Breadcrumb label** for screen readers is translated (`nav.breadcrumb` in `ui.json`).
- **Audit on the built pages** (every text and every alt, aria-label, title and placeholder that is the same on a
  translated page and on its English twin; my copy of the NoteWall audit script, run on `dist`). After the fixes the
  list holds only the items below.

**Stays as it is, on purpose:**
- Brand and product names: QuranWall, iPhone, iOS, App Store, the agency credit in the footer.
- Arabic pages: Apple's English badge (no Arabic artwork exists).
- Legal and support pages: English, linked with `hreflang="en"`.
- The language list on the home page (each language's name and sample ayah in its own language: that is the point
  of the list), translation names (Saheeh International, Hamidullah, Diyanet, Kemenag and so on), testimonial names.
- Surah names in Latin letters ("Ash-Sharh 6", the tool's surah list) on the French, German, Turkish and Indonesian
  pages, and the romanized line of Ayatul Kursi. Arabic pages show Arabic names. Local spellings per language are
  an open small thing; not checked against what the app itself shows.
- Words that are the same in both languages: French "Contact" and "Violet", German "Support", Indonesian "Font" and
  "Surah", "Serif" and "Sans" (font names in the phone mockup).
- German App Store card on the home page: the app's German listing name and category are English in the store
  itself (an App Store listing matter, see the ASO part of this entry).
- og:image (share picture) and the phone mockups' status bar.

### English pages touched by Wave D
`/blog/quran-wallpaper-iphone` gains the hreflang tags for its five twins. `en/ui.json` gains the unused `links`
list, the `installBar` texts (the same three English strings the bar had in its code) and the unused
`footer.quranWallpaper` and `nav.breadcrumb` names. English pages still load the US-UK badge at the same size. Normalised compare of the
21 English HTML files against the build before the language work: 21 same, 0 differ.

### How it was checked (40 routes)
- `npm run typecheck` 0; `npm run build` 0 (`check-i18n`: 5 languages, 30 files, 0 warnings; `ayah-data`: 11 ayat
  blocks OK); `node scripts/lint-facts.mjs --all` 0 and `--dist` 0; `npm run gates` 0 (0 FAIL, 4 WARN on old posts,
  dedupe 0 candidates); `npm run test:engines` 0.
- Each built guide: right `lang` and `dir`, own canonical, 7 hreflang values, one `h1`, Article, BreadcrumbList and
  HowTo data, the country's App Store with the token `qw-web-pillar-<code>`, the Tanzil credit link, links only to
  pages of its own language. The Ayatul Kursi pages now show the "more guides" row with the new guide.
- Headless Chrome on the built site, 390 and 1280 wide: the five guides, the English guide and `/tr/ayetel-kursi`
  hydrate, no sideways scroll, no console errors.
- **Second read** by a fresh reader: French and German 0 findings; Arabic 1 ("والترجمة"), Turkish 1 ("kontrastı
  yüksek" for a calque), Indonesian 1 (the meta title verb). All three applied. No wrong fact, no forbidden word.

### Live on 2026-12-08 (merge `dc1877a`, pushed 00:02, Vercel success 00:03)
- The five guide pages answer 200 with the right `lang` (Arabic with `dir="rtl"`), their own canonical and 7 hreflang
  values; `/blog/quran-wallpaper-iphone` has the 7 hreflang values too. The live sitemap has 40 pages. The 15 older
  translated pages, the English home, tool and Ayatul Kursi pages, `robots.txt` and `llms.txt` answer 200.
- French, German, Turkish and Indonesian pages load their own badge file (each 200); Arabic and English load the
  US-UK badge. `/de` shows "Laden", no "Download" button word.
- The hub's live check, strict mode:
  `python3 "/Users/carly/GITHUB REPOS/seo-command-center/tools/lang-live-check.py" quranwall.com <repo> --localized`
  exit 0: 20 language pages in 5 languages, 0 fails, 0 pages that still show English (badge, badge alt, "Download").
  Its "same as English" list holds only the sample ayah of each language in the home page's language list and the
  romanized line of Ayatul Kursi (both on purpose).
- IndexNow for all sitemap URLs: 200. One row for `dc1877a` added to the private change record.
- The waiting post branch `claude/local-autopilot-20261207-p34-relanded` still merges cleanly into the new main (dry
  merge in a scratch worktree, removed after).
- Usage after this wave: Weekly · Fable 35 % (22 % after Wave C; other sessions ran the same night).

### Still open after Wave D (nothing here blocks the site)
1. **Language pages are frozen** by the hub's who-pays decision: fixes only, until the hub's monthly read opens a
   language again. The scheduled SEO tasks were not changed; `docs/languages-handover.md` section 6 lists the prompt
   changes for whoever edits them.
2. **Turkish Lock Screen word**: "kilit ekranı" (site, everyday word) or Apple's "kilitli ekran". For Karol or the hub.
3. Right-to-left details on `/ar`: fixed left/right positions of the hero phones, the mockup status bar.
4. Surah names in local spelling per language (tool list, phone mockup); Organization and WebSite JSON-LD per
   language; the Indonesian footnote rule before pages with many Indonesian ayahs; German edition name.
5. ASO (hub's task): the German App Store listing name is still English.
6. Two helper worktrees of this night are merged and can go when Karol agrees:
   `.claude/worktrees/agent-a0379e02f9bf6b1d6` and `.claude/worktrees/agent-ab022d1efad4b240b`.
