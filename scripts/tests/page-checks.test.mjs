import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as P from '../page-checks.mjs';
import { extractPage, loadLangs } from '../dedupe-check.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const fx = (name) => fs.readFileSync(path.join(here, 'fixtures', name), 'utf8');
const sites = ['faithwall', 'quranwall', 'notewall', 'vocabee', 'dreamwall'];
const load = (site) => extractPage(fx(`post-${site}.html`), { url: `https://${site}.example.com/blog/x` });

const levels = (findings) => findings.map((f) => `${f.level} ${f.check}`);

// ---------------------------------------------------------------- snippet-ready
test('snippet-ready: clean page passes', () => {
  const page = load('faithwall');
  assert.deepEqual(P.checkSnippet(page, true), []);
});

test('snippet-ready: nosnippet, max-snippet:0, negative max-snippet, missing or small image preview', () => {
  const mk = (robots, qa) => ({ robots, quickAnswer: qa || null });
  assert.equal(P.checkSnippet(mk('index, nosnippet, max-image-preview:large'), false).length, 1);
  assert.equal(P.checkSnippet(mk('index, max-snippet:0, max-image-preview:large'), false).length, 1);
  assert.equal(P.checkSnippet(mk('index, max-snippet: -5, max-image-preview:large'), false).length, 1);
  assert.deepEqual(P.checkSnippet(mk('index, max-snippet:-1, max-image-preview:large'), false), []);
  assert.deepEqual(P.checkSnippet(mk('index, max-snippet:160, max-image-preview:large'), false), []);
  assert.match(P.checkSnippet(mk('index, follow'), false)[0].msg, /max-image-preview:large is missing/);
  assert.match(P.checkSnippet(mk('index, max-image-preview:standard'), false)[0].msg, /standard/);
  assert.match(P.checkSnippet(mk('index, max-image-preview:large, max-image-preview:none'), false)[0].msg, /none/);
  assert.equal(P.checkSnippet(mk('max-image-preview:large', { nosnippet: true, words: 20 }), true).length, 1);
  assert.equal(P.checkSnippet(mk('max-image-preview:large', { nosnippet: true, words: 20 }), false).length, 0);
});

test('parseRobots reads directives from several metas', () => {
  const r = P.parseRobots('index, follow, MAX-SNIPPET:-1, max-image-preview:large, nosnippet');
  assert.equal(r.nosnippet, true);
  assert.deepEqual(r.maxSnippet, [-1]);
  assert.deepEqual(r.maxImagePreview, ['large']);
  assert.equal(P.parseRobots('none').noindex, true);
});

// ---------------------------------------------------------------- honest dates
test('honest dates: every case', () => {
  const now = '2026-12-06';
  const base = { textHash: 'h1', datePublished: '2026-12-01T09:00:00Z', dateModified: '2026-12-03T09:00:00Z', jsonld: [], metaPublished: null, metaModified: null };
  const line = { text_hash: 'h1', date_modified: '2026-12-03T09:00:00Z' };
  assert.deepEqual(P.checkDates(base, line, now), []);
  // date moved, text same
  const moved = P.checkDates({ ...base, dateModified: '2026-12-05T09:00:00Z' }, line, now);
  assert.deepEqual(levels(moved), ['FAIL honest-dates']);
  assert.match(moved[0].msg, /date moved without a text change/);
  // text changed and date moved: fine
  assert.deepEqual(P.checkDates({ ...base, textHash: 'h2', dateModified: '2026-12-05T09:00:00Z' }, line, now), []);
  // text changed, date did not move: WARN
  const stale = P.checkDates({ ...base, textHash: 'h2' }, line, now);
  assert.deepEqual(levels(stale), ['WARN honest-dates']);
  // modified before published
  const early = P.checkDates({ ...base, dateModified: '2026-11-30T09:00:00Z' }, null, now);
  assert.deepEqual(levels(early), ['FAIL honest-dates']);
  // same day with an earlier clock time is fine (day granularity)
  assert.deepEqual(P.checkDates({ ...base, dateModified: '2026-12-01T00:00:00Z' }, null, now), []);
  // published in the future
  const future = P.checkDates({ ...base, datePublished: '2026-12-09', dateModified: '2026-12-09' }, null, now);
  assert.deepEqual(levels(future), ['FAIL honest-dates']);
  // new post (no corpus line): no moved/stale checks
  assert.deepEqual(P.checkDates({ ...base, dateModified: '2026-12-05T09:00:00Z' }, null, now), []);
  // JSON-LD vs metas disagree: WARN
  const art = { '@type': 'Article', datePublished: '2026-12-01', dateModified: '2026-12-03' };
  const dis = P.checkDates({ ...base, jsonld: [art], metaPublished: '2026-12-01', metaModified: '2026-12-04' }, null, now);
  assert.deepEqual(levels(dis), ['WARN honest-dates']);
  assert.match(dis[0].msg, /dateModified/);
  // missing dates
  assert.deepEqual(levels(P.checkDates({ ...base, datePublished: null, dateModified: null }, null, now)), ['WARN honest-dates', 'WARN honest-dates']);
});

// ---------------------------------------------------------------- quick answer
test('quick answer: new FAIL, changed regression FAIL, changed other WARN, unchanged WARN', () => {
  const ok = { quickAnswer: { words: 30, source: 'label' } };
  const long = { quickAnswer: { words: 70, source: 'label' } };
  const none = { quickAnswer: null };
  for (const state of ['new', 'changed', 'unchanged']) assert.deepEqual(P.checkQuickAnswer(ok, state, null), []);
  assert.deepEqual(levels(P.checkQuickAnswer(long, 'new', null)), ['FAIL quick-answer']);
  assert.deepEqual(levels(P.checkQuickAnswer(none, 'new', null)), ['FAIL quick-answer']);
  assert.deepEqual(levels(P.checkQuickAnswer(long, 'unchanged', { qa_words: 40 })), ['WARN quick-answer']);
  assert.deepEqual(levels(P.checkQuickAnswer(long, 'changed', { qa_words: 40 })), ['FAIL quick-answer']);
  assert.deepEqual(levels(P.checkQuickAnswer(none, 'changed', { qa_words: 60 })), ['FAIL quick-answer']);
  assert.deepEqual(levels(P.checkQuickAnswer(long, 'changed', { qa_words: 75 })), ['WARN quick-answer']);
  assert.deepEqual(levels(P.checkQuickAnswer(long, 'changed', { qa_words: 0 })), ['WARN quick-answer']);
  assert.deepEqual(levels(P.checkQuickAnswer(long, 'changed', null)), ['WARN quick-answer']);
  assert.deepEqual(P.checkQuickAnswer({ quickAnswer: { words: 60 } }, 'new', null), []);
});

// ---------------------------------------------------------------- schema
test('schema: Person author + BreadcrumbList pass; each failure is a FAIL', () => {
  const person = { '@type': 'Person', name: 'A' };
  const bc = { '@type': 'BreadcrumbList' };
  const mk = (art, extra = []) => ({ jsonld: [art, ...extra].filter(Boolean), jsonldBlocks: [[art, ...extra].filter(Boolean)] });
  assert.deepEqual(P.checkSchema(mk({ '@type': 'BlogPosting', author: person }, [bc])), []);
  assert.deepEqual(P.checkSchema(mk({ '@type': ['Thing', 'NewsArticle'], author: [person] }, [bc])), []);
  assert.match(P.checkSchema(mk(null, [bc]))[0].msg, /no Article/);
  assert.match(P.checkSchema(mk({ '@type': 'Article' }, [bc]))[0].msg, /no author/);
  assert.match(P.checkSchema(mk({ '@type': 'Article', author: { '@type': 'Organization', name: 'O' } }, [bc]))[0].msg, /not @type Person/);
  assert.match(P.checkSchema(mk({ '@type': 'Article', author: 'Pat' }, [bc]))[0].msg, /not @type Person/);
  assert.match(P.checkSchema(mk({ '@type': 'Article', author: person }))[0].msg, /BreadcrumbList/);
  // author given as an @id reference into the graph
  const ref = { '@type': 'Article', author: { '@id': 'https://e.com/#pat' } };
  const pat = { '@id': 'https://e.com/#pat', '@type': 'Person', name: 'Pat' };
  assert.deepEqual(P.checkSchema({ jsonld: [ref, pat, bc], jsonldBlocks: [[ref, pat, bc]] }), []);
  // fixtures
  for (const s of sites) assert.deepEqual(P.checkSchema(load(s)), [], s);
});

// ---------------------------------------------------------------- images
test('images: alt rules on posts, og:image rules on every page', () => {
  const page = (images, og = 'https://e.com/i.jpg') => ({ images, ogImage: og });
  const wide = { width: 1600 };
  assert.deepEqual(P.checkImages(page([{ src: '/a.jpg', alt: 'x', decorative: false }]), true, wide), []);
  assert.deepEqual(levels(P.checkImages(page([{ src: '/a.jpg', alt: null, decorative: false }]), true, wide)), ['FAIL images']);
  // alt="" marks a decorative image: no finding, unless it is the cover (the og:image file) or sits in a figure
  assert.deepEqual(P.checkImages(page([{ src: '/a.jpg', alt: '', decorative: false }]), true, wide), []);
  assert.deepEqual(levels(P.checkImages(page([{ src: '/i.jpg?w=1', alt: '', decorative: false }]), true, wide)), ['WARN images']);
  assert.deepEqual(levels(P.checkImages(page([{ src: '/a.jpg', alt: ' ', decorative: false, inFigure: true }]), true, wide)), ['WARN images']);
  assert.deepEqual(P.checkImages(page([{ src: '/a.jpg', alt: '', decorative: true, inFigure: true }]), true, wide), []);
  // alt is only checked on posts
  assert.deepEqual(P.checkImages(page([{ src: '/a.jpg', alt: null, decorative: false }]), false, wide), []);
  assert.deepEqual(levels(P.checkImages(page([], null), false, null)), ['FAIL images']);
  assert.deepEqual(levels(P.checkImages(page([]), false, { width: 1199 })), ['FAIL images']);
  assert.deepEqual(P.checkImages(page([]), false, { width: 1200 }), []);
  assert.deepEqual(levels(P.checkImages(page([]), false, { width: null, reason: 'x' })), ['WARN images']);
});

test('focus: WARN above 5,000 and below 500 words', () => {
  assert.deepEqual(P.checkFocus({ words: 1200 }), []);
  assert.deepEqual(levels(P.checkFocus({ words: 5001 })), ['WARN focus']);
  assert.deepEqual(levels(P.checkFocus({ words: 499 })), ['WARN focus']);
  assert.deepEqual(P.checkFocus({ words: 500 }), []);
});

// ---------------------------------------------------------------- image headers
const u32be = (n) => Buffer.from([(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255]);
const u16be = (n) => Buffer.from([(n >>> 8) & 255, n & 255]);
const u16le = (n) => Buffer.from([n & 255, (n >>> 8) & 255]);

test('imageSize: PNG', () => {
  const buf = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), u32be(13), Buffer.from('IHDR'), u32be(1200), u32be(630), Buffer.from([8, 6, 0, 0, 0])]);
  assert.deepEqual(P.imageSize(buf), { type: 'png', width: 1200, height: 630 });
});

test('imageSize: JPEG baseline and progressive, skipping an APP segment', () => {
  const app0 = Buffer.concat([Buffer.from([0xff, 0xe0]), u16be(16), Buffer.alloc(14, 1)]);
  const sof = (marker, w, h) => Buffer.concat([Buffer.from([0xff, marker]), u16be(17), Buffer.from([8]), u16be(h), u16be(w), Buffer.alloc(10, 0)]);
  const dht = Buffer.concat([Buffer.from([0xff, 0xc4]), u16be(6), Buffer.alloc(4, 0)]);
  const base = Buffer.concat([Buffer.from([0xff, 0xd8]), app0, dht, sof(0xc0, 1600, 1067)]);
  assert.deepEqual(P.imageSize(base), { type: 'jpeg', width: 1600, height: 1067 });
  const prog = Buffer.concat([Buffer.from([0xff, 0xd8]), app0, sof(0xc2, 800, 600)]);
  assert.deepEqual(P.imageSize(prog), { type: 'jpeg', width: 800, height: 600 });
  assert.equal(P.imageSize(Buffer.concat([Buffer.from([0xff, 0xd8]), app0])), null);
});

test('imageSize: WebP lossy, lossless and extended', () => {
  const riff = (chunk) => Buffer.concat([Buffer.from('RIFF'), Buffer.alloc(4, 0), Buffer.from('WEBP'), chunk]);
  const lossy = riff(Buffer.concat([Buffer.from('VP8 '), Buffer.alloc(4, 0), Buffer.from([0x10, 0x02, 0x00, 0x9d, 0x01, 0x2a]), u16le(1280), u16le(720), Buffer.alloc(8, 0)]));
  assert.deepEqual(P.imageSize(lossy), { type: 'webp', width: 1280, height: 720 });
  const bits = ((720 - 1) << 14) | (1280 - 1);
  const lossless = riff(Buffer.concat([Buffer.from('VP8L'), Buffer.alloc(4, 0), Buffer.from([0x2f]), Buffer.from(u32be(bits)).reverse(), Buffer.alloc(8, 0)]));
  assert.deepEqual(P.imageSize(lossless), { type: 'webp', width: 1280, height: 720 });
  const w = 1920 - 1;
  const h = 1080 - 1;
  const ext = riff(Buffer.concat([Buffer.from('VP8X'), Buffer.alloc(4, 0), Buffer.alloc(4, 0), Buffer.from([w & 255, (w >> 8) & 255, (w >> 16) & 255, h & 255, (h >> 8) & 255, (h >> 16) & 255]), Buffer.alloc(4, 0)]));
  assert.deepEqual(P.imageSize(ext), { type: 'webp', width: 1920, height: 1080 });
  assert.equal(P.imageSize(Buffer.from('not an image at all, just text')), null);
  assert.equal(P.imageSize(Buffer.alloc(3)), null);
});

// ---------------------------------------------------------------- brief
const goodBrief = () => ({
  query: 'bible memorization apps',
  page_types: ['list', 'guide'],
  must_answer: ['Which app is best?'],
  sub_questions: ['How do apps help you memorize verses?', 'Is there a free app for memorizing scripture?', 'How does spaced repetition work for verses?'],
  gap: 'Nobody shows the lock screen method.',
  app_fact: 'The app sets one verse and keeps it.',
  written: '2026-12-06',
  sources: [{ url: 'https://example.com/a', title: 'A' }],
});

test('validateBrief: a good brief passes', () => {
  assert.deepEqual(P.validateBrief(goodBrief()), []);
  const noSources = goodBrief();
  delete noSources.sources;
  assert.deepEqual(P.validateBrief(noSources), []);
});

test('validateBrief: unknown keys are rejected, so word counts cannot creep in', () => {
  const b = goodBrief();
  b.word_count = 1800;
  const errs = P.validateBrief(b);
  assert.equal(errs.length, 1);
  assert.match(errs[0], /unknown key "word_count"/);
  const s = goodBrief();
  s.sources = [{ url: 'https://example.com/a', title: 'A', words: 900 }];
  assert.match(P.validateBrief(s).join(';'), /unknown key "words"/);
});

test('validateBrief: 2 sub-questions rejected, 6 rejected, 3 to 5 pass', () => {
  const b = goodBrief();
  b.sub_questions = b.sub_questions.slice(0, 2);
  assert.match(P.validateBrief(b).join(';'), /sub_questions needs 3 to 5/);
  b.sub_questions = ['a b', 'c d', 'e f', 'g h', 'i j', 'k l'];
  assert.match(P.validateBrief(b).join(';'), /sub_questions needs 3 to 5/);
  b.sub_questions = ['a b', 'c d', 'e f', 'g h', 'i j'];
  assert.deepEqual(P.validateBrief(b), []);
});

test('validateBrief: other rules', () => {
  const bad = (mut, re) => {
    const b = goodBrief();
    mut(b);
    assert.match(P.validateBrief(b).join(';'), re);
  };
  bad((b) => delete b.gap, /missing key "gap"/);
  bad((b) => (b.must_answer = []), /must_answer needs at least 1/);
  bad((b) => (b.page_types = ['blog']), /page_types: "blog"/);
  bad((b) => (b.page_types = []), /page_types must be a non-empty/);
  bad((b) => (b.written = '2026-13-45'), /written must be a date/);
  bad((b) => (b.written = '6 Dec 2026'), /written must be a date/);
  bad((b) => (b.query = ' '), /query must be/);
  bad((b) => (b.sources = Array.from({ length: 6 }, () => ({ url: 'https://example.com', title: 't' }))), /at most 5/);
  bad((b) => (b.sources = [{ url: 'ftp://x', title: 't' }]), /http\(s\)/);
  assert.deepEqual(P.validateBrief([]), ['brief must be a JSON object']);
});

test('brief matcher: a heading that answers a sub-question and one that does not', () => {
  const K = P.mainWords('bible memorization apps');
  const q = 'Is there a free app for memorizing scripture?';
  // D = {free, memorizing->memorizing, scripture} minus query words; the heading covers 2 of 3
  assert.equal(P.headingAnswers('Are there free apps for memorizing scripture?', q, K), true);
  assert.equal(P.headingAnswers('Setting a verse on your lock screen', q, K), false);
  assert.equal(P.headingAnswers('Free options', q, K), false); // 1 of 3 distinct words
  // when the sub-question only holds query words, 75% of its words must be in the heading
  const q2 = 'Which Bible memorization apps?';
  assert.equal(P.headingAnswers('Bible memorization apps compared', q2, K), true);
  assert.equal(P.headingAnswers('Bible reading plans', q2, K), false);
});

test('briefCoverage: title words and two answered sub-questions', () => {
  const brief = goodBrief();
  const page = {
    title: 'Best Bible Memorization Apps for iPhone | Example',
    h1: 'x',
    headings: [
      { level: 2, text: 'How do apps help you memorize verses?' },
      { level: 3, text: 'Free scripture memorizing apps' },
      { level: 2, text: 'Unrelated heading' },
    ],
  };
  const cov = P.briefCoverage(brief, page);
  assert.equal(cov.titleOk, true);
  assert.equal(cov.headingsOk, true);
  assert.equal(cov.answered.length, 2);
  const miss = P.briefCoverage(brief, { ...page, title: 'Scripture on your phone', headings: page.headings.slice(2) });
  assert.equal(miss.titleOk, false);
  assert.deepEqual(miss.missing.sort(), ['app', 'bible', 'memorization']);
  assert.equal(miss.headingsOk, false);
  // falls back to the H1 when there is no title
  assert.equal(P.briefCoverage(brief, { title: '', h1: 'Bible memorization apps', headings: [] }).titleOk, true);
});

// ---------------------------------------------------------------- whole pages
test('checkPage: fixtures pass every check for an unchanged post', () => {
  for (const s of sites) {
    const page = load(s);
    page.pageUrl = page.url;
    const corpusMap = new Map([[page.url, { text_hash: page.textHash, date_modified: page.dateModified, qa_words: page.quickAnswer.words }]]);
    const res = P.checkPage(page, { prefix: '/blog/', corpusMap, briefsDir: null, now: '2026-12-06', og: { width: 1600 } });
    assert.equal(res.meta.post, true);
    assert.equal(res.meta.state, 'unchanged');
    assert.deepEqual(res.findings.filter((f) => f.level === 'FAIL'), [], s);
  }
});

test('checkPage: a new post needs a brief, a non-indexable page is skipped', () => {
  const page = load('faithwall');
  page.pageUrl = page.url;
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pc-brief-'));
  try {
    const ctx = { prefix: '/blog/', corpusMap: new Map(), briefsDir: tmp, now: '2026-12-06', og: { width: 1600 } };
    const noBrief = P.checkPage(page, ctx);
    assert.equal(noBrief.meta.state, 'new');
    assert.ok(noBrief.findings.some((f) => f.level === 'FAIL' && f.check === 'brief-coverage' && /without a brief/.test(f.msg)));
    // a brief that matches the page
    const brief = { ...goodBrief(), query: 'alpha verse', sub_questions: ['What is the alpha verse?', 'Setting the alpha verse on a phone?', 'Does anything else matter?'] };
    fs.writeFileSync(path.join(tmp, 'alpha-verse-guide.json'), JSON.stringify(brief));
    const ok = P.checkPage(page, ctx);
    assert.deepEqual(ok.findings.filter((f) => f.check === 'brief-coverage'), []);
    // invalid brief
    fs.writeFileSync(path.join(tmp, 'alpha-verse-guide.json'), JSON.stringify({ ...brief, extra: 1 }));
    assert.match(P.checkPage(page, ctx).findings.find((f) => f.check === 'brief-coverage').msg, /unknown key "extra"/);
    // a brief the page does not cover
    fs.writeFileSync(path.join(tmp, 'alpha-verse-guide.json'), JSON.stringify({ ...brief, query: 'garden tomato soil', sub_questions: ['How to water tomatoes?', 'Which compost works?', 'When to harvest?'] }));
    const cov = P.checkPage(page, ctx).findings.filter((f) => f.check === 'brief-coverage');
    assert.equal(cov.length, 2);
    // noindex page: nothing is checked
    const hidden = { ...page, noindex: true };
    assert.deepEqual(P.checkPage(hidden, ctx).findings, []);
    // canonical elsewhere: not indexable
    assert.equal(P.isIndexable({ ...page, canonical: 'https://other.example.com/blog/x', pageUrl: 'https://faithwall.example.com/blog/x' }), false);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

// ---------------------------------------------------------------- CLI
test('CLI: dist run with corpus, exit codes 0 / 1 / 2 / 64', async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pc-cli-'));
  try {
    const dist = path.join(tmp, 'dist');
    fs.mkdirSync(path.join(dist, 'blog', 'alpha-verse-guide'), { recursive: true });
    fs.mkdirSync(path.join(dist, 'blog-thumbnails'), { recursive: true });
    const html = fx('post-faithwall.html').replace('<meta data-rh="true" property="og:image:width" content="1600"/>', '');
    fs.writeFileSync(path.join(dist, 'blog', 'alpha-verse-guide', 'index.html'), html);
    fs.writeFileSync(path.join(dist, '404.html'), '<html><body>not found</body></html>');
    fs.writeFileSync(path.join(dist, 'old.html'), '<html><head><meta http-equiv="refresh" content="0; url=/"></head></html>');
    // og image header: a PNG 1600 wide
    const png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), u32be(13), Buffer.from('IHDR'), u32be(1600), u32be(900), Buffer.alloc(9)]);
    fs.writeFileSync(path.join(dist, 'blog-thumbnails', 'alpha-verse-guide.jpg'), png);
    const cfg = path.join(tmp, 'cfg.json');
    fs.writeFileSync(cfg, JSON.stringify({ origin: 'https://faithwall.example.com', private_dir: '~/.claude/pctest-gsc/kw' }));
    const corpus = path.join(tmp, 'c.jsonl');
    const page = extractPage(html, { url: 'https://faithwall.example.com/blog/alpha-verse-guide' });
    fs.writeFileSync(corpus, JSON.stringify({ url: page.url, text_hash: page.textHash, date_modified: page.dateModified, qa_words: 21 }) + '\n');
    const out = [];
    const log = (l) => out.push(l);
    const noLangs = ['--languages-file', path.join(tmp, 'no-languages.json')];
    const args = ['--dist', dist, '--config', cfg, '--corpus', corpus, '--briefs', path.join(tmp, 'briefs'), '--now', '2026-12-06', ...noLangs];

    assert.equal(await P.main(args, log), 0);
    assert.match(out.at(-1), /1 pages \(1 indexable\), 1 posts \(0 new, 0 changed\), 0 FAIL/);

    // a WARN on an unchanged post is counted, not listed; --all-warnings lists it
    const withFig = html.replace('<h2', '<figure><img src="/blog-thumbnails/x.jpg" alt=""/></figure><h2');
    fs.writeFileSync(path.join(dist, 'blog', 'alpha-verse-guide', 'index.html'), withFig);
    const pf = extractPage(withFig, { url: 'https://faithwall.example.com/blog/alpha-verse-guide' });
    const corpusFig = path.join(tmp, 'cf.jsonl');
    fs.writeFileSync(corpusFig, JSON.stringify({ url: pf.url, text_hash: pf.textHash, date_modified: pf.dateModified, qa_words: 21 }) + '\n');
    const argsFig = ['--dist', dist, '--config', cfg, '--corpus', corpusFig, '--briefs', path.join(tmp, 'briefs'), '--now', '2026-12-06', ...noLangs];
    out.length = 0;
    assert.equal(await P.main(argsFig, log), 0);
    assert.ok(!out.some((l) => l.startsWith('WARN images')), out.join('\n'));
    assert.ok(out.some((l) => /^not listed: \d+ WARN on unchanged posts \(.*images 1/.test(l)), out.join('\n'));
    assert.match(out.at(-1), /0 FAIL/);
    out.length = 0;
    assert.equal(await P.main([...argsFig, '--all-warnings'], log), 0);
    assert.ok(out.some((l) => l === 'WARN images https://faithwall.example.com/blog/alpha-verse-guide: empty alt on a figure image: x.jpg'), out.join('\n'));
    assert.ok(!out.some((l) => l.startsWith('not listed')));
    fs.writeFileSync(path.join(dist, 'blog', 'alpha-verse-guide', 'index.html'), html);

    // the date moves with no text change: FAIL
    fs.writeFileSync(path.join(dist, 'blog', 'alpha-verse-guide', 'index.html'), html.split('2026-12-03T09:00:00.000Z').join('2026-12-04T09:00:00.000Z'));
    out.length = 0;
    assert.equal(await P.main(args, log), 1);
    assert.ok(out.some((l) => l.startsWith('FAIL honest-dates https://faithwall.example.com/blog/alpha-verse-guide: date moved')));

    // og:image too small: FAIL
    fs.writeFileSync(path.join(dist, 'blog', 'alpha-verse-guide', 'index.html'), html);
    const small = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), u32be(13), Buffer.from('IHDR'), u32be(600), u32be(315), Buffer.alloc(9)]);
    fs.writeFileSync(path.join(dist, 'blog-thumbnails', 'alpha-verse-guide.jpg'), small);
    out.length = 0;
    assert.equal(await P.main(args, log), 1);
    assert.ok(out.some((l) => /FAIL images .*og:image is 600 px wide/.test(l)));

    // a missing corpus warns once and treats posts as unchanged
    fs.writeFileSync(path.join(dist, 'blog-thumbnails', 'alpha-verse-guide.jpg'), png);
    out.length = 0;
    assert.equal(await P.main(['--dist', dist, '--config', cfg, '--corpus', path.join(tmp, 'none.jsonl'), '--now', '2026-12-06', ...noLangs], log), 0);
    assert.equal(out.filter((l) => /corpus missing/.test(l)).length, 1);

    // --page restricts the run
    out.length = 0;
    assert.equal(await P.main([...args, '--page', '/blog/alpha-verse-guide'], log), 0);
    assert.match(out.at(-1), /1 pages/);

    assert.equal(await P.main(['--dist', path.join(tmp, 'empty'), '--config', cfg], () => {}), 2);
    assert.equal(await P.main(['--dist', dist, '--live', 'https://x.example.com'], () => {}), 64);
    assert.equal(await P.main(['--nope'], () => {}), 64);
    assert.equal(await P.main(['--now', 'yesterday', '--dist', dist], () => {}), 64);
    out.length = 0;
    assert.equal(await P.main(['--version'], log), 0);
    assert.equal(out[0], '1.1.0');
    assert.equal(P.VERSION, '1.1.0');
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

// ---------------------------------------------------------------- languages (1.1.0)
const langs = loadLangs(path.join(here, 'fixtures', 'languages.json'));
const sentences = JSON.parse(fx('untranslated-sentences.json'));
const O = 'https://site.example.com';

/** A small page: head data the checks read, and a <main> body. */
function mkHtml({ lang = 'en', title = 'Page', desc = '', canonical = null, alts = [], body = '<h1>Page</h1>', robots = 'index, follow, max-image-preview:large' } = {}) {
  return (
    `<!doctype html><html${lang === null ? '' : ` lang="${lang}"`}><head><title>${title}</title>` +
    (desc ? `<meta name="description" content="${desc}">` : '') +
    `<meta name="robots" content="${robots}">` +
    (canonical ? `<link rel="canonical" href="${canonical}">` : '') +
    alts.map(([code, href]) => `<link rel="alternate" hreflang="${code}" href="${href}">`).join('') +
    `<meta property="og:image" content="${O}/og.png"><meta property="og:image:width" content="1200">` +
    `</head><body><nav><a href="/">Home</a></nav><main>${body}</main></body></html>`
  );
}
const mkPage = (p, opts = {}) => extractPage(mkHtml({ canonical: O + p, ...opts }), { url: O + p, langs, blocks: true });
/** hreflang links of a twin set {code: path}; x-default is the en twin. */
const altSet = (paths) => [...Object.entries(paths).map(([code, p]) => [code, O + p]), ['x-default', O + paths.en]];
const world = (pages) => {
  const m = new Map(pages.map((p) => [P.urlKey(p.pageUrl), { page: p }]));
  return (u) => m.get(P.urlKey(u)) || { missing: 'not in dist/' };
};
const hre = (page, pages) => P.checkHreflang(page, { langs, lookup: world(pages || [page]), pairs: new Set() });
const msgs = (findings) => findings.map((f) => f.msg);

test('activeLangs: a site without languages.json has no language checks', () => {
  assert.equal(P.activeLangs(null), null);
  assert.equal(P.activeLangs(loadLangs(path.join(here, 'fixtures', 'no-such-languages.json'))), null);
  assert.equal(P.activeLangs(langs), langs);
  // checkPage: a page that would fail all three checks passes when the list is missing
  const bad = mkPage('/es/guia', { lang: 'en', body: `<h1>Guía</h1><p>${sentences.english[1]}</p>` });
  const ctx = { prefix: '/blog/', corpusMap: null, briefsDir: null, now: '2026-12-07', og: { width: 1200 } };
  assert.deepEqual(P.checkPage(bad, ctx).findings, []);
  assert.deepEqual(P.checkPage(bad, { ...ctx, langs: loadLangs(path.join(here, 'fixtures', 'no-such-languages.json')) }).findings, []);
  const found = P.checkPage(bad, { ...ctx, langs, lookup: world([bad]) }).findings;
  assert.deepEqual([...new Set(found.map((f) => f.check))].sort(), ['hreflang', 'html-lang', 'untranslated']);
});

test('html-lang: the <html lang> of a page is the htmlLang of its path language', () => {
  assert.deepEqual(P.checkHtmlLang(mkPage('/guide'), langs), []);
  assert.deepEqual(P.checkHtmlLang(mkPage('/es/guia', { lang: 'es' }), langs), []);
  // case does not matter; pt pages carry pt-BR, zh-hans pages zh-Hans
  assert.deepEqual(P.checkHtmlLang(mkPage('/pt/guia', { lang: 'pt-br' }), langs), []);
  assert.deepEqual(P.checkHtmlLang(mkPage('/zh-hans/zhinan', { lang: 'zh-Hans' }), langs), []);
  const wrong = P.checkHtmlLang(mkPage('/es/guia', { lang: 'en' }), langs);
  assert.deepEqual(levels(wrong), ['FAIL html-lang']);
  assert.match(wrong[0].msg, /<html lang="en"> but the path is es \(expected lang="es"\)/);
  assert.match(P.checkHtmlLang(mkPage('/pt/guia', { lang: 'pt' }), langs)[0].msg, /expected lang="pt-BR"/);
  assert.match(P.checkHtmlLang(mkPage('/guide', { lang: 'es' }), langs)[0].msg, /the path is en/);
  assert.match(P.checkHtmlLang(mkPage('/de/anleitung', { lang: null }), langs)[0].msg, /no lang attribute .*expected lang="de"/);
  // "/escape" is not under "/es"
  assert.deepEqual(P.checkHtmlLang(mkPage('/escape'), langs), []);
});

test('hreflang: a full twin set passes on every twin; an English page without hreflang passes', () => {
  // the hreflang value is the one of the language list: pt-BR for the pt pages, zh-Hans for zh-hans
  const paths = { en: '/guide', es: '/es/guia', 'zh-Hans': '/zh-hans/zhinan', 'pt-BR': '/pt/guia' };
  const alts = altSet(paths);
  const pages = [mkPage('/guide', { alts }), mkPage('/es/guia', { lang: 'es', alts }), mkPage('/zh-hans/zhinan', { lang: 'zh-Hans', alts }), mkPage('/pt/guia', { lang: 'pt-BR', alts })];
  for (const p of pages) assert.deepEqual(hre(p, pages), [], p.pageUrl);
  // codes compare without case, a trailing slash does not matter
  const loose = [['EN', `${O}/guide/`], ['ES', `${O}/es/guia`], ['X-Default', `${O}/guide`]];
  const en = mkPage('/guide', { alts: loose });
  const es = mkPage('/es/guia', { lang: 'es', alts: loose });
  assert.deepEqual(hre(en, [en, es]), []);
  // English page with no twins: no hreflang needed
  assert.deepEqual(hre(mkPage('/about')), []);
  // without a lookup only the page's own links are judged
  assert.deepEqual(P.checkHreflang(pages[1], { langs }), []);
});

test('hreflang: a translated page without hreflang FAILs', () => {
  const f = hre(mkPage('/es/guia', { lang: 'es' }));
  assert.deepEqual(levels(f), ['FAIL hreflang']);
  assert.match(f[0].msg, /a es page without hreflang links/);
});

test('hreflang: missing self-reference, a code twice, unknown code, wrong path, other host, relative href', () => {
  const en = mkPage('/guide', { alts: altSet({ en: '/guide', es: '/es/guia' }) });
  // the es page lists its twin and x-default, not itself
  const noSelf = mkPage('/es/guia', { lang: 'es', alts: [['en', `${O}/guide`], ['x-default', `${O}/guide`]] });
  const f1 = msgs(hre(noSelf, [en, noSelf]));
  assert.ok(f1.some((m) => m === `no hreflang entry points at the page itself (${O}/es/guia)`), f1.join('\n'));
  // the self entry must equal the canonical: a link to another URL of the same language is not it
  const offSelf = mkPage('/es/guia', { lang: 'es', alts: altSet({ en: '/guide', es: '/es/guia-vieja' }) });
  assert.ok(msgs(hre(offSelf, [en, offSelf])).some((m) => /no hreflang entry points at the page itself/.test(m)));
  // a code twice
  const twice = mkPage('/es/guia', { lang: 'es', alts: [...altSet({ en: '/guide', es: '/es/guia' }), ['es', `${O}/es/otra`]] });
  assert.ok(msgs(hre(twice, [en, twice])).some((m) => m.startsWith('hreflang="es" is listed 2 times') && m.includes(`${O}/es/guia and ${O}/es/otra`)));
  // a code that is not a language of the site
  const alien = mkPage('/es/guia', { lang: 'es', alts: [...altSet({ en: '/guide', es: '/es/guia' }), ['nl', `${O}/nl/gids`]] });
  assert.ok(msgs(hre(alien, [en, alien])).some((m) => m === `hreflang="nl" is not a language of this site (${O}/nl/gids)`));
  // the fr link points at a Spanish path
  const crossed = mkPage('/es/guia', { lang: 'es', alts: [...altSet({ en: '/guide', es: '/es/guia' }), ['fr', `${O}/es/guide-fr`]] });
  assert.ok(msgs(hre(crossed, [en, crossed])).some((m) => m === `hreflang="fr" points at ${O}/es/guide-fr, which is a es path (/es)`));
  // the es link points at a root (English) path
  const rooted = mkPage('/guide', { alts: altSet({ en: '/guide', es: '/guia' }) });
  assert.ok(msgs(hre(rooted, [rooted])).some((m) => m === `hreflang="es" points at ${O}/guia, which is a en path (/)`));
  // another host
  const away = mkPage('/es/guia', { lang: 'es', alts: [['en', 'https://other.example.org/guide'], ['es', `${O}/es/guia`], ['x-default', 'https://other.example.org/guide']] });
  assert.ok(msgs(hre(away, [away])).some((m) => m === 'hreflang="en" points at another host: https://other.example.org/guide'));
  // a relative href
  const rel = mkPage('/es/guia', { lang: 'es', alts: [['en', '/guide'], ['es', '/es/guia'], ['x-default', '/guide']] });
  const fr = msgs(hre(rel, [en, rel]));
  assert.equal(fr.filter((m) => /href is not an absolute URL/.test(m)).length, 3);
  assert.ok(fr.includes('hreflang="es" href is not an absolute URL: "/es/guia"'));
});

test('hreflang: x-default missing, x-default wrong, no default-language entry', () => {
  const es = (alts) => mkPage('/es/guia', { lang: 'es', alts });
  const en = (alts) => mkPage('/guide', { alts });
  const noX = [['en', `${O}/guide`], ['es', `${O}/es/guia`]];
  assert.deepEqual(msgs(hre(es(noX), [en(noX), es(noX)])), ['no hreflang="x-default" entry']);
  const wrongX = [['en', `${O}/guide`], ['es', `${O}/es/guia`], ['x-default', `${O}/es/guia`]];
  assert.deepEqual(msgs(hre(es(wrongX), [en(wrongX), es(wrongX)])), [`x-default points at ${O}/es/guia, but the hreflang="en" entry points at ${O}/guide`]);
  const noEn = [['es', `${O}/es/guia`], ['fr', `${O}/fr/guide`], ['x-default', `${O}/es/guia`]];
  const fr = mkPage('/fr/guide', { lang: 'fr', alts: noEn });
  const f = msgs(hre(es(noEn), [es(noEn), fr]));
  assert.equal(f.length, 1);
  assert.match(f[0], /^no hreflang="en" entry/);
});

test('hreflang: a missing target, a noindex target, a one-way link and unequal sets name both URLs', () => {
  const full = altSet({ en: '/guide', es: '/es/guia', fr: '/fr/guide' });
  const en = mkPage('/guide', { alts: full });
  const es = mkPage('/es/guia', { lang: 'es', alts: full });
  const fr = mkPage('/fr/guide', { lang: 'fr', alts: full });
  // the fr twin does not exist
  const gone = msgs(hre(es, [en, es]));
  assert.deepEqual(gone, [`hreflang="fr" target not found: ${O}/fr/guide (not in dist/); linked from ${O}/es/guia`]);
  // the fr twin is noindex
  const hidden = mkPage('/fr/guide', { lang: 'fr', alts: full, robots: 'noindex' });
  assert.deepEqual(msgs(hre(es, [en, es, hidden])), [`hreflang="fr" target ${O}/fr/guide is not indexable (noindex); linked from ${O}/es/guia`]);
  // the fr twin points its canonical elsewhere
  const moved = mkPage('/fr/guide', { lang: 'fr', alts: full, canonical: `${O}/fr/autre` });
  assert.match(msgs(hre(es, [en, es, moved]))[0], /is not indexable \(canonical https:\/\/site\.example\.com\/fr\/autre\)/);
  // two-way: the English page does not list the es page back
  const short = altSet({ en: '/guide', fr: '/fr/guide' });
  const enShort = mkPage('/guide', { alts: short });
  const frShort = mkPage('/fr/guide', { lang: 'fr', alts: short });
  const oneWay = msgs(hre(es, [enShort, es, frShort]));
  assert.equal(oneWay.length, 2);
  assert.equal(oneWay[0], `not two-way: ${O}/es/guia names ${O}/guide as hreflang="en", but ${O}/guide has no hreflang entry back to ${O}/es/guia`);
  assert.ok(oneWay[1].startsWith(`not two-way: ${O}/es/guia names ${O}/fr/guide as hreflang="fr"`));
  // seen from the English page everything is in order: the fault is reported on the page that is left out
  assert.deepEqual(msgs(hre(enShort, [enShort, es, frShort])), []);
  // unequal sets: en and es link each other, but only the es page lists fr; fr links back to both
  const two = altSet({ en: '/guide', es: '/es/guia' });
  const enTwo = mkPage('/guide', { alts: two });
  const pairs = new Set();
  const lookup = world([enTwo, es, fr]);
  const fromEs = msgs(P.checkHreflang(es, { langs, lookup, pairs }));
  assert.equal(fromEs.length, 1);
  assert.equal(fromEs[0], `twins carry different hreflang sets: ${O}/es/guia and ${O}/guide (only on the first: fr=${O}/fr/guide)`);
  // the same difference is not reported again from the other side in the same run
  assert.deepEqual(msgs(P.checkHreflang(enTwo, { langs, lookup, pairs })), []);
  // without a shared pairs set each side reports it
  assert.equal(msgs(P.checkHreflang(enTwo, { langs, lookup })).length, 1);
  // the complete set passes on all three
  for (const p of [en, es, fr]) assert.deepEqual(hre(p, [en, es, fr]), []);
});

test('untranslated: real sentences of the nine languages pass, English sentences are found in each', () => {
  const codes = ['es', 'pt', 'fr', 'de', 'it', 'ru', 'zh-hans', 'pl', 'ko'];
  assert.deepEqual(Object.keys(sentences.native).sort(), [...codes].sort());
  for (const code of codes) {
    for (const t of sentences.native[code]) assert.equal(P.englishVerdict(t, code), null, `${code}: ${t}`);
    for (const t of sentences.english) assert.ok(P.englishVerdict(t, code), `${code}: ${t}`);
    // a whole page of native text passes
    const entry = langs.languages.find((l) => l.code === code);
    const list = sentences.native[code];
    const page = mkPage(`${entry.path}/pagina`, {
      lang: entry.htmlLang,
      title: `${list[6]} | FaithWall`,
      desc: list[0],
      body: `<h1>${list[6]}</h1>${list.map((t) => `<p>${t}</p>`).join('')}<ul>${list.map((t) => `<li>${t}</li>`).join('')}</ul>`,
    });
    assert.deepEqual(P.checkUntranslated(page, { langs, allow: null }), [], code);
  }
  // short texts are never judged; words that only look English do not count
  assert.equal(P.englishVerdict('Read the verse', 'es'), null);
  assert.equal(P.englishStats('No me has dicho a qué hora son', 'es').hits, 0);
  assert.equal(P.englishStats('Was will er also in dem Garten an so einem Tag', 'de').hits, 0);
  assert.equal(P.englishStats('A to on do was i my by one', 'pl').hits, 0);
  assert.ok(P.englishMarkers('ko').has('in') && !P.englishMarkers('de').has('in'));
  // a headline: one English function word and no Spanish one
  assert.deepEqual(P.englishVerdict('Best Bible Verse Lock Screen Apps for iPhone', 'es'), { rule: 'no-own-words', words: 8 });
  assert.equal(P.englishVerdict('Las mejores apps de versículos for iPhone y iPad', 'es'), null);
});

test('untranslated: an English paragraph left in a Spanish page FAILs; a marked quote passes', () => {
  const es = sentences.native.es;
  const en = sentences.english;
  const page = (body, extra = {}) => mkPage('/es/guia', { lang: 'es', title: `${es[7]} | FaithWall`, desc: es[0], body, ...extra });
  const run = (p, allow = null) => P.checkUntranslated(p, { langs, allow });
  // one English paragraph among Spanish ones
  const left = run(page(`<h1>${es[7]}</h1><p>${es[1]}</p><p>${en[6]}</p><p>${es[2]}</p>`));
  assert.deepEqual(levels(left), ['FAIL untranslated']);
  assert.equal(left[0].msg, `English text in a es page, <p>: "${en[6].slice(0, 80)}..."`);
  assert.equal(en[6].length > 80, true);
  // the same paragraph marked as an English quote, or not to be translated: fine
  assert.deepEqual(run(page(`<h1>${es[7]}</h1><p>${es[1]}</p><blockquote lang="en"><p>${en[6]}</p></blockquote>`)), []);
  assert.deepEqual(run(page(`<h1>${es[7]}</h1><p>${es[1]} <q lang="en-US">${en[5]}</q></p>`)), []);
  assert.deepEqual(run(page(`<h1>${es[7]}</h1><p translate="no">${en[6]}</p>`)), []);
  // lang="es" on an inner element is the page language: its text is still judged
  assert.equal(run(page(`<h1>${es[7]}</h1><div lang="es"><p>${en[6]}</p></div>`)).length, 1);
  // code, pre, script, style and JSON-LD are never read; nav and footer outside <main> are not content
  assert.deepEqual(run(page(`<h1>${es[7]}</h1><pre>${en[1]}</pre><p><code>${en[3]}</code></p><script type="application/ld+json">{"description":"${en[1]}"}</script><style>.the{}</style>`)), []);
  // title and H1 FAIL, also when short; the meta description FAILs
  const head = run(page(`<h1>${en[4]}</h1><p>${es[1]}</p>`, { title: en[2], desc: en[1] }));
  assert.deepEqual(levels(head), ['FAIL untranslated', 'FAIL untranslated', 'FAIL untranslated']);
  assert.deepEqual(head.map((f) => f.msg.split(':')[0]), ['English text in a es page, title', 'English text in a es page, meta description', 'English text in a es page, <h1>']);
  // every block kind: li, td, th, figcaption, summary, label, button, a link of 4+ words
  for (const wrap of ['<ul><li>X</li></ul>', '<table><tr><td>X</td></tr></table>', '<table><tr><th>X</th></tr></table>', '<figure><figcaption>X</figcaption></figure>', '<details><summary>X</summary></details>', '<label>X</label>', '<button>X</button>', '<div><a href="/x">X</a></div>', '<h2>X</h2>']) {
    const f = run(page(`<h1>${es[7]}</h1>${wrap.replace('X', en[1])}`));
    assert.deepEqual(levels(f), ['FAIL untranslated'], wrap);
  }
});

test('untranslated: one short English block is a WARN, two are FAILs, long lists are capped', () => {
  const es = sentences.native.es;
  const page = (body) => mkPage('/es/guia', { lang: 'es', title: es[7], body: `<h1>${es[7]}</h1><p>${es[1]}</p>${body}` });
  const run = (p) => P.checkUntranslated(p, { langs, allow: null });
  const one = run(page('<button>Read the verse of the day</button>'));
  assert.deepEqual(levels(one), ['WARN untranslated']);
  assert.equal(one[0].msg, 'English text in a es page, <button>: "Read the verse of the day"');
  const two = run(page('<button>Read the verse of the day</button><p>Open the app on your phone</p>'));
  assert.deepEqual(levels(two), ['FAIL untranslated', 'FAIL untranslated']);
  // one short block next to a long one: the short one stays a WARN
  const mixed = run(page(`<button>Read the verse of the day</button><p>${sentences.english[1]}</p>`));
  assert.deepEqual(levels(mixed).sort(), ['FAIL untranslated', 'WARN untranslated']);
  // the same text twice counts once
  assert.equal(run(page('<p>Open the app on your phone</p><li>Open the app on your phone</li>')).length, 1);
  // a page left in English: the first lines, then one line with the rest
  const many = run(page(Array.from({ length: 14 }, (_, i) => `<p>This is paragraph number ${i + 1} and it was never translated at all.</p>`).join('')));
  assert.equal(many.length, P.UNTRANSLATED_MAX_LINES + 1);
  assert.equal(many.at(-1).msg, 'and 4 more English text blocks on this es page');
  assert.ok(many.every((f) => f.level === 'FAIL'));
  // English pages and pages of an English variant are never judged
  assert.deepEqual(P.checkUntranslated(mkPage('/guide', { body: `<p>${sentences.english[1]}</p>` }), { langs, allow: null }), []);
});

test('untranslated: a Korean page with a Latin-only paragraph FAILs; brand names pass through the allow-list', () => {
  const ko = sentences.native.ko;
  const page = (body, p = '/ko/annae') => mkPage(p, { lang: 'ko', title: ko[6], body: `<h1>${ko[6]}</h1><p>${ko[1]}</p>${body}` });
  const allow = { phrases: ['FaithWall', 'Lock Screen Bible Verse', 'App Store', 'iPhone', 'Apple Watch', 'King James Version'], pages: { '/ko/annae': ['Daily Bread Devotional Reader'] } };
  const run = (p, a = allow) => P.checkUntranslated(p, { langs, allow: a });
  // no English function word at all, but nothing Korean either
  const latin = run(page('<p>Daily Scripture wallpaper maker, custom fonts, widget themes, verse reminders.</p>'));
  assert.deepEqual(levels(latin), ['FAIL untranslated']);
  assert.deepEqual(P.englishVerdict('Daily Scripture wallpaper maker, custom fonts, widget themes, verse reminders.', 'ko'), { rule: 'latin-only', words: 10 });
  // Korean text with product names in it
  assert.deepEqual(run(page(`<p>${ko[5]}</p><p>FaithWall(Lock Screen Bible Verse)은 App Store에서 받을 수 있습니다.</p>`)), []);
  // a line of names only: fine with the allow-list, found without it
  const names = '<p>FaithWall — Lock Screen Bible Verse — App Store — iPhone — Apple Watch — King James Version</p>';
  assert.deepEqual(run(page(names)), []);
  assert.deepEqual(levels(run(page(names), null)), ['FAIL untranslated']);
  // phrases match in any case and across line breaks, never inside a longer word
  assert.equal(P.allowStripper(allow, `${O}/ko/annae`)('Get faithwall on the APP\n STORE today'), 'Get   on the   today');
  assert.equal(P.allowStripper(allow, `${O}/ko/annae`)('iPhones'), 'iPhones');
  // a phrase allowed for one page only
  const reader = '<p>Daily Bread Devotional Reader and Verse Planner Pro Edition</p>';
  assert.deepEqual(run(page(reader)), []);
  assert.deepEqual(levels(run(page(reader, '/ko/dareun'))), ['FAIL untranslated']);
  // edition labels in capitals are not prose; links and addresses are not words
  assert.deepEqual(run(page('<p>KJV NIV ESV NKJV NLT CSB NASB</p><p>https://site.example.com/ko/annae help@site.example.com site.example.com/blog/a-b-c-d</p>'), null), []);
  // Russian and Chinese pages follow the same rule
  assert.ok(P.englishVerdict('Daily Scripture wallpaper maker, custom fonts, widget themes.', 'ru'));
  assert.ok(P.englishVerdict('Daily Scripture wallpaper maker, custom fonts, widget themes.', 'zh-hans'));
  assert.equal(P.englishVerdict('Daily Scripture wallpaper maker, custom fonts, widget themes.', 'es'), null);
});

test('allow-list file: missing = empty, broken = error, keys are page paths', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pc-allow-'));
  try {
    assert.deepEqual(P.loadUntranslatedAllow(path.join(tmp, 'none.json')), { phrases: [], pages: {} });
    const f = path.join(tmp, 'allow.json');
    fs.writeFileSync(f, JSON.stringify({ _note: 'x', phrases: ['FaithWall', '  App   Store '], pages: { '/es/Guia/': ['Verse of the Day'], 'https://site.example.com/ko/annae': ['A B'] } }));
    assert.deepEqual(P.loadUntranslatedAllow(f), { phrases: ['FaithWall', 'App Store'], pages: { '/es/guia': ['Verse of the Day'], '/ko/annae': ['A B'] } });
    fs.writeFileSync(f, '{ nope');
    assert.throws(() => P.loadUntranslatedAllow(f), /not valid JSON/);
    fs.writeFileSync(f, JSON.stringify({ phrases: 'FaithWall' }));
    assert.throws(() => P.loadUntranslatedAllow(f), /phrases must be an array of strings/);
    fs.writeFileSync(f, JSON.stringify({ pages: ['x'] }));
    assert.throws(() => P.loadUntranslatedAllow(f), /pages must be an object/);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('translated posts: a post under a language path is a post; its brief is optional and read with its own words', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pc-tr-'));
  try {
    const src = fx('post-faithwall.html');
    const url = 'https://faithwall.example.com/es/blog/guia-del-versiculo';
    const page = extractPage(src.replace('<html lang="en">', '<html lang="es">'), { url, langs, blocks: true });
    page.canonical = page.pageUrl;
    const ctx = { prefix: '/blog/', corpusMap: new Map(), briefsDir: tmp, now: '2026-12-06', og: { width: 1600 }, langs };
    const res = P.checkPage(page, ctx);
    assert.equal(res.meta.post, true);
    assert.equal(res.meta.lang, 'es');
    assert.equal(res.meta.state, 'new');
    // a new translated post without a brief of its own: brief-coverage is skipped
    assert.deepEqual(res.findings.filter((f) => f.check === 'brief-coverage'), []);
    // the post checks ran: the fixture is English text, so the page is found untranslated too
    assert.ok(res.findings.some((f) => f.check === 'untranslated' && f.level === 'FAIL'));
    assert.ok(res.findings.some((f) => f.check === 'hreflang' && /without hreflang links/.test(f.msg)));
    // without the language list the same URL is not a post (1.0.0 behaviour)
    assert.equal(P.checkPage(page, { ...ctx, langs: null }).meta.post, false);
    // a brief in the default folder is not the brief of the translated post
    fs.writeFileSync(path.join(tmp, 'guia-del-versiculo.json'), JSON.stringify({ ...goodBrief(), query: 'garden tomato soil' }));
    assert.deepEqual(P.checkPage(page, ctx).findings.filter((f) => f.check === 'brief-coverage'), []);
    // its own brief: <briefs>/es/<slug>.json, compared with Spanish words
    fs.mkdirSync(path.join(tmp, 'es'));
    const brief = { ...goodBrief(), query: 'versículos para la ansiedad', sub_questions: ['¿Qué versículos ayudan con la ansiedad?', '¿Cómo poner un versículo en la pantalla?', '¿Cuándo leer los versículos?'] };
    fs.writeFileSync(path.join(tmp, 'es', 'guia-del-versiculo.json'), JSON.stringify(brief));
    const cov = P.checkPage(page, ctx).findings.filter((f) => f.check === 'brief-coverage');
    assert.equal(cov.length, 2);
    assert.match(cov[0].msg, /^title lacks query words: /);
    const spanish = { title: 'Versículos para la ansiedad: guía', h1: '', headings: [{ level: 2, text: 'Los versículos que ayudan con la ansiedad' }, { level: 2, text: 'Cómo poner el versículo en la pantalla' }] };
    const es = langs.languages.find((l) => l.code === 'es');
    const c = P.briefCoverage(brief, spanish, es);
    assert.equal(c.titleOk, true);
    assert.equal(c.headingsOk, true);
    // "la", "para", "con" are Spanish function words: they are not query words
    assert.ok(!P.mainWords(brief.query, es).has('para') && !P.mainWords(brief.query, es).has('la'));
    // the default language keeps the 1.0.0 word rules
    assert.deepEqual([...P.mainWords('Bible verses for anxiety')], [...P.mainWords('Bible verses for anxiety', null)]);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('CLI languages: twins in dist pass; each fault is its own line; no language list = checks skipped', async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pc-lang-'));
  try {
    const dist = path.join(tmp, 'dist');
    const es = sentences.native.es;
    const ko = sentences.native.ko;
    const png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), u32be(13), Buffer.from('IHDR'), u32be(1200), u32be(630), Buffer.alloc(9)]);
    const put = (p, html) => {
      const dir = path.join(dist, ...p.split('/').filter(Boolean));
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, 'index.html'), html);
    };
    const alts = altSet({ en: '/guide', es: '/es/guia', ko: '/ko/annae' });
    const pages = {
      '/': mkHtml({ canonical: `${O}/` }),
      '/guide': mkHtml({ canonical: `${O}/guide`, alts, body: '<h1>Guide</h1><p>Put a verse on your lock screen.</p>' }),
      '/es/guia': mkHtml({ lang: 'es', canonical: `${O}/es/guia`, alts, title: es[7], desc: es[0], body: `<h1>${es[7]}</h1><p>${es[1]}</p>` }),
      '/ko/annae': mkHtml({ lang: 'ko', canonical: `${O}/ko/annae`, alts, title: ko[6], desc: ko[0], body: `<h1>${ko[6]}</h1><p>${ko[1]}</p><p>FaithWall — Lock Screen Bible Verse — App Store — iPhone — Apple Watch</p>` }),
    };
    for (const [p, html] of Object.entries(pages)) put(p, html);
    fs.writeFileSync(path.join(dist, 'og.png'), png);
    const cfg = path.join(tmp, 'cfg.json');
    fs.writeFileSync(cfg, JSON.stringify({ origin: O, private_dir: '~/.claude/pctest-gsc/kw' }));
    const allowFile = path.join(tmp, 'allow.json');
    fs.writeFileSync(allowFile, JSON.stringify({ phrases: ['FaithWall', 'Lock Screen Bible Verse', 'App Store', 'iPhone', 'Apple Watch'] }));
    const lf = path.join(here, 'fixtures', 'languages.json');
    const base = ['--dist', dist, '--config', cfg, '--corpus', path.join(tmp, 'none.jsonl'), '--briefs', path.join(tmp, 'briefs'), '--now', '2026-12-07'];
    const args = [...base, '--languages-file', lf, '--untranslated-allow', allowFile];
    const out = [];
    const log = (l) => out.push(l);
    const run = async (a) => {
      out.length = 0;
      return P.main(a, log);
    };

    assert.equal(await run(args), 0, out.join('\n'));
    assert.ok(out.includes('by language: en 2, es 1, ko 1'), out.join('\n'));
    assert.ok(out.some((l) => /html-lang 0F\/0W, hreflang 0F\/0W, untranslated 0F\/0W$/.test(l)));
    assert.match(out.at(-1), /^page-checks 1\.1\.0: 4 pages \(4 indexable\), 0 posts \(0 new, 0 changed\), 0 FAIL, 1 WARN$/);

    // --page on one twin still finds the others in dist
    assert.equal(await run([...args, '--page', '/es/guia']), 0, out.join('\n'));
    assert.match(out.at(-1), /1 pages \(1 indexable\)/);
    assert.ok(out.includes('by language: es 1'));

    // without the allow-list the Korean line of names is found
    assert.equal(await run([...base, '--languages-file', lf, '--untranslated-allow', path.join(tmp, 'empty.json')]), 2);
    fs.writeFileSync(path.join(tmp, 'empty.json'), '{}');
    assert.equal(await run([...base, '--languages-file', lf, '--untranslated-allow', path.join(tmp, 'empty.json')]), 1);
    assert.ok(out.includes(`FAIL untranslated ${O}/ko/annae: English text in a ko page, <p>: "FaithWall — Lock Screen Bible Verse — App Store — iPhone — Apple Watch"`), out.join('\n'));

    // faults: wrong <html lang>, an English paragraph, a twin that is gone
    put('/es/guia', pages['/es/guia'].replace('<html lang="es">', '<html lang="en">').replace('</main>', `<p>${sentences.english[1]}</p></main>`));
    fs.rmSync(path.join(dist, 'ko'), { recursive: true });
    assert.equal(await run(args), 1);
    const fails = out.filter((l) => l.startsWith('FAIL '));
    assert.deepEqual(fails.map((l) => l.split(' ').slice(0, 3).join(' ')).sort(), [
      `FAIL hreflang ${O}/es/guia:`,
      `FAIL hreflang ${O}/guide:`,
      `FAIL html-lang ${O}/es/guia:`,
      `FAIL untranslated ${O}/es/guia:`,
    ]);
    assert.ok(fails.includes(`FAIL hreflang ${O}/guide: hreflang="ko" target not found: ${O}/ko/annae (not in dist/); linked from ${O}/guide`));
    assert.ok(out.some((l) => /html-lang 1F\/0W, hreflang 2F\/0W, untranslated 1F\/0W$/.test(l)));

    // the same broken dist with no language list: the three checks are skipped, nothing else changes
    assert.equal(await run([...base, '--languages-file', path.join(tmp, 'no-languages.json')]), 0, out.join('\n'));
    assert.ok(!out.some((l) => l.startsWith('by language')));
    assert.ok(out.some((l) => /html-lang 0F\/0W, hreflang 0F\/0W, untranslated 0F\/0W$/.test(l)));
    assert.match(out.at(-1), /^page-checks 1\.1\.0: 3 pages \(3 indexable\), 0 posts \(0 new, 0 changed\), 0 FAIL, 1 WARN$/);

    // a redirect stub is not a twin
    put('/ko/annae', '<html><head><meta http-equiv="refresh" content="0; url=/"></head></html>');
    assert.equal(await run(args), 1);
    assert.ok(out.some((l) => l.includes(`target not found: ${O}/ko/annae (a redirect stub, not a page)`)), out.join('\n'));

    // a broken language list: could not run
    const badLangs = path.join(tmp, 'bad-languages.json');
    fs.writeFileSync(badLangs, '{ "languages": [] }');
    const errs = [];
    const origErr = console.error;
    console.error = (l) => errs.push(String(l));
    try {
      assert.equal(await run([...base, '--languages-file', badLangs]), 2);
      fs.writeFileSync(path.join(tmp, 'bad-allow.json'), '[1]');
      assert.equal(await run([...base, '--languages-file', lf, '--untranslated-allow', path.join(tmp, 'bad-allow.json')]), 2);
    } finally {
      console.error = origErr;
    }
    assert.match(errs[0], /^page-checks: languages file needs a non-empty "languages" array/);
    assert.match(errs[1], /^page-checks: allow-list must be an object/);

    // help names the new flags
    assert.equal(await run(['--help']), 0);
    assert.match(out[0], /--languages-file/);
    assert.match(out[0], /--untranslated-allow/);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('CLI languages --live: a twin outside the sitemap is fetched once; a 404 twin FAILs', async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pc-live-'));
  try {
    const es = sentences.native.es;
    const alts = altSet({ en: '/guide', es: '/es/guia', fr: '/fr/guide' });
    const site = {
      [`${O}/guide`]: mkHtml({ canonical: `${O}/guide`, alts }),
      [`${O}/es/guia`]: mkHtml({ lang: 'es', canonical: `${O}/es/guia`, alts, title: es[7], body: `<h1>${es[7]}</h1><p>${es[1]}</p>` }),
    };
    const asked = [];
    const fetchUrl = async (u) => {
      asked.push(u);
      const html = site[u];
      if (!html) return { ok: false, status: 404, text: '', headers: new Map() };
      return { ok: true, status: 200, text: html, headers: new Map([['content-type', 'text/html']]) };
    };
    const listSitemapUrls = async () => [`${O}/guide`];
    const out = [];
    const cfg = path.join(tmp, 'cfg.json');
    fs.writeFileSync(cfg, JSON.stringify({ origin: O, private_dir: '~/.claude/pctest-gsc/kw' }));
    const allowFile = path.join(tmp, 'allow.json');
    fs.writeFileSync(allowFile, '{}');
    const args = ['--live', O, '--corpus', path.join(tmp, 'none.jsonl'), '--now', '2026-12-07', '--languages-file', path.join(here, 'fixtures', 'languages.json'), '--config', cfg, '--untranslated-allow', allowFile];
    const code = await P.main(args, (l) => out.push(l), { fetchUrl, listSitemapUrls });
    assert.equal(code, 1, out.join('\n'));
    assert.deepEqual(out.filter((l) => l.startsWith('FAIL')), [`FAIL hreflang ${O}/guide: hreflang="fr" target not found: ${O}/fr/guide (HTTP 404); linked from ${O}/guide`]);
    assert.equal(asked.filter((u) => u === `${O}/es/guia`).length, 1);
    assert.equal(asked.filter((u) => u === `${O}/fr/guide`).length, 1);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('CLI languages: a localized slug in another script matches in its raw and its escaped form', async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pc-slug-'));
  try {
    const dist = path.join(tmp, 'dist');
    const ru = sentences.native.ru;
    const slug = 'гид-по-обоям';
    const raw = `${O}/ru/${slug}`;
    const escaped = `${O}/ru/${encodeURIComponent(slug)}`;
    const put = (p, html) => {
      const dir = path.join(dist, ...p.split('/').filter(Boolean));
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, 'index.html'), html);
    };
    // the English page writes the Russian URL raw, the Russian page writes it escaped
    put('/guide', mkHtml({ canonical: `${O}/guide`, alts: [['en', `${O}/guide`], ['ru', raw], ['x-default', `${O}/guide`]] }));
    put(`/ru/${slug}`, mkHtml({ lang: 'ru', canonical: escaped, alts: [['en', `${O}/guide`], ['ru', escaped], ['x-default', `${O}/guide`]], title: ru[6], desc: ru[0], body: `<h1>${ru[6]}</h1><p>${ru[1]}</p>` }));
    const cfg = path.join(tmp, 'cfg.json');
    fs.writeFileSync(cfg, JSON.stringify({ origin: O, private_dir: '~/.claude/pctest-gsc/kw' }));
    fs.writeFileSync(path.join(tmp, 'allow.json'), '{}');
    const args = ['--dist', dist, '--config', cfg, '--corpus', path.join(tmp, 'none.jsonl'), '--now', '2026-12-07', '--languages-file', path.join(here, 'fixtures', 'languages.json'), '--untranslated-allow', path.join(tmp, 'allow.json')];
    const out = [];
    const log = (l) => out.push(l);
    assert.equal(await P.main(args, log), 0, out.join('\n'));
    assert.match(out.at(-1), /2 pages \(2 indexable\), 0 posts .* 0 FAIL/);
    for (const page of [`/ru/${slug}`, `/ru/${encodeURIComponent(slug)}`, escaped]) {
      out.length = 0;
      assert.equal(await P.main([...args, '--page', page], log), 0, out.join('\n'));
      assert.match(out.at(-1), /1 pages \(1 indexable\)/, page);
      assert.ok(out.includes('by language: ru 1'));
    }
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
