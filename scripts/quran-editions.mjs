#!/usr/bin/env node
/**
 * Translation text for the random-verse tool in a translated language (2026-12-07).
 *
 * The tool on a translated page draws an ayah in two parts: the Arabic from the one Tanzil copy in public/quran/surah
 * (built and checked by scripts/quran-data.mjs, never duplicated here) and the translation of the edition the QuranWall
 * app ships for that language (src/data/i18n/site.json `languages.<code>.edition`). This script copies those editions
 * from the app's own files, byte for byte, and checks them on every build. Nobody types verse text.
 *
 *   node scripts/quran-editions.mjs build              read the app's edition files (read-only) and write
 *                                                      public/quran/<edition>/surah/<n>.json, public/quran/<edition>/short.json
 *                                                      and src/data/quranEditions.json, for every language of site.json
 *                                                      except English (the page uses Pickthall) and Arabic (Arabic only)
 *   node scripts/quran-editions.mjs check              offline: files exist (114 per edition), ayah counts equal
 *                                                      src/data/quranSurahs.json, sha256 equals the index, short lists
 *                                                      are complete, names equal site.json, the English text file's
 *                                                      default ayah equals src/data/quranDefaultAyah.json
 *   node scripts/quran-editions.mjs check --app        also: every ayah equals the app's file (needs the app project)
 *   node scripts/quran-editions.mjs sync-default       write the "defaultAyah" verse object of
 *                                                      src/data/i18n/en/random-verse.json from src/data/quranDefaultAyah.json
 *
 * Output per edition <id>: public/quran/<id>/surah/<n>.json = { s, edition, name, t: [translation of ayah 1, ...] }.
 * The text is exactly what the app's file holds: no cleaning, no footnote stripping. Marks the page must not show
 * (the Indonesian edition's raw footnote numbers, "kepadamu.50)") are hidden only when drawn, by displayAyah()
 * in src/i18n/verses.ts. public/quran/<id>/short.json = { max, i: [global index, ...] } lists the ayahs whose text,
 * as displayAyah() shows it, has at most SHORT_MAX characters (the same idea as public/quran/short.json for English).
 *
 * The app's files are found in $QW_APP_DB_DIR, or in "~/GITHUB REPOS/STRANKY:APLIKACIE/QUORAN/QuranWall" (read-only,
 * opened with sqlite3 -readonly, exactly as scripts/ayah-data.mjs does). The edition-to-file map below is a copy of
 * EDITIONS in scripts/ayah-data.mjs (not imported: that file is shared with the post tooling).
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { join, dirname } from 'node:path';
import { homedir } from 'node:os';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const QURAN_DIR = join(ROOT, 'public/quran');
const INDEX_FILE = join(ROOT, 'src/data/quranEditions.json');
const SURAHS_FILE = join(ROOT, 'src/data/quranSurahs.json');
const DEFAULT_FILE = join(ROOT, 'src/data/quranDefaultAyah.json');
const EN_TEXT_FILE = join(ROOT, 'src/data/i18n/en/random-verse.json');
const SITE_FILE = join(ROOT, 'src/data/i18n/site.json');
const I18N_DIR = join(ROOT, 'src/data/i18n');
const VERSES_TS = join(ROOT, 'src/i18n/verses.ts');

const TOTAL = 6236;
const SHORT_MAX = 100; // the same limit as public/quran/short.json (English)
const PICKTHALL = 'Pickthall'; // how the English page names its translation (scripts/quran-data.mjs: Pickthall, 1930)

/** Edition code -> the app's database file (a copy of EDITIONS in scripts/ayah-data.mjs). */
const DB = {
  fr: 'QuranFrench',
  de: 'QuranGerman',
  tr: 'QuranTurkish',
  id: 'QuranIndonesian',
  ms: 'QuranMalay',
  ur: 'QuranUrdu',
  bn: 'QuranBengali',
  fa: 'QuranPersian',
};

/**
 * The raw footnote marks of the Indonesian edition, as src/i18n/verses.ts hides them when it draws the text
 * (the page's displayAyah). check fails when verses.ts no longer carries this exact rule.
 */
const ID_MARK_RULE = String.raw`/(?<=[\p{L}.,;:!?"”’)])\d{1,4}\)/gu`;
function displayAyah(text, edition) {
  if (edition !== 'id') return text;
  return text.replace(/(?<=[\p{L}.,;:!?"”’)])\d{1,4}\)/gu, (mark, at, whole) =>
    whole[at - 1] === ':' && /\d/.test(whole[at - 2] ?? '') ? mark : '',
  );
}

const readJson = (p) => JSON.parse(readFileSync(p, 'utf8'));
const sha = (s) => createHash('sha256').update(s, 'utf8').digest('hex');
const fail = (msg) => {
  console.error(`quran-editions: ${msg}`);
  process.exit(1);
};

const SURAHS = readJson(SURAHS_FILE).surahs;
const site = readJson(SITE_FILE).languages;

/** The editions the site languages use that need a translation file: not English (Pickthall), not Arabic. */
function wantedEditions() {
  const out = new Map();
  for (const [code, row] of Object.entries(site)) {
    const id = row.edition?.id;
    if (!id || id === 'en' || id === 'ar') continue;
    if (!DB[id]) fail(`site.json language "${code}" uses edition "${id}", which is not in the DB map of this script`);
    out.set(id, row.edition.name);
  }
  return out;
}

const surahFile = (id, n) => join(QURAN_DIR, id, 'surah', `${n}.json`);
const shortFile = (id) => join(QURAN_DIR, id, 'short.json');

// ---------- the app's files ----------

function appDir() {
  const candidates = [process.env.QW_APP_DB_DIR, join(homedir(), 'GITHUB REPOS/STRANKY:APLIKACIE/QUORAN/QuranWall')].filter(Boolean);
  const dir = candidates.find((d) => existsSync(join(d, 'QuranUthmani.db')));
  if (!dir) fail(`the app's edition files were not found (looked in: ${candidates.join(', ')}). Set QW_APP_DB_DIR.`);
  return dir;
}

/** The whole edition from the app's file, as one array of surahs (index n-1) of ayah texts. Opened read-only. */
function appEdition(dir, id) {
  const db = DB[id];
  const file = join(dir, `${db}.db`);
  if (!existsSync(file)) fail(`missing app file ${db}.db in ${dir}`);
  const sql = `select book_id, verse, text from ${db}_verses order by book_id, verse`;
  const rows = JSON.parse(execFileSync('sqlite3', ['-readonly', '-json', file, sql], { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 }) || '[]');
  const surahs = SURAHS.map(() => []);
  for (const r of rows) {
    const list = surahs[r.book_id - 1];
    if (!list) fail(`${db}.db: row for surah ${r.book_id}`);
    if (r.verse !== list.length + 1) fail(`${db}.db: ${r.book_id}:${r.verse} is not the next ayah (expected ${list.length + 1})`);
    if (typeof r.text !== 'string' || !r.text.trim()) fail(`${db}.db: ${r.book_id}:${r.verse} has no text`);
    list.push(r.text);
  }
  SURAHS.forEach((s, i) => {
    if (surahs[i].length !== s.ayahs) fail(`${db}.db: surah ${s.n} has ${surahs[i].length} ayahs, quranSurahs.json says ${s.ayahs}`);
  });
  return surahs;
}

/** Global indexes of the ayahs whose displayed text has at most SHORT_MAX characters. */
function shortList(id, surahs) {
  const out = [];
  let g = 0;
  for (const list of surahs) for (const text of list) {
    if (displayAyah(text, id).length <= SHORT_MAX) out.push(g);
    g++;
  }
  return out;
}

const editionSha = (surahs) => sha(surahs.flat().join('\n'));

// ---------- build ----------

function build() {
  const dir = appDir();
  const wanted = wantedEditions();
  const index = {
    _note:
      'Generated by scripts/quran-editions.mjs build (do not edit). The translation editions of the random-verse tool on translated pages, copied byte for byte from the QuranWall app files; the Arabic is the one Tanzil copy in public/quran/surah. `sha256` is over all 6,236 ayah texts joined by a newline; `short` is how many ayahs public/quran/<id>/short.json lists.',
    shortMax: SHORT_MAX,
    total: TOTAL,
    editions: {},
  };
  for (const [id, name] of wanted) {
    const surahs = appEdition(dir, id);
    rmSync(join(QURAN_DIR, id), { recursive: true, force: true });
    mkdirSync(join(QURAN_DIR, id, 'surah'), { recursive: true });
    surahs.forEach((t, i) => writeFileSync(surahFile(id, i + 1), JSON.stringify({ s: i + 1, edition: id, name, t }) + '\n'));
    const short = shortList(id, surahs);
    writeFileSync(shortFile(id), JSON.stringify({ max: SHORT_MAX, i: short }) + '\n');
    index.editions[id] = { name, total: surahs.flat().length, short: short.length, sha256: editionSha(surahs) };
    console.log(`built ${id} (${name}): 114 surah files, ${index.editions[id].total} ayahs, ${short.length} short (<= ${SHORT_MAX} characters as shown)`);
  }
  writeFileSync(INDEX_FILE, JSON.stringify(index, null, 1) + '\n');
}

// ---------- the English text file's default ayah ----------

/** The verse object the English text file holds for the prerendered ayah: Tanzil Arabic and Pickthall, from quranDefaultAyah.json. */
function englishDefault() {
  const d = readJson(DEFAULT_FILE);
  const meta = SURAHS.find((x) => x.n === d.s);
  return {
    $v: `${d.s}:${d.a}`,
    key: `${d.s}:${d.a}`,
    surah: meta.name,
    surahNameAr: meta.nameAr,
    arabic: d.ar,
    translation: d.en,
    translationName: PICKTHALL,
  };
}

function syncDefault() {
  const file = readJson(EN_TEXT_FILE);
  file.defaultAyah = englishDefault();
  writeFileSync(EN_TEXT_FILE, JSON.stringify(file, null, 2) + '\n');
  console.log(`synced defaultAyah of src/data/i18n/en/random-verse.json (${file.defaultAyah.key})`);
}

// ---------- check ----------

function check(withApp) {
  const errors = [];
  const bad = (m) => errors.push(m);
  if (!existsSync(INDEX_FILE)) fail('src/data/quranEditions.json is missing (run: node scripts/quran-editions.mjs build)');
  const index = readJson(INDEX_FILE);
  if (index.total !== TOTAL) bad(`index total is ${index.total}, expected ${TOTAL}`);
  if (index.shortMax !== SHORT_MAX) bad(`index shortMax is ${index.shortMax}, expected ${SHORT_MAX}`);
  const wanted = wantedEditions();
  for (const id of wanted.keys()) if (!index.editions[id]) bad(`edition "${id}" (site.json) is not in the index: run build`);
  for (const id of Object.keys(index.editions)) if (!wanted.has(id)) bad(`index has edition "${id}", which no language of site.json uses`);

  const dir = withApp ? appDir() : null;
  let files = 0;
  for (const [id, row] of Object.entries(index.editions)) {
    if (wanted.get(id) !== row.name) bad(`${id}: index name "${row.name}" differs from site.json "${wanted.get(id)}"`);
    if (row.total !== TOTAL) bad(`${id}: index total is ${row.total}`);
    const present = existsSync(join(QURAN_DIR, id, 'surah')) ? readdirSync(join(QURAN_DIR, id, 'surah')).filter((f) => /^\d+\.json$/.test(f)) : [];
    if (present.length !== 114) bad(`${id}: ${present.length} surah files in public/quran/${id}/surah, expected 114`);
    const surahs = [];
    for (const s of SURAHS) {
      const f = surahFile(id, s.n);
      if (!existsSync(f)) {
        bad(`${id}: ${s.n}.json is missing`);
        surahs.push([]);
        continue;
      }
      files++;
      const j = readJson(f);
      if (j.s !== s.n || j.edition !== id || j.name !== row.name) bad(`${id}/${s.n}.json: header (s, edition, name) is wrong`);
      if (!Array.isArray(j.t) || j.t.length !== s.ayahs) bad(`${id}/${s.n}.json: ${j.t?.length} ayahs, quranSurahs.json says ${s.ayahs}`);
      if (Array.isArray(j.t) && j.t.some((t) => typeof t !== 'string' || !t.trim())) bad(`${id}/${s.n}.json: an ayah has no text`);
      surahs.push(Array.isArray(j.t) ? j.t : []);
    }
    if (editionSha(surahs) !== row.sha256) bad(`${id}: the text changed since build (sha256 differs from the index)`);

    // The short list is complete and exact.
    if (!existsSync(shortFile(id))) bad(`${id}: short.json is missing`);
    else {
      const short = readJson(shortFile(id));
      const want = shortList(id, surahs);
      if (short.max !== SHORT_MAX || JSON.stringify(short.i) !== JSON.stringify(want)) bad(`${id}: short.json is not the list of ayahs with <= ${SHORT_MAX} characters as shown`);
      if (row.short !== want.length) bad(`${id}: index says ${row.short} short ayahs, the text has ${want.length}`);
    }

    if (dir) {
      const app = appEdition(dir, id);
      app.forEach((list, i) => {
        list.forEach((text, k) => {
          if (surahs[i][k] !== text) bad(`app: ${id} ${i + 1}:${k + 1} is not the app's text (${DB[id]}.db)`);
        });
      });
    }
  }

  // The same rule that hides the Indonesian footnote marks is in src/i18n/verses.ts (short lists are measured with it).
  if (!readFileSync(VERSES_TS, 'utf8').includes(ID_MARK_RULE)) bad('src/i18n/verses.ts no longer carries the footnote-mark rule this script measures with: update both together');

  // The English text file holds the prerendered ayah exactly as the generator data has it.
  if (existsSync(EN_TEXT_FILE)) {
    const en = readJson(EN_TEXT_FILE);
    if (JSON.stringify(en.defaultAyah) !== JSON.stringify(englishDefault())) bad('en/random-verse.json: "defaultAyah" differs from src/data/quranDefaultAyah.json (run: node scripts/quran-editions.mjs sync-default)');
    // The page lays the first four words of ayah 1 on a basmala line: the prerendered ayah must not be an ayah 1.
    if (Number(String(en.defaultAyah?.$v).split(':')[1]) < 2) bad('en/random-verse.json: the default ayah must not be an ayah 1 (the page splits the basmala off ayah 1 itself)');
  } else bad('src/data/i18n/en/random-verse.json is missing');

  // A translated text file names its edition in the credit line (the edition name of site.json).
  for (const [code, row] of Object.entries(site)) {
    if (code === 'en' || row.edition?.id === 'ar') continue;
    const f = join(I18N_DIR, code, 'random-verse.json');
    if (!existsSync(f)) continue;
    const t = readJson(f);
    if (typeof t.credit !== 'string' || !t.credit.includes(row.edition.name)) bad(`${code}/random-verse.json: the credit line must name the edition "${row.edition.name}"`);
  }

  if (errors.length) {
    for (const e of errors.slice(0, 60)) console.error(`quran-editions: FAIL ${e}`);
    if (errors.length > 60) console.error(`quran-editions: ... and ${errors.length - 60} more`);
    process.exit(1);
  }
  console.log(
    `quran-editions: OK ${Object.keys(index.editions).length} edition(s), ${files} surah file(s), hashes and short lists match, default ayah matches` +
      (withApp ? ", text equals the app's files" : ''),
  );
}

const [cmd, ...args] = process.argv.slice(2);
if (cmd === 'build') build();
else if (cmd === 'check') check(args.includes('--app'));
else if (cmd === 'sync-default') syncDefault();
else fail('usage: quran-editions.mjs build | check [--app] | sync-default');
