#!/usr/bin/env node
/**
 * Quran data for the /random-ayah tool (2026-12-03, docs/journal/08).
 *
 *   node scripts/quran-data.mjs build <tanzil-uthmani.txt> <quran.com-translation-19.json> <quran.com-chapters.json>
 *   node scripts/quran-data.mjs check            offline: structure, counts, Arabic hash, the page's default ayah
 *   node scripts/quran-data.mjs check --online   also compares all 6,236 ayahs word for word with the live sources
 *
 * Sources and licence basis (details in docs/journal/08):
 * - Arabic: Tanzil Quran Text (Uthmani, Version 1.1), CC BY 3.0, verbatim only, Tanzil credited with a link to tanzil.net,
 *   its copyright notice kept in every derived file (each surah file carries it in "notice"). Downloaded from
 *   https://tanzil.net/pub/download/ (uthmani, all marks, txt-2). The text is stored unchanged; the page only lays the
 *   basmala of ayah 1 on its own line.
 * - English: Marmaduke Pickthall, The Meaning of the Glorious Koran (London/New York: Knopf, 1930). Pickthall died in
 *   1936: public domain in the US (published 1930, term ended 2025-12-31) and in life+70 countries (since 2007).
 *   Wikimedia Commons tags the 1930 scan {{PD-old-auto-expired|deathyear=1936}}. Digital text as on quran.com
 *   (translation resource 19), which is what the merge gate checks a named Pickthall quote against.
 *
 * Output: public/quran/surah/<n>.json ({ s, notice, a: [[arabic, english], ...] }), public/quran/short.json
 * (global indexes of ayahs whose English is at most SHORT_MAX characters), src/data/quranSurahs.json (114 rows) and
 * src/data/quranDefaultAyah.json (the prerendered ayah). Arabic is never typed by hand anywhere: an editor or a
 * Unicode normaliser reorders Tanzil's combining marks (shadda before fatha), so a hand-typed copy is not verbatim.
 * Never edit the generated files by hand: re-run build from the source files.
 */
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT_DIR = join(ROOT, 'public/quran/surah');
const SHORT_FILE = join(ROOT, 'public/quran/short.json');
const INDEX_FILE = join(ROOT, 'src/data/quranSurahs.json');
const DEFAULT_FILE = join(ROOT, 'src/data/quranDefaultAyah.json');
const DEFAULT_REF = { s: 13, a: 28 }; // the ayah the page prerenders
const SHORT_MAX = 100;
const TOTAL = 6236;
const TANZIL_URL =
  'https://tanzil.net/pub/download/index.php?marks=true&sajdah=true&rub=true&alif=true&quranType=uthmani&outType=txt-2&agree=true';
const QC_TRANSLATION_URL = 'https://api.quran.com/api/v4/quran/translations/19';

const sha = (s) => createHash('sha256').update(s, 'utf8').digest('hex');

function parseTanzil(raw) {
  const ayahs = [];
  const notice = [];
  for (const line of raw.split('\n')) {
    if (line.startsWith('#')) { notice.push(line); continue; }
    if (!line.trim()) continue;
    const [s, a, ...rest] = line.split('|');
    ayahs.push({ s: +s, a: +a, t: rest.join('|') });
  }
  return { ayahs, notice: notice.join('\n').trim() };
}

function englishFromQuranCom(json) {
  // quran.com returns the 6,236 rows in mushaf order, without keys. Strip footnote markup if any appears.
  return json.translations.map((r) => r.text.replace(/<sup[^>]*>.*?<\/sup>/g, '').trim());
}

function build([tanzilPath, qcPath, chaptersPath]) {
  if (!tanzilPath || !qcPath || !chaptersPath) usage();
  const { ayahs, notice } = parseTanzil(readFileSync(tanzilPath, 'utf8'));
  const en = englishFromQuranCom(JSON.parse(readFileSync(qcPath, 'utf8')));
  const chapters = JSON.parse(readFileSync(chaptersPath, 'utf8')).chapters;
  if (ayahs.length !== TOTAL || en.length !== TOTAL || chapters.length !== 114) {
    throw new Error(`unexpected counts: arabic ${ayahs.length}, english ${en.length}, chapters ${chapters.length}`);
  }
  if (!notice.includes('Tanzil Quran Text') || !notice.includes('Creative Commons Attribution 3.0')) {
    throw new Error('Tanzil copyright block missing from the source file');
  }
  const fullNotice = `${notice}\n# English: Marmaduke Pickthall, The Meaning of the Glorious Koran (1930), public domain; text as on quran.com (translation 19).`;
  mkdirSync(OUT_DIR, { recursive: true });
  for (const f of readdirSync(OUT_DIR)) if (/^\d+\.json$/.test(f)) throw new Error(`clear ${OUT_DIR} before a rebuild`);
  const index = [];
  const short = [];
  let g = 0;
  for (const ch of chapters) {
    const rows = [];
    for (let i = 0; i < ch.verses_count; i++, g++) {
      const ar = ayahs[g];
      if (ar.s !== ch.id || ar.a !== i + 1) throw new Error(`order mismatch at ${ch.id}:${i + 1} (tanzil ${ar.s}:${ar.a})`);
      rows.push([ar.t, en[g]]);
      if (en[g].length <= SHORT_MAX) short.push(g);
    }
    writeFileSync(join(OUT_DIR, `${ch.id}.json`), JSON.stringify({ s: ch.id, notice: fullNotice, a: rows }) + '\n');
    index.push({ n: ch.id, name: ch.name_simple, nameAr: ch.name_arabic, meaning: ch.translated_name.name, ayahs: ch.verses_count });
  }
  basmalaCheck(chapters.map((ch) => ch.id), (n, i) => ayahs[chapters.slice(0, n - 1).reduce((t, c) => t + c.verses_count, 0) + i].t);
  const dg = chapters.slice(0, DEFAULT_REF.s - 1).reduce((t, c) => t + c.verses_count, 0) + DEFAULT_REF.a - 1;
  writeFileSync(DEFAULT_FILE, JSON.stringify({ ...DEFAULT_REF, ar: ayahs[dg].t, en: en[dg] }, null, 1) + '\n');
  writeFileSync(SHORT_FILE, JSON.stringify({ max: SHORT_MAX, i: short }) + '\n');
  writeFileSync(
    INDEX_FILE,
    JSON.stringify(
      {
        _note: 'Generated by scripts/quran-data.mjs build (do not edit). Surah names and meanings as on quran.com /api/v4/chapters.',
        arabicSha256: sha(ayahs.map((x) => x.t).join('\n')),
        englishSha256: sha(en.join('\n')),
        total: TOTAL,
        surahs: index,
      },
      null,
      1,
    ) + '\n',
  );
  console.log(`built 114 surah files, ${g} ayahs, ${short.length} short (<= ${SHORT_MAX} chars)`);
}

/** The page lays the first four words of ayah 1 (surahs 2-114 but 9) on a basmala line: they must be the basmala. */
function basmalaCheck(ids, get) {
  const end = get(1, 0).split(' ')[3]; // 1:1 is the basmala itself
  const bad = ids.filter((n) => n !== 1 && n !== 9 && (get(n, 0).split(' ').length < 5 || get(n, 0).split(' ')[3] !== end));
  if (bad.length) throw new Error(`ayah 1 of surah(s) ${bad.join(', ')} does not start with the four-word basmala`);
}

function loadBuilt() {
  const idx = JSON.parse(readFileSync(INDEX_FILE, 'utf8'));
  const ar = [];
  const en = [];
  const fails = [];
  for (const s of idx.surahs) {
    const f = JSON.parse(readFileSync(join(OUT_DIR, `${s.n}.json`), 'utf8'));
    if (f.s !== s.n) fails.push(`${s.n}.json: s=${f.s}`);
    if (!/Tanzil Quran Text/.test(f.notice) || !/Creative Commons Attribution 3\.0/.test(f.notice) || !/tanzil\.net/.test(f.notice)) {
      fails.push(`${s.n}.json: Tanzil notice missing`);
    }
    if (f.a.length !== s.ayahs) fails.push(`${s.n}.json: ${f.a.length} ayahs, index says ${s.ayahs}`);
    for (const [a, e] of f.a) { ar.push(a); en.push(e); }
  }
  return { idx, ar, en, fails };
}

async function check(online) {
  const { idx, ar, en, fails } = loadBuilt();
  if (ar.length !== TOTAL) fails.push(`total ${ar.length}, expected ${TOTAL}`);
  if (sha(ar.join('\n')) !== idx.arabicSha256) fails.push('Arabic text changed since build (sha256 differs)');
  if (sha(en.join('\n')) !== idx.englishSha256) fails.push('English text changed since build (sha256 differs)');
  const short = JSON.parse(readFileSync(SHORT_FILE, 'utf8'));
  for (const i of short.i) if (!(en[i]?.length <= short.max)) fails.push(`short.json: index ${i} is not short`);

  // The prerendered default ayah must be the same words as the data, and the basmala split must hold.
  const d = JSON.parse(readFileSync(DEFAULT_FILE, 'utf8'));
  let g = d.a - 1;
  for (const s of idx.surahs) { if (s.n === d.s) break; g += s.ayahs; }
  if (ar[g] !== d.ar || en[g] !== d.en) fails.push(`quranDefaultAyah.json ${d.s}:${d.a} differs from the data`);
  try {
    const starts = new Map();
    let k = 0;
    for (const s of idx.surahs) { starts.set(s.n, k); k += s.ayahs; }
    basmalaCheck(idx.surahs.map((s) => s.n), (n, i) => ar[starts.get(n) + i]);
  } catch (e) { fails.push(e.message); }

  if (online) {
    const tz = parseTanzil(await (await fetch(TANZIL_URL)).text());
    const qc = englishFromQuranCom(await (await fetch(QC_TRANSLATION_URL)).json());
    if (tz.ayahs.length !== TOTAL || qc.length !== TOTAL) fails.push(`online counts: tanzil ${tz.ayahs.length}, quran.com ${qc.length}`);
    let badAr = 0;
    let badEn = 0;
    for (let i = 0; i < TOTAL; i++) {
      if (tz.ayahs[i]?.t !== ar[i]) { if (badAr++ < 5) fails.push(`Arabic ${tz.ayahs[i]?.s}:${tz.ayahs[i]?.a} differs from tanzil.net`); }
      if (qc[i] !== en[i]) { if (badEn++ < 5) fails.push(`English #${i} differs from quran.com translation 19`); }
    }
    console.log(`online: Arabic ${TOTAL - badAr}/${TOTAL} identical to tanzil.net, English ${TOTAL - badEn}/${TOTAL} identical to quran.com (Pickthall)`);
  }
  if (fails.length) {
    for (const f of fails) console.log('FAIL', f);
    process.exit(1);
  }
  console.log(`OK quran data: ${TOTAL} ayahs in ${idx.surahs.length} files, notices present, hashes match, default ayah matches${online ? ', live sources match' : ''}`);
}

function usage() {
  console.log('usage: node scripts/quran-data.mjs build <tanzil.txt> <qc-translation-19.json> <qc-chapters.json> | check [--online]');
  process.exit(64);
}

const [cmd, ...rest] = process.argv.slice(2);
if (cmd === 'build') build(rest);
else if (cmd === 'check') await check(rest.includes('--online'));
else usage();
