import demo from '../../data/appDemo.json';
import fit from '../../data/appDemoFit.json';

/** The app's own labels, ayahs and lists (src/data/appDemo.json, made from the app by scripts/app-demo-data.py). */
export type AppLang = keyof typeof demo.langs;
export type Feeling = keyof typeof demo.feelings;
export type DemoAyah = { key: string; arabic: string; text?: string; ref: string; fit?: number; /** Set when the text is not in the page's language. */ lang?: string };

export const FEELINGS: { id: Feeling; emoji: string; label: string }[] = [
  { id: 'anxious', emoji: '😟', label: "When I'm anxious" },
  { id: 'hard', emoji: '🌤', label: 'A hard season' },
  { id: 'near', emoji: '🤍', label: 'God is near' },
  { id: 'strength', emoji: '💪', label: 'Strength' },
];

/** How much a long ayah shrinks so that all of it fits, per language (measured, docs/journal/23; the app does the same sum on the phone). */
const FIT = fit as Record<string, Record<string, number>>;

export function appData(lang: AppLang) {
  const own = demo.langs[lang];
  const labels = own.labels as Record<string, string>;
  const ayah = (key: string): DemoAyah => {
    const a = (own.ayahs as Record<string, { ref: string; text?: string }>)[key];
    return { key, arabic: (demo.arabic as Record<string, string>)[key], text: a.text, ref: a.ref, fit: FIT[lang]?.[key] };
  };
  return { lang, l: (k: string) => labels[k], ayah, search: own.search, loved: demo.loved.map(ayah), list: (f: Feeling) => demo.feelings[f].map(ayah) };
}
