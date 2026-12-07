# seo-log — the SEO machine's log

Written only by the scheduled tasks: the weekly refresh (`NN-weekly-seo-refresh-YYYY-MM-DD.md`) and the merge gate (`NN-merge-gate-YYYY-MM-DD.md`). Karol's own journal is `docs/`, and the machine never writes there (`CLAUDE.md`). Manual sessions write to `docs/journal`.

Public repo: words and positions only. No Search Console clicks, impressions or CTR, and no App Store Connect or RevenueCat numbers. The numbers stay in the private reports outside the repo.

Append-only. The next number is the highest NN here plus 1. Corrections go in a new entry.

## Status (2026-12-07)
Merge gate 20 quarantined p34 (new post `/blog/islamic-widgets-iphone`): `lint-facts --dist` flagged one `wallpaper-automatic` line, most likely a false positive from bold-led list items (same blind spot as entry 04); every other gate passed and 33:41 verified. Tag `rejected/islamic-widgets-iphone-3277102` holds the work; p34 stays pending with a gate note, and no branch is unmerged, so the autopilot is not stalled. Open: Karol's lint call (entry 20), the device check and "listed as free" note (entry 19), `sharp` missing from `node_modules` (entry 19), the dhikr-reminders Quick Answer WARN (entry 12), the romanized-line device check (entry 13) and the Focus-post device check (entry 17).

## Index
- [01 - Merge gate, 2026-11-18](01-merge-gate-2026-11-18.md): p9 comparison merged (`ed5cf7a`), all gates passed, 2:152 verified
- [02 - Merge gate, 2026-11-19](02-merge-gate-2026-11-19.md): p10 internal links merged (`e91af8d`), all gates passed, 17:78 CHECK resolved by hand
- [03 - Merge gate, 2026-11-20](03-merge-gate-2026-11-20.md): p11 answer-first passages on Home and /features merged (`da5c66e`), all gates passed, no verses touched
- [04 - Merge gate, 2026-11-21](04-merge-gate-2026-11-21.md): p12 roundup refresh quarantined (`lint-facts --dist` social-proof on competitor head counts), 13:28 verified, gate note added to p12
- [05 - Merge gate, 2026-11-22](05-merge-gate-2026-11-22.md): p12 roundup refresh merged on the second attempt (`b212dfe`), all gates passed, 13:28 verified, listings re-checked
- [06 - Weekly SEO refresh, 2026-11-23](06-weekly-seo-refresh-2026-11-23.md): Search Console baseline set (thin, inside the core update), indexing mostly done, p20-p26 queued, 8 eligible
- [07 - Merge gate, 2026-11-24](07-merge-gate-2026-11-24.md): p20 stale Unsplash credits removed from five posts (`26261f0`), all gates passed, 13:28, 2:152, 17:106 and 17:78 verified
- [08 - Merge gate, 2026-11-25](08-merge-gate-2026-11-25.md): p21 link trim merged (`f0c24da`), all gates passed, 2:152 and 51:55 verified
- [09 - Merge gate, 2026-11-26](09-merge-gate-2026-11-26.md): p22 widget/wallpaper-not-updating section merged (`d507c4b`), all gates passed, 51:55 verified, Apple quotes checked
- [10 - Merge gate, 2026-11-27](10-merge-gate-2026-11-27.md): p24 best-dhikr-app roundup depth pass merged (`28f48ab`), all gates passed, 13:28 verified, seven listings re-checked
- [11 - Merge gate, 2026-11-28](11-merge-gate-2026-11-28.md): p23 morning-routine checklist section merged (`b6a5648`), all gates passed, 17:78 verified, Apple Focus quote checked
- [12 - Merge gate, 2026-11-29](12-merge-gate-2026-11-29.md): p25 dhikr reminders depth pass merged (`f87d0ab`), all gates passed, 13:28 verified, Apple quotes checked, Quick Answer title WARN
- [13 - Merge gate, 2026-11-30](13-merge-gate-2026-11-30.md): p19 transliteration post merged (`3ae1e62`), all gates passed, 54:17 verified, Pew statistic checked
- [14 - Weekly SEO refresh, 2026-11-30](14-weekly-seo-refresh-2026-11-30.md): first query rows, November update done, December pre-announced, p27-p30 queued, five eligible
- [15 - Merge gate, 2026-12-01](15-merge-gate-2026-12-01.md): p27 recitation, romanized line and search by reference on /features and llms.txt merged (`d2ce47c`), all gates passed, no verses touched
- [16 - Merge gate, 2026-12-02](16-merge-gate-2026-12-02.md): p28 lock-screen post names the 11 editions, English FAQ and find-a-specific-ayah step merged (`d45a3b2`), all gates passed, 51:55 unchanged and verified
- [17 - Merge gate, 2026-12-03](17-merge-gate-2026-12-03.md): p29 Focus post depth pass (app-blocker answer, prayer Focus schedule, Apple-sourced steps) merged (`c114e11`), all gates passed, 13:28 unchanged and verified, listings and Apple quotes checked
- [18 - Merge gate, 2026-12-04](18-merge-gate-2026-12-04.md): p30 reading-plan post depth pass (plan arithmetic, four plan apps, FAQ) merged (`34432f9`), all gates passed, 17:106 unchanged and verified, Quran counts and listings checked
- [19 - Merge gate, 2026-12-05](19-merge-gate-2026-12-05.md): p16 new post `/blog/quran-wallpaper-iphone` merged (`08daee3`), all gates passed, 2:255 opening words verified against quran.com, Apple quotes and the Pew statistic checked at the source, IndexNow `--all` accepted.
- [20 - Merge gate, 2026-12-07](20-merge-gate-2026-12-07.md): p34 new post `/blog/islamic-widgets-iphone` quarantined (`lint-facts --dist` wallpaper-automatic on a bold-led list item), all other gates passed, 33:41 verified, queue gate note added
