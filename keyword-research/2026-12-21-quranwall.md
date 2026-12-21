# Keyword research run, 2026-12-21 (QuranWall)

The weekly run of the keyword engine. Search Console now holds more than four weeks of data (`kw gsc --fresh`), so this is the first run without the "insufficient data" flag.

## What the data says

- **Search Console (`kw gsc`):**
  - **Ayatul Kursi** is still the biggest family. New this week: the surah phrasings ("ayatul kursi surah", "surah ayatul kursi") reach the first results on the verse page, mostly inside AI Overviews, with no clicks. The page title and description never say which surah the ayah is in.
  - **Random verse in Arabic** has many phrasings in the lower half of the first results page, more than any other language. Click-through is low for that position.
  - **Random verse in French, Indonesian and Turkish** is near or on the first results page and brings clicks.
  - **Turkish wallpaper app** phrasing ("duvar kağıdı ayet uygulaması") splits between the Turkish home page and the wallpaper guide.
  - **Ayetel Kürsi in Turkish and Ayat Kursi in Indonesian** show deep.
  - The engine flags no cannibalisation.
- **Autocomplete (`kw expand --from-config`, the day's 15 requests):**
  - Lock-screen and widget phrasings: "quran verse lock screen widget", "daily quran verse widget iphone", "quran verse widget ios", "quran quotes for lock screen".
  - Wallpaper image phrasings: "4k", "aesthetic", "iphone 17".
  - Best-app phrasings: "best quran app for ios", "without ads", "reddit".
  - Mood phrasings for anxiety. These are held.
  - Nothing new that a live page cannot absorb.
- **SERP checks (web search, 2026-12-21):**
  - "how do I put a Quran verse on my iPhone lock screen" still returns App Store listings only. More small widget apps appear each week (daily-verse widgets, one verse per prayer time, rotating custom text). None has an editorial answer page.
  - "what surah is ayatul kursi in": the answer (2:255, Surah Al-Baqarah) is given by an encyclopedia entry, quran.com and verse sites. Our page can say it in its first passage.
  - Eid al-Fitr 2027 is expected around 9 or 10 March, depending on the moon sighting.

## What was decided

- **`ayatul-kursi-english`:** the surah phrasings were added as members, and the decision moved to ctr-fix (queue p68).
- **New clusters:**
  - `ar-random-ayah` (ctr-fix, p69)
  - `tr-ayet-wallpaper-app` (ctr-fix, p71)
  - `tr-ayetel-kursi` (monitor). Language pages are frozen to fixes only, and these are deep positions, not a snippet problem.
- **`islamic-widgets-iphone`:** a snippet rewrite is queued (p70), dated 2027-01-02.
- **Six `wallpaper-batch-*` clusters** were added so the wallpaper library items p62 to p67 (journal 17) name a cluster. Members that another cluster already had stay with that cluster.
- **New in the bank, blocked because the live verse page owns it:** "ayatul kursi surah".
- **Still held:** mood pages, the dhikr widget, Yasin and Al-Waqiah, and the Turkish lock screen cluster.
- **No new post:** the dated supply already fills the week's cap.

## Engine notes

- The planner and demand folders are from 2026-12-07, so they are fresh. Their bands were applied last week, and no new banded cluster was added this week.
- `kw geo-probe`: every AI search bot is allowed, and llms.txt answers.
