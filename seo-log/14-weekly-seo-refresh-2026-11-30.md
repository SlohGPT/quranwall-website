# 14 - Weekly SEO refresh, 2026-11-30

Public repo: words and positions only. The numbers are in the local report (~/.claude/quranwall-gsc/weekly-report-2026-11-30.md).

## Ask
Scheduled task `quranwall-seo-refresh` (Mondays 11:45, local, the only part of the pipeline with Search Console access). It measures what the autopilot and Karol's manual posts did, checks indexing, facts and Google changes, runs the keyword engine and a research pass, and then re-aims the queue.

## Found
- **Preconditions.** The repo was on `main`, clean and up to date. No weekly refresh had run in the last five days, and the foundation files were present. No `claude/*` autopilot branch was waiting (the gate merged p19 this morning), so there was no merge to simulate.
- **Search Console.** About two weeks of data now. Totals are up on last week's thin baseline; the earlier comparison window is still empty.
  - The lock-screen roundup is the most visible page, around mid page 1. The home page sits near the top of page 1. The About page, the Focus post and the reading-plan post show page-1 positions. The product post is still deep in the results.
  - **The first query rows appeared**: a handful of long, conversational queries, all on the roundup. They include a request for the verse in English and a query for an app blocker with Quran. They read like AI-style or follow-up questions.
  - **Brand:** neither "quranwall" nor "quran wall" is visible as a query yet.
  - There are no Google Images rows.
- **Indexing (URL Inspection).**
  - **Day-14 read of the one-time Request Indexing (from 2026-11-17):** `/features` and the three money posts are still indexed.
  - `/blog/how-to-set-dhikr-reminders-iphone` is still crawled, not indexed. Its depth pass (p25) shipped yesterday, which is too early to judge.
  - `/privacy-policy` moved from unknown to discovered. `/eula` is still discovered-only. Both are legal pages with no search job.
  - `/blog/quran-transliteration-iphone-lock-screen` (p19, published today) is unknown to Google, as expected on day one. It has in-body links from two indexed posts.
  - No page has stayed unknown or discovered for 21 days after publishing, so no discovery fix was queued.
- **Effects.** p1, p2, p3, p4, p6 and p7 are now 14 days old. Nothing can be attributed to them, because the data starts in mid-November and the earlier window is empty. Each got an "effect:" note that says so, with the indexing state.
- **Manual posts.** Karol published none this week. The only `blog:` commit is the autopilot's p19 post. All nine published keywords are blocked with `used_by`, so nothing needed reconciling and nothing was superseded.
- **Cannibalization.** None: every query row lands on one page.
- **Fact drift.**
  - `check-facts`: the store name, minimum iOS and rating are unchanged, so `facts.json` was not touched.
  - `lint-facts --all` and `--prompts`: 0 FAIL and 0 WARN.
  - The research pass found a completeness gap rather than a false claim: `/features` and `public/llms.txt` never mention the read-along recitation, the romanized line or finding an ayah by reference, all confirmed in `docs/app-knowledge/`. Queued as p27.
- **Keyword engine.**
  - `doctor`: OK.
  - `gsc --fresh`: insufficient data, so no demand conclusion.
  - `geo-probe`: every AI search bot is allowed and robots.txt matches the repo.
  - Autocomplete was served from cache, so no requests were spent.
  - Run note: `keyword-research/2026-11-30-quranwall.md`.
- **Research pass (2026-11-30).**
  - The lock-screen, widget, English-verse, Ayatul Kursi and daily-verse searches are still App Store listings with no editorial answer. quranwall.com appears in none of them.
  - The same-job field keeps growing (for example Qur'an Widget: Verse of Day, Quran Widgets: Verses & Duas, Deen Screen and Daily Aya). This was added to p26's notes.
  - "quran focus mode iphone" now returns Quran app-blocker apps, a crowded new category.
  - Seasonal dates: Rajab 1448 is expected to begin about 10 December 2026, and Isra and Mi'raj falls about 5-6 January 2027. Ramadan 1448 is still expected about 8 February 2027, from a single source, so p17 re-confirms it at execution.
- **Google watch.**
  - The upstream ledger has no new entries since 2026-11-10. Its CHANGELOG 2.6.3 (2026-11-26) is tooling fixes only.
  - Google's status dashboard shows the November 2026 core update finished, after about two weeks.
  - Google pre-announced a **December 2026 core update** on 2026-11-24, for release in December. It focuses on understanding longer and more complex questions and on personalised results.
  - Nothing is urgent.

## Decided (and why)
- **Queued four items (p27-p30).** The queue held only one eligible item (p16).
  - **p27 (refresh, /features and llms.txt).** Add the read-along recitation, the romanized line and search by reference, and link the new transliteration post from `/features`. Ranked first: an install page that omits real features undersells the app wherever AI answers quote it.
  - **p28 (depth pass, product post).** Add a languages and editions section, a "find a specific ayah" step and an English FAQ. The English query is our own data, and its SERP shares 7+ results with the product query, so it goes on that page.
  - **p29 (depth pass, Focus post).** Answer-first, Apple-sourced Focus steps, the prayer-Focus phrasing, and an honest "QuranWall is not an app blocker" section. The data showed blocker intent, and the head SERP flipped to blocker apps.
  - **p30 (depth pass, reading-plan post).** Answer-first, plan arithmetic and named plan apps. The page already has a page-1 position, and its SERP has no editorial guide.
- **Not a new URL:**
  - Ayatul Kursi becomes one section in the wallpaper post (p16 notes), for consolidation, even though only two results overlap.
  - Daily-verse apps get at most one line in the roundup (p26 notes).
  - "best app blocker with quran" is in the bank, blocked: the app blocks no apps.
- **Order now:** p27, p28, p26 (from 2026-12-08), p17 (from 2026-12-15), p29, p30, p16, then p18 (gated).
  - **Five items are eligible today, not eight.** More would have meant items without evidence, which the rules forbid. p26 and p17 join on their dates, and the 2026-12-07 refresh adds more.
- **p26 stays on 2026-12-08.** Its notes say not to postpone it again for the December update; the 2026-12-07 refresh decides.
- **p25** gets an indexing note. If it is still not indexed at the 2026-12-14 run, that refresh decides whether to fold it into another page.
- **Turkish gate (p18):** not checked until 2026-12-15.
- **TODO-KAROL.md:** nothing resolved by the data and nothing new. No ruling query surfaced.
- **SEO-STRATEGY.md:** section 10's "where we stand" now notes the first query rows, the finished November update, the pre-announced December update, and that the dhikr-reminders post is still not indexed.

## Built
- `src/data/seo-priorities.json`:
  - p27-p30 added.
  - Effect notes on p1, p2, p3, p4, p6 and p7.
  - Evidence notes on p16, p17, p25 and p26.
  - Pending items re-ranked, the header note refreshed and `updated` set to 2026-11-30.
- `src/data/seo-keywords.json`:
  - Two new keywords: "quran verse lock screen in english" and "best app blocker with quran" (blocked).
  - Coverage reasons on four existing keywords.
- `src/data/keyword-clusters.json`:
  - Two new clusters: `quran-focus-mode` and `quran-reading-plan`.
  - `quran-lock-screen-app` and `ayatul-kursi-wallpaper` updated.
- `keyword-research/2026-11-30-quranwall.md`, `SEO-STRATEGY.md`, this entry and `seo-log/README.md`.

## Verified
- Every changed JSON file parses.
- The queue and keyword files are written with their own serialisers, which round-trip byte for byte before the edit: the queue escapes non-ASCII except one curly apostrophe, and the keyword bank keeps one object per line.
- There are no duplicate item ids, and five items are pending and eligible today.
- `kw check --staged`: 0 FAIL. Its warnings are older notes plus direction words.
- `lint-facts --all` and `--prompts`: 0 FAIL.
- `git diff | grep` for clicks, impressions or CTR keys: nothing.
- No autopilot branch was waiting, so there was no merge to simulate.
- No gsc-data or report file is staged.

## Open
- **Karol.**
  - The monthly App Store Connect campaign review, first around 2026-12-16, after accepting Apple's updated agreement.
  - The device checks for p8, p22, p25 and p19.
  - The ruling question.
  - The translation-licence item and the other open lines in TODO-KAROL.md.
- **Next refresh (2026-12-07).**
  - Read p9's effect, the first 14-day window on a depth pass.
  - Decide p26's start date.
  - Check whether the transliteration post and the dhikr-reminders post are indexed.
  - Note whether the December core update has started.
  - Read the brand query once it shows.
