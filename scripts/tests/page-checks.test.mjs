import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as P from '../page-checks.mjs';
import { extractPage } from '../dedupe-check.mjs';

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
    const args = ['--dist', dist, '--config', cfg, '--corpus', corpus, '--briefs', path.join(tmp, 'briefs'), '--now', '2026-12-06'];

    assert.equal(await P.main(args, log), 0);
    assert.match(out.at(-1), /1 pages \(1 indexable\), 1 posts \(0 new, 0 changed\), 0 FAIL/);

    // a WARN on an unchanged post is counted, not listed; --all-warnings lists it
    const withFig = html.replace('<h2', '<figure><img src="/blog-thumbnails/x.jpg" alt=""/></figure><h2');
    fs.writeFileSync(path.join(dist, 'blog', 'alpha-verse-guide', 'index.html'), withFig);
    const pf = extractPage(withFig, { url: 'https://faithwall.example.com/blog/alpha-verse-guide' });
    const corpusFig = path.join(tmp, 'cf.jsonl');
    fs.writeFileSync(corpusFig, JSON.stringify({ url: pf.url, text_hash: pf.textHash, date_modified: pf.dateModified, qa_words: 21 }) + '\n');
    const argsFig = ['--dist', dist, '--config', cfg, '--corpus', corpusFig, '--briefs', path.join(tmp, 'briefs'), '--now', '2026-12-06'];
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
    assert.equal(await P.main(['--dist', dist, '--config', cfg, '--corpus', path.join(tmp, 'none.jsonl'), '--now', '2026-12-06'], log), 0);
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
    assert.equal(out[0], '1.0.0');
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
