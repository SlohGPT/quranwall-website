# 28. The home page under the hero, at FaithWall's level (2026-12-29)

Public repo: qualitative only.

## What was asked
Karol, with a phone picture of the two text blocks under the hero: "focus on details when you are editing the website ... I'm not sure about these sections on Quran right after the hero section. Like, it's great maybe like for AI or something, but for a person from the design perspective, it doesn't work like that. ... consult with your SEO expert and the design expert, so we'll know how to kind of polish Quran wall design, because I love faith wall design ... Maybe we need to polish both note wall and Quran wall to be at least similar to faith wall."
The bar is faithwall.app: every section leads with a picture, then a two-tone title and at most three lines; real photographs on phones, another one in every section; explanations live in the questions.

## What was weak (as a stranger on a 390 px phone, worst first)
1. Two walls of centred text right after the hero, the first one a copy of question 1.
2. Six feature cards with one recipe (icon in a box, title, line, small drawing) and two of them very tall.
3. "How it works" opened with the App Store page, a row of icons and the shortcut set-up; the widget came a second time in a card of its own.
4. "Before you download": four tall cards with drawn arches over two screens.
5. Gold glows behind cards, phones and the icon; three heading styles; left and centred sections mixed.
6. Drawn phones with "[will be]" and with parts of longer ayahs. The floating menu bar was black with an orange line.
7. The footer's guide lists took three screens. Page length on a phone 15,573 px, FaithWall 12,414.

## What was built (branch `site/home-polish`)
- **Order:** hero, features, Ramadan (English only), try it, how it works, reviews and questions, links, closing card. Phone length after the first round about 11,650 px.
- **Feature cards** (`Features.tsx`, `components/home/`): picture first, no icon box, no glow, each picture another kind: three Lock Screens on the app's photographs; the widget on a Home Screen and on a Lock Screen (both rectangular widgets as the app draws them; one large Home Screen since the second round); one ayah in French, Arabic and Indonesian; the search with a reference typed in; a phone that follows background, font and colour. "No ads. Offline browsing." closes the section as a line of text.
- **Ramadan card** (`RamadanCard.tsx`, words in `homeRamadan.json`): 2:183, whole, the first day of the app's own Ramadan 2027 list, over the app's photographs "Maghrib Sky" (phone) and "Crescent and Palm" (card). Title, two lines, the link to the guide.
- **How it works:** three pictures (pick, look, done), a swipe row on phones, a quiet link to set-up and help.
- **Reviews:** word for word, smaller cards. **Links:** four rows in one card with a photograph each. **Closing card:** words, button and a phone instead of the glowing icon.
- **One heading** (`SectionHeading`) everywhere, centred on phones; new `align="start"` for the two-column part on desktop.
- **Footer:** on phones the five guide lists fold open; every link stays in the HTML. **Floating bar:** the site's indigo and gold.
- **Drawn phones** show today's date (`lib/today.ts`, taken out of the hero) and only whole ayahs without square brackets. The desktop and tablet hero start with 85:14 like the phone hero.

## The menu (own commit, can be left out)
The same on faithwall.app, quranwall.com and notewall.info: Features, How it works, Guides (folds open, six entries, the last one leads to all), Free tools (folds open), Help, the app button. Closed it fits on one phone screen. The folded links are real links in the HTML. What left the menu is in the footer: About Karol and the blog's topics were there, the nine parts of /features are a new list there. The five language pages have the same menu since the second round, with the site's own words and only pages that exist in the language: Guides folds open (wallpapers, Ayatul Kursi), the random verse is a plain row because it is the only tool, and the page's questions stand where English has Help (the help page is English only). Below 1280 px they use the fold-out button, French needs the room.

## Where each text went (nothing deleted without a home)
| Text | Now |
|---|---|
| "What is QuranWall?" passage (six languages) | the answer to question 1, joined with its iOS sentence; the same text is in the FAQPage schema |
| Ramadan: expected start, moon sighting, dates to 9 March, iOS 27 and older iOS, widget, the card on Home | the Ramadan Lock Screen guide, which already said all of it; the card keeps the start, iOS 27 and the switch |
| How it works, step 1 (App Store, the one-time shortcut) | question 2, `/support/set-up` and the HowTo schema (unchanged) |
| Step "It's on your Lock Screen": Shortcuts sets the picture | question 2 and the schema; the page says "QuranWall puts it on your Lock Screen. Change it whenever you like." (new line `how.done`, put together from each language's hero text) |
| "Add the widget" card with the auto-rotate sentence | the widget feature card |
| "Here is what happens in the app, screen by screen." | dropped, the pictures say it |
| 94:5 in other languages, turning in the languages card | dropped; the twelve names stay as text |

## Sources of the ayahs
`showcaseVerses.ts`: 85:14, 93:5, 2:152, 97:3, 16:128. Arabic from the Tanzil copy, English from the app's Saheeh International, copied by script. Those five and 2:183 were compared with quran.com on 2026-12-29: Arabic equal, English equal apart from end punctuation and accents. `app-demo-data.py` adds 2:183 and 97:3 from the app's 3.0 files. The Amiri subset was rebuilt with the new letters. The French edition brackets a word in 93:5, so the French page shows 94:5 there.

## Kept
Title, description, h1, addresses, all structured data types, every internal link of the home page, the numbers and the rating, all six languages.

## Second round, the same day (asked by the session that leads the three sites)
- **Ayahs large enough to read at 390 px.** First card: one large iPhone (Arabic 20 px, translation 12 px, before about 7 px); the two behind it carry no ayah on a phone, because it would be cut. Widget: one Home Screen, the widget as large as on a real iPhone; the drawn Lock Screen widget is gone, the text still names the Lock Screen. Languages: 94:5 in Arabic and in French (Indonesian on the French page) instead of three small phones. Search, colours, Ramadan and closing phones are larger too. German, French and Indonesian show 94:5 where 93:5 needs too many words.
- **One spelling per surah:** the hero and the widget now take the name the app writes (Al-Burooj, Ad-Dhuhaa), from `src/data/appSurahs.json`, made by `scripts/app-demo-data.py`. The verse files keep the spelling of `quranSurahs.json`, which the rest of the site uses.
- **First card's text** follows "puts it on your Lock Screen" in all six languages, put together from each language's own hero sentence.
- **Tried in WebKit 27.2 (Safari's engine, not a real iPhone):** fold-out menu in six languages, entrances, Ramadan card: work, nothing left hidden, no ayah cut (Safari's own serif wraps some translations into one line more, the cards have room for it).
- Phone length 12,108 px in WebKit, FaithWall 12,414.
- Still small: the phone beside the colours between 1024 and 1280 px.

## The bar and the pull-down at the top (own commit)
Karol, on faithwall.app in Chrome on an iPhone, pulling the page down at the very top: "it messes up the layout like this. It doesn't feel really smooth." QuranWall had the same bar and the same script, so FaithWall's fix (its journal 114, commit 90f9b39) is carried over: the bar sits in a zero-height sticky slot, first in the page flow, instead of `fixed`; the script that read the pull as a browser bar (`--browser-top-inset`, `visualViewport`) is gone from bar, menu and hero; `scroll-margin-top` keeps keyboard focus on the bar from scrolling the page. Nothing may take a size from the scroll position or `visualViewport`, and `<Navigation />` must stay a direct child of the full-height page with no `overflow` on an ancestor.
Checked before and after in Chrome and WebKit, ten page types at 390 and 1280 px and four anchor links: same places at rest, scrolled, back at the top, with the menu open, and with keyboard focus; short windows still scroll the bar away. Not proven again in the Simulator (same code as FaithWall), not tried in Chrome on a real iPhone.

## The phone menu's motion (own commit)
Karol: "we can do smoother animations when I click the mobile menu". One motion for the three sites, in `components/MobileMenu.tsx`: open 320 ms (the card grows out of the bar behind a clip, the entries follow 28 ms apart, done after 450 ms), close 200 ms without a stagger, groups 260 ms and one closes while the other opens, three lines that turn into the X as one drawing. CSS transitions only, so a quick second tap turns it round where it is. While it is open the page behind is held by blocking touch, wheel and keys, not by `overflow`, so no scrollbar and no scroll position changes. Closed it is `inert`; Escape, a tap beside it and browser back close it; Tab stays inside; the focus returns to the button. Reduced motion: a 120 ms fade.
Checked in Chrome and WebKit, English and Arabic; with a four times slower processor the slowest frame was 17 ms; counted layout shift 0.

## Details round (own commit)
Karol: "Focus on details like these". The home page used like a person on an iPhone, 390 px. Found and fixed:
- **Going back in the browser** always landed at the top of the page (on the live site too). `ScrollManager` now remembers where each page was left, for back and forward; a tap on the logo glides to the top; the same section link works a second time.
- **Touch areas:** footer links were 18 px high, languages 28 px, the feelings in the drawn app 34 px, its close button 32 px: all 44 px on phones now.
- **Press state:** every link and button gives way a little (scale .98, 120 ms; `ui/MotionCss.tsx`).
- **Folding:** questions and the footer's lists fold with the menu's time and curve (`.fold`); the footer's jumped open before.
- **Anchor links** to a section landed on 80 px of empty space: the title now stands 52 px below the bar.
- **How it works:** the last picture of the sideways row could not reach the middle; the phones are larger (304 px instead of 250) and the ayah on them is set at 40 points, so it can be read.
- **Titles** with one word alone on the last line are balanced. **Distances:** "Tap the app" had twice the distance to the section above it. **Photographs** have a dark blue ground until they are there, not black.
- Turning the phone: nothing broken. Pull-down at the top: see above.
Phone length after all rounds: 12,329 px, FaithWall 12,414.
Contents links in the guides (own commit): they landed 196 px from the top because two offsets added up. Guides, help pages and the parts of /features now stand 36 px below the bar on phones and 20 px on desktop, like the blog overview already did.
Left as it is: the ayahs in the drawn app's list keep the brackets of the app's edition.

## Checked
Built site in headless Chrome: 390 in six languages, 360, 768 and 1440 (English, Arabic, German at 768): no sideways scrolling, no errors, no missing picture, nothing left hidden with motion on, all visible with reduced motion. On the same machine, throttled, five runs each: largest paint no later than with the build before, layout shift the same. HTML a little smaller compressed. Text contrast: body at least 6:1, muted title lines 3.5:1 (large text). Typecheck, build 70 of 70, gates 0 FAIL, engine tests 140 of 140, facts lint in all modes 0 FAIL.

## Open
- Not merged, not pushed: Karol sees pictures first.
- The entrances of journal 27 (`site/motion`, 8020433) are merged into this branch: headings line by line, cards rise, the Ramadan and the closing card are uncovered by light, the ayah of the middle phone settles onto its Lock Screen with the scroll, always as one whole (shorter way than before, the phone is smaller). Tried in WebKit, not on a real iPhone.
- Queue p82 (after 9 March 2027): the card now lives in `RamadanCard.tsx` and `homeRamadan.json`; take it off the home page or turn it to the next year.
- Question 1 carries the App Store names as text. If a store name changes, change it there too.
