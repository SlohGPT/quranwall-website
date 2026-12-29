# 30 - Believers, and the exact number (2026-12-29)

## Asked
Karol: "instead of the word downloads in QuranWall and FaithWall, use the word believers. And I would like you to actually use an odd number, not an even number."

## Built (branch `site/believers`)
- **Pill at the top and closing line, six languages:** "4,529 believers" / "Join 4,529 believers"; de Gläubige / Gläubigen, fr croyants, tr mümin, id orang beriman, ar من المؤمنين (a form that is right after every number, so the text never has to change with it).
- **The number:** first downloads from the same source as before, no longer rounded and without "+". An even number shows one less, so it is always odd and never above the truth. It is read at every build (`scripts/user-count.mjs`); `facts.downloadsExact` is the fallback when the source does not answer. Each language writes it its own way (4,529 / 4.529 / 4 529).
- **Unchanged:** the floor "4,500+" for blog texts and facts.
- **Lint:** "<number> believers" passes only with exactly this number: no "+", no "over", no other number, not as "Muslims" or "downloads". New: the same check for the word in the five translations. 21 new cases.

## Checked
Build, lint in all modes, language and verse checks, gates, engine tests; the pill and the closing line in all six languages on phone widths.

## Open
Tried with a moved number (4,540 shows 4,539): lint agrees. When the floor reaches 4,600, ten or more older self-test cases with a typed "4,500+" fail, as they already would before this change; those cases need the floor from the script instead. The page and the build are not affected.

## Later the same day: the tests follow the floor (branch `fix/lint-floor`)
The self-test cases take the floor from `scripts/user-count.mjs` (`FLOOR_N`, `FLOOR_NUM`), and the invented count is always the floor plus 500 (`OTHER_N`), so the open point above is closed. Checked in a separate copy with a simulated floor of 4,600, 5,000 and 10,000: self-test, all lint modes; full build and gates at 4,600 and 5,000.
