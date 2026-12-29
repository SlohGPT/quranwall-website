// Ayat shown in the homepage mockups (hero lock screen, feature bento).
// Whole ayahs only, and none with a word in square brackets (2026-12-29, docs/journal/28). The first one is the ayah of
// the phone hero (hero.verse in home.json). Arabic = the site's Tanzil copy (public/quran), English = the app's own
// Saheeh International (src/data/appDemo.json); both copied by script and compared with quran.com (API v4) on
// 2026-12-29. Add or edit only after re-checking there the same day, then re-run the Amiri Quran subset (src/index.css).

export type ShowcaseVerse = {
  key: string; // surah:ayah
  surah: string; // transliterated surah name as the app writes it
  surahNameAr: string; // Arabic-script surah name, copied from BibleBookNames.swift `arabic` (the app uses it for Arabic, Urdu and Persian editions)
  arabic: string;
  translation: string;
  translationName: string;
};

const SAHEEH = 'Saheeh International';

export const SHOWCASE_VERSES: ShowcaseVerse[] = [
  {
    key: "85:14",
    surah: "Al-Buruj",
    surahNameAr: "البروج",
    arabic: "وَهُوَ ٱلْغَفُورُ ٱلْوَدُودُ",
    translation: "And He is the Forgiving, the Affectionate",
    translationName: SAHEEH,
  },
  {
    key: "93:5",
    surah: "Ad-Duhaa",
    surahNameAr: "الضحى",
    arabic: "وَلَسَوْفَ يُعْطِيكَ رَبُّكَ فَتَرْضَىٰٓ",
    translation: "And your Lord is going to give you, and you will be satisfied",
    translationName: SAHEEH,
  },
  {
    key: "2:152",
    surah: "Al-Baqarah",
    surahNameAr: "البقرة",
    arabic: "فَٱذْكُرُونِىٓ أَذْكُرْكُمْ وَٱشْكُرُوا۟ لِى وَلَا تَكْفُرُونِ",
    translation: "So remember Me; I will remember you. And be grateful to Me and do not deny Me",
    translationName: SAHEEH,
  },
  {
    key: "97:3",
    surah: "Al-Qadr",
    surahNameAr: "القدر",
    arabic: "لَيْلَةُ ٱلْقَدْرِ خَيْرٌ مِّنْ أَلْفِ شَهْرٍ",
    translation: "The Night of Decree is better than a thousand months",
    translationName: SAHEEH,
  },
  {
    key: "16:128",
    surah: "An-Nahl",
    surahNameAr: "النحل",
    arabic: "إِنَّ ٱللَّهَ مَعَ ٱلَّذِينَ ٱتَّقَوا۟ وَّٱلَّذِينَ هُم مُّحْسِنُونَ",
    translation: "Indeed, Allah is with those who fear Him and those who are doers of good",
    translationName: SAHEEH,
  },
];

// The twelve languages of the app's 13 editions (iOS source: BibleModels.swift, QuranLanguage; Russian and Uzbek shipped with app 1.3).
// The home page prints their names from src/data/i18n/<lang>/home.json (features.languages.names, same order), so each
// language writes them in its own words.
export const APP_LANGUAGES = [
  'Arabic', 'English', 'French', 'German', 'Turkish',
  'Indonesian', 'Malay', 'Urdu', 'Bengali', 'Persian',
  'Russian', 'Uzbek',
] as const;
