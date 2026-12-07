# 14 — Lint: bold-led list items in `--dist`; p34 back for the gate, 2026-12-07

Public repo: bands and direction words only, no raw numbers.

## What was asked
A job from the hub session on the evening of 2026-12-07. Karol had said: "continue the other sessions and the whole workflows... Everything is up to you. You're the boss... Continue." So the hub decided the open point the merge gate had left for Karol in `TODO-KAROL.md` (p34): fix the lint.

1. `scripts/lint-facts.mjs`: in `--dist` mode a list item that opens with a bold label must be read the same way as in the sources (the `OTHER_APP_ITEM` skip). The rule stays as strict as before for real wallpaper claims. A test must show one sentence that still fails and the p34 sentence that passes.
2. Bring p34 (`/blog/islamic-widgets-iphone`, tag `rejected/islamic-widgets-iphone-3277102`) back and land it by the safest route. Run every gate. Set the queue so the 07:30 run does not rebuild p34. Replace the p34 entry in `TODO-KAROL.md` with one line.
3. A standing rule from Karol, the same day: "Don't remove any translations from now on from any apps. Keep everything like it is." For the site: no language, translation or page that exists is removed. The Indonesian footnote marks (journal 12) are not cut in the app file; the site strips them when it shows the text.
4. Journal it, leave the main checkout clean before 07:30, report.

## What was found
- **The built page does not look the way the gate's note assumed.** The note expected `<li><strong>Label:</strong> …`. For the p34 list the build writes something else. `src/lib/postIcons.ts` turns a list into icon rows when it has two or more items and at least 60 % of them open with a bold label. In an icon row the label sits in its own `<p>` inside a `font-bold` box, with the `**` and the closing colon or full stop taken off; the text sits in a second box. No `<strong>` is left.
- **Three shapes in all** for a bold-led item in a built post:
  1. an icon row (`ul.post-keylist`), as above;
  2. a kept `<strong>` at the start of the item, in a plain list;
  3. a `steps` item, where a number badge comes before the `<strong>`.
- **Count.** The sources of the 12 posts (p34 included) hold 111 list items that open with a bold label. The new code finds 111 labels in the built pages. None is found on one side only, and no page chrome is matched.
- p12 was quarantined on 2026-11-21 for the same cause.
- **Pace.** The governor tonight: tier slow, 0 new posts allowed today, because the Ayatul Kursi page took the day's slot.
- **The machine's rules** (read from the two task prompts, not changed):
  - the 11:15 gate takes only unmerged `claude/*` branches whose last commit is by the bot;
  - the 07:30 run stops when any `origin/claude/*` branch is unmerged;
  - the page checks fail a `datePublished` that lies in the future.
- **Found in the replay:** the p34 cover (phone left, emerald) would now sit next to the Ayatul Kursi cover (phone left, emerald) on the blog grid. The cover rule forbids that.
- **Found on the way, not fixed:** the main checkout's `node_modules` has no `sharp`, so the 07:30 run cannot build cover variants there without a workaround (its own note on p34 says so). `npm install` in the main checkout fixes it. Left for the hub.

## What was decided, and why
**The lint**
- **One rule for both modes.** In `--dist`, before a post page is read, the label of a bold-led list item is written back in source form (`**Label** `). Then the same `OTHER_APP_ITEM` test decides, as it does in the sources. No second rule was added.
- **Post pages only** (`dist/blog/<slug>/index.html`). The home page, `/features` and the other pages are built from components, and a bold-led item there is the site's own voice. They are read as before.
- **What stays strict:** a list item without a bold label; a row of an icon list that has no label; a paragraph that opens with bold text; a second paragraph inside an item; any item that names QuranWall; every page that is not a post.
- **If the markup changes, the lint gets stricter, not looser.** When no label can be read, the item is linted as plain text, which is what happened before this fix. A new WARN (`dist-keylist-shape`) fires when post pages hold icon lists but no label was read.
- **Known limit, by design.** Parity means: a bare phrase in a bold-led list item that never names QuranWall now passes in `--dist`, as it always did in the sources. That is the rule from 2026-11-17 (such items describe other apps or general things). An item that names QuranWall is checked in full in both modes.

**p34**
- **Not tonight.** The governor allows no post today, and the page should carry the date it goes live.
- **A branch for the gate of 2026-12-08.** The post commit was replayed from the tag onto the new main, with the bot as its author, and pushed as `claude/local-autopilot-20261207-p34-relanded`. The 07:30 run stops when it sees the branch; the 11:15 gate checks it, merges it, waits for the deploy and pings IndexNow. One day is lost, none after it.
- **The post text is the same as in the tag** (all sections byte-equal). So the gate's verse check of 2026-12-07 (Quran 33:41, Sahih International) still holds and was not repeated.
- **Changed in the replay:** the dates (2026-12-08 in the post, the registry and the two posts that link to it from day one), the cover (phone right, dusk), and the queue note.
- **Queue.** On main, p34 stays `pending` with `not_before` 2026-12-09 and a HOLD note: do not rebuild while the branch is open; if the gate rejects it, write the post fresh from the brief. On the branch, p34 is `done`, `completed` 2026-12-08, `not_before` back at 2026-12-07.

**Karol's rule on translations**
- The Indonesian edition's footnote marks (`Kursi-Nya96)` in 2:255) stay in the app file and in `src/data/appAyahs.json`. When the Indonesian pages are built, the site takes the marks out at render time. `ayah-data.mjs check --app` keeps comparing the stored text with the app file, marks included. This is in the hand-over note for the language port and in `TODO-KAROL.md` (now a note, not a task).

## What was built
- `914a582` — `scripts/lint-facts.mjs`: the fix, the WARN, and 29 new self-test probes (a new probe kind, `dist`, runs built HTML through the same code as `--dist`).
- `01616bc` — `src/data/seo-priorities.json` (p34 hold) and `TODO-KAROL.md` (the p34 entry is one line; the Indonesian point is a note).
- Merged to main as `233757f` (`--no-ff`, author SlohGPT), pushed 2026-12-07 about 21:10 CET, outside the machine's windows.
- Branch `claude/local-autopilot-20261207-p34-relanded`, one commit `d03fca8` on top of `233757f` (author QuranWall Bot, a replay of `3277102`), pushed about 21:12 CET. The tag `rejected/islamic-widgets-iphone-3277102` stays on origin.

## How it was verified
**The lint**
- `--self-test`: 488 of 488 probes agree, exit 0.
  - Must pass: the p34 item ("An ayah of the Quran: one verse in Arabic or a translation, kept for days or changed on a schedule.") in source form and in the three built shapes.
  - Must fail: the same words without a bold label, in an icon row without a label, in a bold-led paragraph, and on a page that is not a post; a real wallpaper claim in every shape; a bold-led item that names QuranWall.
- **With the fix switched off, 5 of the new probes break** (the three p34 shapes and two for another rule). So the probes test the fix and not something else.
- **The real p34 build, before and after:** the old lint ends `1 FAIL wallpaper-automatic`, exit 1. The new lint ends `0 FAIL, 0 WARN`, exit 0.
- **Drift test:** when the label's class name no longer matches what the lint looks for, the lint gives the WARN and the p34 FAIL again.
- `--all`, `--prompts`, `--diff` and `--dist` on main's state: 0 FAIL, 0 WARN, exit 0.

**Main after the merge** (each exit code read from a log): typecheck, build (20 pages), `lint-facts` in five modes, corpus export, `npm run gates` (dedupe 0 FAIL; page checks 0 FAIL, the same 4 WARN as before on older posts), `link-graph --dist`, `test:engines`, `ayah-data check --app`. All exit 0. Vercel status `success` on `233757f`. Five live pages are byte-equal to the local build; `link-graph --live` exits 0. No IndexNow ping: no page changed.

**The p34 branch** (the gate's own commands, exit codes read from logs)
- 9 changed JSON files parse. Typecheck exit 0. Build: 21 of 21 pages prerendered.
- `lint-facts --diff main --worktree` and `--dist`: 0 FAIL, 0 WARN. `--all` and `--self-test`: exit 0.
- Dedupe gate after a fresh corpus export: 12 posts, 3 candidates (the new post and the two posts that link to it), 0 FAIL.
- Page checks with the date of 2026-12-08: 0 FAIL, 4 WARN (long Quick Answers on older posts). **Run tonight without that date they give 1 FAIL**, "datePublished 2026-12-08 is in the future". That is expected tonight and gone on the day the gate runs.
- Post field check: `FIELDS OK`. Registry entry at index 0 with the same slug, title and date; keyword blocked with `used_by`; brief present.
- `link-graph --dist`, `test:engines`, `ayah-data check --app`, `build-covers --dry` (12 cover entries OK): exit 0. The new cover was looked at once.
- Rulings and hadith words in the added lines: one hit, "a hadith of the day" as a kind of app feature. No quote, no ruling.
- On origin: the only unmerged branch is the p34 branch, and its last commit is by QuranWall Bot.

## Still open
- **2026-12-08, 11:15:** the gate should merge p34, deploy and ping IndexNow. If it rejects the branch, the queue note on main says what to do (rebuild from the brief from 2026-12-09).
- **2026-12-08, 07:30:** the run will stop at the open branch, so it does no other queue work that morning.
- **If the list markup in `BlogRenderer.tsx` or `postIcons.ts` changes,** the three patterns in `scripts/lint-facts.mjs` must follow. The WARN `dist-keylist-shape` and the self-test probes say when.
- **Sister sites:** their `lint-facts` copies may have the same blind spot if their posts build icon rows. For the hub.
- **`sharp` is missing in the main checkout** (see "What was found"). For the hub.
- The device check for the p34 post is in `TODO-KAROL.md` once the branch lands (the autopilot's own line).
- The app's 97:1 text and the search-by-name check went to the App Store session.

## Later the same evening: `sharp` is back in the main checkout
Karol answered the open point above with "up to you boss", so it was done.

**What was found**
- `sharp` 0.35.5 is in `package.json` and in `package-lock.json`. Only the main checkout's `node_modules` lacked it: that folder was last installed before `sharp` was added.
- The same folder still held 97 packages that the lock no longer lists. npm does not name them. Most likely they are what was left of the markdown renderer packages dropped in `92a9692`; nothing in `src/` or `scripts/` imports those.

**What was done**
- `npm install` in the main checkout, about 21:45 CET, outside the machine's windows. It added 6 packages (`sharp` and its parts) and removed the 97. No tracked file changed.
- npm 11 did not run the install scripts of `esbuild` and `fsevents`; it asks for approval first. Both work without them, and nothing was approved.

**How it was verified**
- The main checkout now holds the same 309 packages at the same versions as this session's worktree, which built and passed every gate today.
- In the main checkout: typecheck exit 0; build exit 0 with 20 of 20 pages; `git status` clean; `sharp` loads (libvips 8.18.7) and resizes a cover to WebP in memory; all 7 package imports in `scripts/` resolve.
- This matters for 2026-12-08: the 11:15 gate builds in the main checkout before it merges p34.

**Still open:** nothing from this point. The line "`sharp` is missing in the main checkout" in the list above is closed.
