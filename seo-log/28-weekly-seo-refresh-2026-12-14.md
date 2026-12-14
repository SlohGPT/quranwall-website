# 28 - Weekly SEO refresh, 2026-12-14

Public repo: words and positions only. The numbers are in the local report (~/.claude/quranwall-gsc/weekly-report-2026-12-14.md).

## Ask
Scheduled task `quranwall-seo-refresh` (Mondays 11:45, local): pull Search Console, read indexing, run the keyword engine, the fact checks and the index governor, read the generative AI report, check effects on done items, re-aim the queue, run the Google-change watch, and log it here.

## Found
- **Preconditions:** on `main`, clean, up to date. No refresh yet this week. No unmerged `claude/*` branch.
- **Search Console (28 days):** the biggest week so far. Impressions rose several times over and clicks about doubled against last week's read. The previous 28-day window is still empty.
  - The lift starts on 2026-12-08, right after the verse page and the language pages went live (2026-12-07). Google's December spam update ran on the same two days, so the cause is likely the new pages, not proven.
  - Home: position 4 to 5. Roundup: around 7, stable.
  - `/blog/ayatul-kursi`: the most shown page, still deep on average (low 30s).
  - Language pages: the random-verse pages sit around 3 to 10, and the Indonesian one already earns clicks. The Ayatul Kursi pages in other languages are deep.
  - Product post: from the high 20s to the low 20s, few rows.
- **Generative AI report:** clearly up on the week before. The Indonesian random-verse page, the home page, the roundup and the transliteration post bring the clicks.
- **Indexing (URL Inspection):** all but two sitemap URLs are indexed, including every language page, `/eula` and `/privacy-policy`.
  - Not indexed: `/blog/quran-wallpaper-iphone` (crawled, nine days old) and `/blog/how-to-set-dhikr-reminders-iphone` (last crawled on 2026-11-16, before its depth pass).
  - Day-28 read of the 2026-11-17 request: `/features` and the three money posts are all still indexed.
- **Effects (done 14+ days):** p24 (best-dhikr) and p19 (transliteration post) positive. p21 and p22 (product post) slightly up, still deep. p23 no rows yet. p25 not judged yet, because Google has not recrawled the page. p5 and p20 have no ranking target.
- **Manual posts:** no manual `blog:` commit this week. The Ayatul Kursi page and the language pages came from manual sessions on 2026-12-07. Keyword hygiene: every post's primary keyword is already blocked.
- **Brand:** no "quranwall" or "quran wall" query row yet.
- **Fact drift: yes, and it is the main finding.** `check-facts` passes (name, iOS 15.0, rating hidden), but app 1.4 went live on 2026-12-12:
  - People can now show the Arabic, the translation or both on the wallpaper and the medium widget. Our pages, `llms.txt`, the lint and every pending queue item said the app cannot do that.
  - Auto-rotate starts switched on for new installs (since 1.3). Our pages say it starts switched off.
  - New daily lists for the widget: supplications from the Quran, and Ramadan 2027.
  - The app code holds 13 editions, the site says 11. Karol must confirm.
- **Keyword engine:** insufficient data by a few days, so no "no demand" conclusion. Run note: `keyword-research/2026-12-14-quranwall.md`.
- **Governor:** normal tier, one new post today. No refresh-or-merge candidates, no brake.
- **Drop check:** too little data, no open watch.
- **ChatGPT probe:** [U], the site asked for a sign-in.
- **Google watch:** the December 2026 spam update ran on 8 and 9 December. The December core update is still only pre-announced. Google folded its AI features page into the AI optimization guide. Nothing urgent.

## Decided (and why)
- **p53 and p54 (refresh), first in the queue:** remove the outdated app facts. Split in two so each run stays reviewable: main pages and `llms.txt` first, comparison and secondary posts second. The wording in the notes passes the current lint.
- **The same correction in all pending new-post items**, or tomorrow's posts would repeat the old claim.
- **Not touched by the machine:** `facts.json`, the lint rules, `docs/app-knowledge/`, the blog skill and `CLAUDE.md`. They need a manual session (TODO-KAROL.md).
- **p55 (depth pass, `/blog/ayatul-kursi`):** the Roman English phrasing is in striking distance and the page barely uses the words.
- **p56 (internal links to `/random-quran-verse`):** large demand band, deep position, only one post links to it.
- **p57 (internal links to the widgets guide):** two of our pages show for one phrasing, so the roundup should point to the owner.
- **p58 (depth pass, best Muslim app roundup):** first rows for "best quran app for iphone".
- **p25: no folding.** Google has not seen the reworked page or its new links. Next read 2026-12-28.
- **p18: stays gated** (no reviewer or quote policy on record), with a proposal to Karol to close it, since the Turkish pages are live.
- **Order:** the pending items now stand in the order they should run, because the autopilot takes the first eligible one in the file and the old file order no longer matched the ranks. Facts first, then the Ramadan post (p32) and passages (p17), then depth and links mixed with the dated posts.
- **No new post queued:** the dated supply already fills the tier's cap.
- **No item moved to done[]:** the oldest are exactly 28 days old.

## Built
- `src/data/seo-priorities.json`: p53 to p58 added, facts corrected in the pending items, "Cover:" lines on 14 items, effect notes, order and ranks.
- `src/data/seo-keywords.json` (two phrasings, owned by live pages) and `src/data/keyword-clusters.json` (bands, merged groups, decisions).
- `SEO-STRATEGY.md`: dated updates on languages, app 1.4 and where we stand.
- `TODO-KAROL.md`: two lines added (app 1.4 facts, close p18). Removed as resolved: the p34 line, the Al-Qadr 97:1 bug and the search-by-name check (both fixed in the 1.4 code), and the App Store wording part of the 2026-11-20 item.
- `keyword-research/2026-12-14-quranwall.md`, this entry, `seo-log/README.md`.

## Verified
- All changed JSON parses, there are no duplicate ids, and no pending item was lost in the reorder.
- `lint-facts --all` and `--prompts`: 0 FAIL. `kw check --staged`: 0 FAIL.
- The diff holds no Search Console numbers.
- The app facts were read in the app code (release branch) and in the live listing's release notes, not on a device.
- No site page changed in this run, so there was no build and no IndexNow ping.

## Open
- **Karol:** the app 1.4 facts session, the 11 or 13 editions question, closing p18, and the monthly App Store Connect campaign review (first one around 2026-12-16).
- **Autopilot:** p53 on 2026-12-15, then p54.
- **Next refresh (2026-12-21):** has the Ayatul Kursi page climbed, are the wallpaper and dhikr posts indexed, has the December core update started, and does the engine now have its four weeks.
