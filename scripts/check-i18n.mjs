#!/usr/bin/env node
/**
 * Build check of the language files (src/data/i18n). Runs first in `npm run build`: a problem stops the build,
 * so a half-translated page can never go live. Reads only the data files; no site code is imported.
 *
 * For every language with status "live" in languages.json and every English file en/<name>.json:
 *   - the file exists in the language (a published language carries every text file, held pages included; the one
 *     exception is the text file of a `generator` page, which is required once the page has a path in that language),
 *   - same keys, same array lengths, every text non-empty,
 *   - values under keys that start with "$" are identical to English ($id, $requires, coordinates),
 *     except "$note" (free) and keys that start with "$hidden" (a list of ids a language hides),
 *   - the same {placeholders} and the same [[link targets]] as the English text, link targets are real pages,
 *   - verse objects ({"$v": "94:6", …}): "$v" is one ayah and may differ from English (the app's editions hold
 *     whole ayahs only); every other field is written and checked by scripts/i18n-verses.mjs, not here.
 * Guide pages (pillar-<id>.json, written per country, not key by key): the fields and section types of
 * src/pages/LocalPillar.tsx, links only as [[page-id|text]], no Markdown links into the English site. Their
 * `ayat` blocks are filled and checked by scripts/ayah-data.mjs.
 * Warnings (never fail): a text of five words or more that is still exactly the English text.
 *
 *   node scripts/check-i18n.mjs            check, exit 1 on a problem
 *   node scripts/check-i18n.mjs --lang es  one language only
 */
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const I18N = join(ROOT, 'src/data/i18n');
const readJson = (p) => JSON.parse(readFileSync(p, 'utf-8'));
const only = process.argv.includes('--lang') ? process.argv[process.argv.indexOf('--lang') + 1] : null;

const { languages, defaultLang } = readJson(join(I18N, 'languages.json'));
const { pages } = readJson(join(I18N, 'routes.json'));
const live = languages.filter((l) => l.code !== defaultLang && l.status === 'live' && (!only || l.code === only));
const pageIds = new Set(Object.keys(pages));
const site = readJson(join(I18N, 'site.json')).languages;
const langOf = (where) => where.split('/')[0];
const problems = [];
const warnings = [];
const fail = (where, msg) => problems.push(`${where}: ${msg}`);

const placeholders = (s) => [...new Set([...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]))].sort().join(',');
const linkTargets = (s) => [...s.matchAll(/\[\[([^|\]]+)\|[^\]]+\]\]/g)].map((m) => m[1].trim());
const words = (s) => s.split(/\s+/).filter((w) => /\p{L}{2,}/u.test(w)).length;

function checkTargets(where, text) {
  if (/\[\[[^\]]*$|\[\[[^|\]]*\]\]/.test(text)) fail(where, 'broken [[target|text]] markup');
  for (const t of linkTargets(text)) {
    if (t.startsWith('/') || /^https?:\/\//.test(t)) continue;
    if (!pageIds.has(t)) fail(where, `link target "${t}" is not a page id of routes.json`);
  }
}

/** Same shape as English, key by key. */
function compare(where, en, tr, key = '') {
  if (key === '$note') return;
  if (key.startsWith('$hidden')) {
    if (!Array.isArray(tr) || tr.some((id) => typeof id !== 'string')) fail(where, `"${key}" must be a list of ids`);
    return;
  }
  if (key.startsWith('$')) {
    if (JSON.stringify(en) !== JSON.stringify(tr)) fail(where, `"${key}" must stay as in English (${JSON.stringify(en)})`);
    return;
  }
  if (typeof en === 'string') {
    if (typeof tr !== 'string') return fail(where, 'must be a text');
    if (en.trim() !== '' && tr.trim() === '') return fail(where, 'is empty');
    if (placeholders(en) !== placeholders(tr)) fail(where, `placeholders differ: English has {${placeholders(en)}}, this has {${placeholders(tr)}}`);
    const a = linkTargets(en).sort().join(' ');
    const b = linkTargets(tr).sort().join(' ');
    if (a !== b) fail(where, `link targets differ: English links to [${a}], this links to [${b}]`);
    checkTargets(where, tr);
    if (tr === en && words(en) >= 5) warnings.push(`${where}: still the English text`);
    return;
  }
  if (Array.isArray(en)) {
    if (!Array.isArray(tr)) return fail(where, 'must be a list');
    if (en.length !== tr.length) return fail(where, `has ${tr.length} items, English has ${en.length}`);
    en.forEach((item, i) => compare(`${where}[${i}]`, item, tr[i], key));
    return;
  }
  if (en && typeof en === 'object') {
    if (!tr || typeof tr !== 'object' || Array.isArray(tr)) return fail(where, 'must be an object');
    if (typeof en.$v === 'string') {
      // A verse: same fields as English, "$v" one ayah of its own; the text is the business of i18n-verses.mjs.
      if (typeof tr.$v !== 'string' || !/^\d{1,3}:\d{1,3}$/.test(tr.$v)) fail(`${where}.$v`, 'must be one ayah like "94:6"');
      for (const k of Object.keys(en)) if (!(k in tr) && k !== '$note') fail(`${where}.${k}`, 'is missing: run node scripts/i18n-verses.mjs fill');
      for (const k of Object.keys(tr)) if (!(k in en) && k !== '$note') fail(`${where}.${k}`, 'is not in the English file');
      return;
    }
    for (const k of Object.keys(en)) {
      if (!(k in tr)) {
        if (k !== '$note') fail(`${where}.${k}`, 'is missing');
        continue;
      }
      compare(`${where}.${k}`, en[k], tr[k], k);
    }
    for (const k of Object.keys(tr)) {
      if (!(k in en) && k !== '$note') fail(`${where}.${k}`, 'is not in the English file');
    }
    return;
  }
  if (en !== tr) fail(where, `must stay ${JSON.stringify(en)}`);
}

// Guide pages: section types and their text fields (src/types/blog.ts). An `ayat` block: ref, edition and title
// are written by the author, editionName / basmala / rows by scripts/ayah-data.mjs (checked there on every build).
// A cta carries no button text or URL: the page builds its own App Store link (src/lib/app-store.ts).
const SECTION_FIELDS = {
  heading: { text: ['text'], other: ['level'] },
  paragraph: { text: ['text'] },
  callout: { text: ['content'], optional: ['title', 'icon'] },
  tip: { text: ['content'] },
  highlight: { text: ['content'] },
  important: { text: ['content'] },
  steps: { list: 'items' },
  list: { list: 'items' },
  ayat: { text: ['ref', 'edition', 'title'], other: ['editionName', 'rows'], optional: ['translit', 'basmala'] },
  cta: { text: ['title', 'description'] },
};

function checkPillar(where, data) {
  for (const k of ['title', 'intro', 'metaTitle', 'metaDescription']) {
    if (typeof data[k] !== 'string' || data[k].trim() === '') fail(`${where}.${k}`, 'is missing or empty');
  }
  if ('howToName' in data && typeof data.howToName !== 'string') fail(`${where}.howToName`, 'must be a text');
  if (!Array.isArray(data.sections) || data.sections.length === 0) return fail(`${where}.sections`, 'is missing or empty');
  const texts = [data.title, data.intro, data.metaTitle, data.metaDescription];
  data.sections.forEach((sec, i) => {
    const at = `${where}.sections[${i}]`;
    const spec = SECTION_FIELDS[sec?.type];
    if (!spec) return fail(at, `unknown section type "${sec?.type}"`);
    for (const k of spec.text ?? []) {
      if (typeof sec[k] !== 'string' || sec[k].trim() === '') fail(`${at}.${k}`, 'is missing or empty');
      else texts.push(sec[k]);
    }
    for (const k of spec.other ?? []) if (!(k in sec)) fail(`${at}.${k}`, 'is missing');
    if (spec.list) {
      if (!Array.isArray(sec[spec.list]) || sec[spec.list].length === 0) fail(`${at}.${spec.list}`, 'is missing or empty');
      else texts.push(...sec[spec.list].filter((x) => typeof x === 'string'));
    }
    if (sec.type === 'heading' && sec.level !== 2 && sec.level !== 3) fail(`${at}.level`, 'must be 2 or 3');
    if (sec.type === 'ayat' && sec.edition !== 'ar' && sec.edition !== site[langOf(where)]?.edition?.id) fail(`${at}.edition`, `must be "${site[langOf(where)]?.edition?.id}" (the edition the app ships for this language, site.json) or "ar"`);
    const known = new Set(['type', ...(spec.text ?? []), ...(spec.other ?? []), ...(spec.optional ?? []), ...(spec.list ? [spec.list] : [])]);
    for (const k of Object.keys(sec)) if (!known.has(k)) fail(`${at}.${k}`, `is not a field of a "${sec.type}" section`);
  });
  for (const t of texts) {
    if (typeof t !== 'string') continue;
    checkTargets(where, t);
    if (/\]\(\s*(\/|https?:\/\/quranwall\.com)/.test(t)) fail(where, `Markdown link into the English site in "${t.slice(0, 60)}…": use [[page-id|text]]`);
  }
  if (data.sections.filter((s) => s.type === 'cta').length !== 1) fail(`${where}.sections`, 'needs exactly one "cta" section (the closing install card)');
}

const enDir = join(I18N, defaultLang);
const enFiles = existsSync(enDir) ? readdirSync(enDir).filter((f) => f.endsWith('.json')).sort() : [];
let files = 0;

for (const lang of live) {
  const dir = join(I18N, lang.code);
  for (const file of enFiles) {
    const path = join(dir, file);
    if (!existsSync(path)) {
      // A page's own text file (a `generator` page: random-verse.json) is required only in the languages the page has a
      // path for in routes.json: adding the language's path is what makes the file mandatory. Site-wide files always are.
      const page = pages[file.replace(/\.json$/, '')];
      if (page?.type === 'generator' && !page.paths[lang.code]) continue;
      fail(`${lang.code}/${file}`, 'file is missing');
      continue;
    }
    files++;
    let tr;
    try {
      tr = readJson(path);
    } catch (e) {
      fail(`${lang.code}/${file}`, `not valid JSON (${e.message})`);
      continue;
    }
    compare(`${lang.code}/${file.replace(/\.json$/, '')}`, readJson(join(enDir, file)), tr);
  }
  for (const [id, page] of Object.entries(pages)) {
    if (page.type !== 'pillar' || !page.paths[lang.code]) continue;
    const path = join(dir, `pillar-${id}.json`);
    if (!existsSync(path)) {
      fail(`${lang.code}/pillar-${id}.json`, 'file is missing (the page has a path in routes.json)');
      continue;
    }
    files++;
    try {
      checkPillar(`${lang.code}/pillar-${id}`, readJson(path));
    } catch (e) {
      fail(`${lang.code}/pillar-${id}.json`, `not valid JSON (${e.message})`);
    }
  }
}

// Every language of the site needs its storefront, edition and number style (src/data/i18n/site.json).
for (const lang of live) {
  const row = site[lang.code];
  if (!row?.store?.url || !row?.store?.name || !row?.edition?.id || !row?.edition?.name) fail(`site.json ${lang.code}`, 'needs store.url, store.name, edition.id and edition.name');
  else if (!/^https:\/\/apps\.apple\.com\/[a-z]{2}\/app\/[^/]+\/id\d+$/.test(row.store.url)) fail(`site.json ${lang.code}`, `store.url is not an App Store listing URL: ${row.store.url}`);
}

for (const w of warnings.slice(0, 40)) console.log(`WARN ${w}`);
if (warnings.length > 40) console.log(`WARN … and ${warnings.length - 40} more texts still in English`);
if (problems.length) {
  for (const p of problems.slice(0, 200)) console.log(`✗ ${p}`);
  if (problems.length > 200) console.log(`✗ … and ${problems.length - 200} more`);
  console.log(`check-i18n: ${problems.length} problem(s) in ${live.length} language(s). The build stops here.`);
  process.exit(1);
}
console.log(`✓ check-i18n: ${live.length} language(s), ${files} file(s), ${warnings.length} warning(s)`);
