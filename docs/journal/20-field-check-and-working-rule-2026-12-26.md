# 20: Dua wallpaper post, the `ayat` field check, and the "fix it, write it down, archive" rule (2026-12-26)

## What was asked
The 07:30 autopilot run did queue item p36. After its report Karol wrote: "If you need to fix something, go on and fix it. Don't ask me and then write everything down and then archive yourself." and "That applies to all SEO websites."

## What was found and built
- **p36, "dua wallpaper":** new post `/blog/dua-wallpaper-iphone` with its brief and cover, on branch `claude/local-autopilot-20261226` (`96ca6ba`). It sorts Quran duas by whether they fill a whole ayah.
- **A mistake of the run, fixed:** it had replaced the `/random-quran-verse` link in the Quran wallpaper post, which p56 added the day before (journal 19). `39a5cfa` on the same branch puts that link back and drops the transliteration link instead, because the post is at its link cap. The run's own report still describes the old swap; this entry is the correct version.
- **The `ayat` gap (`TODO-KAROL.md`, 2026-12-17):** the field check in the autopilot and merge gate prompts did not know the `ayat` block and printed "unknown type ayat" for verse posts. Both prompts now list `ref`, `edition`, `title`, `editionName` and `rows`. The TODO line is removed. No other site's prompts have this check.
- **The working rule:** a block "WORKING RULE (Karol, 2026-12-26, every SEO site)" now closes the prompts of all SEO tasks (43 files, copies included): fix what is broken without asking, record it where the task already writes, archive the session last. It gives no new permissions. A run that failed, or has something urgent for Karol, stays open so it is seen. Details: SEO hub journal 30.

## How it was checked
- Branch after the repair: typecheck 0 errors, build 66 of 66 pages, duplicate check and page checks 0 FAIL, facts lint 0 FAIL on source and `dist`, verse references OK.
- Field check, run from both edited prompts on the dua, Ayatul Kursi and Al-Mulk posts: OK. `lint-facts --prompts`: 0 FAIL, 0 WARN.

## Open
- The branch waits for today's 11:15 merge gate; the post is not live yet.
- Archiving from a scheduled run has not been seen working yet. The first runs after this entry show it.
