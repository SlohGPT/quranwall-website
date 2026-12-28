// Tests for scripts/index-governor.mjs. No network: fetch is injected, files live in temp dirs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { generateKeyPairSync } from 'node:crypto';
import * as gov from '../index-governor.mjs';

const SCRIPT = join(dirname(fileURLToPath(import.meta.url)), '..', 'index-governor.mjs');
const NOW = '2026-12-06';
const ago = (n) => gov.addDays(NOW, -n);

// ---------------------------------------------------------------- fixtures

const tmp = [];
function tmpDir() {
  const d = mkdtempSync(join(tmpdir(), 'governor-test-'));
  tmp.push(d);
  return d;
}
test.after(() => tmp.forEach((d) => rmSync(d, { recursive: true, force: true })));

function postHtml(slug, date, { noindex = false, extra = '' } = {}) {
  const ld = date
    ? `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'Article', datePublished: `${date}T09:00:00.000Z` })}</script>`
    : '';
  return `<html><head><link data-rh="true" rel="canonical" href="https://example.test/blog/${slug}"/>${
    noindex ? '<meta name="robots" content="noindex, follow"/>' : ''
  }${ld}${extra}</head><body></body></html>`;
}

/** A site with a config, a gsc dir and (optionally) a dist folder. posts: [{slug, ageDays}] */
function makeSite(posts, { distExtra = {} } = {}) {
  const root = tmpDir();
  const gscDir = join(root, 'gsc');
  const dist = join(root, 'dist');
  mkdirSync(join(dist, 'blog'), { recursive: true });
  writeFileSync(
    join(root, 'kw-config.json'),
    JSON.stringify({ site: 'example.test', origin: 'https://example.test', private_dir: join(gscDir, 'kw'), gsc: { property: 'sc-domain:example.test' } }),
  );
  writeFileSync(join(dist, 'blog', 'index.html'), '<html><head><link rel="canonical" href="https://example.test/blog"/></head></html>');
  for (const p of posts) {
    mkdirSync(join(dist, 'blog', p.slug), { recursive: true });
    writeFileSync(join(dist, 'blog', p.slug, 'index.html'), postHtml(p.slug, ago(p.ageDays)));
  }
  for (const [rel, html] of Object.entries(distExtra)) {
    mkdirSync(dirname(join(dist, rel)), { recursive: true });
    writeFileSync(join(dist, rel), html);
  }
  const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
  const keyPath = join(root, 'key.json');
  writeFileSync(
    keyPath,
    JSON.stringify({ client_email: 'test@example.iam.gserviceaccount.com', private_key: privateKey.export({ type: 'pkcs8', format: 'pem' }) }),
  );
  return { root, gscDir, dist, keyPath, config: join(root, 'kw-config.json') };
}

const res = (status, body) => ({ status, ok: status >= 200 && status < 300, json: async () => body, text: async () => String(body) });

/** Fake Google: indexed = set of URLs that are PASS; status overrides the inspect status. */
function fakeGoogle({ indexed = new Set(), status = 200, tokenOk = true, calls = [] } = {}) {
  return async (url, init) => {
    if (String(url).startsWith('https://oauth2.googleapis.com')) {
      return tokenOk ? res(200, { access_token: 'tok' }) : res(400, { error: 'bad' });
    }
    const target = JSON.parse(init.body).inspectionUrl;
    calls.push(target);
    if (status !== 200) return res(status, {});
    const pass = indexed.has(target);
    return res(200, {
      inspectionResult: {
        indexStatusResult: {
          verdict: pass ? 'PASS' : 'NEUTRAL',
          coverageState: pass ? 'Submitted and indexed' : 'Crawled - currently not indexed',
          lastCrawlTime: '2026-12-01T00:00:00Z',
        },
      },
    });
  };
}

const noSleep = async () => {};
// languagesFile: a file that does not exist = a site with one language (the repo's own list is never read here)
const runSite = (site, extra = {}, deps = {}) =>
  gov.run({ dist: site.dist, config: site.config, gscDir: site.gscDir, now: NOW, languagesFile: join(site.root, 'no-languages.json'), ...extra }, { sleep: noSleep, keyPath: site.keyPath, backoffMs: 0, ...deps });
const readOut = (site) => JSON.parse(readFileSync(join(site.gscDir, 'governor.json'), 'utf8'));
const readState = (site) => JSON.parse(readFileSync(join(site.gscDir, 'governor-state.json'), 'utf8'));
const urlOf = (slug) => `https://example.test/blog/${slug}`;

/** n posts in the window (ages 10..) + one old post so the site is not young. */
const olderSite = (n, extra = []) =>
  makeSite([{ slug: 'old', ageDays: 200 }, ...Array.from({ length: n }, (_, i) => ({ slug: `w${i}`, ageDays: 6 + i })), ...extra]);

// ---------------------------------------------------------------- tiers

test('tier boundaries by rate', () => {
  const t = (rate, fastOk = true) => gov.decideTier({ brake: false, young: null, windowPosts: 20, rate, fastOk }).tier;
  assert.equal(t(0.49), 'hold');
  assert.equal(t(0.5), 'slow');
  assert.equal(t(0.69), 'slow');
  assert.equal(t(0.7), 'normal');
  assert.equal(t(0.84), 'normal');
  assert.equal(t(0.85), 'fast');
  assert.equal(t(0.85, false), 'normal');
  assert.equal(t(1, false), 'normal');
  // exact fractions that sit on the boundaries
  assert.equal(t(17 / 20), 'fast');
  assert.equal(t(7 / 10), 'normal');
  assert.equal(t(1 / 2), 'slow');
});

test('brake wins over everything, young wins over rate tiers', () => {
  assert.equal(gov.decideTier({ brake: true, young: 'x', windowPosts: 20, rate: 1, fastOk: true }).tier, 'brake');
  assert.equal(gov.decideTier({ brake: false, young: 'x', windowPosts: 20, rate: 0.1, fastOk: false }).tier, 'young');
});

test('not enough data gives slow unless young or brake', () => {
  assert.equal(gov.decideTier({ brake: false, young: null, windowPosts: 2, rate: null, fastOk: true }).tier, 'slow');
  assert.equal(gov.decideTier({ brake: false, young: 'x', windowPosts: 2, rate: null, fastOk: true }).tier, 'young');
  assert.equal(gov.decideTier({ brake: true, young: null, windowPosts: 2, rate: null, fastOk: true }).tier, 'brake');
});

// ---------------------------------------------------------------- window

test('window is 4 to 28 days, inclusive, and widens to 56 when under 3 posts', () => {
  const mk = (ages) => ages.map((a, i) => ({ url: `u${i}`, published: ago(a) }));
  const w = gov.computeWindow(mk([3, 4, 10, 28, 29]), NOW);
  assert.equal(w.posts.length, 3);
  assert.equal(w.widened, false);
  assert.equal(w.from, ago(28));
  assert.equal(w.to, ago(4));

  const wide = gov.computeWindow(mk([3, 4, 28, 29, 56, 57]), NOW);
  assert.equal(wide.widened, true);
  assert.equal(wide.posts.length, 4);
  assert.equal(wide.enough, true);
  assert.equal(wide.from, ago(56));
});

test('still under 3 posts after widening is not enough data', () => {
  const w = gov.computeWindow([{ url: 'a', published: ago(10) }, { url: 'b', published: ago(40) }, { url: 'c', published: ago(90) }], NOW);
  assert.equal(w.widened, true);
  assert.equal(w.posts.length, 2);
  assert.equal(w.enough, false);
});

test('run: too few window posts gives slow with a null rate', async () => {
  const site = makeSite([{ slug: 'old', ageDays: 200 }, { slug: 'a', ageDays: 10 }, { slug: 'b', ageDays: 12 }]);
  const r = await runSite(site, {}, { fetch: fakeGoogle() });
  assert.equal(r.tier, 'slow');
  const out = readOut(site);
  assert.equal(out.rate, null);
  assert.equal(out.window.widened, true);
});

// ---------------------------------------------------------------- caps

test('caps table and allowed count', () => {
  assert.deepEqual(gov.CAPS.young, { day: 1, week: 2 });
  assert.deepEqual(gov.CAPS.hold, { day: 0, week: 0 });
  assert.deepEqual(gov.CAPS.slow, { day: 1, week: 1 });
  assert.deepEqual(gov.CAPS.normal, { day: 1, week: 2 });
  assert.deepEqual(gov.CAPS.fast, { day: 1, week: 2 });
  assert.deepEqual(gov.CAPS.brake, { day: 0, week: 0 });
  assert.equal(gov.computeAllowed('normal', 0, 0), 1);
  assert.equal(gov.computeAllowed('normal', 1, 1), 0);
  assert.equal(gov.computeAllowed('normal', 0, 2), 0);
  assert.equal(gov.computeAllowed('fast', 0, 0), 1);
  assert.equal(gov.computeAllowed('fast', 0, 1), 1);
  assert.equal(gov.computeAllowed('fast', 1, 1), 0);
  assert.equal(gov.computeAllowed('fast', 0, 2), 0);
  assert.equal(gov.computeAllowed('slow', 0, 1), 0);
  assert.equal(gov.computeAllowed('slow', 0, 0), 1);
  assert.equal(gov.computeAllowed('young', 0, 1), 1);
  assert.equal(gov.computeAllowed('young', 0, 2), 0);
  assert.equal(gov.computeAllowed('hold', 0, 0), 0);
  assert.equal(gov.computeAllowed('brake', 0, 0), 0);
  assert.equal(gov.computeAllowed('slow', 5, 9), 0); // never negative
});

test('rolling 7 days counts today and the six days before it', () => {
  const posts = [0, 0, 1, 6, 7, 8, -1].map((a, i) => ({ url: `u${i}`, published: ago(a) }));
  const c = gov.countRecent(posts, NOW);
  assert.equal(c.today, 2); // the future-dated post (-1) is ignored
  assert.equal(c.last7, 4); // ages 0, 0, 1, 6
});

test('run: the weekly cap blocks a tier whose day cap is free', async () => {
  // slow tier (60% indexed) with three posts already in the last 7 days -> allowed 0
  const site = olderSite(10, [{ slug: 'p1', ageDays: 1 }, { slug: 'p2', ageDays: 3 }, { slug: 'p3', ageDays: 5 }]);
  const indexed = new Set(Array.from({ length: 6 }, (_, i) => urlOf(`w${i}`)));
  const r = await runSite(site, {}, { fetch: fakeGoogle({ indexed }) });
  // w0..w9 have ages 6..15; window 4-28 holds those 10 plus p3 (age 5): 11 posts, 6 indexed
  assert.equal(r.tier, 'slow');
  assert.equal(readOut(site).posts7d, 4); // p1, p2, p3 and w0 (age 6)
  assert.equal(r.allowed, 0);
});

// ---------------------------------------------------------------- young

test('young by age is persisted with youngSince and youngCause', async () => {
  const site = makeSite([{ slug: 'a', ageDays: 30 }, { slug: 'b', ageDays: 20 }, { slug: 'c', ageDays: 10 }, { slug: 'd', ageDays: 5 }]);
  const r = await runSite(site, {}, { fetch: fakeGoogle() });
  assert.equal(r.tier, 'young');
  const st = readState(site);
  assert.equal(st.youngSince, NOW);
  assert.equal(st.youngCause, 'age');
  assert.equal(st.youngExited, undefined);
});

test('young by a 403 is persisted; a transient failure is not', async () => {
  const forbidden = olderSite(5);
  const r1 = await runSite(forbidden, {}, { fetch: fakeGoogle({ status: 403 }) });
  assert.equal(r1.tier, 'young');
  assert.equal(readState(forbidden).youngSince, NOW);
  assert.equal(readState(forbidden).youngCause, 'no-access');
  assert.equal(readOut(forbidden).rate, null);

  const flaky = olderSite(5);
  const r2 = await runSite(flaky, {}, { fetch: fakeGoogle({ status: 503 }) });
  assert.equal(r2.tier, 'young');
  assert.equal(readState(flaky).youngSince, undefined);
  assert.equal(readState(flaky).youngCause, undefined);
  assert.ok(r2.warnings.length > 0);
});

test('key file missing and token failure are transient young, never persisted', async () => {
  const missing = olderSite(5);
  const r1 = await runSite(missing, {}, { fetch: fakeGoogle(), keyPath: '/nonexistent/key.json' });
  assert.equal(r1.tier, 'young');
  assert.equal(readState(missing).youngSince, undefined);

  const badToken = olderSite(5);
  const r2 = await runSite(badToken, {}, { fetch: fakeGoogle({ tokenOk: false }) });
  assert.equal(r2.tier, 'young');
  assert.equal(readState(badToken).youngSince, undefined);

  const netDown = olderSite(5);
  const r3 = await runSite(netDown, {}, { fetch: async () => { throw new Error('offline'); } });
  assert.equal(r3.tier, 'young');
  assert.equal(readState(netDown).youngSince, undefined);
});

test('a site that was never young is not young once the API recovers', async () => {
  const site = olderSite(10);
  await runSite(site, {}, { fetch: fakeGoogle({ status: 503 }) }); // transient run
  const indexed = new Set(Array.from({ length: 10 }, (_, i) => urlOf(`w${i}`)));
  const r = await runSite(site, {}, { fetch: fakeGoogle({ indexed }) });
  assert.equal(r.tier, 'normal');
});

test('recorded young stays young until two consecutive weekly reads at 70%+', async () => {
  const site = olderSite(10);
  mkdirSync(site.gscDir, { recursive: true });
  writeFileSync(
    join(site.gscDir, 'governor-state.json'),
    JSON.stringify({ youngSince: '2026-11-20', youngCause: 'no-access', weekly: { '2026-W48': 0.9 } }),
  );
  const indexed = new Set(Array.from({ length: 10 }, (_, i) => urlOf(`w${i}`)));
  // 2026-12-06 is a Sunday in ISO week 49; W48 read was 0.9 -> exit now
  const r = await runSite(site, {}, { fetch: fakeGoogle({ indexed }) });
  assert.equal(r.tier, 'normal');
  const st = readState(site);
  assert.equal(st.youngExited, NOW);
  assert.ok(st.weekly['2026-W49'] >= 0.7);
});

test('no exit after non-consecutive weekly reads', async () => {
  const site = olderSite(10);
  mkdirSync(site.gscDir, { recursive: true });
  writeFileSync(
    join(site.gscDir, 'governor-state.json'),
    JSON.stringify({ youngSince: '2026-11-01', youngCause: 'no-access', weekly: { '2026-W47': 0.9 } }),
  );
  const indexed = new Set(Array.from({ length: 10 }, (_, i) => urlOf(`w${i}`)));
  const r = await runSite(site, {}, { fetch: fakeGoogle({ indexed }) });
  assert.equal(r.tier, 'young');
  assert.equal(readState(site).youngExited, undefined);
});

test('updateState: exit needs both weeks at 70%+; a low week resets', () => {
  const base = { youngSince: '2026-11-01', youngCause: 'age', weekly: {} };
  let s = gov.updateState(base, { now: '2026-11-25', rate: 0.8 }); // W48
  assert.equal(s.youngExited, undefined);
  s = gov.updateState(s, { now: '2026-12-02', rate: 0.69 }); // W49 below 70%
  assert.equal(s.youngExited, undefined);
  s = gov.updateState(s, { now: '2026-12-09', rate: 0.7 }); // W50, W49 was low
  assert.equal(s.youngExited, undefined);
  s = gov.updateState(s, { now: '2026-12-16', rate: 0.75 }); // W51 + W50
  assert.equal(s.youngExited, '2026-12-16');
});

test('updateState: weeks are ISO weeks across a year boundary', () => {
  assert.equal(gov.isoWeek('2026-12-06'), '2026-W49');
  assert.equal(gov.isoWeek('2026-01-01'), '2026-W01');
  assert.equal(gov.weekAdd('2026-W49', 1), '2026-W50');
  assert.equal(gov.weekAdd('2026-W53', 1), '2027-W01');
  const s0 = { youngSince: '2026-12-20', youngCause: 'age', weekly: { '2026-W53': 0.8 } };
  const s = gov.updateState(s0, { now: '2027-01-05', rate: 0.8 }); // 2027-W01
  assert.equal(s.youngExited, '2027-01-05');
});

test('updateState: a new 403 after an exit re-enters young', () => {
  const s = gov.updateState({ youngSince: '2026-10-01', youngExited: '2026-11-01', weekly: {} }, { now: NOW, noAccess: true, rate: null });
  assert.equal(s.youngSince, NOW);
  assert.equal(s.youngCause, 'no-access');
  assert.equal(s.youngExited, undefined);
  assert.equal(gov.isRecordedYoung(s), true);
});

// ---------------------------------------------------------------- brake

test('brake file with active true gives allowed 0; inactive is ignored', async () => {
  const site = olderSite(10);
  const indexed = new Set(Array.from({ length: 10 }, (_, i) => urlOf(`w${i}`)));
  mkdirSync(site.gscDir, { recursive: true });
  writeFileSync(join(site.gscDir, 'governor-brake.json'), JSON.stringify({ active: true }));
  const r = await runSite(site, {}, { fetch: fakeGoogle({ indexed }) });
  assert.equal(r.tier, 'brake');
  assert.equal(r.allowed, 0);

  writeFileSync(join(site.gscDir, 'governor-brake.json'), JSON.stringify({ active: false }));
  const r2 = await runSite(site, {}, { fetch: fakeGoogle({ indexed }) });
  assert.equal(r2.tier, 'normal');
});

// ---------------------------------------------------------------- hold lists unindexed

test('hold lists the unindexed window URLs in governor.json', async () => {
  const site = olderSite(10);
  const indexed = new Set([urlOf('w0'), urlOf('w1')]);
  const r = await runSite(site, {}, { fetch: fakeGoogle({ indexed }) });
  assert.equal(r.tier, 'hold');
  assert.equal(r.allowed, 0);
  const out = readOut(site);
  assert.equal(out.unindexed.length, 8);
  assert.ok(!out.unindexed.includes(urlOf('w0')));
  assert.equal(out.caps.day, 0);
});

// ---------------------------------------------------------------- fast

test('fast prerequisites: age, fresh dump and impressions share', () => {
  const posts = [
    { url: 'https://example.test/blog/a', published: ago(200) },
    ...Array.from({ length: 10 }, (_, i) => ({ url: `https://example.test/blog/o${i}`, published: ago(30 + i) })),
  ];
  const imp = (n) => new Map(Array.from({ length: n }, (_, i) => [`https://example.test/blog/o${i}`, 5]));
  const base = { posts, firstPost: ago(200), now: NOW, dumpFresh: true };
  assert.equal(gov.fastPrereqs({ ...base, impressions: imp(7) }).ok, true); // 7 of 10 = 70%
  assert.equal(gov.fastPrereqs({ ...base, impressions: imp(6) }).ok, false);
  assert.equal(gov.fastPrereqs({ ...base, impressions: imp(10), firstPost: ago(89) }).ok, false);
  assert.equal(gov.fastPrereqs({ ...base, impressions: imp(10), firstPost: ago(90) }).ok, true);
  assert.equal(gov.fastPrereqs({ ...base, impressions: imp(10), dumpFresh: false }).ok, false);
  assert.equal(gov.fastPrereqs({ ...base, impressions: null }).ok, false);
  // no posts 28-56 days old -> not fast
  assert.equal(gov.fastPrereqs({ ...base, posts: [posts[0]], impressions: imp(10) }).ok, false);
});

test('impressionsMap normalises slashes, ignores fragment rows, missing page counts as 0', () => {
  const m = gov.impressionsMap({
    pages28: [
      { keys: ['https://example.test/blog/a/'], impressions: 3 },
      { keys: ['https://example.test/blog/a'], impressions: 4 },
      { keys: ['https://example.test/blog/a#faq'], impressions: 100 },
    ],
  });
  assert.equal(m.get('https://example.test/blog/a'), 7);
  assert.equal(m.get('https://example.test/blog/b') ?? 0, 0);
});

test('run: fast needs a fresh dump; stale dump gives normal', async () => {
  const site = makeSite([
    { slug: 'old', ageDays: 200 },
    ...Array.from({ length: 10 }, (_, i) => ({ slug: `w${i}`, ageDays: 6 + i })),
    ...Array.from({ length: 4 }, (_, i) => ({ slug: `m${i}`, ageDays: 40 + i })),
  ]);
  const indexed = new Set(Array.from({ length: 10 }, (_, i) => urlOf(`w${i}`)));
  mkdirSync(site.gscDir, { recursive: true });
  const pages28 = Array.from({ length: 4 }, (_, i) => ({ keys: [urlOf(`m${i}`)], impressions: 10 }));
  writeFileSync(join(site.gscDir, `gsc-data-${ago(3)}.json`), JSON.stringify({ pages28 }));
  const fresh = await runSite(site, {}, { fetch: fakeGoogle({ indexed }) });
  assert.equal(fresh.tier, 'fast');
  assert.equal(fresh.allowed, 1);

  writeFileSync(join(site.gscDir, `gsc-data-${ago(15)}.json`), JSON.stringify({ pages28 }));
  rmSync(join(site.gscDir, `gsc-data-${ago(3)}.json`));
  const stale = await runSite(site, {}, { fetch: fakeGoogle({ indexed }) });
  assert.equal(stale.tier, 'normal');
  assert.ok(stale.warnings.some((w) => /stale/.test(w)));
});

// ---------------------------------------------------------------- refreshOrMerge, cache

test('refreshOrMerge: indexed 28+ days ago with zero impressions', () => {
  const posts = ['a', 'b', 'c', 'd'].map((s) => ({ url: `https://example.test/blog/${s}`, published: ago(100) }));
  const cache = {
    urls: {
      'https://example.test/blog/a': { firstIndexedSeen: ago(28) }, // listed
      'https://example.test/blog/b': { firstIndexedSeen: ago(27) }, // too recent
      'https://example.test/blog/c': { firstIndexedSeen: ago(60) }, // has impressions
      'https://example.test/blog/d': {}, // never seen indexed
    },
  };
  const imp = new Map([['https://example.test/blog/c', 2]]);
  assert.deepEqual(gov.refreshOrMerge(posts, cache, imp, NOW), [{ url: 'https://example.test/blog/a', firstIndexedSeen: ago(28) }]);
  assert.deepEqual(gov.refreshOrMerge(posts, cache, null, NOW), []);
});

test('cache is fresh for 3 days, stale from the third', () => {
  const entry = { verdict: 'PASS', checkedAt: ago(2) };
  assert.equal(gov.isCacheFresh(entry, NOW), true);
  assert.equal(gov.isCacheFresh({ verdict: 'PASS', checkedAt: ago(3) }, NOW), false);
  assert.equal(gov.isCacheFresh({ checkedAt: ago(0) }, NOW), false);
  assert.equal(gov.isCacheFresh(undefined, NOW), false);
});

test('firstIndexedSeen is set once and never overwritten', () => {
  const pass = { verdict: 'PASS', coverageState: 'Submitted and indexed', lastCrawlTime: 't' };
  const first = gov.mergeInspection(undefined, pass, ago(10));
  assert.equal(first.firstIndexedSeen, ago(10));
  const again = gov.mergeInspection(first, pass, NOW);
  assert.equal(again.firstIndexedSeen, ago(10));
  const dropped = gov.mergeInspection(again, { verdict: 'NEUTRAL', coverageState: 'x', lastCrawlTime: '' }, NOW);
  assert.equal(dropped.firstIndexedSeen, ago(10));
  assert.equal(dropped.checkedAt, NOW);
  assert.equal(gov.mergeInspection(undefined, { verdict: 'NEUTRAL' }, NOW).firstIndexedSeen, undefined);
});

test('run: fresh cache entries are not inspected again, stale ones are', async () => {
  const site = olderSite(5);
  const calls = [];
  const indexed = new Set(Array.from({ length: 5 }, (_, i) => urlOf(`w${i}`)));
  await runSite(site, {}, { fetch: fakeGoogle({ indexed, calls }) });
  assert.equal(calls.length, 5);
  calls.length = 0;
  await runSite(site, {}, { fetch: fakeGoogle({ indexed, calls }) });
  assert.equal(calls.length, 0);
  calls.length = 0;
  await runSite(site, { now: gov.addDays(NOW, 3) }, { fetch: fakeGoogle({ indexed, calls }) });
  assert.ok(calls.length > 0);
  const cache = JSON.parse(readFileSync(join(site.gscDir, 'index-cache.json'), 'utf8'));
  assert.equal(cache.urls[urlOf('w0')].firstIndexedSeen, NOW); // first run's date, not the later one
});

test('run: only window posts are inspected unless --all-posts', async () => {
  const site = olderSite(5);
  const calls = [];
  await runSite(site, {}, { fetch: fakeGoogle({ calls }) });
  assert.ok(!calls.includes(urlOf('old')));
  await runSite(site, { allPosts: true }, { fetch: fakeGoogle({ calls }) });
  assert.ok(calls.includes(urlOf('old')));
});

test('inspectUrl retries on 429 and 5xx, then reports transient', async () => {
  let n = 0;
  const flaky = async () => (++n < 3 ? res(429, {}) : res(200, { inspectionResult: { indexStatusResult: { verdict: 'PASS', coverageState: 'ok' } } }));
  const ok = await gov.inspectUrl({ url: 'u', property: 'p', token: 't', fetchImpl: flaky, sleep: noSleep });
  assert.equal(ok.kind, 'ok');
  assert.equal(n, 3);
  const dead = await gov.inspectUrl({ url: 'u', property: 'p', token: 't', fetchImpl: async () => res(500, {}), sleep: noSleep });
  assert.equal(dead.kind, 'transient');
  const forbidden = await gov.inspectUrl({ url: 'u', property: 'p', token: 't', fetchImpl: async () => res(403, {}), sleep: noSleep });
  assert.equal(forbidden.kind, 'forbidden');
});

// ---------------------------------------------------------------- sitemap + HTML

test('parseSitemap reads a urlset and a sitemapindex', () => {
  const urlset = `<?xml version="1.0"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
    <url><loc>https://example.test/</loc><lastmod>2026-11-16</lastmod></url>
    <url><loc> https://example.test/blog/a?x=1&amp;y=2 </loc></url>
    <url><loc>https://example.test/blog/b</loc></url></urlset>`;
  const u = gov.parseSitemap(urlset);
  assert.equal(u.type, 'urlset');
  assert.deepEqual(u.locs, ['https://example.test/', 'https://example.test/blog/a?x=1&y=2', 'https://example.test/blog/b']);

  const index = `<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
    <sitemap><loc>https://example.test/sitemap-pages.xml</loc></sitemap>
    <sitemap><loc>https://example.test/sitemap-blog.xml</loc><lastmod>2026-12-01</lastmod></sitemap></sitemapindex>`;
  const i = gov.parseSitemap(index);
  assert.equal(i.type, 'index');
  assert.deepEqual(i.locs, ['https://example.test/sitemap-pages.xml', 'https://example.test/sitemap-blog.xml']);
});

test('isPostUrl keeps slugs under the prefix and drops the hub', () => {
  assert.equal(gov.isPostUrl('https://example.test/blog/a', '/blog/'), true);
  assert.equal(gov.isPostUrl('https://example.test/blog/a/', '/blog/'), true);
  assert.equal(gov.isPostUrl('https://example.test/blog', '/blog/'), false);
  assert.equal(gov.isPostUrl('https://example.test/blog/', '/blog/'), false);
  assert.equal(gov.isPostUrl('https://example.test/about', '/blog/'), false);
  assert.equal(gov.isPostUrl('https://example.test/articles/x', 'articles'), true);
});

test('run --live follows a sitemapindex, fetches only new pages, and caches published', async () => {
  const site = olderSite(0); // dist unused in live mode
  const pages = {
    'https://example.test/sitemap.xml': '<sitemapindex><sitemap><loc>https://example.test/s1.xml</loc></sitemap></sitemapindex>',
    'https://example.test/s1.xml': `<urlset><url><loc>https://example.test/</loc></url><url><loc>https://example.test/blog</loc></url>${['a', 'b', 'c', 'd']
      .map((s) => `<url><loc>https://example.test/blog/${s}</loc></url>`)
      .join('')}</urlset>`,
  };
  const ages = { a: 300, b: 10, c: 12, d: 14 };
  for (const [s, age] of Object.entries(ages)) pages[`https://example.test/blog/${s}`] = postHtml(s, ago(age));
  const fetched = [];
  const fetchImpl = async (url, init) => {
    if (String(url).startsWith('https://oauth2.googleapis.com') || String(url).includes('urlInspection')) return fakeGoogle({ indexed: new Set(['https://example.test/blog/b', 'https://example.test/blog/c', 'https://example.test/blog/d']) })(url, init);
    fetched.push(String(url));
    return pages[url] ? res(200, pages[url]) : res(404, '');
  };
  const live = (extra = {}) => gov.run({ live: 'https://example.test', config: site.config, gscDir: site.gscDir, now: NOW, ...extra }, { fetch: fetchImpl, sleep: noSleep, keyPath: site.keyPath, backoffMs: 0 });
  const r = await live();
  assert.equal(r.tier, 'normal');
  assert.equal(readOut(site).window.posts, 3);
  assert.equal(readOut(site).firstPost, ago(300));
  assert.equal(fetched.filter((u) => u.includes('/blog/')).length, 4);
  fetched.length = 0;
  await live();
  assert.equal(fetched.filter((u) => u.includes('/blog/')).length, 0); // published is cached forever
  assert.equal(fetched.filter((u) => u.endsWith('.xml')).length, 2);
});

test('run --live: a sitemap failure is a transient young run', async () => {
  const site = olderSite(0);
  const r = await gov.run(
    { live: 'https://example.test', config: site.config, gscDir: site.gscDir, now: NOW },
    { fetch: async () => res(500, ''), sleep: noSleep, keyPath: site.keyPath },
  );
  assert.equal(r.tier, 'young');
  assert.equal(existsSync(join(site.gscDir, 'governor-state.json')) && readState(site).youngSince, undefined);
});

test('datePublished from a flat Article, @graph, an array, and the meta fallback', () => {
  const page = (ld, meta = '') => `<head><link rel="canonical" href="https://example.test/blog/x"/>${meta}${ld}</head>`;
  const script = (o) => `<script type="application/ld+json">${JSON.stringify(o)}</script>`;
  const flat = gov.extractPost(page(script({ '@type': 'Article', datePublished: '2026-06-04T09:00:00.000Z' })));
  assert.equal(flat.published, '2026-06-04');
  assert.equal(flat.canonical, 'https://example.test/blog/x');

  const graph = gov.extractPost(
    page(script({ '@context': 'https://schema.org', '@graph': [{ '@type': 'WebSite' }, { '@type': 'BlogPosting', datePublished: '2026-05-01' }] })),
  );
  assert.equal(graph.published, '2026-05-01');

  const arr = gov.extractPost(page(script([{ '@type': 'Organization' }, { '@type': ['Thing', 'NewsArticle'], datePublished: '2026-04-02T23:30:00-05:00' }])));
  assert.equal(arr.published, '2026-04-03'); // converted to UTC

  const meta = gov.extractPost(page('', '<meta data-rh="true" property="article:published_time" content="2026-03-09T09:00:00.000Z"/>'));
  assert.equal(meta.published, '2026-03-09');

  const none = gov.extractPost(page(script({ '@type': 'WebSite' })));
  assert.equal(none.published, null);
  assert.equal(gov.extractPost('<meta name="robots" content="noindex"/>').noindex, true);
  assert.equal(gov.extractPost('<meta name="robots" content="index, follow"/>').noindex, false);
});

test('dist loading skips the hub, noindex pages and undated pages with a warning', async () => {
  const site = makeSite([{ slug: 'a', ageDays: 10 }], {
    distExtra: {
      'blog/hidden/index.html': postHtml('hidden', ago(9), { noindex: true }),
      'blog/undated/index.html': postHtml('undated', null),
    },
  });
  const warned = [];
  const { posts } = gov.loadDistPosts(site.dist, '/blog/', (w) => warned.push(w));
  assert.deepEqual(posts.map((p) => p.url), [urlOf('a')]);
  assert.equal(warned.length, 1);
  assert.match(warned[0], /undated/);
});

// ---------------------------------------------------------------- args and CLI

test('parseArgs accepts the documented flags and rejects the rest', () => {
  const ok = gov.parseArgs(['--dist', 'dist', '--post-prefix', '/blog/', '--now', '2026-12-06', '--all-posts', '--gsc-dir=/x']);
  assert.equal(ok.opts.dist, 'dist');
  assert.equal(ok.opts.allPosts, true);
  assert.equal(ok.opts.gscDir, '/x');
  assert.ok(gov.parseArgs(['--bogus']).error);
  assert.ok(gov.parseArgs(['--dist']).error);
  assert.ok(gov.parseArgs(['--dist', '--now', '2026-01-01']).error);
  assert.ok(gov.parseArgs(['--now', 'yesterday']).error);
  assert.ok(gov.parseArgs(['--live', 'x.test']).error);
  assert.ok(gov.parseArgs(['--live', 'https://x.test', '--dist', 'd']).error);
  assert.equal(gov.VERSION, '1.1.1');
  const l = gov.parseArgs(['--languages', '--languages-file', 'x.json']);
  assert.equal(l.opts.languages, true);
  assert.equal(l.opts.languagesFile, 'x.json');
  assert.equal(gov.parseArgs(['--languages-file=y.json']).opts.languagesFile, 'y.json');
  assert.equal(gov.parseArgs([]).opts.languages, false);
  assert.ok(gov.parseArgs(['--languages-file']).error);
  assert.ok(gov.parseArgs(['--languages=yes']).error);
});

test('CLI: --version prints 1.1.1; bad usage exits 64 with usage on stderr', () => {
  const v = spawnSync(process.execPath, [SCRIPT, '--version'], { encoding: 'utf8' });
  assert.equal(v.status, 0);
  assert.equal(v.stdout.trim(), '1.1.1');
  const bad = spawnSync(process.execPath, [SCRIPT, '--nope'], { encoding: 'utf8' });
  assert.equal(bad.status, 64);
  assert.equal(bad.stdout, '');
  assert.match(bad.stderr, /usage:/);
});

test('CLI: stdout is exactly one line with only the tier and allowed count', () => {
  const site = olderSite(5);
  const r = spawnSync(
    process.execPath,
    [SCRIPT, '--dist', site.dist, '--config', site.config, '--gsc-dir', site.gscDir, '--now', NOW],
    { encoding: 'utf8', env: { ...process.env, GOOGLE_APPLICATION_CREDENTIALS: '/nonexistent/key.json' } },
  );
  assert.equal(r.status, 0);
  assert.match(r.stdout, /^governor: tier=young allowed=\d+\n$/);
  assert.equal(r.stdout.split('\n').filter(Boolean).length, 1);
  assert.match(r.stderr, /warning/);
  assert.doesNotMatch(r.stderr, /\d+%|\brate\b/);
  assert.equal(existsSync(join(site.gscDir, 'governor.json')), true);
});

// ---------------------------------------------------------------- preview (--now without --gsc-dir)

test('--now without --gsc-dir is a preview: the real files are read, nothing is written', async () => {
  const site = olderSite(4);
  const indexed = new Set(['w0', 'w1', 'w2', 'w3'].map(urlOf));
  const none = join(site.root, 'no-languages.json');
  // the default gsc dir is the parent of the config's private_dir, here site.gscDir; it does not exist yet
  const preview = (extra = {}, deps = {}) =>
    gov.run({ dist: site.dist, config: site.config, now: NOW, languagesFile: none, ...extra }, { sleep: noSleep, keyPath: site.keyPath, backoffMs: 0, ...deps });
  let r = await preview({}, { fetch: fakeGoogle({ indexed }) });
  assert.equal(r.preview, true);
  assert.equal(r.tier, 'normal');
  assert.equal(existsSync(site.gscDir), false);

  // a real run writes the three files
  r = await runSite(site, {}, { fetch: fakeGoogle({ indexed }) });
  assert.equal(r.preview, false);
  const files = ['index-cache.json', 'governor-state.json', 'governor.json'];
  const snapshot = () => files.map((f) => readFileSync(join(site.gscDir, f), 'utf8'));
  const before = snapshot();

  // a preview on a later day reads the real cache and state (fresh verdicts: no API call) and leaves every file as it was
  const calls = [];
  r = await preview({ now: gov.addDays(NOW, 1) }, { fetch: fakeGoogle({ indexed, calls }) });
  assert.equal(r.preview, true);
  assert.equal(r.tier, 'normal');
  assert.equal(calls.length, 0);
  assert.deepEqual(snapshot(), before);
  // stale verdicts are read again in a preview, but still not written
  r = await preview({ now: gov.addDays(NOW, 5) }, { fetch: fakeGoogle({ indexed: new Set(), calls }) });
  assert.ok(calls.length > 0);
  assert.equal(r.tier, 'hold');
  assert.deepEqual(snapshot(), before);
  // without --now nothing is a preview
  assert.equal((await gov.run({ dist: site.dist, config: site.config, languagesFile: none }, { sleep: noSleep, keyPath: site.keyPath, backoffMs: 0, fetch: fakeGoogle({ indexed }) })).preview, false);
});

test('CLI: a preview says so in one stderr line and keeps stdout to one line', () => {
  const site = olderSite(5);
  const env = { ...process.env, GOOGLE_APPLICATION_CREDENTIALS: '/nonexistent/key.json' };
  const args = [SCRIPT, '--dist', site.dist, '--config', site.config, '--now', NOW, '--languages-file', join(site.root, 'none.json')];
  const p = spawnSync(process.execPath, args, { encoding: 'utf8', env });
  assert.equal(p.status, 0);
  assert.match(p.stdout, /^governor: tier=young allowed=\d+\n$/);
  assert.equal(p.stderr.split('\n').filter((l) => l.startsWith('governor: preview')).length, 1);
  assert.equal(existsSync(site.gscDir), false);
  const real = spawnSync(process.execPath, [...args, '--gsc-dir', site.gscDir], { encoding: 'utf8', env });
  assert.equal(real.stdout, p.stdout);
  assert.doesNotMatch(real.stderr, /preview/);
  assert.equal(existsSync(join(site.gscDir, 'governor.json')), true);
});

// ---------------------------------------------------------------- languages

const langUrl = (code, slug) => `https://example.test/${code}/blog/${slug}`;
const langPostHtml = (code, slug, date) => postHtml(slug, date).replace(`https://example.test/blog/${slug}`, langUrl(code, slug));
const LANG = (code) => ({ code, path: `/${code}`, hreflang: code, htmlLang: code, wordSplit: 'space' });

/** olderSite(4) plus translated posts and a languages file. langPosts: { es: [{slug, ageDays}] } */
function makeLangSite(langPosts, { codes = ['es', 'de', 'fr'], translations, english = 4 } = {}) {
  const site = olderSite(english);
  for (const [code, posts] of Object.entries(langPosts)) {
    mkdirSync(join(site.dist, code, 'blog'), { recursive: true });
    writeFileSync(join(site.dist, code, 'blog', 'index.html'), `<html><head><link rel="canonical" href="https://example.test/${code}/blog"/></head></html>`);
    for (const p of posts) {
      mkdirSync(join(site.dist, code, 'blog', p.slug), { recursive: true });
      writeFileSync(join(site.dist, code, 'blog', p.slug, 'index.html'), langPostHtml(code, p.slug, ago(p.ageDays)));
    }
  }
  site.langs = join(site.root, 'languages.json');
  writeFileSync(site.langs, JSON.stringify({ defaultLang: 'en', ...(translations ? { translations } : {}), languages: [{ code: 'en', path: '' }, ...codes.map(LANG)] }));
  return site;
}
const EN_INDEXED = ['w0', 'w1', 'w2', 'w3'].map(urlOf);
const esWindow = [{ slug: 'viejo', ageDays: 150 }, { slug: 'a', ageDays: 8 }, { slug: 'b', ageDays: 10 }, { slug: 'c', ageDays: 12 }];
const runLang = (site, extra = {}, deps = {}) => runSite(site, { languagesFile: site.langs, ...extra }, deps);
const strip = (out) => {
  const { generated, languages, ...rest } = out;
  return rest;
};

test('languages: the default-language verdict is the same with translated posts in the dist', async () => {
  const indexed = new Set(EN_INDEXED);
  const plain = olderSite(4);
  const rPlain = await runSite(plain, {}, { fetch: fakeGoogle({ indexed }) });
  // a Spanish post published today, three unindexed ones in the window: none of it counts for English
  const site = makeLangSite({ es: [...esWindow, { slug: 'hoy', ageDays: 0 }] });
  const calls = [];
  const r = await runLang(site, {}, { fetch: fakeGoogle({ indexed, calls }) });
  assert.deepEqual([r.tier, r.allowed, r.warnings], [rPlain.tier, rPlain.allowed, rPlain.warnings]);
  assert.equal(r.tier, 'normal');
  assert.equal(r.allowed, 1);
  const a = strip(readOut(plain));
  const b = strip(readOut(site));
  assert.deepEqual({ ...b, source: '' }, { ...a, source: '' });
  assert.equal(readOut(site).postsToday, 0);
  assert.deepEqual(readOut(plain).languages, {});
  // without --languages no translated post goes to the URL Inspection API
  assert.deepEqual(calls.sort(), [...EN_INDEXED].sort());
  // and the languages are judged from the cache: Spanish has unread posts, the others have none
  const langs = readOut(site).languages;
  assert.deepEqual(Object.keys(langs), ['es', 'de', 'fr']);
  assert.deepEqual([langs.es.tier, langs.es.allowed, langs.es.reason], ['young', 0, 'young: not read this run (run with --languages)']);
  assert.deepEqual([langs.de.tier, langs.de.allowed], ['new', 1]);
  // nothing is remembered for a language that was not read, the English state is the same
  assert.deepEqual(readState(site), readState(plain));
});

test('languages: --languages reads the translated posts and gives each language its own tier', async () => {
  const site = makeLangSite({
    es: esWindow, // old first post, 3 of 3 window posts indexed: normal
    fr: [{ slug: 'vieux', ageDays: 150 }, { slug: 'a', ageDays: 8 }, { slug: 'b', ageDays: 10 }, { slug: 'c', ageDays: 12 }], // 1 of 3: hold
    it: [{ slug: 'nuovo', ageDays: 9 }], // first post under 6 weeks: young
  }, { codes: ['es', 'de', 'fr', 'it'] });
  const indexed = new Set([...EN_INDEXED, ...['a', 'b', 'c'].map((s) => langUrl('es', s)), langUrl('fr', 'a')]);
  const calls = [];
  const r = await runLang(site, { languages: true }, { fetch: fakeGoogle({ indexed, calls }) });
  assert.deepEqual([r.tier, r.allowed], ['normal', 1]);
  assert.deepEqual(r.languages.map((l) => [l.code, l.tier, l.allowed]), [['es', 'normal', 1], ['de', 'new', 1], ['fr', 'hold', 0], ['it', 'young', 1]]);
  // only window posts are inspected, per language
  assert.deepEqual(calls.filter((u) => u.includes('/es/')).sort(), ['a', 'b', 'c'].map((s) => langUrl('es', s)));
  assert.equal(calls.filter((u) => u.includes('/it/')).length, 1);
  const out = readOut(site);
  assert.equal(out.languages.es.rate, 1);
  assert.deepEqual(out.languages.es.window, { from: ago(28), to: ago(4), posts: 3, indexed: 3, widened: false });
  assert.equal(out.languages.es.posts, 4);
  assert.equal(out.languages.es.firstPost, ago(150));
  assert.equal(out.languages.fr.reason, 'rate below 50%');
  assert.deepEqual(out.languages.fr.unindexed, [langUrl('fr', 'b'), langUrl('fr', 'c')]);
  assert.equal(out.languages.de.reason, 'no posts in this language yet');
  assert.equal(out.languages.it.reason, 'young: first post is under 6 weeks old');
  // the language states live under "languages"; a language without posts has none
  const state = readState(site);
  assert.deepEqual(Object.keys(state.languages).sort(), ['es', 'fr', 'it']);
  assert.equal(state.languages.it.youngSince, NOW);
  assert.equal(state.languages.it.youngCause, 'age');
  assert.equal(state.languages.es.youngSince, undefined);
  assert.equal(state.youngSince, undefined);
  // the next plain run finds fresh verdicts in the cache and gives the same language verdicts without a call
  calls.length = 0;
  const again = await runLang(site, {}, { fetch: fakeGoogle({ indexed, calls }) });
  assert.equal(calls.length, 0);
  assert.deepEqual(again.languages.map((l) => [l.code, l.tier, l.allowed]), [['es', 'normal', 1], ['de', 'new', 1], ['fr', 'hold', 0], ['it', 'young', 1]]);
  // --all-posts reads every translated post too
  calls.length = 0;
  await runLang(site, { allPosts: true, now: gov.addDays(NOW, 4) }, { fetch: fakeGoogle({ indexed, calls }) });
  assert.ok(calls.includes(langUrl('es', 'viejo')));
});

test('languages: per-language and all-languages day limits, in the order of the languages file', async () => {
  // three languages with no posts, at most two translated posts a day in all
  let site = makeLangSite({}, { translations: { maxPerDayPerLanguage: 1, maxPerDayAllLanguages: 2 } });
  let r = await runLang(site, { languages: true }, { fetch: fakeGoogle({ indexed: new Set(EN_INDEXED) }) });
  assert.deepEqual(r.languages.map((l) => [l.code, l.tier, l.allowed]), [['es', 'new', 1], ['de', 'new', 1], ['fr', 'new', 0]]);
  assert.equal(readOut(site).languages.fr.limitedBy, 'all-languages');
  assert.equal(readOut(site).languages.es.limitedBy, undefined);
  assert.equal(readState(site).languages, undefined);

  // a Spanish post went out today: Spanish is done for the day and one of the two shared slots is used
  site = makeLangSite({ es: [{ slug: 'hoy', ageDays: 0 }, { slug: 'viejo', ageDays: 150 }] }, { translations: { maxPerDayPerLanguage: 1, maxPerDayAllLanguages: 2 } });
  r = await runLang(site, { languages: true }, { fetch: fakeGoogle({ indexed: new Set(EN_INDEXED) }) });
  assert.deepEqual(r.languages.map((l) => [l.code, l.allowed]), [['es', 0], ['de', 1], ['fr', 0]]);
  assert.equal(readOut(site).languages.es.postsToday, 1);

  // defaults: one per language, as many in all as there are other languages
  site = makeLangSite({});
  r = await runLang(site, { languages: true }, { fetch: fakeGoogle({ indexed: new Set(EN_INDEXED) }) });
  assert.deepEqual(r.languages.map((l) => l.allowed), [1, 1, 1]);

  // a new language may start with maxPerDayPerLanguage posts
  site = makeLangSite({}, { translations: { maxPerDayPerLanguage: 2, maxPerDayAllLanguages: 5 } });
  r = await runLang(site, { languages: true }, { fetch: fakeGoogle({ indexed: new Set(EN_INDEXED) }) });
  assert.deepEqual(r.languages.map((l) => l.allowed), [2, 2, 1]);

  // the per-language limit caps a tier that would allow more (fast: 1 a day, per-language limit 0)
  const posts = [{ url: langUrl('es', 'a'), published: ago(100) }, ...['b', 'c', 'd'].map((s, i) => ({ url: langUrl('es', s), published: ago(30 + i) })), ...['e', 'f', 'g'].map((s, i) => ({ url: langUrl('es', s), published: ago(10 + i) }))];
  const cache = { urls: Object.fromEntries(posts.map((p) => [p.url, { verdict: 'PASS', checkedAt: NOW }])) };
  const impressions = new Map(posts.map((p) => [p.url, 5]));
  const verdict = (perLanguage) => gov.languageVerdict({ lang: LANG('es'), posts, win: gov.computeWindow(posts, NOW), warnings: [], transient: false, unread: false, noAccess: false }, { now: NOW, brake: false, cache, impressions, dumpFresh: true, prevState: null, perLanguage }).entry;
  assert.deepEqual([verdict(1).tier, verdict(1).allowed, verdict(1).limitedBy], ['fast', 1, undefined]);
  assert.deepEqual([verdict(3).tier, verdict(3).allowed, verdict(3).limitedBy], ['fast', 1, undefined]);
  assert.deepEqual([verdict(0).allowed, verdict(0).limitedBy], [0, 'per-language']);
});

test('languages: the brake file stops every language', async () => {
  const site = makeLangSite({ es: esWindow });
  mkdirSync(site.gscDir, { recursive: true });
  writeFileSync(join(site.gscDir, 'governor-brake.json'), JSON.stringify({ active: true }));
  const indexed = new Set([...EN_INDEXED, ...['a', 'b', 'c'].map((s) => langUrl('es', s))]);
  const r = await runLang(site, { languages: true }, { fetch: fakeGoogle({ indexed }) });
  assert.deepEqual([r.tier, r.allowed], ['brake', 0]);
  assert.deepEqual(r.languages.map((l) => [l.code, l.tier, l.allowed]), [['es', 'brake', 0], ['de', 'brake', 0], ['fr', 'brake', 0]]);
});

test('languages: trouble with a language never changes the default-language verdict', async () => {
  const site = makeLangSite({ es: esWindow });
  const indexed = new Set(EN_INDEXED);
  const google = fakeGoogle({ indexed });
  // the URL Inspection API fails for every Spanish URL
  const fetchImpl = async (url, init) => (String(url).includes('urlInspection') && JSON.parse(init.body).inspectionUrl.includes('/es/') ? res(500, {}) : google(url, init));
  const r = await runLang(site, { languages: true }, { fetch: fetchImpl });
  // the only warning of the default language is the one a site without a dump always has
  const NO_DUMP = ['no Search Console dump was found, so the fast tier is not granted'];
  assert.deepEqual([r.tier, r.allowed, r.warnings], ['normal', 1, NO_DUMP]);
  assert.deepEqual(r.languages.map((l) => [l.code, l.tier]), [['es', 'young'], ['de', 'new'], ['fr', 'new']]);
  assert.deepEqual(r.languages[0].warnings, ['the URL Inspection API kept failing for some URLs']);
  assert.equal(readOut(site).languages.es.reason, 'young: a transient failure this run');
  assert.deepEqual(readOut(site).warnings, NO_DUMP);
  assert.equal(readState(site).youngSince, undefined);
  assert.equal(readState(site).languages.es.youngSince, undefined);

  // a broken languages file: a warning, the default language is judged as always, no languages
  const broken = makeLangSite({ es: esWindow });
  writeFileSync(broken.langs, '{ not json');
  const rb = await runLang(broken, { languages: true }, { fetch: fakeGoogle({ indexed }) });
  assert.deepEqual([rb.tier, rb.allowed, rb.languages], ['normal', 1, []]);
  assert.match(rb.warnings.join('|'), /languages file could not be read/);
  assert.deepEqual(readOut(broken).languages, {});

  // an unreadable site config: every language is young with nothing allowed
  const noConfig = await gov.run({ dist: site.dist, config: join(site.root, 'nope.json'), gscDir: site.gscDir, now: NOW, languagesFile: site.langs }, { sleep: noSleep });
  assert.deepEqual([noConfig.tier, noConfig.allowed], ['young', 0]);
  assert.deepEqual(noConfig.languages.map((l) => [l.code, l.tier, l.allowed]), [['es', 'young', 0], ['de', 'young', 0], ['fr', 'young', 0]]);
});

test('languages --live: translated posts come from the sitemap and are fetched only with --languages', async () => {
  const site = makeLangSite({});
  const en = { old: 300, a: 10, b: 12, c: 14 };
  const es = { viejo: 200, x: 9, y: 11, z: 13 };
  const pages = {
    'https://example.test/sitemap.xml': `<urlset>${[
      'https://example.test/', 'https://example.test/es', 'https://example.test/es/blog', 'https://example.test/especial/blog/no',
      ...Object.keys(en).map(urlOf), ...Object.keys(es).map((s) => langUrl('es', s)),
    ].map((u) => `<url><loc>${u}</loc></url>`).join('')}</urlset>`,
  };
  for (const [s, age] of Object.entries(en)) pages[urlOf(s)] = postHtml(s, ago(age));
  for (const [s, age] of Object.entries(es)) pages[langUrl('es', s)] = langPostHtml('es', s, ago(age));
  const indexed = new Set([...['a', 'b', 'c'].map(urlOf), ...['x', 'y'].map((s) => langUrl('es', s))]);
  const fetched = [];
  const calls = [];
  const google = fakeGoogle({ indexed, calls });
  const fetchImpl = async (url, init) => {
    if (String(url).startsWith('https://oauth2.googleapis.com') || String(url).includes('urlInspection')) return google(url, init);
    fetched.push(String(url));
    return pages[url] ? res(200, pages[url]) : res(404, '');
  };
  const live = (extra = {}) => gov.run({ live: 'https://example.test', config: site.config, gscDir: site.gscDir, now: NOW, languagesFile: site.langs, ...extra }, { fetch: fetchImpl, sleep: noSleep, keyPath: site.keyPath, backoffMs: 0 });

  let r = await live();
  assert.deepEqual([r.tier, r.allowed], ['normal', 1]);
  assert.equal(fetched.filter((u) => u.includes('/es/')).length, 0);
  assert.equal(calls.filter((u) => u.includes('/es/')).length, 0);
  assert.equal(readOut(site).window.posts, 3);
  assert.deepEqual(r.languages.map((l) => [l.code, l.tier, l.allowed]), [['es', 'young', 0], ['de', 'new', 1], ['fr', 'new', 1]]);

  r = await live({ languages: true });
  assert.deepEqual([r.tier, r.allowed], ['normal', 1]);
  assert.deepEqual(fetched.filter((u) => u.includes('/es/')).sort(), Object.keys(es).map((s) => langUrl('es', s)).sort());
  assert.deepEqual(calls.filter((u) => u.includes('/es/')).sort(), ['x', 'y', 'z'].map((s) => langUrl('es', s)));
  // 2 of 3 Spanish window posts are indexed: slow
  assert.deepEqual(r.languages.map((l) => [l.code, l.tier, l.allowed]), [['es', 'slow', 1], ['de', 'new', 1], ['fr', 'new', 1]]);
  assert.equal(readOut(site).languages.es.posts, 4);

  // a sitemap failure: no language is called new on missing data
  const down = await gov.run({ live: 'https://example.test', config: site.config, gscDir: site.gscDir, now: NOW, languagesFile: site.langs, languages: true }, { fetch: async () => res(500, ''), sleep: noSleep, keyPath: site.keyPath });
  assert.equal(down.tier, 'young');
  assert.deepEqual(down.languages.map((l) => l.tier), ['young', 'young', 'young']);
});

test('languages: post URLs of a language, and dist folders', () => {
  const langs = { defaultLang: 'en', languages: [{ code: 'en', path: '' }, LANG('es'), { ...LANG('zh-hans'), path: '/zh-hans' }] };
  const es = langs.languages[1];
  assert.equal(gov.isLanguagePostUrl('https://example.test/es/blog/uno', '/blog/', es, langs), true);
  assert.equal(gov.isLanguagePostUrl('https://example.test/es/blog/uno/', 'blog', es, langs), true);
  assert.equal(gov.isLanguagePostUrl('https://example.test/es/blog', '/blog/', es, langs), false);
  assert.equal(gov.isLanguagePostUrl('https://example.test/es/blog/', '/blog/', es, langs), false);
  assert.equal(gov.isLanguagePostUrl('https://example.test/blog/uno', '/blog/', es, langs), false);
  assert.equal(gov.isLanguagePostUrl('https://example.test/zh-hans/blog/yi', '/blog/', es, langs), false);
  assert.equal(gov.isLanguagePostUrl('https://example.test/zh-hans/blog/yi', '/blog/', langs.languages[2], langs), true);
  assert.equal(gov.isLanguagePostUrl('https://example.test/especial/blog/uno', '/blog/', es, langs), false);
  assert.equal(gov.isLanguagePostUrl('not a url', '/blog/', es, langs), false);
  // the default-language rule is unchanged: a prefixed URL is no default-language post
  assert.equal(gov.isPostUrl('https://example.test/es/blog/uno', '/blog/'), false);

  const site = makeLangSite({ es: [{ slug: 'uno', ageDays: 9 }] });
  mkdirSync(join(site.dist, 'es', 'blog', 'sin-fecha'), { recursive: true });
  writeFileSync(join(site.dist, 'es', 'blog', 'sin-fecha', 'index.html'), langPostHtml('es', 'sin-fecha', null));
  // a page in the Spanish folder whose canonical is the English post is not a Spanish post
  mkdirSync(join(site.dist, 'es', 'blog', 'copia'), { recursive: true });
  writeFileSync(join(site.dist, 'es', 'blog', 'copia', 'index.html'), postHtml('w0', ago(9)));
  const warnings = [];
  const loaded = gov.loadDistLanguagePosts(site.dist, '/blog/', es, langs, (m) => warnings.push(m));
  assert.deepEqual(loaded.posts, [{ url: langUrl('es', 'uno'), published: ago(9) }]);
  assert.equal(warnings.length, 1);
  assert.match(warnings[0], /no publish date/);
  assert.deepEqual(gov.loadDistLanguagePosts(site.dist, '/blog/', LANG('de'), langs).posts, []);
});

test('CLI: --languages prints one more line per other language, in the order of the languages file', () => {
  const site = makeLangSite({ es: [{ slug: 'hoy', ageDays: 0 }] }, { translations: { maxPerDayPerLanguage: 1, maxPerDayAllLanguages: 2 } });
  const env = { ...process.env, GOOGLE_APPLICATION_CREDENTIALS: '/nonexistent/key.json' };
  const args = [SCRIPT, '--dist', site.dist, '--config', site.config, '--gsc-dir', site.gscDir, '--now', NOW, '--languages-file', site.langs];
  const plain = spawnSync(process.execPath, args, { encoding: 'utf8', env });
  assert.equal(plain.status, 0);
  assert.match(plain.stdout, /^governor: tier=young allowed=\d+\n$/);
  const withLangs = spawnSync(process.execPath, [...args, '--languages'], { encoding: 'utf8', env });
  assert.equal(withLangs.status, 0);
  assert.deepEqual(withLangs.stdout.split('\n'), [plain.stdout.trim(), 'governor: lang=es tier=young allowed=0', 'governor: lang=de tier=new allowed=1', 'governor: lang=fr tier=new allowed=0', '']);
  assert.doesNotMatch(withLangs.stderr, /\d+%|\brate\b/);
  // no languages file: --languages prints no extra line
  const none = spawnSync(process.execPath, [...args.slice(0, -1), join(site.root, 'none.json'), '--languages'], { encoding: 'utf8', env });
  assert.equal(none.stdout, plain.stdout);
  const help = spawnSync(process.execPath, [SCRIPT, '--help'], { encoding: 'utf8' });
  assert.match(help.stdout, /--languages\]/);
  assert.match(help.stdout, /--languages-file/);
  assert.match(help.stdout, /preview/);
});
