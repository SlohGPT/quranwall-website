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
const runSite = (site, extra = {}, deps = {}) =>
  gov.run({ dist: site.dist, config: site.config, gscDir: site.gscDir, now: NOW, ...extra }, { sleep: noSleep, keyPath: site.keyPath, backoffMs: 0, ...deps });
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
  assert.deepEqual(gov.CAPS.young, { day: 1, week: 4 });
  assert.deepEqual(gov.CAPS.hold, { day: 0, week: 0 });
  assert.deepEqual(gov.CAPS.slow, { day: 1, week: 3 });
  assert.deepEqual(gov.CAPS.normal, { day: 1, week: 7 });
  assert.deepEqual(gov.CAPS.fast, { day: 2, week: 14 });
  assert.deepEqual(gov.CAPS.brake, { day: 0, week: 0 });
  assert.equal(gov.computeAllowed('normal', 0, 0), 1);
  assert.equal(gov.computeAllowed('normal', 1, 1), 0);
  assert.equal(gov.computeAllowed('fast', 0, 0), 2);
  assert.equal(gov.computeAllowed('fast', 1, 3), 1);
  assert.equal(gov.computeAllowed('fast', 2, 5), 0);
  assert.equal(gov.computeAllowed('slow', 0, 3), 0);
  assert.equal(gov.computeAllowed('slow', 0, 2), 1);
  assert.equal(gov.computeAllowed('young', 0, 4), 0);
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
  assert.equal(fresh.allowed, 2);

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
  assert.equal(gov.VERSION, '1.0.0');
});

test('CLI: --version prints 1.0.0; bad usage exits 64 with usage on stderr', () => {
  const v = spawnSync(process.execPath, [SCRIPT, '--version'], { encoding: 'utf8' });
  assert.equal(v.status, 0);
  assert.equal(v.stdout.trim(), '1.0.0');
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
