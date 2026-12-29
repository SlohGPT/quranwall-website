# 34 - Scenes below the hero (2026-12-29)

## Asked
Everything below the first screen for Mac and iPad: a scene per section instead of boxes, one full-colour moment, big phones, large type, every section composed differently, in QuranWall's own world (violet night, brass, lantern light, carved patterns, manuscript paper, dawn). No word, heading, link or structured data changes; phones under 744 px stay as they are. The first picture was approved with seven details. Later the same day: Karol had complained about a soft picture on another site, so every picture was checked enlarged at 2x.

## Built (branch `site/pc-sections`)
- **`src/components/PcScenes.tsx`** holds all scenes and their CSS from 744 px up. The section files keep the words; pictures stand in the page twice, `.on-phone` and `.on-wide`, and a phone never loads the wide ones.
- **One unit, `--p`:** a pixel of the drawing. Mac: the page's own `--page` / 1240, a little smaller in a low window, so scenes, hero, menu and footer share their edges at every width. iPad wide: 1280 drawing. iPad upright (744 to 1023): 960 drawing with its own arrangement, words above, pictures below.
- **Arabic is mirrored:** places are written as start and end, `--dir` turns the rest, the arches change their order, photographs with a side are flipped, phones and the Mushaf never. Letter spacing is off there: Safari tears joined letters apart.
- **Search:** a word instead of a reference, with the first ayahs the app itself finds, in its order, the word in gold as in the app. Words were chosen so that the list fills the phone and **every ayah stands whole**: "mercy" would give ayahs of up to 411 characters, which the app cuts. en worship, de barmherzig, fr secours, id syukur, tr alemler, ar العالمين. `scripts/app-demo-data.py` finds and writes them (`search` in `appDemo.json`); the Arabic hits were confirmed with the app's own `ArabicSearch.swift`. The Indonesian 2:152 carries a footnote number ("50)"), as it does in the app.
- **The Mushaf** stands level, free, spine on the right as an Arabic book.
- **No cropped Quran text:** "Kaaba at Night" shows woven ayahs, so from 744 px up "Twin Minarets" takes its place in the arches and under "Pick your look". Its name in six languages comes from the app.
- **Footer (all pages, from 744 px):** the long topic has a row of its own in columns, the other five stand below side by side. Same links, same order.
- **No figures:** the small person in "Rose Dunes" and the stacked chairs in the prayer hall (they read as a person) are retouched in the copies the scenes use (the 44 px button in the app demo keeps the older file).

## Sharpness at 2x
- Pictures were cut again from the largest originals; window-wide ones have a second file (`-l`) for 2x screens. Lantern, hero wallpaper and all Lock Screen photographs are larger too.
- A photograph as big as a phone cannot fill a Mac window. The hall window stands at nearly its own size, the carved door is one panel mirrored at its star axes, one axis behind each phone.
- At 1512 everything has .82 of its 2x pixels or more, most of it 1. At 2560 with 2x these stay below: hall .61, dunes and Ramadan sky .57 to .59, carved door .68, arcade .74, because the originals end there. The shadow of the lattice is soft on purpose. Two of the three small faces beside the quotes are 100 px files (.72 and .84), no larger ones in the repo.

## Checked
- 108 combinations of 18 window sizes and six languages by script: no text on text, phone, lantern or edge, no phone cut at a side, no ayah cut. The 18 screens and six languages of the shared scripts pass.
- Every ayah and translation shown equals the site's data, by script. Headings, links and their order, structured data and descriptions are the same as on main in six languages.
- Phones at 360, 390, 600, 743: the same pixels as main; no scene picture is loaded.
- Main paint at 1512: 288 ms against 272; layout shift .0004 as before; at 1920 it is .0156 against .0035, still far under the .1 limit. Chrome and WebKit without errors, reduced motion shows everything at once.
- **Weight of a full scroll:** 2.3 MB against 0.8 on a Mac or iPad, phones 0.77 against 0.76. Everything below the first screens is lazy.

## Open
- Not merged and not pushed by this session.
