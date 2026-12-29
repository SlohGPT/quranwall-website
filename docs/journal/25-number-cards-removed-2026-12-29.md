# 25. The three number cards are gone from the home page (2026-12-29)

Public repo: qualitative only.

## What was asked
Karol, about the three big number cards under the hero: "I feel like this section is completely useless on the website, so please remove it, and also remove it from QuranWall if it is there." It was here (`src/components/SocialProof.tsx`: the waitlist percentage, the download floor, the surah count).

## What was done
- Section removed from the home page in all six languages, with the component, its `socialProof` texts, the `.qa-count` style and the `users` icon (nothing else used them). Reveal, star pattern, number formats and the `book` and `highlight` icons stay.
- `scripts/lint-facts.mjs`: two comments only. The wording it allowed for those cards is still allowed, so no rule got weaker or wider.
- The waitlist percentage now appears nowhere on the site. The cards had no source line of their own. The download floor still stands in the hero and the final call to action.
- In this branch the live demo sits between the hero and where the cards were, so the join that closes up is demo to Features. It has the same spacing as the other sections, so no spacing change.

## Checked
Headless Chrome at 390x669, 430x740 and 1280, English and Arabic: no page error, no sideways scroll, clean joins. Typecheck, lint, build 70 of 70, gates, facts lint (self-test, diff, i18n, prompts, all, dist), engine tests: all pass.
`npm run lint` fails if `dist-ssr/` from a build is still there (eslint ignores only `dist`): delete it first. Not changed.

## Open
Not merged, not pushed (release steps in journal 24).
