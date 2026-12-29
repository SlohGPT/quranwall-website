// Ayat shown in the homepage mockups (hero lock screen, feature bento).
// Every string is copied exactly from quran.com (API v4) and checked on 2026-11-16:
// Arabic = text_uthmani, English = Saheeh International (resource 20), the same
// translation the app ships as "Saheeh Intl.". Some entries are one full sentence
// of a longer ayah; the text is unchanged. Add or edit only after re-checking on
// quran.com the same day, then re-run the Amiri Quran subset (see src/index.css).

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
    key: '94:6',
    surah: 'Ash-Sharh',
    surahNameAr: 'الشَّرۡحِ',
    arabic: 'إِنَّ مَعَ ٱلْعُسْرِ يُسْرًا',
    translation: 'Indeed, with hardship [will be] ease.',
    translationName: SAHEEH,
  },
  {
    key: '13:28',
    surah: "Ar-Ra'd",
    surahNameAr: 'الرَّعۡدِ',
    arabic: 'أَلَا بِذِكْرِ ٱللَّهِ تَطْمَئِنُّ ٱلْقُلُوبُ',
    translation: 'Unquestionably, by the remembrance of Allāh hearts are assured.',
    translationName: SAHEEH,
  },
  {
    key: '2:152',
    surah: 'Al-Baqarah',
    surahNameAr: 'البَقَرَةِ',
    arabic: 'فَٱذْكُرُونِىٓ أَذْكُرْكُمْ وَٱشْكُرُوا۟ لِى وَلَا تَكْفُرُونِ',
    translation: 'So remember Me; I will remember you. And be grateful to Me and do not deny Me.',
    translationName: SAHEEH,
  },
  {
    key: '65:3',
    surah: 'At-Talaq',
    surahNameAr: 'الطَّلَاقِ',
    arabic: 'وَمَن يَتَوَكَّلْ عَلَى ٱللَّهِ فَهُوَ حَسْبُهُۥٓ',
    translation: 'And whoever relies upon Allāh - then He is sufficient for him.',
    translationName: SAHEEH,
  },
  {
    key: '2:286',
    surah: 'Al-Baqarah',
    surahNameAr: 'البَقَرَةِ',
    arabic: 'لَا يُكَلِّفُ ٱللَّهُ نَفْسًا إِلَّا وُسْعَهَا',
    translation: 'Allāh does not charge a soul except [with that within] its capacity.',
    translationName: SAHEEH,
  },
];

// Quran 94:5 in the app's own editions, copied from the app's data on 2026-12-28 (it was 94:6 before; docs/journal/23).
// lang = BCP 47 code for the lang attribute; dir = text direction.
/** The ayah of the languages tile: Arabic as in public/quran. */
export const VERSE_94_5: ShowcaseVerse = { key: '94:5', surah: 'Ash-Sharh', surahNameAr: 'الشَّرۡحِ', arabic: 'فَإِنَّ مَعَ ٱلْعُسْرِ يُسْرًا', translation: 'For indeed, with hardship [will be] ease', translationName: SAHEEH };
export const VERSE_94_5_TRANSLATIONS = [
  { language: 'English', lang: 'en', dir: 'ltr', name: 'Saheeh International', text: 'For indeed, with hardship [will be] ease' },
  { language: 'Français', lang: 'fr', dir: 'ltr', name: 'Hamidullah', text: 'A côté de la difficulté est, certes, une facilité' },
  { language: 'Deutsch', lang: 'de', dir: 'ltr', name: 'Bubenheim & Elyas', text: 'Also gewiß, mit der Erschwernis ist Erleichterung' },
  { language: 'Türkçe', lang: 'tr', dir: 'ltr', name: 'Diyanet', text: 'Elbette güçlükle beraber şüphesiz bir kolaylık vardır' },
  { language: 'Bahasa Indonesia', lang: 'id', dir: 'ltr', name: 'Kemenag', text: 'Maka sesungguhnya bersama kesulitan ada kemudahan' },
  { language: 'Bahasa Melayu', lang: 'ms', dir: 'ltr', name: 'Basmeih', text: 'Oleh itu, maka (tetapkanlah kepercayaanmu) bahawa sesungguhnya tiap-tiap kesukaran disertai kemudahan' },
  { language: 'اردو', lang: 'ur', dir: 'rtl', name: 'Jalandhry', text: 'ہاں ہاں مشکل کے ساتھ آسانی بھی ہے' },
] as const;

// The twelve languages of the app's 13 editions (iOS source: BibleModels.swift, QuranLanguage; Russian and Uzbek shipped with app 1.3).
// The home page prints their names from src/data/i18n/<lang>/home.json (features.languages.names, same order), so each
// language writes them in its own words. The tile below cycles through the verses we show (Arabic and seven translations).
export const APP_LANGUAGES = [
  'Arabic', 'English', 'French', 'German', 'Turkish',
  'Indonesian', 'Malay', 'Urdu', 'Bengali', 'Persian',
  'Russian', 'Uzbek',
] as const;
