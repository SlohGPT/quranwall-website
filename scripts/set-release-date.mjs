/**
 * Moves every date of the app 3.0 pages to the day they really go live (docs/journal/22 and 23).
 * Run once on the release branch, right before the merge:  node scripts/set-release-date.mjs 2027-01-05
 * It changes dates only: dateModified of the posts whose text changed, their "Last updated" lines, `updated` of the app guides,
 * and the sitemap dates of the pages that changed. Running it again with another date is safe.
 */
import { readFileSync, writeFileSync } from 'fs';

const date = process.argv[2];
if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '')) {
  console.error('Usage: node scripts/set-release-date.mjs YYYY-MM-DD');
  process.exit(1);
}
const long = new Date(`${date}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const POSTS = [
  'best-islamic-lock-screen-app-iphone', 'best-muslim-app-for-iphone-2026', 'finish-quran-in-ramadan', 'how-to-set-dhikr-reminders-iphone',
  'islamic-widgets-iphone', 'quran-focus-mode-iphone', 'quran-transliteration-iphone-lock-screen', 'quran-verse-iphone-lock-screen',
  'quran-verses-about-ramadan', 'quran-wallpaper-iphone', 'ramadan-lock-screen-iphone',
  'arabic-quran-wallpaper', 'ayatul-kursi', 'dua-wallpaper-iphone', 'first-10-ayat-of-surah-kahf', 'last-2-ayat-of-surah-baqarah',
  'short-quran-verses', 'surah-mulk',
];
const ROUTES = ['/', '/features', '/support', '/daily-ayah-lock-screen', '/support/set-up', '/support/ayah-not-showing'];
const LOCAL_PAGES = ['home', 'ayatul-kursi', 'quran-wallpaper'];

let changes = 0;
function edit(file, fn) {
  const before = readFileSync(file, 'utf-8');
  const after = fn(before);
  if (after !== before) {
    writeFileSync(file, after);
    changes += 1;
    console.log('dated', file);
  }
}
const must = (ok, what) => {
  if (!ok) throw new Error(`set-release-date: ${what} not found`);
};

for (const slug of POSTS) {
  edit(`src/data/posts/${slug}.json`, (t) => {
    must(/"dateModified": "\d{4}-\d{2}-\d{2}"/.test(t), `dateModified in ${slug}`);
    return t
      .replace(/"dateModified": "\d{4}-\d{2}-\d{2}"/, `"dateModified": "${date}"`)
      .replace(/\*\*Last updated \d{1,2} \w+ \d{4}\.\*\*/, `**Last updated ${long}.**`);
  });
}
edit('src/data/blogPosts.json', (t) => {
  for (const slug of POSTS) {
    const at = t.indexOf(`"slug": "${slug}"`);
    must(at > 0, `${slug} in blogPosts.json`);
    const start = t.lastIndexOf('\n  {', at);
    const end = t.indexOf('\n  }', at);
    const entry = t.slice(start, end);
    must(/"dateModified": "/.test(entry), `dateModified of ${slug} in blogPosts.json`);
    t = t.slice(0, start) + entry.replace(/"dateModified": "\d{4}-\d{2}-\d{2}"/, `"dateModified": "${date}"`) + t.slice(end);
  }
  return t;
});
edit('src/data/appGuides.ts', (t) => t.replace(/updated: '\d{4}-\d{2}-\d{2}'/g, `updated: '${date}'`));
edit('scripts/generate-sitemap.mjs', (t) => {
  for (const r of ROUTES) {
    const re = new RegExp(`(path: '${r}', lastmod: ')\\d{4}-\\d{2}-\\d{2}`);
    must(re.test(t), `${r} in generate-sitemap.mjs`);
    t = t.replace(re, `$1${date}`);
  }
  return t;
});
edit('src/data/i18n/routes.json', (t) => {
  for (const id of LOCAL_PAGES) {
    // The whole entry, so a date per language (lastmodByLang) moves too.
    const re = new RegExp(`\\n    "${id}": \\{[\\s\\S]*?\\n    \\}`);
    must(re.test(t), `${id} in routes.json`);
    t = t.replace(re, (entry) => entry.replace(/\d{4}-\d{2}-\d{2}/g, date));
  }
  return t;
});
console.log(`${changes} file(s) dated ${date} (${long})`);
