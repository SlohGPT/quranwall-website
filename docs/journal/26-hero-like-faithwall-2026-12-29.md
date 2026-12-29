# 26. The home hero on phones, in the shape of FaithWall's (2026-12-29)

Public repo: qualitative only.

## What was asked
Karol: "Please design QuranWall hero section on mobile, really similar to the FaithWall. So first is the social proof, how many people have it. Then is the big title, some text, the 2 CTAs, and how many on the App Store." The design was left to us. Model: the live hero of faithwall.app (FaithWall journals 108, 109, 111).

## What was built
Phones (under 768 px), top to bottom: downloads pill, title in two lines (38 px at 390, smaller only where a long line needs it, second line brighter than before for contrast), narrow text, two buttons side by side at one height (44 px under 390 px wide so the Turkish and Indonesian badges fit), App Store symbol with five stars and "4.5 on the App Store", a large gap, one still iPhone at 62 % width with 94:6 (Arabic page: 94:5) in Arabic and translation with its reference, on the first screen, no entrance animation. Star pattern behind. The demo stage, step pill and fact chips no longer show on phones; the demo lives further down.
Tablet and desktop: same layout; new pill text, new paragraph, "Get QuranWall" instead of "Get Started", rating line.

- Words in six languages: the paragraph says QuranWall "puts it on your Lock Screen" (Karol's rule: never "sets it as your wallpaper" in marketing sentences). "Lock Screen" does not break in two.
- Downloads: the old "1,000+" is now the real floor, 4,500+, everywhere. `scripts/user-count.mjs` is the first build step (same as FaithWall): reads notewall.info/user-counts.json, rounds down to the hundred, keeps the bigger of that and `facts.downloadsFloor`, never goes down. `lint-facts` compares with the same number; its probes were moved to it.
- Rating: `facts.storeRating` (all countries, checked against the public lookup of every storefront on 2026-12-29). Shown as text only. No aggregateRating (SEO-STRATEGY says don't), `facts.rating` (US, kept by check-facts) untouched. This answers the old note in the removed cards component ("no rating until there is a genuine public rating").

## Checked
Headless Chrome at 375x600, 390x669, 430x740, 768 and 1280 in all six languages: two title lines on phones, buttons level, reference above the fold, no sideways scrolling, no errors, layout shift 0. The Arabic in the phone matches the site's Tanzil files (equal after Unicode normalisation). Typecheck, lint, build 70 of 70, gates, engine tests, facts lint (self-test, diff, i18n, prompts, all, dist): all pass.

## Open
- Not merged, not pushed: Karol looks first (release steps in journal 24).
- The rating is a fixed value: nothing refreshes `facts.storeRating` yet.
- German desktop title runs to three lines, as before.
