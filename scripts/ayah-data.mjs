#!/usr/bin/env node
/**
 * Ayah text for surah and verse pages (2026-12-07, docs/journal/12).
 *
 * A post shows an ayah, or a run of ayahs, with an `ayat` block (src/types/blog.ts). Nobody types that text:
 * this script copies it from two places and checks it on every build.
 *
 *   - Arabic: the site's Tanzil Uthmani copy in public/quran/surah/<n>.json (built by scripts/quran-data.mjs,
 *     CC BY 3.0, shown unchanged, Tanzil credited with a link by the block). Only the basmala of ayah 1 is laid
 *     on its own line, the same way the /random-quran-verse page does it.
 *   - Translation and the romanized line: the QuranWall app's own bundled editions (the SQLite files inside the app
 *     project). They are copied once into src/data/appAyahs.json (the store), byte for byte, so the build needs no
 *     access to the app project.
 *
 *   node scripts/ayah-data.mjs add <ref>... [--editions en,fr,...]   copy refs from the app files into the store
 *   node scripts/ayah-data.mjs fill [post.json ...]                  write rows into every `ayat` block (default: all posts)
 *   node scripts/ayah-data.mjs check                                 offline: every `ayat` block equals the store and Tanzil
 *   node scripts/ayah-data.mjs check --app                           also: the store equals the app files (needs the app project)
 *   node scripts/ayah-data.mjs show <ref> [--edition en]             print stored text (for cover and verse-block copy)
 *   node scripts/ayah-data.mjs list                                  refs in the store
 *
 * <ref> is "2:255", "18:1-10" or "112" (a whole surah). The app files are found in $QW_APP_DB_DIR, or in
 * "~/GITHUB REPOS/STRANKY:APLIKACIE/QUORAN/QuranWall". They are opened read-only.
 *
 * What "equals the app" means:
 *   - translation and romanized line: the same bytes as the app's file.
 *   - Arabic: the app's Uthmani file uses another Unicode style than Tanzil (other mark code points, no basmala on
 *     ayah 1), so the two are compared letter by letter with marks removed. The page shows Tanzil's text.
 *
 * Never edit src/data/appAyahs.json or the filled keys of an `ayat` block (editionName, basmala, rows) by hand.
 */
import { readFileSync, writeFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, dirname, resolve } from 'node:path';
import { homedir } from 'node:os';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const STORE_FILE = join(ROOT, 'src/data/appAyahs.json');
const POSTS_DIR = join(ROOT, 'src/data/posts');
const I18N_DIR = join(ROOT, 'src/data/i18n'); // language pages: <lang>/pillar-<id>.json (guide pages) and <lang>/posts/*.json
const SURAH_DIR = join(ROOT, 'public/quran/surah');
const SURAHS = JSON.parse(readFileSync(join(ROOT, 'src/data/quranSurahs.json'), 'utf8')).surahs;

/**
 * The app's editions, named as the app labels them (docs/app-knowledge/content-and-translations.md).
 * `ar` is not here: the Arabic on a page is always the site's Tanzil text.
 */
export const EDITIONS = {
  en: { db: 'QuranSaheeh', name: 'Saheeh International', lang: 'en', dir: 'ltr' },
  'en-khattab': { db: 'QuranKhattab', name: 'Mustafa Khattab, The Clear Quran', lang: 'en', dir: 'ltr' },
  fr: { db: 'QuranFrench', name: 'Hamidullah', lang: 'fr', dir: 'ltr' },
  de: { db: 'QuranGerman', name: 'Bubenheim and Elyas', lang: 'de', dir: 'ltr' },
  tr: { db: 'QuranTurkish', name: 'Diyanet', lang: 'tr', dir: 'ltr' },
  id: { db: 'QuranIndonesian', name: 'Kemenag', lang: 'id', dir: 'ltr' },
  ms: { db: 'QuranMalay', name: 'Basmeih', lang: 'ms', dir: 'ltr' },
  ur: { db: 'QuranUrdu', name: 'Jalandhry', lang: 'ur', dir: 'rtl' },
  bn: { db: 'QuranBengali', name: 'Muhiuddin Khan', lang: 'bn', dir: 'ltr' },
  fa: { db: 'QuranPersian', name: 'Makarem Shirazi', lang: 'fa', dir: 'rtl' },
};
const TRANSLIT_DB = 'QuranTransliteration';
const ARABIC_DB = 'QuranUthmani';

/**
 * Ayahs where the app's own Arabic file is known to be wrong. Pages show Tanzil's text, so `check --app` only warns
 * here; when the app is fixed the check says so and the entry can go.
 */
const APP_ARABIC_DEFECTS = {
  '97:1': "the app's file has the last word of the basmala stuck in front of the ayah (reported to the founder on 2026-12-07)",
};

const fail = (msg) => {
  console.error(`ayah-data: ${msg}`);
  process.exit(1);
};

// ---------- refs ----------

/** "2:255" | "18:1-10" | "112" -> { s, from, to } (checked against the surah's ayah count). */
export function parseRef(ref) {
  const m = /^(\d{1,3})(?::(\d{1,3})(?:-(\d{1,3}))?)?$/.exec(String(ref).trim());
  if (!m) throw new Error(`bad ref "${ref}" (use 2:255, 18:1-10 or 112)`);
  const s = Number(m[1]);
  const meta = SURAHS.find((x) => x.n === s);
  if (!meta) throw new Error(`no surah ${s}`);
  const from = m[2] ? Number(m[2]) : 1;
  const to = m[3] ? Number(m[3]) : m[2] ? from : meta.ayahs;
  if (from < 1 || to > meta.ayahs || from > to) throw new Error(`ref "${ref}" is outside surah ${s} (1-${meta.ayahs})`);
  return { s, from, to };
}

const keysOf = ({ s, from, to }) => Array.from({ length: to - from + 1 }, (_, i) => `${s}:${from + i}`);

// ---------- Tanzil Arabic (the site's copy) ----------

const surahCache = new Map();
function tanzil(s, a) {
  if (!surahCache.has(s)) surahCache.set(s, JSON.parse(readFileSync(join(SURAH_DIR, `${s}.json`), 'utf8')).a);
  const row = surahCache.get(s)[a - 1];
  if (!row) throw new Error(`no Tanzil text for ${s}:${a}`);
  return row[0];
}

/** Letters only: marks, format characters, small letters and spaces removed; alef maksura read as yeh. */
export const skeleton = (t) =>
  t
    .normalize('NFD')
    .replace(/[\p{Mn}\p{Cf}\p{Lm}\s]/gu, '')
    .replace(/ى/g, 'ي');

const BASMALA_SKELETON = skeleton(tanzil(1, 1));

/**
 * Tanzil prints the basmala in front of ayah 1 of every surah but 1 and 9. Split it off (its four words), and make
 * sure the four words really are the basmala.
 */
export function splitBasmala(s, a, text) {
  if (a !== 1 || s === 1 || s === 9) return { basmala: null, text };
  const words = text.split(' ');
  const basmala = words.slice(0, 4).join(' ');
  if (skeleton(basmala) !== BASMALA_SKELETON) throw new Error(`${s}:1 does not start with the basmala in the Tanzil file`);
  return { basmala, text: words.slice(4).join(' ') };
}

// ---------- the store ----------

function readStore() {
  if (!existsSync(STORE_FILE)) return { _note: '', editions: {}, ayahs: {} };
  return JSON.parse(readFileSync(STORE_FILE, 'utf8'));
}

function writeStore(store) {
  const order = (k) => {
    const [s, a] = k.split(':').map(Number);
    return s * 1000 + a;
  };
  const ayahs = {};
  for (const k of Object.keys(store.ayahs).sort((x, y) => order(x) - order(y))) ayahs[k] = store.ayahs[k];
  const editions = {};
  for (const id of Object.keys(EDITIONS)) if (store.editions[id]) editions[id] = store.editions[id];
  const out = {
    _note:
      "Generated by scripts/ayah-data.mjs add (do not edit by hand). Translation and romanized text copied byte for byte from the QuranWall app's bundled editions; 'translit' is the app's romanized line. The Arabic is not stored here: pages use the Tanzil text in public/quran.",
    editions,
    ayahs,
  };
  writeFileSync(STORE_FILE, JSON.stringify(out, null, 2) + '\n');
}

// ---------- the app's files ----------

function appDir() {
  const candidates = [process.env.QW_APP_DB_DIR, join(homedir(), 'GITHUB REPOS/STRANKY:APLIKACIE/QUORAN/QuranWall')].filter(Boolean);
  const dir = candidates.find((d) => existsSync(join(d, `${ARABIC_DB}.db`)));
  if (!dir) fail(`the app's edition files were not found (looked in: ${candidates.join(', ')}). Set QW_APP_DB_DIR.`);
  return dir;
}

/** All rows of one surah from one app file, as a Map of ayah number -> text. Opened read-only. */
function appSurah(dir, db, s) {
  const file = join(dir, `${db}.db`);
  if (!existsSync(file)) fail(`missing app file ${db}.db in ${dir}`);
  const sql = `select verse, text from ${db}_verses where book_id = ${Number(s)} order by verse`;
  const raw = execFileSync('sqlite3', ['-readonly', '-json', file, sql], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  return new Map(JSON.parse(raw || '[]').map((r) => [r.verse, r.text]));
}

function appReader(dir) {
  const cache = new Map();
  return (db, s, a) => {
    const key = `${db}:${s}`;
    if (!cache.has(key)) cache.set(key, appSurah(dir, db, s));
    const text = cache.get(key).get(a);
    if (typeof text !== 'string') fail(`${db}.db has no row for ${s}:${a}`);
    return text;
  };
}

// ---------- blocks ----------

/** The filled keys of an `ayat` block, built from the store and Tanzil. Throws when something is missing. */
export function build(block, store) {
  const range = parseRef(block.ref);
  const ed = block.edition;
  if (ed !== 'ar' && !EDITIONS[ed]) throw new Error(`unknown edition "${ed}" in ayat block ${block.ref}`);
  const withTranslit = block.translit !== false;
  let basmala = null;
  const rows = keysOf(range).map((key) => {
    const a = Number(key.split(':')[1]);
    const split = splitBasmala(range.s, a, tanzil(range.s, a));
    if (split.basmala) basmala = split.basmala;
    const row = { n: a, arabic: split.text };
    const stored = store.ayahs[key];
    if (withTranslit) {
      if (!stored?.translit) throw new Error(`${key}: no romanized line in the store (run: node scripts/ayah-data.mjs add ${block.ref})`);
      row.transliteration = stored.translit;
    }
    if (ed !== 'ar') {
      if (typeof stored?.[ed] !== 'string') throw new Error(`${key}: no "${ed}" text in the store (run: node scripts/ayah-data.mjs add ${block.ref} --editions ${ed})`);
      row.translation = stored[ed];
    }
    return row;
  });
  const filled = { editionName: ed === 'ar' ? 'Uthmani Arabic' : EDITIONS[ed].name, rows };
  if (basmala) filled.basmala = basmala;
  return filled;
}

const FILLED_KEYS = ['editionName', 'basmala', 'rows'];

function postFiles(args) {
  if (args.length) return args.map((f) => resolve(f));
  const files = readdirSync(POSTS_DIR).filter((f) => f.endsWith('.json')).map((f) => join(POSTS_DIR, f));
  if (existsSync(I18N_DIR)) {
    for (const lang of readdirSync(I18N_DIR)) {
      const langDir = join(I18N_DIR, lang);
      if (!statSync(langDir).isDirectory()) continue;
      files.push(...readdirSync(langDir).filter((f) => /^pillar-.*\.json$/.test(f)).map((f) => join(langDir, f)));
      const dir = join(langDir, 'posts');
      if (existsSync(dir)) files.push(...readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => join(dir, f)));
    }
  }
  return files;
}

const ayatBlocks = (post) => (Array.isArray(post?.sections) ? post.sections.filter((s) => s?.type === 'ayat') : []);

// ---------- commands ----------

function cmdAdd(args) {
  const at = args.indexOf('--editions');
  const editions = at >= 0 ? args[at + 1].split(',').map((e) => e.trim()).filter(Boolean) : ['en'];
  const refs = args.filter((x, i) => !x.startsWith('--') && (at < 0 || i !== at + 1));
  if (!refs.length) fail('add: give at least one ref');
  for (const e of editions) if (!EDITIONS[e]) fail(`add: unknown edition "${e}" (known: ${Object.keys(EDITIONS).join(', ')})`);
  const read = appReader(appDir());
  const store = readStore();
  let n = 0;
  for (const ref of refs) {
    let range;
    try {
      range = parseRef(ref);
    } catch (e) {
      fail(e.message);
    }
    for (const key of keysOf(range)) {
      const a = Number(key.split(':')[1]);
      const entry = store.ayahs[key] ?? {};
      entry.translit = read(TRANSLIT_DB, range.s, a);
      for (const e of editions) {
        entry[e] = read(EDITIONS[e].db, range.s, a);
        store.editions[e] = { name: EDITIONS[e].name, lang: EDITIONS[e].lang, dir: EDITIONS[e].dir };
      }
      store.ayahs[key] = entry;
      n++;
    }
  }
  writeStore(store);
  console.log(`ayah-data: stored ${n} ayah(s) for ${refs.join(', ')} (editions: ${editions.join(', ')} + romanized line)`);
}

function cmdFill(args) {
  const store = readStore();
  let blocks = 0;
  for (const file of postFiles(args)) {
    const post = JSON.parse(readFileSync(file, 'utf8'));
    const found = ayatBlocks(post);
    if (!found.length) continue;
    for (const block of found) {
      let filled;
      try {
        filled = build(block, store);
      } catch (e) {
        fail(`${file}: ${e.message}`);
      }
      for (const k of FILLED_KEYS) delete block[k];
      Object.assign(block, filled);
      blocks++;
    }
    writeFileSync(file, JSON.stringify(post, null, 2) + '\n');
  }
  console.log(`ayah-data: filled ${blocks} ayat block(s)`);
}

function cmdCheck(args) {
  const store = readStore();
  const errors = [];
  let blocks = 0;
  let rows = 0;
  const used = new Set();
  for (const file of postFiles([])) {
    const name = file.replace(ROOT + '/', '');
    let post;
    try {
      post = JSON.parse(readFileSync(file, 'utf8'));
    } catch (e) {
      errors.push(`${name}: not valid JSON (${e.message})`);
      continue;
    }
    for (const block of ayatBlocks(post)) {
      blocks++;
      let want;
      try {
        want = build(block, store);
      } catch (e) {
        errors.push(`${name}: ${e.message}`);
        continue;
      }
      for (const k of FILLED_KEYS) {
        if (JSON.stringify(block[k]) !== JSON.stringify(want[k])) {
          errors.push(`${name}: ayat block ${block.ref} (${block.edition}): "${k}" differs from the store or the Tanzil text (run: node scripts/ayah-data.mjs fill)`);
        }
      }
      rows += want.rows.length;
      for (const key of keysOf(parseRef(block.ref))) used.add(key);
    }
  }
  // The store itself: well-formed keys, non-empty strings, known editions.
  for (const [key, entry] of Object.entries(store.ayahs)) {
    try {
      const r = parseRef(key);
      if (r.from !== r.to) throw new Error('not a single ayah');
    } catch (e) {
      errors.push(`store: bad key "${key}" (${e.message})`);
    }
    for (const [field, text] of Object.entries(entry)) {
      if (field !== 'translit' && !EDITIONS[field]) errors.push(`store: ${key} has an unknown field "${field}"`);
      if (typeof text !== 'string' || !text.trim()) errors.push(`store: ${key}.${field} is empty`);
    }
  }
  if (args.includes('--app')) {
    const read = appReader(appDir());
    for (const [key, entry] of Object.entries(store.ayahs)) {
      const [s, a] = key.split(':').map(Number);
      for (const [field, text] of Object.entries(entry)) {
        const db = field === 'translit' ? TRANSLIT_DB : EDITIONS[field]?.db;
        if (!db) continue;
        if (read(db, s, a) !== text) errors.push(`app: ${key}.${field} is not the app's text (${db}.db)`);
      }
      const site = splitBasmala(s, a, tanzil(s, a)).text;
      const same = skeleton(site) === skeleton(read(ARABIC_DB, s, a));
      if (APP_ARABIC_DEFECTS[key]) {
        console.log(same ? `ayah-data: NOTE ${key}: the app's Arabic now matches; remove it from APP_ARABIC_DEFECTS` : `ayah-data: WARN ${key}: ${APP_ARABIC_DEFECTS[key]}`);
      } else if (!same) {
        errors.push(`app: ${key}: the Tanzil Arabic and the app's Arabic differ in their letters`);
      }
    }
  }
  if (errors.length) {
    for (const e of errors) console.error(`ayah-data: FAIL ${e}`);
    process.exit(1);
  }
  const unused = Object.keys(store.ayahs).length - used.size;
  console.log(
    `ayah-data: OK ${blocks} ayat block(s), ${rows} ayah row(s), ${Object.keys(store.ayahs).length} ayah(s) in the store (${unused} not on a page yet)` +
      (args.includes('--app') ? ", store equals the app's files" : ''),
  );
}

function cmdShow(args) {
  const at = args.indexOf('--edition');
  const edition = at >= 0 ? args[at + 1] : 'en';
  const ref = args.find((x, i) => !x.startsWith('--') && (at < 0 || i !== at + 1));
  if (!ref) fail('show: give a ref');
  const store = readStore();
  let filled;
  try {
    filled = build({ ref, edition }, store);
  } catch (e) {
    fail(e.message);
  }
  if (filled.basmala) console.log(`basmala: ${filled.basmala}\n`);
  for (const row of filled.rows) {
    console.log(`${parseRef(ref).s}:${row.n}`);
    console.log(`  ${row.arabic}`);
    console.log(`  ${row.transliteration}`);
    if (row.translation) console.log(`  ${row.translation}`);
  }
}

function cmdList() {
  const store = readStore();
  const bySurah = new Map();
  for (const key of Object.keys(store.ayahs)) {
    const [s, a] = key.split(':').map(Number);
    if (!bySurah.has(s)) bySurah.set(s, []);
    bySurah.get(s).push(a);
  }
  for (const [s, list] of [...bySurah].sort((x, y) => x[0] - y[0])) {
    list.sort((x, y) => x - y);
    const runs = [];
    for (const a of list) {
      const last = runs[runs.length - 1];
      if (last && a === last[1] + 1) last[1] = a;
      else runs.push([a, a]);
    }
    console.log(`${s} ${SURAHS.find((x) => x.n === s).name}: ${runs.map(([f, t]) => (f === t ? f : `${f}-${t}`)).join(', ')}`);
  }
  console.log(`editions: ${Object.keys(store.editions).join(', ') || 'none'}`);
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const [cmd, ...args] = process.argv.slice(2);
  if (cmd === 'add') cmdAdd(args);
  else if (cmd === 'fill') cmdFill(args);
  else if (cmd === 'check') cmdCheck(args);
  else if (cmd === 'show') cmdShow(args);
  else if (cmd === 'list') cmdList();
  else fail('usage: ayah-data.mjs add <ref>... [--editions en,fr] | fill [post.json ...] | check [--app] | show <ref> [--edition en] | list');
}
