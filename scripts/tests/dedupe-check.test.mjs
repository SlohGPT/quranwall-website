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
    // no language list: one language, the site's own languages.json is not read
    const base = ['--config', cfg, '--corpus-dir', corpus, '--languages-file', path.join(tmp, 'no-languages.json')];

    assert.equal(await D.main(['--gate', '--dist', dist, ...base], log), 0);
    assert.ok(out.some((l) => /corpus missing/.test(l)), 'missing corpus warns');

    out.length = 0;
    assert.equal(await D.main(['--export', '--dist', dist, ...base], log), 0);
    const lines = fs.readFileSync(path.join(corpus, 'testsite.jsonl'), 'utf8').trim().split('\n').map(JSON.parse);
    assert.equal(lines.length, 2);
    assert.deepEqual(Object.keys(lines[0]).sort(), ['date_modified', 'date_published', 'engine', 'exported_at', 'h1', 'headings', 'lang', 'qa_words', 'shingle_text', 'site', 'text', 'text_hash', 'title', 'url', 'words'].sort());
    assert.equal(lines[0].lang, 'en');
    assert.equal(lines[0].engine, `dedupe-check ${D.VERSION}`);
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
    assert.equal(out[0], D.VERSION);
    assert.equal(D.VERSION, '1.1.0');
    assert.equal(await D.main(['--gate', '--dist', path.join(tmp, 'nope'), ...base], () => {}), 2);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

// ---------------------------------------------------------------- languages (1.1.0)
const LANGS_FILE = path.join(here, 'fixtures', 'languages.json');
const LANGS = D.loadLangs(LANGS_FILE);

// seeded text from a word list (same generator as lorem)
const textFrom = (vocab, seed, n, sep = ' ') => {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const out = [];
  for (let i = 0; i < n; i++) out.push(vocab[Math.floor(next() * vocab.length)]);
  return out.join(sep);
};
const ES_WORDS =
  'versículo biblia pantalla bloqueo teléfono oración mañana esperanza ansiedad fortaleza camino palabra corazón promesa descanso gracia salmo evangelio fondo imagen recordatorio hábito lectura silencio memoria consuelo paciencia confianza temor alegría familia trabajo noche semana momento lugar vida tiempo mundo amigo iglesia pastor estudio cuaderno ventana jardín montaña río ciudad puerta mesa libro carta música canción reloj calle puente bosque lluvia viento estrella'.split(' ');
const ZH_A = '经文 圣经 锁屏 手机 祷告 早晨 盼望 焦虑 力量 道路 话语 心灵 应许 安息 恩典 诗篇 福音 壁纸 图片 提醒 习惯 阅读 安静 记忆 安慰 忍耐 信心 惧怕 喜乐 家庭'.split(' ');
const ZH_B = '花园 高山 河流 城市 桌子 书本 音乐 歌曲 钟表 街道 桥梁 森林 下雨 刮风 星星 窗户 朋友 教会 牧师 学习 笔记 世界 时间 生活 地方 夜晚 星期 工作 咖啡 火车'.split(' ');

test('languages: page language from the path, then <html lang>, then the default', () => {
  assert.equal(D.resolvePageLang('https://e.com/es/blog/x', 'en', LANGS), 'es');
  assert.equal(D.resolvePageLang('https://e.com/ZH-Hans/blog/x', '', LANGS), 'zh-hans');
  assert.equal(D.resolvePageLang('https://e.com/blog/x', 'pt-BR', LANGS), 'pt');
  assert.equal(D.resolvePageLang('https://e.com/blog/x', 'zh', LANGS), 'zh-hans');
  assert.equal(D.resolvePageLang('https://e.com/blog/x', 'ja', LANGS), 'en');
  assert.equal(D.resolvePageLang('https://e.com/especial/x', '', LANGS), 'en');
  assert.equal(D.resolvePageLang('https://e.com/es/blog/x', 'es', null), null);
  // post URLs under a language prefix are posts
  assert.equal(D.isPostUrl('https://e.com/es/blog/mi-post', '/blog/', LANGS), true);
  assert.equal(D.isPostUrl('https://e.com/es/blog/', '/blog/', LANGS), false);
  assert.equal(D.isPostUrl('https://e.com/es/blog/mi-post'), false);
  // extractPage: lang, hreflang list, description
  const html =
    '<html lang="es"><head><title>Hola</title><meta name="description" content="Una frase."><link rel="canonical" href="https://e.com/es/blog/mi-post">' +
    '<link rel="alternate" hreflang="en" href="https://e.com/blog/my-post"><link rel="alternate" hreflang="es" href="https://e.com/es/blog/mi-post">' +
    '<link rel="alternate" hreflang="x-default" href="https://e.com/blog/my-post"><link rel="alternate" type="application/rss+xml" href="/feed.xml"></head>' +
    '<body><article><h1>Hola</h1><p>Texto del artículo.</p></article></body></html>';
  const page = D.extractPage(html, { url: 'https://e.com/es/blog/mi-post', langs: LANGS });
  assert.equal(page.lang, 'es');
  assert.equal(page.htmlLang, 'es');
  assert.equal(page.description, 'Una frase.');
  assert.deepEqual(page.hreflang, [
    { code: 'en', href: 'https://e.com/blog/my-post' },
    { code: 'es', href: 'https://e.com/es/blog/mi-post' },
    { code: 'x-default', href: 'https://e.com/blog/my-post' },
  ]);
  assert.equal(D.toRecord(page, 's').lang, 'es');
  assert.deepEqual(D.twinUrls(page), ['https://e.com/blog/my-post', 'https://e.com/es/blog/mi-post', 'https://e.com/blog/my-post']);
  // without a language list nothing changes: no lang on the page or the record
  const plain = D.extractPage(html, { url: 'https://e.com/es/blog/mi-post' });
  assert.equal(plain.lang, null);
  assert.ok(!('lang' in D.toRecord(plain, 's')));
});

test('languages: only same-language posts are compared; twins are never compared', () => {
  const T = { topic: 0.6, run: 40, contain: 0.2, skel: 0.8 };
  const body = textFrom(ES_WORDS, 5, 300);
  const h = heads('Primero aquí', 'Segundo allí', 'Tercero luego', 'Cuarto después');
  // the English "twin" holds the very same text: the worst case, and still not compared
  const en = rec('https://e.com/blog/base', body, { headings: h });
  const es = { ...rec('https://e.com/es/blog/base-es', body, { headings: h }), lang: 'es' };
  const fillers = Array.from({ length: 6 }, (_, i) => rec(`https://e.com/blog/o${i}`, lorem(300 + i, 300)));
  const esFillers = Array.from({ length: 4 }, (_, i) => ({ ...rec(`https://e.com/es/blog/o${i}`, lorem(400 + i, 300)), lang: 'es' }));
  const ctx = { site: 's', sitePosts: [en, es, ...fillers, ...esFillers], otherSites: new Map(), thresholds: T, langs: LANGS };
  const [rEs, rEn] = D.analyze([es, en], ctx);
  assert.equal(rEs.findings.length, 0, JSON.stringify(rEs.findings));
  assert.equal(rEn.findings.length, 0, JSON.stringify(rEn.findings));
  assert.ok(!rEs.best.topic || !rEs.best.topic.url.includes('/blog/base'));
  assert.equal(D.sameLanguage(en, es), false);
  assert.equal(D.modeOf(en).legacy, true);
  assert.equal(D.modeOf(es).legacy, false);

  // two near-identical Spanish posts FAIL each other
  const dupText = body.split(' ').map((w, i) => (i % 30 === 0 ? 'cambio' + i : w)).join(' ');
  const esDup = { ...rec('https://e.com/es/blog/copia', dupText, { headings: h }), lang: 'es' };
  const [rDup] = D.analyze([esDup], ctx);
  assert.deepEqual([...new Set(rDup.findings.map((f) => f.check))].sort(), ['copy', 'outline', 'topic']);
  assert.ok(rDup.findings.every((f) => f.msg.includes('https://e.com/es/blog/base-es')));

  // the same Spanish text on another site is a copy; the English one there is not compared
  const otherEs = { ...rec('https://b.com/es/blog/theirs', body), site: 'b', lang: 'es' };
  const otherEn = { ...rec('https://b.com/blog/theirs', body), site: 'b' };
  const mine = { ...rec('https://e.com/es/blog/mine', body), lang: 'es' };
  const only = (others) => D.analyze([mine], { site: 's', sitePosts: [mine, ...esFillers], otherSites: new Map([['b', others]]), thresholds: T, langs: LANGS })[0];
  assert.equal(only([otherEn]).findings.length, 0);
  assert.ok(only([otherEs]).findings.some((f) => f.check === 'copy' && f.msg.includes('b.com')));

  // same language, linked as hreflang twins (two regional versions): not compared
  const two = { defaultLang: 'en', languages: [...LANGS.languages, { code: 'pt-pt', path: '/pt-pt', hreflang: 'pt-PT', htmlLang: 'pt-PT', wordSplit: 'space' }], translations: LANGS.translations };
  const br = { ...rec('https://e.com/pt/blog/a', body), lang: 'pt' };
  const eu = { ...rec('https://e.com/pt-pt/blog/a', body), lang: 'pt-pt' };
  const ctx2 = { site: 's', sitePosts: [br, eu, ...fillers], otherSites: new Map(), thresholds: T, langs: two };
  assert.ok(D.analyze([eu], ctx2)[0].findings.length > 0, 'without the twin link they are compared');
  const [rTwin] = D.analyze([{ ...eu, _twins: ['https://e.com/pt/blog/a', 'https://e.com/pt-pt/blog/a'] }], ctx2);
  assert.equal(rTwin.findings.length, 0);

  // calibration pairs never cross languages
  const pairs = D.calibrationPairs(new Map([['s', [en, es, esDup, ...fillers]]]), new Set(), LANGS);
  const urls = new Set(Object.values(pairs).flat().flatMap((p) => [p.a, p.b]));
  assert.ok(Object.values(pairs).flat().length > 0);
  for (const p of Object.values(pairs).flat()) {
    const isEs = (u) => u.includes('/es/');
    assert.equal(isEs(p.a), isEs(p.b), `${p.a} vs ${p.b}`);
  }
  assert.ok(urls.size > 0);
});

test('languages: a zh-Hans pair is split into words by the segmenter', () => {
  const T = { topic: 0.6, run: 40, contain: 0.2, skel: 0.8 };
  const zh = (url, text, extra) => ({ ...rec(url, text, extra), lang: 'zh-hans' });
  const body = textFrom(ZH_A, 3, 400, '');
  const a = zh('https://e.com/zh-hans/blog/a', body);
  // a few characters changed, the rest the same
  const b = zh('https://e.com/zh-hans/blog/b', body.slice(0, 200) + '咖啡' + body.slice(200, 500) + '火车' + body.slice(500));
  const c = zh('https://e.com/zh-hans/blog/c', textFrom(ZH_B, 4, 400, ''));
  const fillers = Array.from({ length: 4 }, (_, i) => zh(`https://e.com/zh-hans/blog/o${i}`, textFrom(ZH_B, 50 + i, 300, '')));
  const ctx = { site: 's', sitePosts: [a, c, ...fillers], otherSites: new Map(), thresholds: T, langs: LANGS };
  const [rB] = D.analyze([b], ctx);
  assert.equal(D.modeOf(a).wordSplit, 'segmenter');
  assert.ok(D.prep(a).shingleList.length > 200, `shingles ${D.prep(a).shingleList.length}`);
  assert.ok(D.prep(a).tf.size >= 20, `terms ${D.prep(a).tf.size}`);
  const kinds = new Set(rB.findings.map((f) => f.check));
  assert.ok(kinds.has('topic') && kinds.has('copy'), JSON.stringify(rB.findings));
  assert.ok(rB.findings.every((f) => f.msg.includes('/zh-hans/blog/a')));
  // an unrelated Chinese post passes against a
  const [rC] = D.analyze([c], { ...ctx, sitePosts: [a] });
  assert.equal(rC.findings.length, 0, JSON.stringify(rC.findings));
  // word count of a segmenter-language page uses the segmenter
  const page = D.extractPage(`<html lang="zh-Hans"><body><article><h1>经文</h1><p>${body}</p></article></body></html>`, { url: 'https://e.com/zh-hans/blog/a', langs: LANGS });
  assert.ok(page.words > 300, `words ${page.words}`);
});

test('languages CLI: Spanish posts gate among themselves; English output is the same with and without a language list', async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dedupe-lang-'));
  try {
    const dist = path.join(tmp, 'dist');
    const cfg = path.join(tmp, 'cfg.json');
    fs.writeFileSync(cfg, JSON.stringify({ site: 'test.example.com', origin: 'https://test.example.com', private_dir: '~/.claude/testsite-gsc/kw' }));
    const put = (rel, html) => {
      fs.mkdirSync(path.join(dist, rel), { recursive: true });
      fs.writeFileSync(path.join(dist, rel, 'index.html'), html);
    };
    const page = (rel, lang, body, h2s, alts = []) =>
      `<html lang="${lang}"><head><title>${rel}</title><link rel="canonical" href="https://test.example.com/${rel}">${alts
        .map(([code, to]) => `<link rel="alternate" hreflang="${code}" href="https://test.example.com/${to}">`)
        .join('')}</head><body><article><h1>${rel}</h1><p>${body}</p>${h2s.map((x) => `<h2>${x}</h2>`).join('')}</article></body></html>`;
    const p1 = lorem(1, 250);
    put('blog/one-post', page('blog/one-post', 'en', p1, ['Apples first', 'Pears second', 'Plums third']));
    put('blog/two-post', page('blog/two-post', 'en', lorem(2, 250), ['Rivers alpha', 'Lakes beta', 'Seas gamma']));
    const run = async (args) => {
      const out = [];
      const code = await D.main(args, (l) => out.push(l));
      return { code, out };
    };
    const withList = (dir) => ['--config', cfg, '--corpus-dir', path.join(tmp, dir), '--languages-file', LANGS_FILE];
    const noList = (dir) => ['--config', cfg, '--corpus-dir', path.join(tmp, dir), '--languages-file', path.join(tmp, 'none.json')];

    // English-only dist: the same lines and exit codes either way
    for (const cmd of [['--gate', '--verbose'], ['--export'], ['--gate', '--verbose']]) {
      const a = await run([...cmd, '--dist', dist, ...withList('c1')]);
      const b = await run([...cmd, '--dist', dist, ...noList('c2')]);
      assert.equal(a.code, b.code);
      assert.deepEqual(a.out.map((l) => l.replaceAll('/c1/', '/c2/')), b.out);
    }
    put('blog/dup-post', page('blog/dup-post', 'en', p1.replace(/w(\d)/, 'x$1'), ['Apples first', 'Pears second', 'Plums third']));
    const a = await run(['--gate', '--verbose', '--dist', dist, ...withList('c1')]);
    const b = await run(['--gate', '--verbose', '--dist', dist, ...noList('c2')]);
    assert.equal(a.code, 1);
    assert.equal(b.code, 1);
    assert.deepEqual(a.out, b.out);
    fs.rmSync(path.join(dist, 'blog', 'dup-post'), { recursive: true });

    // a Spanish twin with the very same text as the English post: a candidate, no FAIL
    const esBody = textFrom(ES_WORDS, 9, 250);
    const alts = [['en', 'blog/one-post'], ['es', 'es/blog/uno-post'], ['x-default', 'blog/one-post']];
    put('es/blog/uno-post', page('es/blog/uno-post', 'es', p1, ['Apples first', 'Pears second', 'Plums third'], alts));
    put('es/blog/dos-post', page('es/blog/dos-post', 'es', esBody, ['Ríos primero', 'Lagos segundo', 'Mares tercero']));
    let r = await run(['--gate', '--dist', dist, ...withList('c1')]);
    assert.equal(r.code, 0, r.out.join('\n'));
    assert.match(r.out.at(-1), /4 posts in dist, 2 candidates, 0 FAIL/);
    r = await run(['--export', '--dist', dist, ...withList('c1')]);
    assert.equal(r.code, 0);
    const lines = fs.readFileSync(path.join(tmp, 'c1', 'testsite.jsonl'), 'utf8').trim().split('\n').map(JSON.parse);
    assert.deepEqual(lines.map((l) => `${l.lang} ${new URL(l.url).pathname}`).sort(), ['en /blog/one-post', 'en /blog/two-post', 'es /es/blog/dos-post', 'es /es/blog/uno-post']);
    assert.ok(lines.every((l) => !('_twins' in l) && !('_page' in l)));

    // a second Spanish post that copies the first Spanish one fails, and names the Spanish post
    put('es/blog/tres-post', page('es/blog/tres-post', 'es', esBody.replace(/ \S+ /, ' cambio '), ['Ríos primero', 'Lagos segundo', 'Mares tercero']));
    // and a Spanish post that copies the English two-post passes (other language)
    put('es/blog/cuatro-post', page('es/blog/cuatro-post', 'es', lorem(2, 250), ['Rivers alpha', 'Lakes beta', 'Seas gamma']));
    r = await run(['--gate', '--dist', dist, ...withList('c1')]);
    assert.equal(r.code, 1);
    const fails = r.out.filter((l) => l.startsWith('FAIL'));
    assert.ok(fails.length >= 2);
    assert.ok(fails.every((l) => l.includes('/es/blog/tres-post') && l.includes('/es/blog/dos-post')), fails.join('\n'));

    // without the language list the prefixed posts are not posts at all (1.0.0 behaviour)
    r = await run(['--gate', '--dist', dist, ...noList('c2')]);
    assert.equal(r.code, 0);
    assert.match(r.out.at(-1), /2 posts in dist, 0 candidates, 0 FAIL/);

    // a broken language list: could not run
    const bad = path.join(tmp, 'bad.json');
    fs.writeFileSync(bad, '{ not json');
    r = await run(['--gate', '--dist', dist, '--config', cfg, '--corpus-dir', path.join(tmp, 'c1'), '--languages-file', bad]);
    assert.equal(r.code, 2);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
