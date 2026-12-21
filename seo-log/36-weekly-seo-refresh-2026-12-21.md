# 36 - Weekly SEO refresh, 2026-12-21

Public repo: words and positions only. The numbers are in the local report (~/.claude/quranwall-gsc/weekly-report-2026-12-21.md).

## Ask
Scheduled task `quranwall-seo-refresh` (Mondays 11:45, local). It does the following:
- pulls Search Console and reads indexing
- runs the keyword engine, the fact checks, the index governor and the drop check
- reads the generative AI report
- checks the effects on done items
- re-aims the queue
- runs the Google-change watch
- logs it here

## Found
- **Preconditions:** on `main`, clean and up to date. No refresh yet this week. No unmerged `claude/*` branch.
- **Search Console (28 days):** clearly up again on last week's read, in both impressions and clicks.
  - The previous 28-day window is still nearly empty.
  - The December 2026 core update ran from 2 to 18 December, and the site's lift held through it.
- **Main pages:**
  - Home: holds the top five.
  - Roundup: around 7, steady, more clicks.
  - `/blog/ayatul-kursi`: the most shown page. It moved from the low 30s to the low 20s on average and reaches the first results for "ayatul kursi surah" and "surah ayatul kursi", but earns almost no clicks.
  - `/ar/ayah-ashwaiya`: the second most shown page, in the lower half of page 1, with low click-through.
  - The random-verse pages in French and Indonesian bring clicks.
  - The Turkish, Indonesian and French Ayatul Kursi pages are deep.
- **Generative AI report:** up on the week before. Most of the Ayatul Kursi page's showings are in AI Overviews, without clicks. The home page and the Arabic pages bring the AI clicks.
- **ChatGPT probe:** the hub's wider probe of 2026-12-19 is inside the six-day window, so it was used instead of a new run. Its findings were already acted on (p59 to p61, done).
- **Indexing (URL Inspection):** most sitemap URLs are indexed.
  - New and indexed: `/wallpapers`, `/ayah-of-the-day`, the Ramadan post and the first wallpaper pages.
  - Not indexed yet, all one or two days old: the two newest posts and most wallpaper pages (unknown or discovered).
  - Still crawled, not indexed: `/blog/quran-wallpaper-iphone` (last crawled 2026-12-07) and `/blog/how-to-set-dhikr-reminders-iphone` (last crawled 2026-11-16). Google has not come back to either since its fixes.
- **Effects (done 14+ days):**
  - Positive: p44 (Ayatul Kursi), p19 (transliteration post), p11 (home).
  - Up on very few rows: p8, p21, p22 and p28 (lock-screen how-to), and p12.
  - Flat: p9 (roundup, more clicks), p24, p30, p31 (English tool page deep; its language twins near the top).
  - Noise: p29.
  - No rows: p23.
  - Not judged yet: p25 and p16, which Google has not recrawled.
- **Manual posts:** no manual `blog:` commit this week. Every post's primary keyword is already blocked.
- **Brand:** a first single row for "quran wall", near the top. Nothing to read yet.
- **Fact drift:** `check-facts` passes (name, iOS 15.0, rating unchanged and hidden). No site claim found that the listing contradicts.
- **Keyword engine:** the first run with four weeks of data. Run note: `keyword-research/2026-12-21-quranwall.md`.
- **Governor:** normal tier. Today's new post (p35) is already merged. Unindexed: the wallpaper guide. No refresh-or-merge candidates, no brake.
- **Drop check:** too little data, no watch on this site.
- **Google watch:**
  - December 2026 core update: released 2 December, complete 18 December.
  - January 2027 core update: pre-announced on 16 December (freshness, longer questions).
  - The claude-seo ledger has no new entries.
  - Nothing urgent.

## Decided (and why)
- **p68 (ctr-fix, `/blog/ayatul-kursi`), first in the queue.** The page is in the first results for the surah phrasings but never says the ayah is 2:255 of Surah Al-Baqarah. Title, description and first passage get that answer, and the ayat block stays as the data script wrote it.
- **p69 (ctr-fix, `/ar/ayah-ashwaiya`) and p71 (ctr-fix, `/tr/ayetli-duvar-kagitlari`).** These are language fixes only: snippet strings in the existing text files, no new page, as the 2026-12-07 hub decision allows.
- **p70 (ctr-fix, `/blog/islamic-widgets-iphone`), dated 2027-01-02.** The title and description read keyword-led. It waits until the p57 links and the p61 depth pass have had two weeks, and the 2026-12-28 refresh confirms it is still needed.
- **Order:** p68, p58, p56, p69, p71, then the dated wallpaper batches and posts. Nine items are eligible today.
- **No new post queued:** the dated supply already fills the normal tier's weekly cap.
- **Not queued:**
  - An Eid al-Fitr post (expected around 9 or 10 March 2027): no demand evidence that fits what the app does.
  - A comparison item for the new small widget apps: no named search demand.
- **p16 and p25:** no fold yet. Read again on 2026-12-28. If either is still not indexed after a recrawl, the next step is a depth pass or a fold into the owning page.
- **Moved to `done[]`:** p1 to p12, done more than 28 days ago, each with a final effect note.
- **Keyword map:** six `wallpaper-batch-*` clusters added, so the library items name a cluster (`kw check` failed on them).

## Built
- `src/data/seo-priorities.json`:
  - p68 to p71 added
  - effect notes
  - order and ranks
  - p1 to p12 moved to `done[]`
- `src/data/keyword-clusters.json`: Ayatul Kursi surah members, three language clusters, six wallpaper clusters.
- `src/data/seo-keywords.json`: "ayatul kursi surah", blocked and owned by the verse page.
- `SEO-STRATEGY.md`: one dated "where we stand" line.
- `keyword-research/2026-12-21-quranwall.md`, this entry, `seo-log/README.md`.

## Verified
- All changed JSON parses. The queue and the cluster map round-trip, there are no duplicate ids, and no pending item was lost in the reorder.
- `lint-facts --all` and `--prompts`: 0 FAIL. `kw check --staged`: 0 FAIL.
- The diff holds no Search Console numbers.
- No site page changed in this run, so there was no build and no IndexNow ping.

## Open
- **Karol:**
  - The monthly App Store Connect campaign review. It was due around 2026-12-16 and needs Apple's updated agreement accepted first.
  - The open items in TODO-KAROL.md.
- **Autopilot:** p68 on 2026-12-22, then p58 and p56.
- **Next refresh (2026-12-28):**
  - Are the wallpaper guide and the dhikr-reminders post indexed (fold decision)?
  - Did p68 bring clicks?
  - Is p70 still needed?
  - Has the January core update started?
