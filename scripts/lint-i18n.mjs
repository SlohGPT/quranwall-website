#!/usr/bin/env node
/**
 * No-price rule for translated text (src/data/i18n/<lang>/*.json). Version 1.0.0.
 *
 * The site never talks about price, subscription, trial or premium, and says "free to download" only at a
 * download point (button, card, hero, closing install card), never in prose. The English text is checked by
 * scripts/lint-facts.mjs with rules written for English. Translations are checked here, from word lists per
 * language (src/data/i18n/price-words.json), in two ways:
 *
 *  1. Files that mirror an English file key by key (ui, home, the tool pages, ...): a translated string may
 *     carry a free word or a price word only where its English string carries one of the same kind. The English
 *     text is the reviewed place list, so "free to download" can only appear at the download points it has.
 *  2. Guide pages (pillar-<id>.json, written per country): a sentence with a free or price word fails, unless it
 *     names another app and not ours (a fact about that app). The closing card (section type "cta") is no
 *     exception: the site prints the "free to download" line under it from ui.json, so its text carries none.
 *
 * Bible verses ({"$v": ...} objects and "verse" sections) are never checked: Scripture is quoted as it is.
 * No site names in this file: the language list, the word lists and the exceptions are data, so the same script
 * runs on every site.
 *
 *   node scripts/lint-i18n.mjs [--root <dir>] [--lang <code>]     exit 1 on a hit
 *   import { lintI18n } from './lint-i18n.mjs'                     → [{ id, file, where, text }]
 */
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const VERSION = '1.0.0';
const readJson = (p) => JSON.parse(readFileSync(p, 'utf-8'));

function matcher(spec, kind) {
  const edge = spec.edges === 'none' ? ['', ''] : ['(?<![\\p{L}\\p{N}])', '(?![\\p{L}\\p{N}])'];
  const build = (list, flags) => (list?.length ? new RegExp(`${edge[0]}(?:${list.join('|')})${edge[1]}`, flags) : null);
  const loose = build(spec[kind], 'iu');
  const cased = build(spec[`${kind}Cased`], 'u');
  return (text) => loose?.exec(text)?.[0] ?? cased?.exec(text)?.[0] ?? null;
}

// Sentence ends in every script; the pieces only need to be small enough to hold one claim.
const sentences = (text) => text.split(/(?<=[.!?。！？…])["'”»」』)]*\s*/u).filter((s) => s.trim() !== '');

/**
 * @param {string} root  project root (holds src/data/i18n)
 * @param {{ lang?: string }} [opts]
 * @returns {{ id: string, file: string, where: string, text: string }[]}
 */
export function lintI18n(root, opts = {}) {
  const dir = join(root, 'src/data/i18n');
  const wordsFile = join(dir, 'price-words.json');
  if (!existsSync(join(dir, 'languages.json')) || !existsSync(wordsFile)) return [];
  const { languages, defaultLang } = readJson(join(dir, 'languages.json'));
  const words = readJson(wordsFile);
  const base = words.languages[defaultLang];
  if (!base) throw new Error(`price-words.json has no word list for the default language "${defaultLang}"`);
  const enFree = matcher(base, 'free');
  const enPrice = matcher(base, 'price');
  const brand = new RegExp(words.brand, 'iu');
  const others = new RegExp(words.otherApps, 'iu');
  const allowed = (lang, file, text) =>
    (words.allow ?? []).some((a) => a.lang === lang && a.file === file && text.includes(a.contains));
  const hits = [];

  for (const lang of languages) {
    if (lang.code === defaultLang || (opts.lang && opts.lang !== lang.code)) continue;
    const langDir = join(dir, lang.code);
    if (!existsSync(langDir)) continue;
    const spec = words.languages[lang.code];
    if (!spec) {
      hits.push({ id: 'i18n-no-word-list', file: `${lang.code}/`, where: '', text: `price-words.json has no word list for "${lang.code}"` });
      continue;
    }
    const free = matcher(spec, 'free');
    const price = matcher(spec, 'price');
    const add = (id, name, where, text, word) => {
      if (allowed(lang.code, name, text)) return;
      hits.push({ id, file: `${lang.code}/${name}.json`, where, text: `"${word}": ${text.replace(/\s+/g, ' ').slice(0, 170)}` });
    };

    for (const file of readdirSync(langDir).filter((f) => f.endsWith('.json')).sort()) {
      const name = file.replace(/\.json$/, '');
      let data;
      try {
        data = readJson(join(langDir, file));
      } catch {
        continue; // not valid JSON: scripts/check-i18n.mjs reports it
      }
      const enPath = join(dir, defaultLang, file);

      if (existsSync(enPath)) {
        // 1. key-by-key files
        const walk = (tr, en, where, key) => {
          if (key.startsWith('$')) return;
          if (typeof tr === 'string') {
            const source = typeof en === 'string' ? en : '';
            const f = free(tr);
            if (f && !enFree(source)) add('i18n-free-word', name, where, tr, f);
            const p = price(tr);
            if (p && !enPrice(source)) add('i18n-price-word', name, where, tr, p);
          } else if (Array.isArray(tr)) {
            tr.forEach((x, i) => walk(x, Array.isArray(en) ? en[i] : undefined, `${where}[${i}]`, key));
          } else if (tr && typeof tr === 'object') {
            if (typeof tr.$v === 'string') return; // a Bible verse
            for (const [k, v] of Object.entries(tr)) walk(v, en && typeof en === 'object' ? en[k] : undefined, where ? `${where}.${k}` : k, k);
          }
        };
        walk(data, readJson(enPath), '', '');
        continue;
      }

      if (!name.startsWith('pillar-')) continue;
      // 2. guide pages
      const check = (text, where) => {
        if (typeof text !== 'string') return;
        for (const s of sentences(text)) {
          if (others.test(s) && !brand.test(s)) continue;
          const p = price(s);
          if (p) add('i18n-price-word', name, where, s, p);
          const f = free(s);
          if (f) add('i18n-free-word', name, where, s, f);
        }
      };
      for (const k of ['title', 'intro', 'metaTitle', 'metaDescription', 'howToName']) check(data[k], k);
      (Array.isArray(data.sections) ? data.sections : []).forEach((sec, i) => {
        if (!sec || sec.type === 'verse') return;
        for (const [k, v] of Object.entries(sec)) {
          if (k === 'type' || k === 'buttonUrl' || k.startsWith('$')) continue;
          for (const text of Array.isArray(v) ? v : [v]) check(text, `sections[${i}].${k}`);
        }
      });
    }
  }
  return hits;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const arg = (n) => (process.argv.includes(n) ? process.argv[process.argv.indexOf(n) + 1] : undefined);
  const root = arg('--root') ?? join(dirname(fileURLToPath(import.meta.url)), '..');
  const hits = lintI18n(root, { lang: arg('--lang') });
  for (const h of hits) console.log(`FAIL ${h.id}  ${h.file}  ${h.where}\n     ${h.text}`);
  console.log(`lint-i18n ${VERSION}: ${hits.length} hit(s)`);
  process.exit(hits.length ? 1 : 0);
}
