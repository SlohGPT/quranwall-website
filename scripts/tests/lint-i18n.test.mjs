// Tests of scripts/lint-i18n.mjs (no-price rule for translated text). Run: node --test scripts/tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { lintI18n } from '../lint-i18n.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const WORDS = readFileSync(join(HERE, '../../src/data/i18n/price-words.json'), 'utf-8');

/** A throw-away site: English files plus the given language files. */
function site(files, langs = ['es', 'de', 'ru', 'zh-hans', 'ko', 'pl', 'fr', 'pt', 'it']) {
  const root = mkdtempSync(join(tmpdir(), 'lint-i18n-'));
  const dir = join(root, 'src/data/i18n');
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'languages.json'), JSON.stringify({ defaultLang: 'en', languages: [{ code: 'en' }, ...langs.map((code) => ({ code }))] }));
  writeFileSync(join(dir, 'price-words.json'), WORDS);
  for (const [path, data] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), JSON.stringify(data));
  }
  return root;
}
const run = (files, langs) => {
  const root = site(files, langs);
  try {
    return lintI18n(root);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
};
const ids = (hits) => hits.map((h) => `${h.id} ${h.file} ${h.where}`);

test('a free word is allowed only where the English string has one', () => {
  const en = { install: { line: 'iPhone · Free to download' }, hero: { sub: 'Put a verse on your lock screen.' } };
  const ok = run({ 'en/ui.json': en, 'es/ui.json': { install: { line: 'iPhone · Descarga gratuita' }, hero: { sub: 'Pon un versículo en tu pantalla.' } } });
  assert.deepEqual(ok, []);
  const bad = run({ 'en/ui.json': en, 'es/ui.json': { install: { line: 'iPhone · Descarga gratuita' }, hero: { sub: 'Pon un versículo gratis en tu pantalla.' } } });
  assert.deepEqual(ids(bad), ['i18n-free-word es/ui.json hero.sub']);
});

test('a price word fails in every wave-1 language', () => {
  const en = { a: 'Open the app and pick a verse.' };
  const samples = {
    es: 'Con la suscripción eliges un versículo.',
    pt: 'Com a assinatura você escolhe um versículo.',
    fr: "Avec l'abonnement, choisissez un verset.",
    de: 'Mit dem Abo wählst du einen Vers.',
    it: "Con l'abbonamento scegli un versetto.",
    ru: 'С подпиской выберите стих.',
    'zh-hans': '订阅后选择一节经文。',
    pl: 'Z subskrypcją wybierasz werset.',
    ko: '구독하면 구절을 고를 수 있습니다.',
  };
  for (const [lang, text] of Object.entries(samples)) {
    const hits = run({ 'en/home.json': en, [`${lang}/home.json`]: { a: text } });
    assert.deepEqual(ids(hits), [`i18n-price-word ${lang}/home.json a`], lang);
  }
});

test('free words of every wave-1 language are known', () => {
  const en = { a: 'Open the app and pick a verse.' };
  const samples = { es: 'gratis', pt: 'grátis', fr: 'gratuit', de: 'kostenlos', it: 'gratuito', ru: 'бесплатно', 'zh-hans': '免费', pl: 'darmowy', ko: '무료' };
  for (const [lang, word] of Object.entries(samples)) {
    const hits = run({ 'en/home.json': en, [`${lang}/home.json`]: { a: `x ${word} y` } });
    assert.equal(hits.length, 1, lang);
    assert.equal(hits[0].id, 'i18n-free-word', lang);
  }
});

test('words inside other words and Bible verses are left alone', () => {
  const en = { a: 'Praise him.', v: { $v: '40:10:8', ref: 'Matthew 10:8', text: 'freely ye have received, freely give.' } };
  const hits = run({
    'en/home.json': en,
    'de/home.json': { a: 'Wir preisen ihn mit Lobpreis.', v: { $v: '40:10:8', ref: 'Matthäus 10,8', text: 'Umsonst habt ihr es empfangen, umsonst gebet es!' } },
    'pl/home.json': { a: 'Chwalcie go.', v: { $v: '40:10:8', ref: 'Mateusza 10:8', text: 'Darmo wzięliście, darmo dawajcie.' } },
    'ru/home.json': { a: 'Хвалите Его.', v: { $v: '40:10:8', ref: 'От Матфея 10:8', text: 'даром получили, даром давайте.' } },
  });
  assert.deepEqual(hits, []);
  const price = run({ 'en/home.json': { a: 'Praise him.' }, 'de/home.json': { a: 'Der Preis steht im App Store.' } });
  assert.deepEqual(ids(price), ['i18n-price-word de/home.json a']);
});

test('guide pages: another app may be free, ours may not, the closing card text carries no free word', () => {
  const pillar = (sections) => ({ title: 'T', intro: 'I', metaTitle: 'M', metaDescription: 'D', sections });
  const ok = run({
    'es/pillar-x.json': pillar([
      { type: 'list', items: ['**Lectura:** YouVersion (gratis), Olive Tree (más profundo).'] },
      { type: 'verse', $v: '40:10:8', reference: 'Mateo 10:8', text: 'de gracia recibisteis, dad de gracia.' },
      { type: 'cta', title: 'Tu versículo en la pantalla', description: 'El versículo que eliges, cada vez que miras el iPhone.', buttonText: 'Descargar', buttonUrl: 'https://apps.apple.com/es/app/id1' },
    ]),
  });
  assert.deepEqual(ok, []);
  const bad = run({
    'es/pillar-x.json': pillar([
      { type: 'paragraph', text: 'FaithWall es gratis y YouVersion también.' },
      { type: 'paragraph', text: 'Es una app gratuita. Elige un versículo.' },
      { type: 'cta', title: 'T', description: 'Con la suscripción ves más versículos.', buttonText: 'B', buttonUrl: 'u' },
      { type: 'cta', title: 'T', description: 'Descarga gratuita en el App Store.', buttonText: 'B', buttonUrl: 'u' },
    ]),
  });
  assert.deepEqual(ids(bad), [
    'i18n-free-word es/pillar-x.json sections[0].text',
    'i18n-free-word es/pillar-x.json sections[1].text',
    'i18n-price-word es/pillar-x.json sections[2].description',
    'i18n-free-word es/pillar-x.json sections[3].description',
  ]);
});

test('a language without a word list is reported', () => {
  const hits = run({ 'en/ui.json': { a: 'x' }, 'xx/ui.json': { a: 'x' } }, ['xx']);
  assert.deepEqual(ids(hits), ['i18n-no-word-list xx/ ']);
});
