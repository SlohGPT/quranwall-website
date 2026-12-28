// Single source of truth for QuranWall's signature features.
// Consumed by:
//   - Navigation.tsx  → the "Features" dropdown (uses id + label, links to /features#<id>)
//   - pages/FeaturesPage.tsx → the full /features page (one anchored section per entry)
// Keep the ids stable: they are the in-page anchor targets the dropdown deep-links to.

export interface AppFeature {
  /** Anchor id on the /features page, e.g. `daily-verses` → /features#daily-verses */
  id: string;
  /** Short label shown in the nav dropdown */
  label: string;
  /** Section eyebrow on the features page */
  eyebrow: string;
  /** Section heading */
  title: string;
  /** One-paragraph description */
  description: string;
  /** Concrete specifics, rendered as a checklist */
  points: string[];
  /** Optional in-body link to a guide, shown under the description (features page only) */
  link?: { to: string; label: string };
  /** Shows the new photographs under the points (features page only) */
  gallery?: boolean;
}

export const featureNav: AppFeature[] = [
  {
    id: 'daily-verses',
    label: 'Your Ayah',
    eyebrow: 'An ayah on the screen you check most',
    title: 'See the Quran, not just your notifications',
    description:
      'QuranWall puts an ayah of the Quran on your iPhone Lock Screen wallpaper and Home Screen widget, so a word from the Quran is one glance away each time you pick up your phone.',
    points: [
      'An ayah on your Lock Screen wallpaper',
      'Change it from the Home tab: search the whole Quran, pick by how you feel, browse the surahs or write your own',
      'The same ayah on a Home Screen widget',
      'Uthmani Arabic or a translation',
    ],
  },
  {
    id: 'daily-ayah',
    label: 'Daily Ayah',
    eyebrow: 'A new one each day',
    title: 'On iOS 27, a new ayah comes once a day',
    description:
      'On iOS 27, QuranWall can bring a new ayah to your Lock Screen once a day by itself, after you switch it on. On iOS 16 to iOS 26 the first update of the day brings the next one.',
    points: [
      'Off until you want it: Settings, then "A new ayah each day"',
      'On iOS 27, one more switch in Apple\'s Shortcuts app sets the daily time',
      'You choose what it follows: the daily list, Du\'as from the Qur\'an or, in the season, Ramadan 2027',
      'Your own words are kept aside and come back when you want them',
    ],
    link: { to: '/daily-ayah-lock-screen', label: 'How the daily ayah works on each iOS' },
  },
  {
    id: 'translations',
    label: 'Arabic or Translation',
    eyebrow: 'Read it in your language',
    title: 'Arabic or a translation, 12 languages in all',
    description:
      'Read each ayah in Uthmani Arabic, in a translation or in both, and you can search all 114 surahs to find the ayah you want.',
    points: [
      'Show the Arabic, the translation or both (Settings, then Qur\'an, then Show), and tap Update Wallpaper Now to apply it to your Lock Screen wallpaper',
      'Both shows the Arabic with the translation underneath, on the wallpaper and on the medium Home Screen widget; small and Lock Screen widgets then show the translation only',
      'Arabic plus translations in 11 more languages (13 editions); the Russian (Abu Adel) and Uzbek (Muhammad Sadiq) editions are credited "Source: QuranEnc.com" in the app',
      'Search all 114 surahs by a reference such as Al-Baqarah 255, by surah name or by a keyword in your edition, then pick one ayah (no ranges)',
      'Uthmani Arabic text',
    ],
  },
  {
    id: 'recitation',
    label: 'Read-Along Recitation',
    eyebrow: 'Hear the ayah',
    title: 'Read-along recitation by Mishary Alafasy',
    description:
      'Tap the speaker icon by the reference on the Home tab to hear your ayah recited by Mishary Alafasy. The Arabic words highlight as he recites, and with a translation edition a romanized transcript also shows.',
    points: [
      'Recited by Mishary Alafasy, one ayah at a time (not a full-surah player)',
      'Arabic words highlight in sync with the recitation',
      'Three speeds (Slow, 0.75x and Normal) and a repeat toggle',
      'Audio comes from Quran.com and is cached on your iPhone, so the first play of each ayah needs internet',
    ],
  },
  {
    id: 'transliteration',
    label: 'Romanized Line',
    eyebrow: 'Read it aloud',
    title: 'An optional romanized line under your ayah',
    description:
      'Turn on Show transliteration and the wallpaper adds a romanized (transliterated) line under the ayah, so you can read the Arabic aloud in Latin letters. It is off until you switch it on.',
    points: [
      'Settings, then Text Style, then turn on Show transliteration',
      'Tap Update Wallpaper Now to apply it to your Lock Screen wallpaper',
      'Off by default',
    ],
    link: { to: '/blog/quran-transliteration-iphone-lock-screen', label: 'How to set up the romanized line on your Lock Screen' },
  },
  {
    id: 'widgets',
    label: 'Lock Screen and Widget',
    eyebrow: 'Made for iPhone',
    title: 'A Lock Screen wallpaper and a Home Screen widget',
    description:
      'QuranWall is an iPhone app that sets your Lock Screen wallpaper through Apple\'s Shortcuts app and adds a widget for the Home Screen and Lock Screen. It installs on iOS 15.0 or later; the wallpaper and the Lock Screen widget need iOS 16 or later.',
    points: [
      'Lock Screen wallpaper with your ayah',
      'Widget for the Home Screen and Lock Screen',
      'The widget (with Auto-rotate ayahs on) and the daily ayah can follow Du\'as from the Qur\'an, supplications in the Qur\'an\'s own words, one a day',
      'Both can also follow Ramadan 2027, one ayah for each day of Ramadan from 8 February to 9 March 2027; you start it once Ramadan begins',
      'Browse and search all 114 surahs offline',
    ],
  },
  {
    id: 'set-up',
    label: 'Set-up and Help',
    eyebrow: 'Shown tap by tap',
    title: 'A set-up that shows you each tap',
    description:
      'QuranWall shows every tap on a drawn iPhone before you make it. If the ayah is not on your Lock Screen, the help looks for the reason and shows you what to tap.',
    points: [
      'The steps fit the iOS on your iPhone',
      'After the set-up, a short look around shows you the Home tab',
      'On iOS 26 and later, the shortcut leaves your other Lock Screens alone',
      'The help looks for one reason at a time, such as a missing shortcut or another Lock Screen in front',
    ],
    link: { to: '/support/set-up', label: 'Read the set-up for your iOS version' },
  },
  {
    id: 'customise',
    label: 'Make It Yours',
    eyebrow: 'Make it yours',
    title: 'Your background, your font, your colours',
    description:
      'Pick a preset background or use your own photo, then choose the font and colours that suit you, so the ayah looks the way you want it to.',
    points: [
      '12 colour presets, 31 Islamic photographs or your own photo',
      'Choose your font',
      'Choose your colours',
    ],
    gallery: true,
  },
  {
    id: 'no-ads',
    label: 'No Ads',
    eyebrow: 'No noise',
    title: 'No ads, and browsing works offline',
    description:
      'QuranWall shows no ads. Browsing, search and the widget work offline.',
    points: [
      'No ads',
      'Browse and search all 114 surahs offline',
    ],
  },
];
