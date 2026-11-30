# Keyword research run, 2026-11-30 (QuranWall)

The third run of the keyword engine. Search Console now holds about two weeks of data, and the first query rows appeared. That is still far below the four weeks the engine needs, so it draws no demand or no-demand conclusion.

## What the data says

- **Search Console (`kw gsc --fresh`):** insufficient data. The draft has no cluster to curate.
  - The few visible queries are long and conversational, and all of them reach the lock-screen roundup. They include a request for the verse in English and a query for an app blocker with Quran.
  - The reading-plan and Focus posts now appear on the first results page for queries Google still hides.
- **Autocomplete (`kw expand --from-config`):** every seed came from the cache (fetched within the last 30 days), so no request was spent. Nothing new came back since the 2026-11-23 run.
- **SERP checks (web search, 2026-11-30):**
  - "quran verse lock screen in english iphone" shares 7+ top results with the product query. The product post gets a languages section (p28), not a new URL.
  - "quran focus mode iphone" is now Quran app-blocker listings. "prayer focus mode iphone setup" is editorial how-tos plus Apple's guide. They share no results, but one post serves both (p29). QuranWall blocks no apps, so "best app blocker with quran" is added to the bank blocked.
  - "quran reading plan app iphone" is dedicated plan apps with no editorial guide. "quran reading habit tracker iphone" shares two results with it, so it is answered inside that post (p30).
  - "ayatul kursi wallpaper iphone" is wallpaper-app listings and shares two results with "quran wallpaper iphone". It becomes one section in the wallpaper post (p16).
  - "best app for daily quran verse" is daily-notification apps, sharing nothing with the best-Muslim-app results. It gets at most one line in the lock-screen roundup (p26), with no new roundup.

## What was decided

- **Clusters added:** `quran-focus-mode` (p29) and `quran-reading-plan` (p30), both depth passes on the posts that already own them.
- **Clusters updated:** `quran-lock-screen-app` gains the English phrasing and points at p28. `ayatul-kursi-wallpaper` stays on monitor and is assigned to the wallpaper post (p16).
- **Still held:** mood pages and tool pages (until Karol names a licence-clear translation and a reviewer), the dhikr widget (the app has none), and the Turkish and Indonesian families (p18 stays gated until 2026-12-15).

## Engine notes

- `doctor`: OK.
- `gsc` reused last week's pull at first. It was re-run with `--fresh`.
- `geo-probe`: every AI search bot is allowed, the live robots.txt matches the repo, and llms.txt answers.
