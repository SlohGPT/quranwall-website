# 18. ChatGPT answer pages p59, p60, p61 (2026-12-19)

Public repo: qualitative only, no Search Console or App Store numbers.

## What was asked
The hub's ChatGPT probe of 2026-12-19 (hub report `reports/geo/2026-12-19-chatgpt-pages.md`) found that ChatGPT did not name QuranWall for "Is there a Ramadan widget app for iPhone?", named it with a wrong number of translations on 12-14, and answered the Lock Screen widget how-to from Apple pages, not from us. Three queued depth-passes (p59, p60, p61) reshape three existing posts so they answer in the first lines, in the words of the question.

## What was found
- All three posts already had a Quick Answer or an answer-first intro and were mostly right. The gaps were as the report says: no heading worded like the exact question, no visible "Last updated" line in the text, no at-a-glance list, and one stale sentence ("App Store listing as read on 17 November") on the Lock Screen post.
- The blog renderer has no table block, so the at-a-glance facts are bold-label lists (the lint reads those).
- facts.json allows the "Ramadan 2027" widget list to be named only on /features and in llms.txt, so the Ramadan page does not mention it.
- dateModified was already 2026-12-19 on main for two posts, so page-checks gives an honest-dates WARN (text changed, date did not move). It cannot move further and is not a FAIL.

## What was done (no new product claim; every fact is from facts.json and docs/app-knowledge)
- p59 `/blog/ramadan-lock-screen-iphone`: Quick Answer answers the widget question first and names QuranWall with one fact (13 editions in 12 languages, Arabic, translation or both, no prayer times or iftar countdown). New H2 "Is there a Ramadan widget app for iPhone?" with a two-sentence answer and a four-line list. Link to /wallpapers added.
- p60 `/blog/quran-verse-iphone-lock-screen`: the first two sentences now carry the 1.4 facts. New H2 "Which app shows Quran verses with English translation on the Lock Screen?" with a list that states exactly how the wallpaper updates (image drawn by the app, set through Shortcuts, re-applied only after an action in the app, no timer). Last-updated line added. No link added: the page already had more than the cap.
- p61 `/blog/islamic-widgets-iphone`: Quick Answer gives the Lock Screen widget steps in short and names QuranWall. Last-updated line and a numbered "How do I add a Quran verse widget to my iPhone Lock Screen?" section right under the intro (the old Lock Screen section was folded into it). New H2 "What are the best Islamic widget apps for iPhone in 2026?", no rivals named. One link swapped for /wallpapers to stay at the cap.
- Queue: p59, p60, p61 done with EXECUTED notes.

## How it was verified
Typecheck clean; `npm run build` passes; `npm run gates` exit 0 (0 FAIL, 2 honest-dates WARN as above); `lint-facts --all` and `--dist dist` 0 FAIL, 0 WARN; `link-graph` exit 0; `quran-data check`, `ayah-data check --app`, `wallpapers check` and `embed-data check` pass. No verse block was touched.

## Open
- Read in a week whether ChatGPT names QuranWall for the Ramadan widget question and states 13 editions in 12 languages (hub probe).
- The Lock Screen post is over the link cap; a later internal-links pass can swap one link for /wallpapers.
- A table block in the renderer and lint would let these pages carry a real table.
