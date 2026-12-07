#!/usr/bin/env node
/**
 * Quran verses inside the language files (src/data/i18n/<lang>/*.json), for example the five verses of the
 * home page mockups. Nobody types that text: this script writes it and checks it on every build.
 *
 * A verse in a language file is an object with a "$v" key, "<surah>:<ayah>" (one whole ayah):
 *   { "$v": "94:6", "key": "94:6", "surah": "Ash-Sharh", "surahNameAr": "الشرح",
 *     "arabic": "…", "translation": "…", "translationName": "Hamidullah" }
 *
 *   - arabic: the site's Tanzil Uthmani text (public/quran, CC BY 3.0), unchanged.
 *   - translation: the edition the QuranWall app ships for that language (src/data/i18n/site.json "edition"),
 *     byte for byte from the store src/data/appAyahs.json (scripts/ayah-data.mjs add). The Arabic site shows
 *     Arabic only: translation is "".
 *   - translationName: the edition's name from site.json. surah / surahNameAr: src/data/quranSurahs.json.
 *
 * A language may show other verses than English ("$v" may differ): the app's editions hold whole ayahs only,
 * and the English page shows single sentences of longer ayahs. Raw footnote marks of an edition (Indonesian
 * "kepadamu.50)") stay in the files; the site hides them when it draws the text (src/i18n/verses.ts).
 * English (en/*.json) is never written: its verses are the hand-checked ones of src/data/showcaseVerses.ts;
 * check only makes sure their Arabic is part of the Tanzil text of that ayah.
 *
 *   node scripts/i18n-verses.mjs fill [--lang <code>]    write the fields of every "$v" object
 *   node scripts/i18n-verses.mjs check [--lang <code>]   exit 1 when a verse differs from the store or Tanzil
 */
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build, parseRef, skeleton } from './ayah-data.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const I18N = join(ROOT, 'src/data/i18n');
const readJson = (p) => JSON.parse(readFileSync(p, 'utf-8'));

const args = process.argv.slice(2);
const cmd = args[0];
const only = args.includes('--lang') ? args[args.indexOf('--lang') + 1] : null;

const { languages, defaultLang } = readJson(join(I18N, 'languages.json'));
const site = readJson(join(I18N, 'site.json')).languages;
const SURAHS = readJson(join(ROOT, 'src/data/quranSurahs.json')).surahs;
const store = readJson(join(ROOT, 'src/data/appAyahs.json'));

/** The six fields of a verse object for a language. Throws when the store or Tanzil lacks the ayah. */
function fields(lang, ref) {
  const range = parseRef(ref);
  if (range.from !== range.to || !/^\d+:\d+$/.test(ref)) throw new Error(`"$v" must be one ayah like 94:6, got "${ref}"`);
  const edition = site[lang]?.edition;
  if (!edition?.id || !edition?.name) throw new Error(`no edition for "${lang}" in src/data/i18n/site.json`);
  const row = build({ ref, edition: edition.id, translit: false }, store).rows[0];
  const surah = SURAHS.find((x) => x.n === range.s);
  return {
    key: ref,
    surah: surah.name,
    surahNameAr: surah.nameAr,
    arabic: row.arabic,
    translation: edition.id === 'ar' ? '' : row.translation,
    translationName: edition.name,
  };
}

function verseObjects(node, found = []) {
  if (Array.isArray(node)) node.forEach((n) => verseObjects(n, found));
  else if (node && typeof node === 'object') {
    if (typeof node.$v === 'string') found.push(node);
    else Object.values(node).forEach((n) => verseObjects(n, found));
  }
  return found;
}

function run(write) {
  let total = 0;
  let changed = 0;
  let bad = 0;
  for (const lang of languages) {
    if (only && lang.code !== only) continue;
    const dir = join(I18N, lang.code);
    if (!existsSync(dir)) continue;
    for (const file of readdirSync(dir).filter((f) => f.endsWith('.json')).sort()) {
      const path = join(dir, file);
      const data = readJson(path);
      let dirty = false;
      for (const obj of verseObjects(data)) {
        total++;
        try {
          if (lang.code === defaultLang) {
            // English: hand-checked showcase text. Its Arabic must be a part of the Tanzil ayah, letter by letter.
            const range = parseRef(obj.$v);
            const whole = skeleton(build({ ref: obj.$v, edition: 'ar', translit: false }, store).rows[0].arabic);
            if (range.from !== range.to) throw new Error('"$v" must be one ayah');
            if (typeof obj.arabic === 'string' && !whole.includes(skeleton(obj.arabic))) throw new Error('the Arabic is not part of the Tanzil text of that ayah');
            continue;
          }
          const want = fields(lang.code, obj.$v);
          const diff = Object.keys(want).filter((k) => obj[k] !== want[k]);
          if (diff.length === 0) continue;
          if (write) {
            Object.assign(obj, want);
            dirty = true;
            changed++;
          } else {
            bad++;
            console.log(`✗ ${lang.code}/${file}  ${obj.$v}: ${diff.join(', ')} differ(s) from the store or Tanzil (run: node scripts/i18n-verses.mjs fill)`);
          }
        } catch (e) {
          bad++;
          console.log(`✗ ${lang.code}/${file}  ${obj.$v}: ${e.message}`);
        }
      }
      if (dirty) writeFileSync(path, `${JSON.stringify(data, null, 2)}\n`);
    }
  }
  console.log(`${write ? '' : bad ? '' : '✓ '}i18n-verses ${write ? 'fill' : 'check'}: ${total} verse(s), ${write ? `${changed} written, ` : ''}${bad} need attention`);
  process.exit(bad ? 1 : 0);
}

if (cmd === 'fill') run(true);
else if (cmd === 'check') run(false);
else {
  console.log('usage: i18n-verses.mjs fill [--lang <code>] | check [--lang <code>]');
  process.exit(64);
}
