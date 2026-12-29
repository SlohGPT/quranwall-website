# 31 - The believers line, without the pill (2026-12-29)

## Asked
Karol wants the line at the top designed better on all three sites, and the number with a plus: "every single day people increase".

## Built (branch `site/believers-line`)
- **No pill any more** (version A of four): three faces of 24 px, the number white and strong, the word quiet beside it. It can no longer be taken for a button. Same values on faithwall.app; the same on phones and wide screens, centred on phones, at the start of the text column on wide ones.
- **"4,529+ believers", "Join 4,529+ believers"** in all six languages; the plus stands right behind the number in each. On Arabic pages number and plus keep their own direction (`<bdi dir="ltr">`), so the plus does not jump to the other side. One component for both places: `BelieversText.tsx`.
- **The number** itself is unchanged: exact, odd, never above the truth, new at every build (journal 30).
- **Lint:** only exactly this number with its plus passes; without the plus, or any other number, fails, in all six languages.

## Checked
Build, lint in all modes, language and verse checks, gates, engine tests. Six languages at 320, 390 and 1440 px: one line, no sideways scroll, no errors. Contrast of the word: 6.15:1.

## Open
Seen on the way, older than this change: in the Arabic title the half-transparent second line shows lighter spots where letters overlap (a solid colour would remove them).
