import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as L from '../seo-lang.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const LANGS_FILE = path.join(here, 'fixtures', 'languages.json');
const langs = L.loadLanguages(LANGS_FILE);

const withTmp = (fn) => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'seo-lang-'));
  try {
    return fn(tmp);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
};

// ---------------------------------------------------------------- language list
test('version and the fixture list', () => {
  assert.match(L.VERSION, /^\d+\.\d+\.\d+$/);
  assert.equal(langs.defaultLang, 'en');
  assert.equal(langs.missing, false);
  assert.equal(langs.file, LANGS_FILE);
  assert.deepEqual(langs.languages.map((l) => l.code), ['en', 'es', 'pt', 'fr', 'de', 'it', 'ru', 'zh-hans', 'pl', 'ko']);
  assert.deepEqual(langs.translations, { maxPerDayPerLanguage: 1, maxPerDayAllLanguages: 9 });
});

test('loadLanguages: a missing file gives one default language and never throws', () => {
  const m = L.loadLanguages('/nonexistent/dir/languages.json');
  assert.equal(m.missing, true);
  assert.equal(m.file, null);
  assert.equal(m.defaultLang, 'en');
  assert.deepEqual(m.languages, [{ code: 'en', path: '', hreflang: 'en', htmlLang: 'en', wordSplit: 'space' }]);
  assert.deepEqual(m.translations, { maxPerDayPerLanguage: 1, maxPerDayAllLanguages: 0 });
  assert.deepEqual(L.noLanguages(), m);
  // every path is the default language then
  assert.equal(L.langOfPath('/es/blog/x', m).code, 'en');
  assert.equal(L.stripLangPath('/es/blog/x', m), '/es/blog/x');
});

test('loadLanguages: defaults, relative paths, and broken files', () =>
  withTmp((tmp) => {
    const write = (name, data) => {
      const f = path.join(tmp, name);
      fs.mkdirSync(path.dirname(f), { recursive: true });
      fs.writeFileSync(f, typeof data === 'string' ? data : JSON.stringify(data));
      return f;
    };
    // filled-in defaults: hreflang = code, htmlLang = hreflang, wordSplit by language, caps
    const f = write('a.json', { languages: [{ code: 'en', path: '' }, { code: 'ja', path: 'ja/' }, { code: 'pt', path: '/pt', hreflang: 'pt-BR' }, { code: 'th', path: '/th', wordSplit: 'space' }] });
    const a = L.loadLanguages(f);
    assert.equal(a.defaultLang, 'en');
    assert.deepEqual(a.languages[1], { code: 'ja', path: '/ja', hreflang: 'ja', htmlLang: 'ja', wordSplit: 'segmenter' });
    assert.deepEqual(a.languages[2], { code: 'pt', path: '/pt', hreflang: 'pt-BR', htmlLang: 'pt-BR', wordSplit: 'space' });
    assert.equal(a.languages[3].wordSplit, 'space');
    assert.deepEqual(a.translations, { maxPerDayPerLanguage: 1, maxPerDayAllLanguages: 3 });
    // extra keys of an entry are kept, caps are read
    const b = L.loadLanguages(write('b.json', { defaultLang: 'de', translations: { maxPerDayPerLanguage: 2, maxPerDayAllLanguages: 0 }, languages: [{ code: 'de', path: '', name: 'Deutsch' }, { code: 'en', path: '/en' }] }));
    assert.equal(b.defaultLang, 'de');
    assert.equal(b.languages[0].name, 'Deutsch');
    assert.deepEqual(b.translations, { maxPerDayPerLanguage: 2, maxPerDayAllLanguages: 0 });
    assert.equal(L.langOfPath('/blog/x', b).code, 'de');
    assert.equal(L.langOfPath('/en/blog/x', b).code, 'en');
    // a relative path is read under cwd
    write('src/data/i18n/languages.json', { languages: [{ code: 'en', path: '' }, { code: 'fr', path: '/fr' }] });
    assert.deepEqual(L.loadLanguages(undefined, tmp).languages.map((l) => l.code), ['en', 'fr']);
    // broken files throw
    assert.throws(() => L.loadLanguages(write('bad1.json', '{ nope')), /not valid JSON/);
    assert.throws(() => L.loadLanguages(write('bad2.json', { languages: [] })), /non-empty/);
    assert.throws(() => L.loadLanguages(write('bad3.json', { languages: [{ path: '' }] })), /needs a code/);
    assert.throws(() => L.loadLanguages(write('bad4.json', { languages: [{ code: 'en', path: '' }, { code: 'EN', path: '/en' }] })), /twice/);
    assert.throws(() => L.loadLanguages(write('bad5.json', { languages: [{ code: 'en', path: '' }, { code: 'es', path: '/x' }, { code: 'fr', path: '/x/' }] })), /twice/);
    assert.throws(() => L.loadLanguages(write('bad6.json', { defaultLang: 'it', languages: [{ code: 'en', path: '' }] })), /defaultLang/);
  }));

test('langOfPath and stripLangPath: whole-segment prefix, any case, URLs and paths', () => {
  assert.equal(L.langOfPath('/es/blog/x', langs).code, 'es');
  assert.equal(L.langOfPath('/es', langs).code, 'es');
  assert.equal(L.langOfPath('/es/', langs).code, 'es');
  assert.equal(L.langOfPath('/ES/blog', langs).code, 'es');
  assert.equal(L.langOfPath('/especial/x', langs).code, 'en');
  assert.equal(L.langOfPath('/blog/es/x', langs).code, 'en');
  assert.equal(L.langOfPath('/', langs).code, 'en');
  assert.equal(L.langOfPath('https://e.com/zh-hans/blog/x?a=1#b', langs).code, 'zh-hans');
  assert.equal(L.langOfPath('/zh-Hans', langs).htmlLang, 'zh-Hans');
  assert.equal(L.langOfPath('/pt/x', langs.languages).code, 'pt');
  assert.equal(L.langOfPath('/x', langs.languages).code, 'en');
  assert.equal(L.stripLangPath('/es/blog/x', langs), '/blog/x');
  assert.equal(L.stripLangPath('/es', langs), '/');
  assert.equal(L.stripLangPath('/es/', langs), '/');
  assert.equal(L.stripLangPath('/blog/x', langs), '/blog/x');
  assert.equal(L.stripLangPath('/especial', langs), '/especial');
  assert.equal(L.stripLangPath('https://e.com/pt/blog/x?a=1', langs), '/blog/x');
  // the longest prefix wins
  const two = [{ code: 'en', path: '' }, { code: 'zh', path: '/zh' }, { code: 'zh-tw', path: '/zh/tw' }];
  assert.equal(L.langOfPath('/zh/tw/blog', two).code, 'zh-tw');
  assert.equal(L.langOfPath('/zh/blog', two).code, 'zh');
  assert.equal(L.stripLangPath('/zh/tw/blog', two), '/blog');
});

test('baseLang and scriptOf', () => {
  assert.equal(L.baseLang('zh-Hans'), 'zh');
  assert.equal(L.baseLang('pt-BR'), 'pt');
  assert.equal(L.baseLang('en_US'), 'en');
  assert.equal(L.baseLang(undefined), '');
  assert.equal(L.scriptOf('ru'), 'cyrillic');
  assert.equal(L.scriptOf('zh-hans'), 'han');
  assert.equal(L.scriptOf('ko'), 'hangul');
  assert.equal(L.scriptOf('ja'), 'kana');
  assert.equal(L.scriptOf('ar'), 'arabic');
  assert.equal(L.scriptOf('hi'), 'devanagari');
  assert.equal(L.scriptOf('es'), 'latin');
  assert.equal(L.scriptOf('pl'), 'latin');
  assert.equal(L.scriptOf('xx'), 'latin');
});

// ---------------------------------------------------------------- stopwords
test('stopwords: every listed language has a list with its common function words', () => {
  const all = 'es pt fr de it ru zh pl ko ja nl sv hi ar id tr vi th ms he el cs da fi hr hu no ro sk uk ur bn fa ca tl en'.split(' ');
  for (const code of all) assert.ok(L.stopwords(code).size >= 25, `${code}: ${L.stopwords(code).size}`);
  const samples = {
    es: ['para', 'que', 'los', 'está'], pt: ['para', 'não', 'você'], fr: ['pour', 'les', 'est'], de: ['und', 'der', 'für'], it: ['per', 'che', 'della'],
    ru: ['и', 'для', 'что'], zh: ['的', '是', '在'], pl: ['się', 'jest', 'dla'], ko: ['대한', '있는'], ja: ['の', 'です'], nl: ['het', 'voor'], sv: ['och', 'för'],
    ar: ['في', 'من'], tr: ['ve', 'için'], en: ['the', 'and', 'with'],
  };
  for (const [code, list] of Object.entries(samples)) for (const w of list) assert.ok(L.stopwords(code).has(w), `${code}: ${w}`);
  // the folded form is in the set too, so lookups work before and after folding
  assert.ok(L.stopwords('es').has('esta'));
  assert.ok(L.stopwords('pt').has('nao'));
  assert.ok(L.stopwords('de').has('fur'));
  // by base language; regional codes and aliases share a list
  assert.equal(L.stopwords('pt-BR'), L.stopwords('pt'));
  assert.equal(L.stopwords('zh-Hans'), L.stopwords('zh'));
  assert.ok(L.stopwords('nb').has('og') && L.stopwords('nn').has('og') && L.stopwords('no').has('og'));
  assert.equal(L.stopwords('xx').size, 0);
  assert.equal(L.stopwords(undefined).size, 0);
  // content words are not stopwords
  for (const [code, w] of [['es', 'biblia'], ['de', 'bibel'], ['ru', 'библия'], ['zh', '圣经'], ['ko', '성경'], ['pl', 'biblia']]) assert.ok(!L.stopwords(code).has(w), `${code}: ${w}`);
});

// ---------------------------------------------------------------- fold and stem
test('fold: accents off for Latin, Greek, Russian yo; marks kept where they carry meaning', () => {
  assert.equal(L.fold('versículo', 'es'), 'versiculo');
  assert.equal(L.fold('café', 'fr'), 'cafe');
  assert.equal(L.fold('Straße', 'de'), 'Strasse');
  assert.equal(L.fold('niepokój', 'pl'), 'niepokoj');
  assert.equal(L.fold('ёлка', 'ru'), 'елка');
  assert.equal(L.fold('성경', 'ko'), '성경');
  assert.equal(L.fold('圣经', 'zh-hans'), '圣经');
  assert.equal(L.fold('बाइबिल', 'hi'), 'बाइबिल');
  assert.equal(L.fold('Kinh Thánh', 'vi'), 'Kinh Thánh');
});

test('stem: singular and plural meet, short words stay whole', () => {
  const same = (code, ...forms) => {
    const stems = forms.map((f) => L.stem(f, code));
    assert.equal(new Set(stems).size, 1, `${code}: ${forms.join(', ')} -> ${stems.join(', ')}`);
  };
  same('es', 'versículo', 'versículos');
  same('es', 'oración', 'oraciones');
  same('pt', 'versículo', 'versículos');
  same('fr', 'verset', 'versets');
  same('it', 'versetto', 'versetti');
  same('de', 'bibelvers', 'bibelverse', 'bibelversen');
  same('ru', 'стих', 'стихи', 'стихов');
  same('pl', 'werset', 'wersety', 'wersetów');
  same('nl', 'bijbelvers', 'bijbelverzen');
  same('sv', 'bibelvers', 'bibelverser', 'bibelverserna');
  // roots that end in s keep it
  assert.equal(L.stem('bibelvers', 'de'), 'bibelvers');
  assert.equal(L.stem('vers', 'sv'), 'vers');
  // short words are left alone
  assert.equal(L.stem('dios', 'es'), 'dios');
  assert.equal(L.stem('paz', 'es'), 'paz');
  assert.equal(L.stem('бог', 'ru'), 'бог');
  // languages without rules: folded only
  assert.equal(L.stem('성경을', 'ko'), '성경을');
  assert.equal(L.stem('圣经', 'zh-hans'), '圣经');
  assert.equal(L.stem('verses', 'en'), 'verses');
  assert.equal(L.stem('kitaplar', 'tr'), 'kitaplar');
  // different words stay different
  assert.notEqual(L.stem('esperanza', 'es'), L.stem('espera', 'es'));
});

// ---------------------------------------------------------------- words and tokens
test('words: lower-case, split on spaces and punctuation, digits kept', () => {
  assert.deepEqual(L.words('¡Hola, Mundo! Salmo 23:4', 'es'), ['hola', 'mundo', 'salmo', '23', '4']);
  assert.deepEqual(L.words("L'anxiété, c'est fini.", 'fr'), ['l', 'anxiété', 'c', 'est', 'fini']);
  assert.deepEqual(L.words('Лучшие стихи — о мире', 'ru'), ['лучшие', 'стихи', 'о', 'мире']);
  assert.deepEqual(L.words('불안에 대한 성경 구절', 'ko'), ['불안에', '대한', '성경', '구절']);
  assert.deepEqual(L.words('', 'es'), []);
  assert.deepEqual(L.words(null, 'es'), []);
  // Turkish dotted and dotless i
  assert.deepEqual(L.words('İncil IŞIK', 'tr'), ['incil', 'ışık']);
  // combining marks stay inside the word
  assert.equal(L.words('बाइबिल की आयतें', 'hi').length, 3);
});

test('words: zh, ja and th are split by the segmenter', () => {
  const zh = L.words('关于焦虑的最佳圣经经文。', 'zh-hans', { wordSplit: 'segmenter' });
  assert.ok(zh.length >= 4, zh.join('|'));
  assert.ok(zh.includes('圣经'));
  assert.ok(!zh.includes('。'));
  // the language decides when no wordSplit is given
  assert.deepEqual(L.words('关于焦虑的最佳圣经经文。', 'zh-hans'), zh);
  assert.ok(L.words('聖書の言葉をロック画面に表示する', 'ja').length >= 5);
  assert.ok(L.words('ข้อพระคัมภีร์สำหรับหน้าจอล็อก', 'th').length >= 3);
  // wordSplit: 'space' is honoured even for Chinese: one run stays one word
  assert.equal(L.words('关于焦虑的最佳圣经经文', 'zh-hans', { wordSplit: 'space' }).length, 1);
  // Latin words inside Chinese text are kept whole
  assert.ok(L.words('在 iPhone 上显示经文', 'zh-hans').includes('iphone'));
});

test('tokens: stopwords out, folded, stemmed', () => {
  assert.deepEqual(L.tokens('Los mejores versículos de la Biblia para la ansiedad', 'es'), ['mejor', 'versicul', 'bibli', 'ansiedad']);
  assert.deepEqual(L.tokens('Die besten Bibelverse gegen Angst und Sorgen', 'de'), ['best', 'bibelvers', 'angst', 'sorg']);
  assert.deepEqual(L.tokens('Лучшие стихи из Библии о тревоге и страхе', 'ru'), ['лучш', 'стих', 'библ', 'тревог', 'страх']);
  assert.deepEqual(L.tokens('关于焦虑的最佳圣经经文', 'zh-hans', { wordSplit: 'segmenter' }), ['焦虑', '最佳', '圣经', '经文']);
  assert.deepEqual(L.tokens('불안에 대한 최고의 성경 구절', 'ko'), ['불안에', '최고의', '성경', '구절']);
  // singular and plural phrasings give the same tokens
  assert.deepEqual(L.tokens('versículo de la biblia', 'es'), L.tokens('versículos de las biblias', 'es'));
  assert.deepEqual(L.tokens('verset de la bible', 'fr'), L.tokens('versets de la bible', 'fr'));
  // accented and unaccented spellings meet
  assert.deepEqual(L.tokens('oracion de la manana', 'es'), L.tokens('oración de la mañana', 'es'));
  // unknown language: words, lower-cased, nothing removed
  assert.deepEqual(L.tokens('Foo the Bar', 'xx'), ['foo', 'the', 'bar']);
});
