import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as D from '../dedupe-check.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const fx = (name) => fs.readFileSync(path.join(here, 'fixtures', name), 'utf8');
const fixtures = {
  faithwall: 'post-faithwall.html',
  quranwall: 'post-quranwall.html',
  notewall: 'post-notewall.html',
  vocabee: 'post-vocabee.html',
  dreamwall: 'post-dreamwall.html',
};
const extract = (site) => D.extractPage(fx(fixtures[site]), { url: `https://${site}.example.com/blog/x` });

// ---------------------------------------------------------------- parser
test('parser: void elements, implicit p and li closes, raw script, entities', () => {
  const root = D.parseHtml(
    '<div><p>one<p>two &amp; &#x41;&nbsp;&quot;q&quot;<br>after<ul><li>a<li>b</ul><script>var x = "<p>no</p>";</script><img src=a.png alt=x><style>p{}</style></div>',
  );
  const ps = D.findAll(root, (e) => e.tag === 'p');
  assert.equal(ps.length, 2);
  assert.equal(D.plainText(ps[0]), 'one');
  assert.equal(D.plainText(ps[1]), 'two & A "q" after');
  const lis = D.findAll(root, (e) => e.tag === 'li');
  assert.deepEqual(lis.map((l) => D.plainText(l)), ['a', 'b']);
  // the <p> inside the script string is not an element
  assert.equal(D.findAll(root, (e) => e.tag === 'p').length, 2);
  const img = D.findAll(root, (e) => e.tag === 'img')[0];
  assert.equal(img.attrs.src, 'a.png');
  assert.equal(img.attrs.alt, 'x');
});

test('parser: comments merge text, attributes keep > inside quotes, stray end tags ignored', () => {
  const root = D.parseHtml('<p>a<!-- -->b <a title="x > y" href=\'/z\'>c</a></span></p>text');
  const p = D.findAll(root, (e) => e.tag === 'p')[0];
  assert.equal(D.plainText(p), 'ab c');
  assert.equal(D.findAll(root, (e) => e.tag === 'a')[0].attrs.title, 'x > y');
});

// ---------------------------------------------------------------- tokens
test('tokenize, stem and content tokens', () => {
  assert.deepEqual(D.tokenize("Don't stop: Bible-verses, 2026!"), ['dont', 'stop', 'bible', 'verses', '2026']);
  assert.equal(D.stem('verses'), 'verse');
  assert.equal(D.stem('batteries'), 'battery');
  assert.equal(D.stem('boxes'), 'box');
  assert.equal(D.stem('class'), 'class');
  assert.equal(D.stem('focus'), 'focus');
  assert.deepEqual(D.contentTokens('The apps for your phones'), ['app', 'phone']);
});

// ---------------------------------------------------------------- extraction
test('extractPage: head data on all five layouts', () => {
  for (const site of Object.keys(fixtures)) {
    const p = extract(site);
    assert.equal(p.url, `https://${site}.example.com/blog/${p.url.split('/').pop()}`, site);
    assert.equal(p.canonical, p.url);
    assert.equal(p.h1Count, 1, site);
    assert.match(p.robots, /max-image-preview:large/);
    assert.equal(p.noindex, false);
    assert.equal(p.datePublished, '2026-12-01T09:00:00.000Z', site);
    assert.equal(p.dateModified, '2026-12-03T09:00:00.000Z', site);
    assert.equal(p.metaPublished, '2026-12-01T09:00:00.000Z');
    assert.equal(p.ogImageWidth, 1600);
    assert.ok(p.ogImage.startsWith(`https://${site}.example.com/`));
    assert.ok(p.jsonld.some((n) => n['@type'] === 'BlogPosting'));
    assert.ok(p.jsonld.some((n) => n['@type'] === 'BreadcrumbList'));
    assert.match(p.textHash, /^[0-9a-f]{64}$/);
    assert.ok(p.words > 30);
  }
});

test('extractPage: the H1 split into many spans reads as one line (dreamwall)', () => {
  assert.equal(extract('dreamwall').h1, 'Epsilon Board Guide');
});

test('extractPage: article scope is the article holding the H1, nested cards are dropped (vocabee)', () => {
  const p = extract('vocabee');
  assert.ok(!p.text.includes('Epsilon related post title'));
  assert.ok(!p.text.includes('Keep reading'));
  assert.ok(p.text.includes('How does one cycle work?'));
  assert.deepEqual(p.headings.map((h) => h.text), ['How does one cycle work?', 'What does a review look like?']);
});

test('extractPage: text drops nav, footer, aside, nosnippet, aria-hidden, byline, TOC, related lists', () => {
  const p = extract('faithwall');
  for (const gone of ['Footer text', 'Install card text', 'Get Example App', 'December 3, 2026', 'min read', 'Beta post link', 'On this page', 'Home']) {
    assert.ok(!p.text.includes(gone), `text should not contain "${gone}"`);
  }
  assert.ok(p.text.includes('A synthetic dek'));
  assert.ok(p.text.includes('Quoted line'));
  assert.ok(p.headings.every((h) => h.text !== 'Get Example App'));
  const q = extract('quranwall');
  assert.ok(!q.text.includes('On this page'));
  assert.ok(!q.text.includes('Published'));
  const d = extract('dreamwall');
  assert.ok(!d.text.includes('By Pat Example'));
  assert.ok(!d.text.includes('9 min read'));
  assert.ok(!d.text.includes('Get the app'));
  assert.ok(!d.text.includes('2 sections'));
  const n = extract('notewall');
  assert.ok(!n.text.includes('Share'));
  assert.ok(!n.text.includes('November 2, 2026'));
});

test('extractPage: shingleText also drops quotes and figures', () => {
  const p = extract('faithwall');
  assert.ok(p.text.includes('Quoted line that must stay out'));
  assert.ok(!p.shingleText.includes('Quoted line'));
  assert.ok(p.shingleText.includes('alpha verse'));
});

test('extractPage: textHash ignores a new related post and a date change but not a text change', () => {
  const base = fx('post-faithwall.html');
  const h0 = D.extractPage(base).textHash;
  const withLink = base.replace('<li><a href="/blog/gamma">Gamma post link</a></li>', '<li><a href="/blog/gamma">Gamma post link</a></li><li><a href="/blog/new">A brand new related post</a></li>');
  assert.notEqual(withLink, base);
  assert.equal(D.extractPage(withLink).textHash, h0);
  const withDate = base.replace('December 3, 2026', 'December 9, 2026').replace('"dateModified":"2026-12-03', '"dateModified":"2026-12-09');
  assert.equal(D.extractPage(withDate).textHash, h0);
  assert.equal(D.extractPage(withDate).dateModified, '2026-12-09T09:00:00.000Z');
  const edited = base.replace('and tap the button', 'and press the button');
  assert.notEqual(D.extractPage(edited).textHash, h0);
});

test('extractPage: JSON-LD in an array, dates fall back to article metas, noindex, missing alt', () => {
  const html = `<html><head><title>T</title>
  <meta name="robots" content="noindex, nofollow"><meta name="googlebot" content="nosnippet">
  <meta property="article:published_time" content="2026-01-02"><meta property="article:modified_time" content="2026-01-03">
  <script type="application/ld+json">[{"@type":"Organization"},{"@type":["Thing","NewsArticle"],"datePublished":"2026-02-02"}]</script>
  <script type="application/ld+json">{ broken json</script></head>
  <body><main><h1>Hello</h1><p>Body text here.</p><img src="/a.jpg"><img src="/b.jpg" alt=""><img src="/c.jpg" alt="" role="presentation"><div aria-hidden="true"><img src="/d.jpg" alt=""></div></main></body></html>`;
  const p = D.extractPage(html, { url: 'https://example.com/blog/t/' });
  assert.equal(p.url, 'https://example.com/blog/t');
  assert.equal(p.noindex, true);
  assert.match(p.robots, /nosnippet/);
  assert.equal(p.datePublished, '2026-02-02');
  assert.equal(p.dateModified, '2026-01-03'); // fallback meta
  assert.equal(p.ogImageWidth, null);
  assert.deepEqual(p.images.map((i) => [i.alt, i.decorative]), [[null, false], ['', false], ['', true], ['', true]]);
  assert.equal(p.jsonld.length, 2);
});

// ---------------------------------------------------------------- quick answer
test('quick answer: found on all five live layouts, label stripped, answer is the text after the label', () => {
  const expectStart = {
    faithwall: 'Example App keeps the alpha verse',
    quranwall: 'Beta ayah setup, in short',
    notewall: 'Gamma App is the best notes app',
    vocabee: 'Delta words are reviewed',
    dreamwall: 'To make an epsilon board',
  };
  for (const site of Object.keys(fixtures)) {
    const qa = extract(site).quickAnswer;
    assert.ok(qa, site);
    assert.equal(qa.source, 'label', site);
    assert.ok(qa.text.startsWith(expectStart[site]), `${site}: ${qa.text}`);
    assert.ok(!/^quick answer/i.test(qa.text), site);
    assert.equal(qa.nosnippet, false);
    assert.ok(qa.words > 10 && qa.words < 60, `${site} words ${qa.words}`);
  }
});

test('quick answer: marker wins, label inline, first-paragraph fallback, nosnippet flag', () => {
  const wrap = (body) => `<html><body><article><header><h1>H</h1><p class="post-dek">Dek text here.</p><p class="post-byline">By A · 3 min read</p></header>${body}<h2>Next</h2><p>More.</p></article></body></html>`;
  const marker = D.extractPage(wrap('<p>Intro.</p><div data-quick-answer>Quick answer: Use the marker text.</div>')).quickAnswer;
  assert.deepEqual([marker.source, marker.text], ['marker', 'Use the marker text.']);
  const inline = D.extractPage(wrap('<p><strong>Quick answer:</strong> Do the inline thing today.</p>')).quickAnswer;
  assert.deepEqual([inline.source, inline.text], ['label', 'Do the inline thing today.']);
  const inShort = D.extractPage(wrap('<p>In short, it works well.</p>')).quickAnswer;
  assert.deepEqual([inShort.source, inShort.text], ['label', 'it works well.']);
  const fallback = D.extractPage(wrap('<figure><img src="a.jpg" alt="a"></figure><nav><p>Menu</p></nav><p>First real paragraph of the body.</p>')).quickAnswer;
  assert.deepEqual([fallback.source, fallback.text], ['first-paragraph', 'First real paragraph of the body.']);
  const nosnip = D.extractPage(wrap('<div data-nosnippet><p>Quick Answer</p><p>Hidden from snippets entirely.</p></div>')).quickAnswer;
  assert.equal(nosnip.nosnippet, true);
  assert.equal(nosnip.text, 'Hidden from snippets entirely.');
  assert.equal(D.extractPage('<html><body><article><h1>H</h1></article></body></html>').quickAnswer, null);
});

test('quick answer: a label after the first h2 is not the answer', () => {
  const html = '<html><body><article><h1>H</h1><p>Opening paragraph.</p><h2>A</h2><p>Answer: this is later.</p></article></body></html>';
  const qa = D.extractPage(html).quickAnswer;
  assert.equal(qa.source, 'first-paragraph');
  assert.equal(qa.text, 'Opening paragraph.');
});

// ---------------------------------------------------------------- similarity
const rec = (url, text, extra = {}) => ({
  url,
  site: 's',
  title: extra.title ?? url,
  h1: extra.h1 ?? '',
  headings: extra.headings ?? [],
  date_published: extra.date ?? '2026-01-01',
  text,
  shingle_text: extra.shingle ?? text,
  text_hash: D.hashText(text),
});

const lorem = (seed, n) => {
  // mulberry32: a small seeded PRNG, so the synthetic texts are reproducible and unrelated
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const words = [];
  for (let i = 0; i < n; i++) words.push('w' + Math.floor(next() * 5000));
  return words.join(' ');
};

test('cosine: identical = 1, unrelated near 0', () => {
  const a = rec('https://e.com/blog/a', 'lock screen verse wallpaper iphone shortcut');
  const b = rec('https://e.com/blog/b', 'garden tomatoes watering compost');
  const idf = D.buildIdf([a, b]);
  const va = D.tfidfVector(a, idf);
  assert.ok(Math.abs(D.cosine(va, va) - 1) < 1e-9);
  assert.equal(D.cosine(va, D.tfidfVector(b, idf)), 0);
});

test('copyScore: longest run in words, containment, boilerplate removal', () => {
  const shared = lorem(7, 40);
  const a = rec('https://e.com/blog/a', `${lorem(1, 60)} ${shared} ${lorem(2, 60)}`);
  const b = rec('https://e.com/blog/b', `${lorem(3, 50)} ${shared} ${lorem(4, 50)}`);
  const cp = D.copyScore(a, b);
  assert.equal(cp.run, 40);
  assert.equal(cp.start, shared.split(/\s+/).slice(0, 8).join(' ').toLowerCase());
  assert.ok(cp.containment > 0.2 && cp.containment < 0.5, String(cp.containment));
  // remove the shared shingles as boilerplate: nothing left
  const boil = new Set(D.prep(a).shingleSet);
  const gone = D.copyScore(a, b, boil, boil);
  assert.equal(gone.run, 0);
  assert.equal(gone.containment, 0);
  const none = D.copyScore(a, rec('https://e.com/blog/c', lorem(9, 100)));
  assert.ok(none.run < 6);
});

test('boilerplateSet: 30% of posts and at least 3 posts', () => {
  const common = lorem(11, 12);
  const mk = (i, withCommon) => rec(`https://e.com/blog/p${i}`, `${lorem(100 + i, 40)} ${withCommon ? common : ''}`);
  const ten = Array.from({ length: 10 }, (_, i) => mk(i, i < 3));
  assert.ok(D.boilerplateSet(ten).has(common.split(' ').slice(0, 5).join(' ')));
  const two = Array.from({ length: 10 }, (_, i) => mk(i + 20, i < 2));
  assert.ok(!D.boilerplateSet(two).has(common.split(' ').slice(0, 5).join(' ')));
  assert.equal(D.boilerplateSet(ten.slice(0, 2)).size, 0);
});

const heads = (...t) => t.map((text) => ({ level: 2, text }));

test('skeleton: topic words removed, digits and plurals folded, short skeletons skipped', () => {
  const a = rec('https://e.com/blog/psalm-91-wallpaper', 'x', {
    title: 'Psalm 91 Wallpaper iPhone',
    headings: heads('What is Psalm 91?', 'Does it fit the clock?', 'Where this gets hard', 'Two easy ways to set it', 'So which should you pick?'),
  });
  const b = rec('https://e.com/blog/john-3-16-wallpaper', 'x', {
    title: 'John 3:16 Wallpaper iPhone',
    headings: heads('What is John 3:16?', 'Does it fit the clock', 'Where this gets hard?', 'Two easy way to set it', 'So which should you pick'),
  });
  assert.equal(D.skeletonSimilarity(a, b), 1);
  const c = rec('https://e.com/blog/other', 'x', { title: 'Other', headings: heads('Garden soil basics', 'Tomato varieties', 'Pest control tricks', 'Harvest timing', 'Storage tips') });
  assert.ok(D.skeletonSimilarity(a, c) <= 0.2);
  const short = rec('https://e.com/blog/short', 'x', { headings: heads('One', 'Two') });
  assert.equal(D.skeletonSimilarity(a, short), null);
  assert.deepEqual([...D.normalizeHeading('Top 10 Apps in 2026', new Set(['app']))].sort(), ['#', 'top']);
});

test('analyze: a lightly edited copy FAILs topic, copy and outline; a distinct post passes', () => {
  const body = lorem(5, 300);
  const base = rec('https://e.com/blog/base', body, {
    title: 'Base',
    headings: heads('Alpha thing first', 'Beta thing second', 'Gamma thing third', 'Delta thing fourth'),
  });
  const others = Array.from({ length: 8 }, (_, i) =>
    rec(`https://e.com/blog/o${i}`, lorem(200 + i, 300), { headings: heads(`H${i}a unique${i}`, `H${i}b other${i}`, `H${i}c more${i}`, `H${i}d last${i}`) }),
  );
  const dupText = body.split(' ').map((w, i) => (i % 25 === 0 ? 'edit' + i : w)).join(' ');
  const dup = rec('https://e.com/blog/dup', dupText, { title: 'Dup', headings: base.headings });
  const fresh = rec('https://e.com/blog/fresh', lorem(999, 300), { headings: heads('Zeta aa', 'Eta bb', 'Theta cc', 'Iota dd') });
  const T = { topic: 0.6, run: 40, contain: 0.2, skel: 0.8 };
  const ctx = { site: 's', sitePosts: [base, ...others], otherSites: new Map(), thresholds: T };
  const [rDup, rFresh] = D.analyze([dup, fresh], ctx);
  assert.deepEqual([...new Set(rDup.findings.map((f) => f.check))].sort(), ['copy', 'outline', 'topic']);
  assert.equal(rFresh.findings.length, 0);
  // allow-list pair skips the comparison
  const allow = new Set([D.pairKey(dup.url, base.url)]);
  const [rAllowed] = D.analyze([dup], { ...ctx, allow });
  assert.equal(rAllowed.findings.length, 0);
  // same-URL never compared
  const [rSelf] = D.analyze([base], ctx);
  assert.equal(rSelf.findings.length, 0);
});

test('analyze: copied passage from another site FAILs on copy only', () => {
  const passage = lorem(77, 80);
  const mine = rec('https://a.com/blog/mine', `${lorem(1, 200)} ${passage} ${lorem(2, 200)}`, { headings: heads('One a', 'Two b', 'Three c', 'Four d') });
  const theirs = rec('https://b.com/blog/theirs', `${lorem(3, 200)} ${passage} ${lorem(4, 200)}`, { headings: heads('Uno x', 'Dos y', 'Tres z', 'Cuatro w') });
  const ctx = { site: 'a', sitePosts: [mine], otherSites: new Map([['b', [theirs]]]), thresholds: { topic: 0.6, run: 59, contain: 0.16, skel: 0.8 } };
  const [r] = D.analyze([mine], ctx);
  const kinds = r.findings.map((f) => f.check);
  assert.ok(kinds.includes('copy'));
  assert.ok(!kinds.includes('topic'));
  assert.match(r.findings.find((f) => f.check === 'copy').msg, /b\.com/);
  assert.ok(r.findings.find((f) => f.check === 'copy').msg.includes(`starting "${passage.split(/\s+/).slice(0, 8).join(' ').toLowerCase()} ..."`));
});

test('percentile and threshold suggestion', () => {
  const s = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  assert.equal(D.percentile(s, 0.5), 5);
  assert.equal(D.percentile(s, 0.9), 9);
  assert.equal(D.percentile(s, 0.99), 10);
  assert.equal(D.percentile([], 0.5), null);
  const sug = D.suggestThresholds({
    topic: [{ score: 0.569 }, { score: 0.54 }],
    run: [{ score: 54 }, { score: 49 }],
    contain: [{ score: 0.125 }, { score: 0.1 }],
    skel: [{ score: 1 }, { score: 0.6 }],
  });
  assert.equal(sug.topic.threshold, 0.6);
  assert.equal(sug.run.threshold, 59);
  assert.equal(sug.run.withoutTop, 54);
  assert.equal(sug.contain.threshold, 0.16);
  assert.equal(sug.skel.withoutTop, 0.63);
});

// ---------------------------------------------------------------- misc helpers
test('sitemap parsing, post URL rules, dist path mapping, config site name', () => {
  const idx = D.parseSitemap('<sitemapindex><sitemap><loc>https://e.com/s1.xml</loc></sitemap></sitemapindex>');
  assert.equal(idx.isIndex, true);
  assert.deepEqual(idx.locs, ['https://e.com/s1.xml']);
  const urls = D.parseSitemap('<urlset><url><loc>https://e.com/a?x=1&amp;y=2</loc></url></urlset>');
  assert.deepEqual(urls.locs, ['https://e.com/a?x=1&y=2']);
  assert.equal(D.isPostUrl('https://e.com/blog/slug'), true);
  assert.equal(D.isPostUrl('https://e.com/blog/slug/'), true);
  assert.equal(D.isPostUrl('https://e.com/blog'), false);
  assert.equal(D.isPostUrl('https://e.com/blog/'), false);
  assert.equal(D.isPostUrl('https://e.com/blog/a/b'), false);
  assert.equal(D.isPostUrl('/notes/x', '/notes/'), true);
  assert.equal(D.distFileToPath('/d/blog/x/index.html', '/d'), '/blog/x');
  assert.equal(D.distFileToPath('/d/about.html', '/d'), '/about');
  assert.equal(D.distFileToPath('/d/index.html', '/d'), '/');
  assert.equal(D.siteFromConfig({ private_dir: '~/.claude/faithwall-gsc/kw' }), 'faithwall');
  assert.equal(D.siteFromConfig({ private_dir: '/x/notewall/kw' }), 'notewall');
});

test('limiter: at most 3 in flight and starts spaced apart', async () => {
  const run = D.makeLimiter({ concurrency: 3, spacingMs: 40 });
  let active = 0;
  let max = 0;
  const starts = [];
  await Promise.all(
    Array.from({ length: 7 }, () =>
      run(async () => {
        starts.push(Date.now());
        active++;
        max = Math.max(max, active);
        await new Promise((r) => setTimeout(r, 90));
        active--;
      }),
    ),
  );
  assert.ok(max <= 3);
  for (let i = 1; i < starts.length; i++) assert.ok(starts[i] - starts[i - 1] >= 35, `gap ${starts[i] - starts[i - 1]}`);
});

// ---------------------------------------------------------------- CLI end to end (no network)
test('CLI: export, gate (0 candidates, then new, changed, duplicate), check, calibrate', async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dedupe-test-'));
  try {
    const dist = path.join(tmp, 'dist');
    const corpus = path.join(tmp, 'corpus');
    fs.mkdirSync(path.join(dist, 'blog'), { recursive: true });
    const cfg = path.join(tmp, 'cfg.json');
    fs.writeFileSync(cfg, JSON.stringify({ site: 'test.example.com', origin: 'https://test.example.com', private_dir: '~/.claude/testsite-gsc/kw' }));
    const put = (slug, html) => {
      fs.mkdirSync(path.join(dist, 'blog', slug), { recursive: true });
      fs.writeFileSync(path.join(dist, 'blog', slug, 'index.html'), html);
    };
    const page = (slug, body, h2s) =>
      `<html><head><title>${slug}</title><link rel="canonical" href="https://test.example.com/blog/${slug}"></head><body><article><h1>${slug}</h1>${body}${h2s.map((h) => `<h2>${h}</h2>`).join('')}</article></body></html>`;
    const p1 = lorem(1, 250);
    put('one-post', page('one-post', `<p>${p1}</p>`, ['Apples first', 'Pears second', 'Plums third']));
    put('two-post', page('two-post', `<p>${lorem(2, 250)}</p>`, ['Rivers alpha', 'Lakes beta', 'Seas gamma']));
    fs.writeFileSync(path.join(dist, 'blog', 'index.html'), '<html><body><h1>Blog</h1></body></html>');
    const out = [];
    const log = (l) => out.push(l);
    const base = ['--config', cfg, '--corpus-dir', corpus];

    assert.equal(await D.main(['--gate', '--dist', dist, ...base], log), 0);
    assert.ok(out.some((l) => /corpus missing/.test(l)), 'missing corpus warns');

    out.length = 0;
    assert.equal(await D.main(['--export', '--dist', dist, ...base], log), 0);
    const lines = fs.readFileSync(path.join(corpus, 'testsite.jsonl'), 'utf8').trim().split('\n').map(JSON.parse);
    assert.equal(lines.length, 2);
    assert.deepEqual(Object.keys(lines[0]).sort(), ['date_modified', 'date_published', 'engine', 'exported_at', 'h1', 'headings', 'qa_words', 'shingle_text', 'site', 'text', 'text_hash', 'title', 'url', 'words'].sort());
    assert.equal(lines[0].engine, 'dedupe-check 1.0.0');
    assert.equal(fs.readdirSync(corpus).filter((f) => f.includes('.tmp-')).length, 0);

    out.length = 0;
    assert.equal(await D.main(['--gate', '--dist', dist, ...base], log), 0);
    assert.match(out.at(-1), /2 posts in dist, 0 candidates, 0 FAIL/);

    // a new, distinct post passes
    put('three-post', page('three-post', `<p>${lorem(3, 250)}</p>`, ['Trains delta', 'Planes epsilon', 'Boats zeta']));
    out.length = 0;
    assert.equal(await D.main(['--gate', '--dist', dist, ...base], log), 0);
    assert.match(out.at(-1), /1 candidates, 0 FAIL/);

    // a new near-duplicate fails
    put('dup-post', page('dup-post', `<p>${p1.replace(/w(\d)/, 'x$1')}</p>`, ['Apples first', 'Pears second', 'Plums third']));
    out.length = 0;
    assert.equal(await D.main(['--gate', '--dist', dist, ...base], log), 1);
    assert.ok(out.some((l) => l.startsWith('FAIL topic https://test.example.com/blog/dup-post')));
    assert.ok(out.some((l) => l.startsWith('FAIL copy https://test.example.com/blog/dup-post')));

    // allow-list rescues it
    const allow = path.join(tmp, 'allow.json');
    fs.writeFileSync(allow, JSON.stringify({ pairs: [['https://test.example.com/blog/dup-post', 'https://test.example.com/blog/one-post', 'test']] }));
    out.length = 0;
    assert.equal(await D.main(['--gate', '--dist', dist, ...base, '--allow', allow], log), 0);

    // a changed post is a candidate
    fs.rmSync(path.join(dist, 'blog', 'dup-post'), { recursive: true });
    fs.rmSync(path.join(dist, 'blog', 'three-post'), { recursive: true });
    put('two-post', page('two-post', `<p>${lorem(2, 250)} and one more sentence</p>`, ['Rivers alpha', 'Lakes beta', 'Seas gamma']));
    out.length = 0;
    assert.equal(await D.main(['--gate', '--dist', dist, ...base], log), 0);
    assert.ok(out.some((l) => /candidate .*two-post: changed/.test(l)));

    // --check against a file
    const draft = path.join(tmp, 'draft.html');
    fs.writeFileSync(draft, page('draft-post', `<p>${p1}</p>`, ['Apples first', 'Pears second', 'Plums third']));
    out.length = 0;
    assert.equal(await D.main(['--check', draft, ...base], log), 1);

    // calibrate runs on the corpus dir
    out.length = 0;
    const code = await D.main(['--calibrate', '--corpus-dir', corpus], log);
    assert.ok(code === 0 || code === 1);
    assert.ok(out.some((l) => l.includes('== topic')));

    // usage errors and --version
    assert.equal(await D.main(['--gate', '--export'], () => {}), 64);
    assert.equal(await D.main([], () => {}), 64);
    assert.equal(await D.main(['--bogus'], () => {}), 64);
    out.length = 0;
    assert.equal(await D.main(['--version'], log), 0);
    assert.equal(out[0], '1.0.0');
    assert.equal(await D.main(['--gate', '--dist', path.join(tmp, 'nope'), ...base], () => {}), 2);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
