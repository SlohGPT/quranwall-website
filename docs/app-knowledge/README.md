# QuranWall app knowledge base

**Start with [app-map.md](app-map.md) (app 3.0). It wins over everything else in this folder.** The other files describe older versions and stay as background.

Read from source on 2026-11-20. Source commit: `4e45bc1 Journal 01: WhatsApp support thread with Amadou (v1.2, French)` (main, v1.2 build 28; last code change is merge 1fce0ef).

## The app in 10 lines
1. QuranWall is an iPhone-only app (no iPad, no Mac) that puts one Quran ayah on the Lock Screen.
2. The user picks one ayah. The app draws it onto a 1290x2796 image.
3. The wallpaper path hands the image to a Shortcut the user installs once. The Shortcut sets the Lock Screen wallpaper.
4. The widget path skips Shortcuts. A Lock Screen or Home Screen widget shows the ayah.
5. All Quran text is bundled: 11 editions (Arabic plus 10 translations in 9 other languages). No download.
6. One edition per ayah. Arabic or a translation, not both. An optional romanized line can sit under it.
7. The wallpaper only changes after an action inside the app. Only the widget can rotate ayahs, and only when the user turns it on.
8. A per-ayah read-along recitation exists (Mishary Alafasy, streamed from Quran.com, then cached).
9. Price, plans and offers are not a topic for the site (see monetization.md).
10. Minimum iOS is 15.0, but the wallpaper and Lock Screen widgets need iOS 16.

## How it was built and checked
Six parallel readers mapped one area of the app source each, a synthesis pass wrote these files, and an independent verify pass re-checked every answer and feature row against the code. The verify pass corrected one claim (the 3-save free limit is live for lapsed subscribers, not dormant) and softened another (promo codes are a way in without a purchase); both are fixed here. Built by a FaithWall-repo session for Karol on 2026-11-20 (QuranWall journal 07).

## How to use this knowledge base
Before writing or editing any claim about the app on the website, look it up here, then check the evidence line (file:line, paths relative to the app repo). Use `site-claims.md` for wording. Use `open-questions.md` for what only App Store Connect or Karol can answer.

## Index
- `features.md`: every user-facing feature in one table.
- `wallpaper.md`: how the wallpaper is made and applied.
- `widget.md`: the widget, rotation, iOS versions.
- `content-and-translations.md`: editions, search, browsing, audio.
- `monetization.md`: what the site may and may not say about money (nothing else).
- `platform-and-privacy.md`: iOS support, SDKs, data, permissions.
- `onboarding-and-settings.md`: the journey, tabs, settings, support.
- `site-claims.md`: safe to say / never say.
- `seven-answers.md`: the seven founder questions.
- `open-questions.md`: what code cannot settle.

## Rule
The app source wins over the App Store listing and over old docs (including the app repo's own APP-DOCUMENTATION.md and the release checklist, both partly stale). Re-check the source whenever the app ships a new version. Do not put keys, promo codes, revenue or user data in this folder.

## Update 2026-12-14 (app 1.4, live 2026-12-12; commit 2669b67 on release/1.4)
This update wins over any older line in this folder (older lines stay as history of app 1.2).
- Text shown: Settings > Qur'an > Show offers Arabic, Translation or Both (default Translation; not offered when the Arabic edition is selected). Both = the Arabic with the translation underneath, on the wallpaper and the medium Home Screen widget; small and Lock Screen widgets then show the translation only. Update Wallpaper Now applies it. One translation per ayah: never two translations together.
- Editions: 13 (Arabic plus 12 translations: two English, French, German, Turkish, Indonesian, Malay, Urdu, Bengali, Persian, Russian by Abu Adel, Uzbek by Muhammad Sadiq) in 12 languages. The app credits "Source: QuranEnc.com" for the Russian and Uzbek ones. The app's menus are in 10 languages (ar bn de en fa fr id ms tr ur): a separate count.
- Auto-rotate ayahs: starts switched on in a new setup (since 1.3), older setups keep what they had; the site never states the default. It follows a fixed list, not a random draw. The wallpaper still changes only when the user makes or updates it.
- Widget source lists (Settings > Widget, with Auto-rotate on): "Du'as from the Qur'an" (supplications in the Qur'an's own words, one a day, always available) and "Ramadan 2027" (one ayah for each day of Ramadan, offered 8 Feb to 9 Mar 2027 only). No scholar reviewed them: the site names each in one neutral sentence on /features and in llms.txt only (hub decision 2026-12-14).
- Still absent: pin or favourites, large or circular widgets, iPad or Mac, a full-surah audio player.

## Update 2026-12-28 (app 1.5.1, live 2026-12-23; read from the released commit)
This update wins over any older line in this folder.
- Backgrounds: the picker offers Photo Library, Islamic Wallpapers (15 images) and Color Presets (12 gradients) or a colour of your own. Plain white and grey are no longer offered, and there is no camera button.
- Wallpaper size: 1290 pixels wide, and as tall as the iPhone's own screen shape asks for. That is about 2796 on iPhones with Face ID and shorter on iPhones with a Home button. Do not write "1290 by 2796" as the size for every iPhone.
- Set-up choice: the screen is called "Choose Your Setup" and the two choices are "Wallpaper" and "Widget". Settings > Change Setup Mode opens it again.
- Ramadan 2027 (widget list): 8 February to 9 March 2027. From 25 January it can be accepted ahead of time, only through the link quranwall://ramadan (nothing inside the app offers it, so site pages do not say it), and it then starts by itself on 8 February. Fixed calendar dates.
- Streak: Settings shows a small badge with the days in a row the app was opened. It is not a reading streak, so never write "no streak" and never sell it as a reading tracker.
- Daily reminder: one short message a day at a varying time between 7:00 and 22:00. Switched on or off in iPhone Settings > Notifications > QuranWall; the app has no switch or time picker of its own.
- "Make It Mine" is still the button that confirms an ayah for the wallpaper.
- App Store address: https://apps.apple.com/us/app/quran-widget-quranwall/id6781802080 (the older one redirects to it).
