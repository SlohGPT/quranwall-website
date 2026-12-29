# 33 - The lantern hero, and every screen (2026-12-29)

## Asked
Karol: "on PC it still looks a bit vibe coded, with the tiny little badges... take your time to develop something really great on PC. Research how we made the App Store screens, what rules we used, and use it". Then: it must look great on every device (he has a MacBook Pro 14, 1512 x 823 inside the browser), and "check all languages and all of these details".

## Decided
- Two compositions were drawn from the store pictures' rules (one object, one light, big words, nothing scattered). **A, the lantern beside the phone, was chosen**; B is gone, with its switch and pictures.
- Phones below 744 px stay as they were. Tablets now get the new hero instead of two phones with badges.
- Gone from the wide hero: four badges, the step pill, the tilted editor phone, the demo loop. Their facts stand as text: "12 languages" in the line under the headline; widget and "All 114 surahs, searchable" in the Features section right below.

## Built (branch `site/pc-hero`)
- **`src/components/PcHero.tsx`** holds the picture and all CSS from 744 px up. `Hero.tsx` keeps the words and the phone layout, 230 lines shorter.
- **Size by width and height:** phone, headline and buttons are each the smaller of a share of the window's width and a share of its height, so a low laptop window shows headline, buttons, stars and the whole ayah, and a large screen is filled. The headline also knows its longest line, so German and French fit without a special case.
- **One left and one right edge:** `--page` in `src/index.css` is the width of the menu bar on every page and of this hero (1240 px on a 1512 window, up to 1720). Logo, faces, headline, line, button share one x; Download and phone end on the same x.
- **The chain never meets a menu word:** the menu stands on a beam (a darker band with a fine gold line) and the lantern hangs under it.
- **Light:** gold to amber to violet, strongest at the flame, warm edge on the phone's rim, grain against colour steps, and it runs out into the next section's colour.
- **The ayah** (85:14; Turkish 94:5, because the Turkish text of 85:14 carries words of 85:15 too) comes from the app's data; nothing stands over it. The reference is 80 % of the translation here (asked for in the review of the picture). The app's own renderer writes it larger, at .78 of the Arabic; other phones of the site keep that.
- **Swing:** 1.2 degrees, once, to rest. Still with reduced motion.
- **Pictures:** AVIF with WebP behind it, loaded only from 744 px, the two large ones preloaded there.
- **Arabic status symbols** are mirrored as a whole (battery, Wi-Fi, signal from the left), as an iPhone in Arabic shows them. Seen on a simulator with iOS 26.5; before, only their side changed.
- **Dates on the Lock Screen, now compared with iOS 26.5** (closes the open point of journal 32): Turkish "29 Ara Sal" and Indonesian "Sel 29 Des" were right. Arabic writes the weekday without its article: "ثلاثاء 29 ديسمبر", repaired in `src/lib/today.ts`. With an Arab region set, iOS also puts the Hijri date in front ("20 رجب، 1448 هـ · ثلاثاء 29 ديسمبر"), and Saudi Arabia and Egypt use Arabic-Indic digits; the site shows the short Gregorian part with Latin digits, as the rest of the page does.

## Checked
- 18 screens from 360 x 640 to 3440 x 1305; every width from 700 to 2000 px in steps of 50 at three heights in six languages: no text touches lantern, chain or phone, no menu wraps, stars on the first screen. Chrome and WebKit, no console errors.
- Phones at 360, 390, 600 and 743 px against the live site: the same pixels (at most 60 stray ones), except the mirrored symbols on Arabic pages. No hero picture is loaded there.
- Main paint at 1512: 392 ms against 344 to 372 live; layout shift .0025. All gates and lint modes pass.

## Not possible
- An Arabic App Store badge: Apple's badge tool answers 404 for `ar`, `ar-sa`, `ar-ae` and `ar-eg`, and its older address gives the English file for them, as it does for a made-up language. The Arabic page keeps Apple's English badge.
