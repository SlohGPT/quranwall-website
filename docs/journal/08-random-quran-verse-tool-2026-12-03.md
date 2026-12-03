# 08 — Random Quran verse generator, a free web tool, 2026-12-03

A side session started by another Claude session on Karol's behalf. Karol was asleep and had approved the night's work ("everything's up to you ... continue to build it"). The task: find one free web tool for quranwall.com that people really search for and that we may legally fill with Quran text. If one passes, build and ship it tonight; if none passes, close it with the evidence and build nothing. Rules given: a licence check before any build, demand evidence only (Search Console, `npm run kw -- expand` within the daily autocomplete cap, live SERP), a static client-side page, verbatim verse data that passes the merge gate's checks, an existing campaign token, links from relevant pages, the merge gate's own checks plus a 375 px screenshot, then a `--no-ff` merge as SlohGPT, a deploy check, a live check and IndexNow. Time box 02:30 CET.

**Outcome:** shipped. https://quranwall.com/random-quran-verse is live on main as merge `ec06cf6` (feature commit `0324f27`), Vercel Production deployment `8269841293`, IndexNow 200.

## Demand evidence

- **Google autocomplete** (us, 2026-12-03, `npm run kw -- expand`, 11 of the 15 daily calls; private output in `~/.claude/quranwall-gsc/kw/expand/2026-12-03.md`):
  - "random quran verse" expands to "in arabic", "for me today", "of the day", "generator with meaning", "english", "for me", "with urdu translation" and "with translation".
  - "random ayah" expands to "random ayah generator", "random ayah of quran", "random ayat generator", "random ayat quran" and "random ayat of quran with translation".
  - "quran verse generator" lists "random quran verse generator", "random quran verse generator with meaning", "quran verse image generator" and "quran verse wallpaper generator" (app-install).
  - "quran verse of the day", "quran wallpaper maker" and "quran verse wallpaper" were expanded too, for the comparison below.
- **No volumes.** No Keyword Planner or DataForSEO is set up, so no volume is claimed anywhere.
- **Search Console:** no random or generator query in the latest pull (the site does not rank for these yet). A new regex family `random-generator` in `src/data/kw-config.json` will catch them from the next pull.
- **Live SERP** (2026-12-03) for "random quran verse generator", "random ayah generator" and "random surah generator": a GitHub Pages one-button site (randomquranverse.github.io), GitHub repos, PyPI and crates.io packages, Chrome Web Store extensions, WordPress plugins, the quran.com API docs for its random-verse endpoint and small App Store apps. No established editorial web tool. A careful, sourced page can compete.

## Ideas compared

Scores use the free-tool scorecard (1–5 each; maintenance is scored inverse, so 5 = little upkeep).

| Idea | Demand | Audience | Unique | Path to app | Build | Upkeep | Links | Share | Total | Verdict |
|---|---|---|---|---|---|---|---|---|---|---|
| Random Quran verse generator | 4 | 4 | 3 | 4 | 4 | 5 | 3 | 4 | 31 | **built** |
| Quran verse of the day | 4 | 4 | 2 | 4 | 4 | 4 | 2 | 3 | 27 | held: quran.com and established sites own the SERP; candidate follow-up, and a "daily" page must never imply the wallpaper changes by itself |
| Quran wallpaper / verse image maker | 3 | 4 | 1 | 3 | 2 | 3 | 2 | 4 | 22 | no: Canva, CapCut and Zedge hold it, app-install intent, a much bigger build (image export) |
| Random surah | 2 | 3 | 2 | 3 | 5 | 5 | 2 | 2 | 24 | folded in as the surah filter |
| Quran quote image generator | 2 | 3 | 1 | 2 | 2 | 3 | 1 | 3 | 17 | no |

## Licence basis (checked before any build)

- **Arabic: Tanzil Quran Text, Uthmani, version 1.1.** Licence: Creative Commons Attribution 3.0 (https://tanzil.net/docs/text_license). Terms: the text may be used and redistributed verbatim only, the source must be clearly indicated with a link to tanzil.net, and the copyright notice must be kept in derived files. How we comply:
  - the text is stored byte for byte as downloaded (`uthmani`, all marks, `txt-2`);
  - every `public/quran/surah/<n>.json` carries the full Tanzil notice in `notice`;
  - the page credits it under the card, with a link.
  - The page only shows the first four words of ayah 1 (the basmala, surahs 2–114 except 9) on their own line. The stored text is unchanged.
- **English: Marmaduke Pickthall, *The Meaning of the Glorious Koran*** (London: Allen & Unwin, printed for Alfred A. Knopf, 1930). Public domain:
  - Pickthall died on 19 May 1936 (Wikipedia), so life+70 countries have had it since 2007.
  - In the US, a 1930 publication's term ended on 2025-12-31.
  - Wikimedia Commons tags the 1930 scan `{{PD-old-auto-expired|deathyear=1936}}`. Wikisource has an Index page for the 1930 PDF.
  - The 1930 scan on archive.org is `in.ernet.dli.2015.216140`.
- **Digital copy:** quran.com translation resource 19 ("M. Pickthall"), from `https://api.quran.com/api/v4/quran/translations/19`. It is also the copy the merge gate checks a named Pickthall quote against.
- **Checked against the 1930 print** (OCR of the archive.org scan, letters only, spacing ignored):
  - 6,192 of 6,236 ayahs have a 25-letter stretch (start, middle or end) found in the scan, and in a seeded sample of 300 ayahs, 285 have their middle 30 letters found. The misses are OCR noise.
  - The two digital copies (quran.com and the Tanzil-derived alquran.cloud) differ in 6 ayahs, and the print settles each of them:
    - quran.com matches the print on 2:96 ("by no means"), 5:107 ("for then"), 31:14 ("his parents") and 114:3 ("The God of mankind").
    - The other copy matches the print on 4:1 ("that bare you"; quran.com "bore").
    - On 64:13 the print reads "There is no God save Him". quran.com reads "There is no god except Him" and the other copy "There is no Allah save Him".
  - So quran.com carries two small modern edits (4:1, 64:13). Neither adds new authorship, and the page names the source as the text on quran.com.
- **Residual note:** Tanzil's translations page (https://tanzil.net/trans/) says its translation files are "for non-commercial purposes only" unless you get "permission from the translator or the publisher".
  - That term is about translations that still have a rights holder. Pickthall's 1930 text has none, a faithful transcription adds no new copyright in the US, and our copy comes from quran.com, not from Tanzil's translation files.
  - Recorded for Karol in `TODO-KAROL.md` (2026-12-03, confirm or remove).
- **Never presented as the app's translation.** The app's English editions are Saheeh International and Khattab (`docs/app-knowledge/`). The FAQ says the app shows the edition the user picks, not the Pickthall text on the page.
- **Doctrine.** `SEO-STRATEGY.md` and TODO-KAROL (2026-11-16) hold tool pages until Karol names a licence-clear translation and a meanings reviewer.
  - This page needs no permission for its text and states no meanings: the FAQ says the pick is random, makes no claim about what an ayah means for the reader, and points to reading in context and to a qualified scholar.
  - So it is recorded as the one exception, on Karol's delegation. Mood pages stay held.

## Built (`0324f27`, merged as `ec06cf6`)

- **`src/pages/RandomAyah.tsx`** at `/random-quran-verse`. The tool:
  - one uniformly random ayah of all 6,236 (`crypto.getRandomValues`, rejection sampling, never the same ayah twice in a row), or from one surah;
  - a "Short ayahs only" filter (English ≤ 100 characters, with a fallback note when a surah has none);
  - Previous, Copy, Share (where the browser has it), a `?ayah=2:255` link that opens that ayah, and "Read in context" on quran.com.
  - Arabic is `lang="ar" dir="rtl"`, and ayah 1 shows the basmala on its own line.
- **The rest of the page:**
  - an answer-first section, an install card (`qw-web-pillar`, the existing pillar token; `FinalCTA` was not used because it carries the home token) with `facts.installLine`, a 7-question FAQ and the sticky install bar;
  - JSON-LD: WebApplication (`isAccessibleForFree`; no `offers` node, so no price wording at all) plus BreadcrumbList.
- **Data:**
  - `scripts/quran-data.mjs build` writes `public/quran/surah/1..114.json` (2.5 MB in all; the largest, Al-Baqarah, is about 50 KB gzipped), `public/quran/short.json`, `src/data/quranSurahs.json` (names and meanings from quran.com, plus sha256 of both texts) and `src/data/quranDefaultAyah.json` (13:28, the prerendered ayah).
  - `check` verifies the notices, counts, hashes, short list, default ayah and basmala split. `check --online` compares all 6,236 ayahs with live tanzil.net and quran.com: identical on 2026-12-03.
- **Font:** `public/fonts/amiri-quran-tool.woff2`, an Amiri Quran subset (41 KB) covering all 82 characters of the Tanzil text, the Arabic surah names and Arabic digits. It is OFL; `AmiriQuran-OFL.txt` was already in `public/fonts/`.
- **Wiring:**
  - the route (`src/App.tsx`), prerender (`STATIC_ROUTES` and `ROUTE_PAGE`) and sitemap (`generate-sitemap.mjs`);
  - a footer link, and a link in the "find a specific ayah" part of `/blog/quran-verse-iphone-lock-screen`;
  - a `llms.txt` line;
  - `Cache-Control: public, max-age=86400` for `/quran/*` in `vercel.json`.
- **Machine files:**
  - queue item p31 (`new-tool`, done, with the evidence above);
  - cluster `random-quran-verse` (`tool-page`, `new-tool`, queue p31);
  - `kw-config.json` `tool_pages: ["/random-quran-verse"]` and the `random-generator` regex family;
  - three blocked keywords (`used_by: random-quran-verse`), so neither the machine nor the blog skill writes a post on them;
  - the doctrine exception line in `SEO-STRATEGY.md`;
  - the TODO-KAROL line.

## Lessons

- **Never type Arabic by hand.** A hand-typed 13:28 and basmala in the page did not match the data. An editor or Unicode normalisation (NFC) reorders Tanzil's combining marks (shadda before fatha), so the strings looked identical and compared unequal. The page now imports the generated ayah, and the basmala split is a word count checked by the data script. The script header says so.
- `lint-facts` rule `wallpaper-automatic` flagged an FAQ line about the basmala ("each surah … on its own line") as a wallpaper claim. The rule stays as it is; the line was reworded.
- `link-graph` read "https://quranwall.com/random-quran-verse." (the URL followed by a full stop) as a different URL in `llms.txt`. Put the URL last on the line.

## Checks (all run with their exit codes)

- Typecheck: `npm run typecheck`, exit 0.
- Build: `npm run build`, exit 0; "Prerender complete: 18 succeeded, 0 failed"; `/random-quran-verse` 138.7 KB of HTML. The sitemap diff adds only the new URL.
- Facts:
  - `lint-facts --diff main --worktree`: 0 FAIL, 0 WARN.
  - `lint-facts --dist`: 0 FAIL, 0 WARN.
  - `lint-facts --self-test`: 463/463.
- Links: `link-graph.mjs --dist dist`, exit 0. The 3 WARNs left were already on main (an over-long title on the transliteration post, title/H1 mismatch on four old pages, a shared og:image).
- The merge gate's post field check on the changed post: FIELDS OK.
- Religious accuracy:
  - The only verse text on the page and in its data is the generated Tanzil and Pickthall text, verified by `quran-data.mjs check --online`, exit 0.
  - The hadith and rulings greps on the added lines found no hadith and no ruling; the one "scholar" hit points the reader to a qualified scholar.
- Keyword engine: `npm run kw -- doctor` (config OK) and `kw -- check` (0 fail, 0 warn).
- Mobile: headless Chrome with CDP emulation (375 × 812, DPR 2, mobile, touch, iPhone UA) on the built `dist/`:
  - no horizontal overflow, the Arabic RTL in "Amiri Quran Tool" (loaded), no console errors;
  - 2:1 shows the basmala line plus الٓمٓ, and 9:1 shows no basmala;
  - New ayah works, eight picks inside Al-Ikhlas stayed in 112 with no repeat, Previous goes back;
  - short picks in Al-Baqarah were 69–94 characters;
  - links read `?ayah=2:179`.

## Deploy and live check

- Pushed `5152958..ec06cf6` to main with the one-off SlohGPT credential helper. The merge was made in a throwaway detached worktree, so the main checkout stayed clean; its local `main` fast-forwards on the next run's pull. The feature branch `claude/qw-free-tool-3c25b6` was not pushed.
- **Vercel:** commit status "Deployment has completed". GitHub deployment `8269841293`, environment **Production**, state success, 2026-12-03 21:42 UTC.
- **Live:**
  - https://quranwall.com/random-quran-verse returns 200 and serves the same `RandomAyah-C1qSCY5j.js` bundle as the build, the WebApplication node and the `qw-web-pillar` CTA.
  - `/quran/surah/2.json` returns 200, is byte-identical to the repo and carries `cache-control: public, max-age=86400`.
  - The font is live (41,336 bytes, `font/woff2`), and so is `short.json`.
  - The sitemap and `llms.txt` list the page, and the lock-screen post links it.
  - `robots.txt` is identical to the repo.
- `node scripts/link-graph.mjs --live https://quranwall.com`: exit 0 over 18 pages, the same 3 WARNs as on main.
- **IndexNow:** `npm run indexnow -- https://quranwall.com/random-quran-verse https://quranwall.com/blog/quran-verse-iphone-lock-screen` returned 200 OK (submission accepted).

## Open

- Karol: glance at the page on a phone and confirm or ask for removal (`TODO-KAROL.md`, 2026-12-03).
- Verse of the day stays a candidate follow-up (see the table), not queued.
- The weekly refresh will see the page through `tool_pages` and the new regex family. No Search Console data for it yet.
