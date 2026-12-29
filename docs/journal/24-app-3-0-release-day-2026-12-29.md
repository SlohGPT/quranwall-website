# 24. Release day of app 3.0: made ready, not yet published (2026-12-29)

Public repo: qualitative only.

## What was asked
App 3.0 (build 41, app commit `37364f0`) is live in the App Store since 29 December 2026, 06:40. Karol ordered the website update for this moment. The site must not be published between 07:15 and 12:15, when the daily robot works, so this session stops before the merge into main and the push.

## Build 40 to build 41
Three app commits. Two matter here or could:
- **Help for widget-only people** now shows the widget steps instead of the old shortcut page. Fixed: `/support/ayah-not-showing` ("Start here") and the first quick fix on `/support`. `docs/app-knowledge/app-map.md` says the same.
- **"Manage plan"** opens the same question as "Cancel subscription". The site does not speak about either. Nothing done.

Also repaired on `/support/ayah-not-showing`: "Write to us from the end of the help" is not true for widget people, so it now names "Help & FAQ" and "Still need help? Email us".

## Release steps (journal 22)
- App Store lookup shows version 3.0; `check-facts` agrees with `facts.json`.
- "Not checked" list of the app map read again: the site states none of it.
- Button names on the new pages compared with the app code of the released build.
- `set-release-date.mjs 2026-12-29`: 18 posts, the app guides, and 39 sitemap dates.
- `origin/main` had nothing new, so nothing to merge.

## Checked
Typecheck, build 70 of 70, ayah check against the app's own files (`check --app`), the drawn app's data rebuilt from the app with no difference, lint (self-test, diff, i18n, prompts, all, dist), gates 0 FAIL 0 WARN, engine tests, link graph (no orphans, no broken links), `kw:check` 0 fail (2 warnings for retired topics).
In a headless browser at 390 and 1280 px: home, set-up, `/ar`, `/de` looked at; these plus support, ayah-not-showing, daily ayah and features have no page error and no sideways scrolling. `vite preview` serves the home page for `/ar` and the other folder pages without a trailing slash and then reports hydration errors: check with a server that maps `/x` to `x/index.html`.

## Open
- Publish after 12:15 on Karol's word: fetch, merge `origin/main` again (the robot may have added a post; read it for sentences that 3.0 makes false), gates, merge into main, push, live check, IndexNow. Then add the result here and in the hub.
- If it is published on a later day, run `set-release-date.mjs` again with that day.
- The privacy text waits for Karol.
- `ayah-data.mjs check --app` notes that the app's Arabic of 97:1 now matches: the entry in `APP_ARABIC_DEFECTS` can go. Not touched.
