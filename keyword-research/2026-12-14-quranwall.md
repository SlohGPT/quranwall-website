# Keyword research run, 2026-12-14 (QuranWall)

The weekly run of the keyword engine. It is the first run with a real spread of queries, but Search Console still holds slightly less than four weeks of data, so the engine reports "insufficient data" and we draw no "no demand" conclusion.

## What the data says

- **Search Console (`kw gsc`):** the new verse page and the language pages brought most of the new queries.
  - **Ayatul Kursi** is by far the biggest family: in English, meaning, translation, transliteration, and "in Roman English". The Roman English phrasing is the closest to the first results, and the page hardly uses those words.
  - **Random verse** phrasings show in English (deep) and in Arabic, French, Indonesian and Turkish (much higher).
  - **Turkish lock screen** phrasings show near the first results on the Turkish home page.
  - **Best Quran app for iPhone** shows for the first time, on the best Muslim app roundup.
  - Two of our pages show for "islamic widgets iphone": the widgets guide, which owns it, and the roundup.
- **Autocomplete (`kw expand --from-config`):** all from the cache, no request spent, nothing new.
- **SERP checks (web search, 2026-12-14):**
  - "how do I put a Quran verse on my iPhone lock screen", "best app for a daily ayah" and "Arabic and English together widget" return App Store listings only. Several rivals name "Arabic, translation or both" as a feature. The app has had it since version 1.4, and our pages still deny it.
  - "ayatul kursi in roman english" returns mostly auto-generated pages and PDFs, and few trustworthy full transliterations.
  - "random quran verse generator" returns code packages, browser extensions and small apps.
  - "Muslim Pro alternatives" is about prayer times, which is another job. Nothing queued.
  - "daily dhikr reminder iPhone" is app listings, with no native how-to. Our guide answers it but is not indexed yet.
  - Ramadan is expected to start on 8 February 2027, a day either side in some countries.

## What was decided

- **Merged:** the engine's four draft Ayatul Kursi groups go into `ayatul-kursi-english`, since one page owns them all. The random-verse draft goes into `random-quran-verse`.
- **Not added:** the two Turkish Ayetel Kürsi drafts. The page is live, language pages are frozen, and there is nothing to decide.
- **Bands:** every cluster the monthly planner covers now carries its band, with one source entry each.
- **New in the bank, blocked because a live page owns them:** "ayatul kursi in roman english" and "best quran app for iphone".
- **Still held:** mood pages, the dhikr widget, Yasin and Al-Waqiah, and the Turkish lock screen cluster.

## Engine notes

- `doctor`: OK. `geo-probe`: every AI search and training bot is allowed, and `llms.txt` answers.
- The demand files date from 2026-12-07, so they are current.
