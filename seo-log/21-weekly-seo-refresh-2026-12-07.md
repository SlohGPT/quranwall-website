# 21 - Weekly SEO refresh, 2026-12-07

Public repo: words and positions only. The numbers are in the local report (~/.claude/quranwall-gsc/weekly-report-2026-12-07.md).

## Ask
Scheduled task `quranwall-seo-refresh` (Mondays 11:45, local): pull Search Console, read indexing, run the keyword engine, the fact checks and the index governor, read the generative AI report, check effects on done items, re-aim the queue, run the Google-change watch, and log it here.

## Found
- **Preconditions:** on `main`, clean, up to date. No weekly refresh yet this week. Foundation present. No unmerged `claude/*` branch (the merge gate quarantined p34 this morning and deleted its branch).
- **Search Console (28 days):** impressions and clicks keep growing week on week from a small base. The previous 28-day window is still empty, so the comparison is against last week's read of the same rolling window. Query rows are still a handful of long, conversational follow-ups, all on the lock-screen roundup.
  - Roundup `/blog/best-islamic-lock-screen-app-iphone`: the lead page, slightly up, mid page 1.
  - Home: top half of page 1.
  - First impressions for `/features` and `/support` (both near the top of page 1), `/blog/best-dhikr-app-for-iphone` (page 1) and `/blog/best-muslim-app-for-iphone-2026` (top of page 2).
  - `/blog/quran-transliteration-iphone-lock-screen`: around the bottom of page 1.
  - Product post `/blog/quran-verse-iphone-lock-screen`: still deep, from around page 5 to around page 3.
  - The images surface shows a trickle, at deep positions only.
- **Generative AI report (AI Overviews and AI Mode), read by hand in Chrome for the first time:** up week on week. The home page and the roundup are the pages it surfaces and sends clicks to. `/support`, `/features`, the transliteration post and the dhikr and best-Muslim posts appear too.
- **Indexing (URL Inspection):**
  - Most sitemap URLs are indexed, and so is `/random-quran-verse`.
  - The transliteration post moved from unknown to indexed.
  - The new wallpaper post (2026-12-05) is crawled, not yet indexed.
  - `/blog/how-to-set-dhikr-reminders-iphone` has been "crawled, not indexed" on every read since 2026-11-23. Google's last crawl came before its depth pass.
  - `/privacy-policy` slipped to unknown and `/eula` is still discovered. Both are legal pages, so no action.
  - The day-28 read of the 2026-11-17 Request Indexing is due at the 2026-12-14 run. At day 21, `/features` and the three money posts are all still indexed.
- **Effects (done 14+ days):**
  - p9 (roundup depth pass): positive.
  - p10 (internal links) and p11 (home and `/features`): positive direction.
  - p12 (best-Muslim refresh): first impressions, top of page 2.
  - p8 (product post): still deep.
  - Notes are in the queue. All of these are noisy: there is no before window, and the December core update is pending.
- **Manual posts:** Karol pushed no `blog:` commits this week. The two `blog:` commits are the autopilot's (p19, p16). Keyword hygiene: every published post's primary keyword is already blocked with `used_by`.
- **Brand:** no "quranwall" or "quran wall" query row yet. The home page clicks are probably brand traffic, but that is unconfirmed.
- **Fact drift:** none. `check-facts` is all ok (name, iOS 15.0, rating unchanged and hidden), and the live listing agrees. The grep for unconfirmed claims found nothing on site pages or posts.
- **Keyword engine:** insufficient data (fewer than 28 days), no draft clusters. Autocomplete was all cache, nothing new. `geo-probe`: every AI search bot is allowed. Run note: `keyword-research/2026-12-07-quranwall.md`.
- **Governor:** tier "slow", one new post a day at most. No refresh-or-merge candidates. No brake.
- **Google watch:**
  - The December 2026 core update is still only pre-announced. No rollout start was found on 2026-12-07.
  - New Search Central pages (2026-11-24): generative AI controls, and attribution and factuality in Search AI features.
  - 404 and sitemap clarifications (2026-11-27): the site already returns a real 404 and uses one flat sitemap.
  - Nothing urgent. The proposals are in the local report.
- **Lint:** `lint-facts --all` failed on main before this run, on the merge gate's p34 note, which quotes the rejected sentence. My first draft of the new items also tripped it.

## Decided (and why)
- **Queued p41 (internal links to the dhikr-reminders post).** It hit the step 2c 21-day rule, so the first rung is in-body links from the roundup and the best-Muslim page. If it is still not indexed on 2026-12-28, folding it into the best-dhikr post is Karol's call.
- **Queued p42 (internal links to the wallpaper post).** It was crawled but not indexed, with only two inbound links. In the slow tier, getting the newest post indexed is worth more than the next new URL.
- **Queued p43 (ctr-fix on `/support`).** The page shows near the top in web and AI results with no clicks, under a generic title. The SERP for the widget-not-updating question has no Quran-app answer.
- **Re-ranked:** p26 stays first on 2026-12-08, because p9's window shows the roundup gaining (its hold condition is not met). Then p41, p17, p40, p43 and p42, then the new posts in their old order (p32, p35, p37, p34, p33, p36, p38, p39). p18 (gated) moved to the end.
  - Discovery and depth items go above new URLs (section 5). New posts in the next 7 days stay within the slow tier's cap.
- **p34 note:** the quoted rejected sentence is shortened to a description, so the note passes `lint-facts --all`. The guidance is unchanged.
- **Not done:** no new-post supply added (the cap is already met), and no keyword or cluster change.
  - The rule asks for eight eligible items. Four are eligible today (p34, p41, p42, p43), with p26 and p40 eligible in the next two days. I did not add items without evidence to reach eight.
- **No item moved to done[]:** none is older than 28 days.
- **SEO-STRATEGY.md section 10 ("Where we stand"):** one dated qualitative line, recording that AI surfaces are already a real share of visibility.
- **TODO-KAROL.md:** removed the resolved `/random-quran-verse` line (Karol keeps it, and it is indexed).

## Built
- `src/data/seo-priorities.json`: effect notes on p8-p12, a note on p26, new items p41-p43, ranks, the p34 quote shortened, `updated` set to 2026-12-07.
- `SEO-STRATEGY.md` (section 10, one line), `TODO-KAROL.md` (one resolved line removed), `keyword-research/2026-12-07-quranwall.md`, this entry and `seo-log/README.md`.

## Verified
- Every changed JSON file parses.
  - The queue was edited as text, because it does not round-trip byte for byte.
  - A diff against main shows only appended notes, rank changes, the p34 quote and three new items, with no duplicate ids.
- `lint-facts --all` and `--prompts`: 0 FAIL, 0 WARN.
- `kw check --staged`: 0 FAIL. The remaining warnings are on older queue text.
- Diff check for raw Search Console fields: nothing printed.
- No unmerged autopilot branch, so no merge simulation was needed.
- `npm run build` (19 pages prerendered) and `npm run gates` (0 FAIL; 4 quick-answer WARN, already covered by p26 and p40) ran on main before the edits. No page changed in this run.

## Open
- **Karol:** Request Indexing for `/blog/quran-wallpaper-iphone` and `/blog/how-to-set-dhikr-reminders-iphone` (first request for both).
- **Karol:** the monthly App Store Connect campaign review (first around 2026-12-16, after accepting Apple's agreement).
- **Karol:** the lint decision on bold-led list items in `--dist` (merge gate 20). The device checks are carried.
- **Next refresh (2026-12-14):**
  - the day-28 Request Indexing read;
  - the first Turkish gate check (p18);
  - p41 and p42 indexing;
  - `/support` click-through after p43;
  - whether the December core update has started.
