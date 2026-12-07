import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as K from '../keyword-research.mjs';
import { loadLanguages, noLanguages } from '../seo-lang.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const LANGS = loadLanguages(path.join(here, 'fixtures', 'languages.json'));
const TODAY = '2026-12-07';

// A config in the shape every site uses. Markets: one default-language market, two Spanish ones, one Chinese.
const config = (priv = '/nonexistent/kw', over = {}) => ({
  engine_min_version: '1.3.0',
  site: 'example.test',
  origin: 'https://example.test',
  private_dir: priv,
  clusters_file: 'clusters.json',
  public_docs_dir: 'docs/kw',
  gsc: { property: 'sc-domain:example.test', regex_families: [{ id: 'widget', pattern: 'widget' }] },
  autocomplete: {
    daily_cap: 5,
    markets: [
      { id: 'us', hl: 'en', gl: 'us', cap: 2 },
      { id: 'es', hl: 'es', gl: 'es', cap: 1 },
      { id: 'mx', hl: 'es-419', gl: 'mx', lang: 'es', cap: 1 },
      { id: 'cn', hl: 'zh-CN', gl: 'cn', lang: 'zh-hans', cap: 1 },
    ],
    modifiers: ['for'],
  },
  seeds: [
    { seed: 'bible verse' },
    { seed: 'versículos bíblicos', lang: 'es' },
    { seed: '圣经经文', lang: 'zh-hans' },
    { seed: 'salmos', market: 'mx', lang: 'es' },
    { seed: 'psalm', market: 'us' },
  ],
  intent_rules: [
    { intent: 'navigational', pattern: '\\bexample\\b' },
    { intent: 'question', pattern: '^(what|how|why)\\b' },
  ],
  geo: { paths: ['/'], search_bots: ['Searchy'], training_bots: ['Trainy'], user_agents: { Searchy: 'Searchy/1.0', Trainy: 'Trainy/1.0' } },
  ...over,
});

const captureLog = async (fn) => {
  const lines = [];
  const orig = console.log;
  console.log = (...a) => lines.push(a.join(' '));
  try {
    return { code: await fn(), lines };
  } finally {
    console.log = orig;
  }
};

test('version, help and the --lang flag', async () => {
  assert.equal(K.ENGINE_VERSION, '1.3.0');
  const v = await captureLog(() => K.main(['--version']));
  assert.deepEqual([v.code, v.lines], [0, ['1.3.0']]);
  const h = await captureLog(() => K.main(['help']));
  assert.equal(h.code, 0);
  assert.match(h.lines.join('\n'), /keyword-research 1\.3\.0/);
  assert.match(h.lines.join('\n'), /--lang code/);
  assert.deepEqual(K.parseArgs(['expand', 'a seed', '--lang', 'es']).flags, { lang: 'es' });
  assert.throws(() => K.parseArgs(['expand', '--lang']), /needs a value/);
});

test('the built-in self-test still passes (offline, mock server only)', async () => {
  const lines = [];
  assert.equal(await K.runSelfTest((s) => lines.push(s)), 0);
  assert.match(lines.at(-1), /^self-test: (\d+)\/\1 passed$/);
});

test('tokenSet: the default language is tokenized as before; other languages by their own rules', () => {
  // 1.2.0 behaviour: English stopwords out, a final s dropped, accents kept
  assert.deepEqual([...K.tokenSet('The Bible verses for anxiety')], ['bible', 'verse', 'anxiety']);
  assert.deepEqual([...K.tokenSet('versículos de la biblia')], ['versículo', 'de', 'la', 'biblia']);
  assert.deepEqual([...K.tokenSet('the of and')], ['the', 'of', 'and']);
  assert.deepEqual([...K.tokenSet('the bible app', ['Bible'])], ['app']);
  assert.deepEqual(K.tokenSet('bible verses', [], undefined), K.tokenSet('bible verses'));
  // Spanish: own stopwords, folded accents, light stems
  assert.deepEqual([...K.tokenSet('Los versículos de la Biblia', [], 'es')], ['versicul', 'bibli']);
  assert.deepEqual(K.tokenSet('oraciones para la mañana', [], 'es'), K.tokenSet('oración de la manana', [], 'es'));
  // the English list is not applied to another language ("an" is a year in French)
  assert.ok(K.tokenSet('bonne an', [], 'fr').has('an'));
  // the site's extra stopwords still are
  assert.deepEqual([...K.tokenSet('examplebrand versículos', ['ExampleBrand'], 'es')], ['versicul']);
  // only stopwords: the words are kept, so such queries do not all collapse together
  assert.ok(K.tokenSet('de la', [], 'es').size > 0);
  // Chinese, Japanese and Thai are split by the segmenter
  const zh = K.tokenSet('关于焦虑的圣经经文', [], 'zh-hans');
  assert.ok(zh.has('圣经') && zh.has('焦虑') && !zh.has('的'), [...zh].join('|'));
  assert.ok(K.tokenSet('聖書の言葉をロック画面に', [], 'ja').size >= 3);
  // Korean and Russian
  assert.deepEqual([...K.tokenSet('불안에 대한 성경 구절', [], 'ko')], ['불안에', '성경', '구절']);
  assert.deepEqual(K.tokenSet('стихи из библии', [], 'ru'), K.tokenSet('стих библия', [], 'ru'));
});

test('tokenLang and marketLang', () => {
  assert.equal(K.marketLang({ hl: 'en' }), 'en');
  assert.equal(K.marketLang({ hl: 'zh-CN', lang: 'zh-hans' }), 'zh-hans');
  assert.equal(K.marketLang(undefined), null);
  // the default language (and its regional forms) is "no language": the old tokenizer
  assert.equal(K.tokenLang('en', LANGS), undefined);
  assert.equal(K.tokenLang('en-GB', LANGS), undefined);
  assert.equal(K.tokenLang(undefined, LANGS), undefined);
  assert.equal(K.tokenLang('en'), undefined);
  // codes are written as the language list writes them
  assert.equal(K.tokenLang('es', LANGS), 'es');
  assert.equal(K.tokenLang('pt-BR', LANGS), 'pt');
  assert.equal(K.tokenLang('zh-CN', LANGS), 'zh-hans');
  assert.equal(K.tokenLang('ZH-Hans', LANGS), 'zh-hans');
  // not in the list, or no list: the code itself
  assert.equal(K.tokenLang('tr', LANGS), 'tr');
  assert.equal(K.tokenLang('es-419'), 'es-419');
  assert.equal(K.tokenLang('tr', noLanguages()), 'tr');
  // another default language
  assert.equal(K.tokenLang('de', { defaultLang: 'de', languages: [] }), undefined);
  assert.equal(K.tokenLang('en', { defaultLang: 'de', languages: [] }), 'en');
});

test('leaderCluster: never merges two languages, and clusters each language by its own words', () => {
  const q = (text, weight, lang) => ({ q: text, weight, lang });
  // the same words in three languages: three clusters
  const same = K.leaderCluster([q('psalm 23', 9), q('psalm 23', 8, 'es'), q('psalm 23', 7, 'pl'), q('psalm 23 kjv', 6), q('psalm 23 online', 5, 'es')]);
  assert.deepEqual(same.map((c) => [c.leader.lang ?? '', c.members.map((m) => m.q)]), [
    ['', ['psalm 23', 'psalm 23 kjv']],
    ['es', ['psalm 23', 'psalm 23 online']],
    ['pl', ['psalm 23']],
  ]);
  // regional codes of one language share a cluster
  assert.equal(K.leaderCluster([q('salmo 23', 2, 'es'), q('salmo 23', 1, 'es-419')]).length, 1);
  // Spanish plural, accent and stopword variants meet; with the default tokenizer they would not
  const es = ['oraciones para la mañana', 'oración de la mañana', 'oracion mañana'];
  assert.equal(K.leaderCluster(es.map((t, i) => q(t, 9 - i, 'es'))).length, 1);
  assert.equal(K.leaderCluster(es.map((t, i) => q(t, 9 - i))).length, 3);
  // Chinese: the segmenter finds the shared words; an unrelated query stays apart
  const zh = K.leaderCluster([q('焦虑的圣经经文', 3, 'zh-hans'), q('关于焦虑的圣经经文', 2, 'zh-hans'), q('今天天气怎么样', 1, 'zh-hans')]);
  assert.deepEqual(zh.map((c) => c.members.length), [2, 1]);
  // items without a language: the same result as before, whatever else is in the list
  const en = [q('bible verses for anxiety', 5), q('bible verse anxiety', 4), q('lock screen widget', 3)];
  const alone = K.leaderCluster(en).map((c) => c.members.map((m) => m.q));
  const mixed = K.leaderCluster([...en, q('versículos para la ansiedad', 9, 'es')]).filter((c) => !c.leader.lang).map((c) => c.members.map((m) => m.q));
  assert.deepEqual(mixed, alone);
});

test('validateConfig: new optional keys pass, today\'s shape passes, mismatches are named', () => {
  assert.deepEqual(K.validateConfig(config()), { problems: [], warnings: [] });
  // today's shape: one market, seeds without a language
  const old = config('/x', { autocomplete: { daily_cap: 15, markets: [{ id: 'us', hl: 'en', gl: 'us', cap: 15 }], modifiers: ['for'] }, seeds: [{ seed: 'a' }, { seed: 'b', market: 'us' }] });
  assert.deepEqual(K.validateConfig(old), { problems: [], warnings: [] });
  const problems = (over) => K.validateConfig(config('/x', over)).problems;
  const base = config().autocomplete;
  // the caps still sum to at most daily_cap, one total for every market
  assert.match(problems({ autocomplete: { ...base, markets: [...base.markets, { id: 'kr', hl: 'ko', gl: 'kr', cap: 1 }] } }).join('|'), /caps sum to 6, above daily_cap 5/);
  assert.match(problems({ autocomplete: { ...base, markets: [{ id: 'us', hl: 'en', gl: 'us', cap: 1, lang: 'not a code' }] } }).join('|'), /markets\[0\]\.lang/);
  assert.match(problems({ seeds: [{ seed: 'x', lang: 12 }] }).join('|'), /seeds\[0\]\.lang/);
  assert.match(problems({ seeds: [{ seed: 'x', market: 'us', lang: 'es' }] }).join('|'), /seeds\[0\]: lang "es" does not match the language of market "us"/);
  assert.match(problems({ seeds: [{ seed: 'x', market: 'nope', lang: 'es' }] }).join('|'), /unknown market "nope"/);
  // a regional code of the market's language is the same language
  assert.deepEqual(problems({ seeds: [{ seed: 'x', market: 'cn', lang: 'zh-CN' }, { seed: 'y', market: 'mx', lang: 'es-MX' }] }), []);
  // a language no market serves: a warning, the seed is never sent
  const w = K.validateConfig(config('/x', { seeds: [{ seed: 'x', lang: 'ko' }] }));
  assert.deepEqual(w.problems, []);
  assert.match(w.warnings.join('|'), /no market has the language "ko"/);
});

test('collectSeeds: a seed with a language goes to that language\'s markets, one without to the default market', () => {
  const cfg = config();
  const list = (opts) => K.collectSeeds(cfg, opts).map((it) => `${it.seed} | ${it.market.id}`);
  assert.deepEqual(list({ fromConfig: true }), ['bible verse | us', 'versículos bíblicos | es', 'versículos bíblicos | mx', '圣经经文 | cn', 'salmos | mx', 'psalm | us']);
  // modifiers are the default language's words: only seeds without a language get them
  assert.deepEqual(list({ fromConfig: true, modifiers: true }), [
    'bible verse | us', 'bible verse for | us', 'versículos bíblicos | es', 'versículos bíblicos | mx', '圣经经文 | cn', 'salmos | mx', 'psalm | us', 'psalm for | us',
  ]);
  // command-line seeds: the default market, --market, or every market of --lang
  assert.deepEqual(list({ seeds: ['a seed'] }), ['a seed | us']);
  assert.deepEqual(list({ seeds: ['a seed'], market: 'mx' }), ['a seed | mx']);
  assert.deepEqual(list({ seeds: ['una semilla'], lang: 'es' }), ['una semilla | es', 'una semilla | mx']);
  assert.deepEqual(list({ seeds: ['una semilla'], lang: 'es', market: 'mx', modifiers: true }), ['una semilla | mx']);
  assert.deepEqual(list({ seeds: ['种子'], lang: 'zh-CN' }), ['种子 | cn']);
  assert.deepEqual(K.collectSeeds(cfg, { file: 'f.txt', lang: 'es' }, () => 'uno\n# note\ndos\n').map((it) => `${it.seed} | ${it.market.id}`), ['uno | es', 'uno | mx', 'dos | es', 'dos | mx']);
  assert.throws(() => K.collectSeeds(cfg, { seeds: ['x'], lang: 'ko' }), /no market has the language "ko"/);
  assert.throws(() => K.collectSeeds(cfg, { seeds: ['x'], lang: 'es', market: 'us' }), /does not match the language of market "us"/);
  // --market stays only a default: seeds with a language or a market of their own ignore it
  assert.deepEqual(list({ fromConfig: true, market: 'es' }), ['bible verse | es', 'versículos bíblicos | es', 'versículos bíblicos | mx', '圣经经文 | cn', 'salmos | mx', 'psalm | us']);
  // a seed whose language no market serves is not sent anywhere
  assert.deepEqual(K.collectSeeds(config('/x', { seeds: [{ seed: 'x', lang: 'ko' }, { seed: 'y' }] }), { fromConfig: true }).map((it) => it.seed), ['y']);
  // today's shape: every seed to the one market, with modifiers
  const old = config('/x', { autocomplete: { daily_cap: 15, markets: [{ id: 'us', hl: 'en', gl: 'us', cap: 15 }], modifiers: ['for'] }, seeds: [{ seed: 'a' }, { seed: 'b' }] });
  assert.deepEqual(K.collectSeeds(old, { fromConfig: true, modifiers: true }).map((it) => `${it.seed} | ${it.market.id}`), ['a | us', 'a for | us', 'b | us', 'b for | us']);
});

// ---------------------------------------------------------------- analyse
const row = (query, impressions, page, position = 8) => ({ query, impressions, page, position });
const input = (rows) => ({
  dateRows: [],
  queryRows: rows.map((r) => ({ keys: [r.query], impressions: r.impressions, clicks: 0, position: r.position })),
  pageQueryRows: rows.filter((r) => r.page).map((r) => ({ keys: [`https://example.test${r.page}`, r.query], impressions: r.impressions, clicks: 0, position: r.position })),
  familyRows: {},
});
const ROWS = [
  row('morning prayer', 60, '/blog/morning-prayer'),
  row('oraciones para la mañana', 50, '/es/blog/oracion-de-la-manana'),
  row('oración de la mañana', 40, '/es/blog/oracion-de-la-manana'),
  row('psalm 23 kjv', 35, '/blog/psalm-23'),
  row('psalm 23', 30, '/es/blog/salmo-23'),
  row('关于焦虑的圣经经文', 25, '/zh-hans/blog/jiaolv'),
  row('焦虑的圣经经文', 20, '/zh-hans/blog/jiaolv'),
  row('prayer times', 15, null),
];

test('analyse: a query has the language of its main page; clusters stay inside one language', () => {
  const cfg = config();
  const a = K.analyse(input(ROWS), cfg, new Map(), LANGS);
  const langOf = Object.fromEntries(a.queries.map((q) => [q.query, q.lang ?? null]));
  assert.deepEqual(langOf, {
    'morning prayer': null,
    'oraciones para la mañana': 'es',
    'oración de la mañana': 'es',
    'psalm 23 kjv': null,
    'psalm 23': 'es',
    '关于焦虑的圣经经文': 'zh-hans',
    '焦虑的圣经经文': 'zh-hans',
    'prayer times': null,
  });
  const cl = a.clusters.map((c) => [c.lang ?? null, c.id, c.members.map((m) => m.query)]);
  assert.deepEqual(cl, [
    ['es', 'es-oraciones-para-la-manana', ['oraciones para la mañana', 'oración de la mañana']],
    [null, 'morning-prayer', ['morning prayer']],
    ['zh-hans', 'zh-hans', ['关于焦虑的圣经经文', '焦虑的圣经经文']],
    [null, 'psalm-23-kjv', ['psalm 23 kjv']],
    ['es', 'es-psalm-23', ['psalm 23']],
    [null, 'prayer-times', ['prayer times']],
  ]);
  // a short head in another language is not called a follow-up fragment for missing the site's families
  const byId = Object.fromEntries(a.clusters.map((c) => [c.id, c]));
  assert.equal(byId['es-psalm-23'].suggested_decision, 'ctr-fix');
  assert.equal(byId['prayer-times'].suggested_decision, 'monitor');

  // the draft is schema-valid, carries the language, and a translated post is a blog page
  const draft = K.buildDraft(a, { config: cfg, today: TODAY, end: '2026-12-04', langs: LANGS });
  const v = K.validateClusters(draft, { config: cfg, today: TODAY });
  assert.deepEqual(v.fails, []);
  const d = Object.fromEntries(draft.clusters.map((c) => [c.id, c]));
  assert.equal(d['es-oraciones-para-la-manana'].lang, 'es');
  assert.equal(d['es-oraciones-para-la-manana'].content_type, 'blog');
  assert.equal(d['es-oraciones-para-la-manana'].target_url, '/es/blog/oracion-de-la-manana');
  assert.equal(d['zh-hans'].lang, 'zh-hans');
  assert.ok(!('lang' in d['morning-prayer']));
  // a bad lang in the public file fails the schema
  const bad = structuredClone(draft);
  bad.clusters[0].lang = 'not a code';
  assert.match(K.validateClusters(bad, { config: cfg, today: TODAY }).fails.map((f) => f.path).join('|'), /clusters\[0\]\.lang/);
});

test('analyse: without a language list, or with no translated pages, nothing changes', () => {
  const cfg = config();
  const plain = K.analyse(input(ROWS), cfg, new Map());
  // no language list: paths are just paths, the two psalm queries share a cluster, nothing carries lang
  assert.ok(!JSON.stringify(plain).includes('"lang"'));
  assert.ok(plain.clusters.some((c) => c.members.length === 2 && c.members.some((m) => m.query === 'psalm 23') && c.members.some((m) => m.query === 'psalm 23 kjv')));
  assert.deepEqual(K.analyse(input(ROWS), cfg, new Map(), noLanguages()), plain);
  assert.deepEqual(K.analyse(input(ROWS), cfg, new Map(), null), plain);
  // a language list, but every page is a default-language page: the same analysis and the same draft
  const english = ROWS.map((r) => ({ ...r, page: r.page ? r.page.replace(/^\/(es|zh-hans)\//, '/') : r.page }));
  const a1 = K.analyse(input(english), cfg, new Map());
  const a2 = K.analyse(input(english), cfg, new Map(), LANGS);
  assert.deepEqual(a2, a1);
  assert.equal(JSON.stringify(a2), JSON.stringify(a1));
  const args = { config: cfg, today: TODAY, end: '2026-12-04' };
  assert.equal(JSON.stringify(K.buildDraft(a2, { ...args, langs: LANGS })), JSON.stringify(K.buildDraft(a1, args)));
});

test('page kinds and content types see through a language prefix only with a language list', () => {
  assert.equal(K.pageKind('/es/blog/a', new Set(), LANGS), 'blog');
  assert.equal(K.pageKind('/es', new Set(), LANGS), 'home');
  assert.equal(K.pageKind('/es/about', new Set(), LANGS), 'page');
  assert.equal(K.pageKind('/es/blog/a', new Set()), 'page');
  assert.equal(K.pageKind('/es/blog/a', new Set(), noLanguages()), 'page');
  assert.equal(K.pageKind('/blog/a', new Set(), LANGS), 'blog');
  assert.equal(K.contentTypeFor('refresh', '/es/blog/a', {}, LANGS), 'blog');
  assert.equal(K.contentTypeFor('refresh', '/es/blog/a', {}), 'money-page');
  // two Spanish posts that share a query are still a prune-merge pair
  const pg = (p, share, position) => ({ path: p, share, position });
  assert.equal(K.suggestDecision({ head: 'x y z', intent: 'informational', pages: [pg('/es/blog/a', 0.5, 8), pg('/es/blog/b', 0.5, 9)], position: 8, lang: 'es' }, new Map(), {}, LANGS).decision, 'prune-merge');
  assert.equal(K.suggestDecision({ head: 'x y z', intent: 'informational', pages: [pg('/es/blog/a', 0.5, 8), pg('/es', 0.5, 9)], position: 8, lang: 'es' }, new Map(), {}, LANGS).decision, 'new-post');
});

// ---------------------------------------------------------------- expand (no network: a fake fetch)
const SUGGESTIONS = {
  'en|us|bible verse': ['bible verses about love', 'bible verse about love', 'psalm 23 kjv'],
  'en|us|bible verse for': ['lock screen widget'],
  'es|es|versículos bíblicos': ['versículos bíblicos de amor', 'versículos bíblicos del amor', 'psalm 23'],
  'es-419|mx|versículos bíblicos': ['versiculo biblico amor'],
  'zh-CN|cn|圣经经文': ['关于爱的圣经经文', '爱的圣经经文'],
};

test('expand: markets by language, one total daily cap, suggestions clustered and matched inside their language', async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'kw-lang-'));
  try {
    const priv = path.join(tmp, 'kw');
    const cfg = config(priv);
    const calls = [];
    const fetchImpl = async (url) => {
      const u = new URL(url);
      const key = `${u.searchParams.get('hl')}|${u.searchParams.get('gl')}|${u.searchParams.get('q')}`;
      calls.push(key);
      assert.equal(u.hostname, 'suggest.invalid');
      const body = JSON.stringify([u.searchParams.get('q'), SUGGESTIONS[key] ?? []]);
      return { status: 200, headers: { get: () => 'application/json; charset=UTF-8' }, arrayBuffer: async () => new TextEncoder().encode(body).buffer };
    };
    const lines = [];
    const ctx = K.makeCtx({ root: tmp, config: cfg, privateDir: priv, now: () => new Date(`${TODAY}T10:00:00Z`), sleep: async () => {}, log: (s) => lines.push(s), fetchImpl, suggestBase: 'https://suggest.invalid', langs: LANGS });

    // a saved analysis, so in_gsc and near_gsc have something to match
    const a = K.analyse(
      input([row('versículos bíblicos amor', 40, '/es/blog/amor'), row('bible verses love', 30, '/blog/love'), row('psalm 23 kjv', 20, '/blog/psalm-23'), row('爱 圣经 经文', 10, '/zh-hans/blog/ai')]),
      cfg,
      new Map(),
      LANGS,
    );
    fs.mkdirSync(path.join(priv, 'gsc', 'run1'), { recursive: true });
    fs.writeFileSync(path.join(priv, 'gsc', 'run1', 'analysis.json'), JSON.stringify({ run_key: 'run1', pulled_at: `${TODAY}T08:00:00Z`, country: null, ...a }));

    // --plan sends nothing
    assert.equal(await K.runExpand(ctx, { fromConfig: true, modifiers: true, plan: true }), 0);
    assert.equal(calls.length, 0);
    assert.deepEqual(lines.slice(0, 8).map((l) => l.replace(/^\d+\. /, '')), [
      'bible verse | us | never',
      'bible verse for | us | never',
      'versículos bíblicos | es | never',
      'versículos bíblicos | mx | never',
      '圣经经文 | cn | never',
      'salmos | mx | never | skipped (daily cap)',
      'psalm | us | never | skipped (daily cap)',
      'psalm for | us | never | skipped (daily cap)',
    ]);
    assert.equal(lines.at(-1), "plan: 8 request(s) needed, today's remaining budget allows 5 (used 0/5)");

    // the run: five requests in all, each with its market's hl and gl
    lines.length = 0;
    assert.equal(await K.runExpand(ctx, { fromConfig: true, modifiers: true }), 0);
    assert.deepEqual(calls, Object.keys(SUGGESTIONS));
    assert.match(lines.at(-1), /^budget today: 5\/5 used, 0 left/);
    assert.ok(lines.some((l) => l.startsWith('deferred: budget (3 seed(s)')));

    const day = JSON.parse(fs.readFileSync(path.join(priv, 'expand', `${TODAY}.json`), 'utf8'));
    assert.deepEqual(Object.values(day.seeds).map((s) => [s.market, s.lang ?? null]), [['us', null], ['us', null], ['es', 'es'], ['mx', 'es'], ['cn', 'zh-hans']]);
    assert.ok(!('lang' in day.seeds['us|bible verse']));
    const sug = (key, text) => day.seeds[key].suggestions.find((x) => x.text === text);
    // near_gsc: the closest query of the same language, through that language's words
    assert.deepEqual(sug('mx|versículos bíblicos', 'versiculo biblico amor').near_gsc, { query: 'versículos bíblicos amor', page: '/es/blog/amor' });
    assert.deepEqual(sug('es|versículos bíblicos', 'versículos bíblicos de amor').near_gsc, { query: 'versículos bíblicos amor', page: '/es/blog/amor' });
    assert.deepEqual(sug('us|bible verse', 'bible verses about love').near_gsc, { query: 'bible verses love', page: '/blog/love' });
    assert.deepEqual(sug('cn|圣经经文', '爱的圣经经文').near_gsc, { query: '爱 圣经 经文', page: '/zh-hans/blog/ai' });
    // an exact match is in_gsc whatever the language; a near match in another language is no match
    assert.equal(sug('us|bible verse', 'psalm 23 kjv').in_gsc, true);
    assert.equal(sug('es|versículos bíblicos', 'psalm 23').in_gsc, false);
    assert.equal(sug('es|versículos bíblicos', 'psalm 23').near_gsc, null);
    // new-to-us clusters: per language, variants merged, the default language written as before
    assert.deepEqual(day.new_to_us, [
      { head: 'bible verses about love', intent: 'informational', members: ['bible verses about love', 'bible verse about love'] },
      { head: 'lock screen widget', intent: 'informational', members: ['lock screen widget'] },
      { head: 'versículos bíblicos de amor', intent: 'informational', lang: 'es', members: ['versículos bíblicos de amor', 'versículos bíblicos del amor', 'versiculo biblico amor'] },
      { head: 'psalm 23', intent: 'informational', lang: 'es', members: ['psalm 23'] },
      { head: '关于爱的圣经经文', intent: 'informational', lang: 'zh-hans', members: ['关于爱的圣经经文', '爱的圣经经文'] },
    ]);
    // the cache is keyed by hl|gl|query, as before
    assert.deepEqual(Object.keys(JSON.parse(fs.readFileSync(path.join(priv, 'cache', 'autocomplete.json'), 'utf8'))), Object.keys(SUGGESTIONS));

    // doctor names the language markets
    lines.length = 0;
    await K.runDoctor({ ...ctx, configPath: path.join(tmp, 'kw-config.json') });
    assert.ok(lines.includes('languages: default en; markets es=es (1 seed(s)), mx=es (2 seed(s)), cn=zh-hans (1 seed(s))'), lines.join('\n'));
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('doctor: no languages line for a config with only default-language markets', async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'kw-lang-'));
  try {
    const priv = path.join(tmp, 'kw');
    const cfg = config(priv, { autocomplete: { daily_cap: 15, markets: [{ id: 'us', hl: 'en', gl: 'us', cap: 15 }], modifiers: ['for'] }, seeds: [{ seed: 'a' }] });
    const lines = [];
    const ctx = K.makeCtx({ root: tmp, config: cfg, configPath: path.join(tmp, 'kw-config.json'), privateDir: priv, now: () => new Date(`${TODAY}T10:00:00Z`), log: (s) => lines.push(s), langs: LANGS });
    assert.equal(await K.runDoctor(ctx), 0);
    assert.ok(!lines.some((l) => l.startsWith('languages:')), lines.join('\n'));
    assert.equal(lines[0], `engine: 1.3.0 | node: ${process.version}`);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
