# 44 - Weekly SEO refresh, 2026-12-28

Public repo: words and positions only. The numbers are in the local report (~/.claude/quranwall-gsc/weekly-report-2026-12-28.md).

## Ask
Scheduled task `quranwall-seo-refresh` (Mondays 11:45, local): pull Search Console, read indexing, run the keyword engine, the fact checks, the governor and the drop check, read the generative AI report, ask ChatGPT the three weekly questions, check effects, re-aim the queue, watch Google, log it here. New since last week: the Google limits of SEO hub journal 32.

## Found
- **Preconditions:** on `main`, clean. No refresh yet this week. One unmerged branch, `claude/local-autopilot-20261228` (p49), waits for the pace.
- **Search Console (28 days):** clearly up again, in clicks and in how often pages are shown.
- **Main pages:**
  - Home: in the top five, more clicks.
  - `/ar/ayah-ashwaiya`: grew the most; steady in the lower half of the first results.
  - `/blog/ayatul-kursi`: still the most shown, first clicks since the p68 snippet; average a little deeper because more long phrasings show.
  - The random-verse pages in French and Indonesian: more clicks.
  - Roundup: steady place, slightly fewer clicks.
  - The wallpaper library shows in the first results in its first full week.
- **Indexing (URL Inspection):** almost everything is indexed, all the pages that were unknown last week included. Exceptions: `/blog/dua-wallpaper-iphone` (two days old, unknown), `/blog/quran-wallpaper-iphone` and `/blog/how-to-set-dhikr-reminders-iphone` (both crawled, not indexed, and not read again since their fixes). The hub's index report has no alarm for this site.
- **Generative AI report:** shown less than the week before, because one spike for the Ayatul Kursi page passed; more clicks. The home page and the Arabic tool lead.
- **ChatGPT probe (three weekly questions):** the same outcome as on 2026-12-14. Named third for a verse on the Lock Screen; not named for setting a wallpaper (answered without a search) nor for an Islamic lock screen app. No false claim, but it places QuranWall as a wallpaper app only.
- **Effects (done 14+ days):**
  - Positive: p26, p34, p44, p18, p19.
  - Up: p31 (English random-verse tool, from about 30 to the low 20s).
  - Flat: p24, p27, p28, p43.
  - None: p41 and p42 (links did not get the two guides indexed), p25, p16.
  - Too few rows: p21, p22, p23, p29, p30.
- **Manual posts:** none this week; the six `blog:` commits are the autopilot's. Five of the six posts are indexed. Every post's primary keyword is blocked in the bank.
- **Brand:** still only single rows, near the top.
- **Fact drift:** none. `check-facts` passes. The app is at 1.5.1 in the store; its release notes and description hold nothing the site contradicts.
- **Governor:** fast tier, no new post allowed today. Unindexed: the wallpaper guide. No refresh-or-merge candidates. No brake.
- **Drop check:** no drop.
- **Google watch:** nothing new. The January 2027 core update is announced, not released. The claude-seo ledger and changelog hold nothing relevant.

## Decided (and why)
- **p72 (depth-pass, wallpaper guide), first.** Links were not enough. The library now owns the plain wallpaper searches, so the guide gets its own job: setting an image and keeping the ayah readable, with measurements from our own images.
- **p73 (internal-links, Ramadan pages).** The season plan wants them settled by 11 January.
- **p74 (depth-pass, lock-screen roundup).** Answers "widget or wallpaper" and says plainly that QuranWall does both, after the ChatGPT probe.
- **p75 (internal-links, Kahf page) and p77 (internal-links, `/ayah-of-the-day`).** Young indexed pages with few or no links from posts.
- **p76 (prune-merge, dhikr reminders post into the dhikr roundup): the weak page of the week.** Older than 90 days, not indexed, not shown in four weeks. Google has not read it since its fixes, so the item checks the index state first and closes itself if that changed.
- **p78 (refresh, both dated roundups), from 2027-01-04** and **p79 (depth-pass, Ayatul Kursi page number), from 2027-01-07**, so the p68 snippet reading stays clean.
- **p70 confirmed:** the widgets guide still has no clicks.
- **New posts cut to four pending** (p49, p37, p50, p51), each with a line on what only we have. p50 and p51 moved to 9 and 10 January to fit two posts in 7 days.
- **p39 (Fajr) and p52 (Ad-Duha) retired:** weak product fit, and one more page on the same pattern.
- **Seven items are eligible today, not eight.** One is p49, which waits on its branch. No filler was added; p37 and p70 join on 2 January.
- **Not queued:** a new comparison page for the widget apps ChatGPT names (two are already in the roundup, two have no ratings yet).

## Built
- `src/data/seo-priorities.json`: p72 to p79 added, p39 and p52 retired, effect notes, dates; p20 to p25 moved to `done[]`.
- `src/data/keyword-clusters.json`, `src/data/seo-keywords.json`, `keyword-research/2026-12-28-quranwall.md`.
- `SEO-STRATEGY.md`: one dated "where we stand" line.
- This entry and `seo-log/README.md`.

## Verified
- The JSON files parse, the queue and the cluster map round-trip, no duplicate ids, and the p49 block is unchanged.
- `lint-facts --all` and `--prompts`: 0 FAIL. `kw check --staged`: 0 FAIL.
- Merge simulation with the waiting branch, and a scan of the diff for Search Console numbers.
- No site page changed, so no build and no IndexNow ping.

## Open
- **Karol:** the monthly App Store Connect campaign review, and the open items in TODO-KAROL.md.
- **Autopilot:** p72 on 2026-12-29, then p73 to p77.
- **Merge gate:** p49 from 2027-01-02.
- **Next refresh (2027-01-04):** did Google read the two unindexed guides again, did p68, p69 and p71 bring clicks, has the January core update started?
