# 32 - The drawn iPhones look like real ones (2026-12-29)

## Asked
Karol: "make sure the wifi signal and the wallpaper will look most native as possible".

## Found
Four drawings of the same thing: status bar in `app/kit.tsx`, `mockup/LockScreen.tsx` and `guide/apple.tsx`, clock and round buttons in three files, each with other sizes. On the hero phone the date stood right under the island, 22 stars lay on clock, date and ayah, and the sky ran in visible steps.

## Built (branch `site/native-phone`)
- **One place:** `src/components/mockup/ios.tsx` draws status bar, island, date and clock, torch and camera, home bar for all phones of the site (129 on 70 pages). `PhoneFrame.tsx` is the one frame. The unused `HomeScreen.tsx` is gone (the live one is `home/WidgetPhones.tsx`).
- **Measured values** from captures of an iPhone 17 Pro with iOS 26: symbols as the real pixels, island 125 x 36.67 points at 14, date 22 points, clock 118 points as white glass (never under 88 % white, so it reads on photographs), screen ratio, corners, black edge and dark metal rim. Torch and camera are Apple's layout values.
- **The date as iOS writes it:** short, no commas: Tue Dec 29, Di. 29. Dez., Mar. 29 déc., 29 Ara Sal, Sel 29 Des, الثلاثاء 29 ديسمبر.
- **Night sky:** no star and no moon behind date, clock or ayah; stars and crescent stand low over the mosque. The skyline is one clean shape with a second row in the haze. A 4 KB grain picture (`public/assets/phone-grain.png`) takes away the steps in the colour runs.
- **The Quran text is untouched.** Only its place: it starts 16 points or more under the clock.

## Checked
Every phone on all 70 pages by script: no star behind a text (22 on the old hero phone), no errors. Hero in six languages at 320, 375, 390, 768 and 1280 px: the whole ayah on the first screen, no sideways scroll. Chrome and WebKit. All gates.

## Open
- Turkish, Indonesian and Arabic dates follow the same rule but were not compared with a real iPhone, nor was the mirrored status bar on Arabic pages.
- The blog cover pictures have their own drawn phone (`scripts/cover-engine.mjs`, shared by three sites, no status symbols): not changed here.
- `page-checks` warns (no failure) that three more posts "changed without a new date": only the date line on their drawn phone changed ("Fri Jun 20"), so their dates stay.
