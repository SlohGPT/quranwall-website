# Keyword research run, 2026-12-07 (QuranWall)

The weekly run of the keyword engine. Search Console now holds about three weeks of data: more page rows, still very few query rows, and still below the four weeks the engine needs, so it draws no demand or no-demand conclusion.

## What the data says

- **Search Console (`kw gsc`):** insufficient data. The draft has no cluster to curate, so `src/data/keyword-clusters.json` is unchanged.
  - The visible queries are the same handful of long, conversational follow-ups as last week, all on the lock-screen roundup.
  - More pages now show at all: `/features`, `/support`, the best-dhikr and best-Muslim posts, and the transliteration post.
- **Autocomplete (`kw expand --from-config`):** every seed came from the cache (fetched within 30 days), so no request was spent and nothing new came back.
- **SERP checks (web search, 2026-12-07):**
  - "how do I put a Quran verse on my iPhone lock screen" and "best app for a daily ayah widget on iPhone" are App Store listings only (Wird, nur, Daily Aya, Iqra: Daily Ayah, Quran Quotes: Ayah widgets and others). There is still no editorial answer, and quranwall.com does not show in them. The roundup's depth pass (p26) picks up the newly listed same-job apps.
  - "quran widget not updating iphone fix" is generic iOS widget guides plus another faith app's widget guide. There is no Quran-app answer, which backs the `/support` quick-fixes item (p43). The product post already owns the keyword (p22).
  - "quran app blocker iphone" is Quran-unlock and app-blocker listings. QuranWall blocks no apps, so it stays blocked (the Focus post answers it, p29).
  - Ramadan 2027 is expected to start around 7 or 8 February (subject to moon sighting), with Laylat al-Qadr in the last ten nights (around early March). The seasonal dates already queued (p17, p32, p35, p37) stay as they are.

## What was decided

- No cluster added or changed. No new keyword added to the bank (the three new queue items, p41-p43, reuse existing keywords or a snippet target).
- **Still held:** mood pages and tool pages (until Karol names a licence-clear translation and a reviewer), the dhikr widget (the app has none), and the Turkish and Indonesian families (p18 gated, first check 2026-12-15).

## Engine notes

- `doctor`: OK. The queue and keyword files do not round-trip byte for byte, so the weekly refresh edits them as text.
- `gsc`: a fresh pull (3 weeks, insufficient).
- `geo-probe`: every AI search and training bot is allowed, and `llms.txt` answers.
