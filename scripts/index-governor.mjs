/**
 * index-governor 1.1.1: decides how many new blog posts an SEO autopilot run may write, from how many
 * recent posts Google has indexed. Every autopilot run calls it first. Shared engine: the same file is
 * copied byte-for-byte to every sister site, so nothing here is site-specific. Identity (site, origin,
 * private dir, Search Console property) comes from the site's kw-config.json, the rest from flags.
 *
 *   node scripts/index-governor.mjs [--live https://host | --dist <dir>] [--config src/data/kw-config.json]
 *        [--post-prefix /blog/] [--gsc-dir <dir>] [--dump <file>] [--all-posts] [--now YYYY-MM-DD]
 *        [--languages] [--languages-file <file>] [--version] [--help]
 *
 * Source of posts (default: --live <origin from the config>):
 *   --live   GET <origin>/sitemap.xml (one level of sitemapindex), keep URLs under the post prefix, read each
 *            post's datePublished from the page (cached per URL, so later runs fetch only new URLs).
 *   --dist   every HTML file under <dist>/<prefix>: URL from rel=canonical, date from the Article JSON-LD
 *            (fallback meta article:published_time). Hub, noindex and undated pages are skipped.
 *
 * Index state comes from the Search Console URL Inspection API (service account, scope webmasters.readonly,
 * key path GOOGLE_APPLICATION_CREDENTIALS or ~/GITHUB REPOS/karchi/scripts/service-account-key.json), cached
 * 3 days per URL. Only the window posts are inspected; --all-posts inspects every post (weekly refresh).
 * Impressions come from the newest gsc-data-*.json in the gsc dir (or --dump).
 *
 * Window = posts published 4 to 28 days before --now (widened to 56 days when it holds fewer than 3 posts).
 * Rate = indexed posts / window posts. Tiers in order: brake, young, hold (<50%), slow (<70%), fast
 * (85%+, first post 90+ days old, 70%+ of the posts 28-56 days old have impressions), normal.
 *
 * Files in the gsc dir (default: parent of the config's private_dir; created when missing):
 *   index-cache.json (cache), governor-state.json (state), governor.json (full verdict, rewritten each run),
 *   governor-brake.json (input: {"active": true} stops all posts until a person clears it).
 * All of them are private: the repo is public, so Search Console numbers never go into the repo.
 *
 * Preview: --now without --gsc-dir reads the real files and writes nothing (no cache, state or verdict
 * file), and says so in one line on stderr. With --gsc-dir the files are written there, as always.
 *
 * Languages (1.1.0). The language list is src/data/i18n/languages.json (--languages-file; read with
 * scripts/seo-lang.mjs, copied with this file). The verdict above is the default language's: posts under
 * another language's URL prefix (/es/blog/...) are never counted in it. Each other language gets its own
 * window, rate, tier and allowed number from its own posts, by the same rules, with three additions:
 *   - a language with no posts yet has tier "new" and may start: allowed = translations.maxPerDayPerLanguage
 *     (default 1);
 *   - a language never gets more than maxPerDayPerLanguage posts a day, and all languages together never
 *     more than translations.maxPerDayAllLanguages (default: the number of other languages); the shared
 *     limit is handed out in the order of the languages file;
 *   - the brake file stops every language too.
 * Translated posts are read (page dates in --live mode, URL Inspection) only with --languages or
 * --all-posts. Without them a language is judged from the cache, and one with anything missing or stale
 * gets tier young, allowed 0 and the reason "not read this run". A problem with a language's posts never
 * changes the default-language verdict.
 * governor.json always has a "languages" object ({} without a language list); governor-state.json gets a
 * "languages" object once a language has posts. --languages prints one more line per other language,
 * "governor: lang=<code> tier=<tier> allowed=<n>", and that language's warnings as "[code] ...".
 *
 * Stdout: exactly one line, "governor: tier=<tier> allowed=<n>" (plus the language lines with --languages).
 * Warnings go to stderr, in words only.
 * Exit codes: 0 always at runtime (any API or network failure gives tier young plus a warning, never a
 * crash); 64 for bad usage (unknown flag, missing or invalid value), usage text on stderr.
 *
 * Dependency-free: node:crypto JWT + fetch. Node 24, ESM.
 */
import {
  readFileSync,
  writeFileSync,
  renameSync,
  mkdirSync,
  existsSync,
  readdirSync,
  statSync,
  realpathSync,
  unlinkSync,
} from 'node:fs';
import { createSign } from 'node:crypto';
import { homedir } from 'node:os';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { langOfPath, loadLanguages, noLanguages, stripLangPath } from './seo-lang.mjs';

export const VERSION = '1.1.1';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SCOPE = 'https://www.googleapis.com/auth/webmasters.readonly';
const INSPECT_URL = 'https://searchconsole.googleapis.com/v1/urlInspection/index:inspect';
const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const USER_AGENT = 'Mozilla/5.0 (compatible; seo-governor/1.0)';

export const CACHE_DAYS = 3;
export const DUMP_MAX_AGE_DAYS = 14;
export const MIN_WINDOW_POSTS = 3;
export const YOUNG_AGE_DAYS = 42;
export const FAST_AGE_DAYS = 90;
// 2 a week since 2026-12-28 (Karol: "make sure ... it will actually be safe"; SEO hub journal 32): our own
// limit, Google names no number; indexed pages do not prove that Google shows them.
export const CAPS = {
  young: { day: 1, week: 2 },
  hold: { day: 0, week: 0 },
  slow: { day: 1, week: 1 },
  normal: { day: 1, week: 2 },
  fast: { day: 1, week: 2 },
  brake: { day: 0, week: 0 },
};

export const USAGE = `usage: node scripts/index-governor.mjs [--live https://host | --dist <dir>] [--config src/data/kw-config.json]
         [--post-prefix /blog/] [--gsc-dir <dir>] [--dump <file>] [--all-posts] [--now YYYY-MM-DD]
         [--languages] [--languages-file src/data/i18n/languages.json] [--version] [--help]
Prints one line: governor: tier=<tier> allowed=<n>. Always exits 0 at runtime; 64 for bad usage.
--languages: also read the translated posts and print one line per other language:
  governor: lang=<code> tier=<tier> allowed=<n>
--now without --gsc-dir is a preview: the real files are read, nothing is written.`;

// ---------------------------------------------------------------- dates

export const todayUtc = () => new Date().toISOString().slice(0, 10);

/** Day number (days since epoch) of a YYYY-MM-DD date. */
export function dayNum(date) {
  const [y, m, d] = date.split('-').map(Number);
  return Date.UTC(y, m - 1, d) / 86400000;
}

export function addDays(date, n) {
  return new Date((dayNum(date) + n) * 86400000).toISOString().slice(0, 10);
}

/** Whole days from `from` to `to` (both YYYY-MM-DD). */
export const daysBetween = (from, to) => dayNum(to) - dayNum(from);

/** Any datePublished string -> UTC YYYY-MM-DD, or null. */
export function toUtcDate(value) {
  if (typeof value !== 'string') return null;
  const s = value.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return Number.isNaN(Date.parse(s)) ? null : s;
  const t = Date.parse(s);
  return Number.isNaN(t) ? null : new Date(t).toISOString().slice(0, 10);
}

/** ISO week label such as 2026-W49. */
export function isoWeek(date) {
  const d = new Date(dayNum(date) * 86400000);
  const dow = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dow); // Thursday of this ISO week
  const year = d.getUTCFullYear();
  const jan1 = Date.UTC(year, 0, 1);
  const week = Math.ceil(((d.getTime() - jan1) / 86400000 + 1) / 7);
  return `${year}-W${String(week).padStart(2, '0')}`;
}

/** The ISO week `n` weeks after `week` (2026-W49 + 1 -> 2026-W50). */
export function weekAdd(week, n) {
  const [y, w] = week.split('-W').map(Number);
  const jan4 = `${y}-01-04`;
  const dow = new Date(dayNum(jan4) * 86400000).getUTCDay() || 7;
  const monday = addDays(jan4, -(dow - 1) + (w - 1) * 7 + n * 7);
  return isoWeek(monday);
}

// ---------------------------------------------------------------- args

export function parseArgs(argv) {
  const opts = { allPosts: false, languages: false, version: false, help: false };
  const withValue = {
    '--live': 'live',
    '--dist': 'dist',
    '--config': 'config',
    '--post-prefix': 'postPrefix',
    '--gsc-dir': 'gscDir',
    '--dump': 'dump',
    '--now': 'now',
    '--languages-file': 'languagesFile',
  };
  for (let i = 0; i < argv.length; i++) {
    let arg = argv[i];
    let inline;
    const eq = arg.indexOf('=');
    if (arg.startsWith('--') && eq > 0) {
      inline = arg.slice(eq + 1);
      arg = arg.slice(0, eq);
    }
    if (arg === '--all-posts' && inline === undefined) opts.allPosts = true;
    else if (arg === '--languages' && inline === undefined) opts.languages = true;
    else if (arg === '--version') opts.version = true;
    else if (arg === '--help' || arg === '-h') opts.help = true;
    else if (withValue[arg]) {
      let value = inline;
      if (value === undefined) {
        value = argv[i + 1];
        if (value === undefined || value.startsWith('--')) return { error: `missing value for ${arg}` };
        i++;
      }
      if (value === '') return { error: `missing value for ${arg}` };
      opts[withValue[arg]] = value;
    } else return { error: `unknown argument: ${argv[i]}` };
  }
  if (opts.live && opts.dist) return { error: '--live and --dist cannot be combined' };
  if (opts.live && !/^https?:\/\/[^/\s]+/i.test(opts.live)) return { error: '--live needs an http(s) URL' };
  if (opts.now && (!/^\d{4}-\d{2}-\d{2}$/.test(opts.now) || toUtcDate(opts.now) === null)) {
    return { error: '--now needs a YYYY-MM-DD date' };
  }
  return { opts };
}

// ---------------------------------------------------------------- small helpers

const defaultSleep = (ms) => new Promise((r) => setTimeout(r, ms));
const expandHome = (p) => (p === '~' ? homedir() : p.startsWith('~/') ? join(homedir(), p.slice(2)) : p);

function readJson(path, fallback, onError) {
  if (!existsSync(path)) return fallback;
  try {
    return JSON.parse(readFileSync(path, 'utf8'));
  } catch {
    if (onError) onError();
    return fallback;
  }
}

/** Atomic write: tmp file in the same dir, then rename. */
export function writeJsonAtomic(path, data) {
  mkdirSync(dirname(path), { recursive: true });
  const tmp = `${path}.tmp-${process.pid}`;
  try {
    writeFileSync(tmp, JSON.stringify(data, null, 1) + '\n');
    renameSync(tmp, path);
  } catch (err) {
    try {
      unlinkSync(tmp);
    } catch {}
    throw err;
  }
}

/** Run fn over items with a small worker pool. */
async function pool(items, size, fn) {
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const i = next++;
      await fn(items[i], i);
    }
  };
  await Promise.all(Array.from({ length: Math.min(size, items.length) }, worker));
}

/** URL without fragment and trailing slash, for matching dump rows to posts. */
export function normalizeUrl(url) {
  try {
    const u = new URL(url);
    u.hash = '';
    const path = u.pathname.length > 1 ? u.pathname.replace(/\/+$/, '') : u.pathname;
    return `${u.protocol}//${u.host}${path}${u.search}`;
  } catch {
    return String(url);
  }
}

// ---------------------------------------------------------------- sitemap + HTML parsing

const decodeEntities = (s) =>
  s
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&amp;/g, '&');

/** Parse a sitemap. Returns { type: 'index' | 'urlset', locs: [...] }. */
export function parseSitemap(xml) {
  const text = String(xml);
  const isIndex = /<sitemapindex\b/i.test(text);
  const block = isIndex ? 'sitemap' : 'url';
  const locs = [];
  for (const m of text.matchAll(new RegExp(`<${block}\\b[^>]*>([\\s\\S]*?)</${block}>`, 'gi'))) {
    const loc = /<loc>\s*(?:<!\[CDATA\[)?\s*([^<\]]*?)\s*(?:\]\]>)?\s*<\/loc>/i.exec(m[1]);
    if (loc && loc[1]) locs.push(decodeEntities(loc[1]));
  }
  return { type: isIndex ? 'index' : 'urlset', locs };
}

/** Normalise a prefix to /x/ form. */
export function normalizePrefix(prefix = '/blog/') {
  let p = prefix.startsWith('/') ? prefix : `/${prefix}`;
  if (!p.endsWith('/')) p += '/';
  return p;
}

/** True when the URL path is under the prefix and has a slug (the hub itself does not count). */
export function isPostUrl(url, prefix) {
  let path;
  try {
    path = new URL(url).pathname;
  } catch {
    return false;
  }
  const p = normalizePrefix(prefix);
  if (!path.startsWith(p)) return false;
  return path.slice(p.length).replace(/\/+$/, '') !== '';
}

function tagAttrs(tag) {
  const out = {};
  for (const m of tag.matchAll(/([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*(?:=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g)) {
    const name = m[1].toLowerCase();
    if (!(name in out)) out[name] = decodeEntities(m[2] ?? m[3] ?? m[4] ?? '');
  }
  return out;
}

const ARTICLE_TYPES = new Set(['Article', 'BlogPosting', 'NewsArticle']);

function findArticleDate(node, depth = 0) {
  if (!node || typeof node !== 'object' || depth > 8) return null;
  if (Array.isArray(node)) {
    for (const item of node) {
      const found = findArticleDate(item, depth + 1);
      if (found) return found;
    }
    return null;
  }
  const types = [].concat(node['@type'] ?? []);
  if (types.some((t) => ARTICLE_TYPES.has(t)) && typeof node.datePublished === 'string') {
    const date = toUtcDate(node.datePublished);
    if (date) return date;
  }
  for (const value of Object.values(node)) {
    if (value && typeof value === 'object') {
      const found = findArticleDate(value, depth + 1);
      if (found) return found;
    }
  }
  return null;
}

/** Read canonical URL, published date (UTC YYYY-MM-DD) and noindex flag out of a page's HTML. */
export function extractPost(html) {
  const text = String(html);
  let canonical = null;
  let metaPublished = null;
  let noindex = false;
  for (const m of text.matchAll(/<(link|meta)\b(?:"[^"]*"|'[^']*'|[^'">])*>/gi)) {
    const a = tagAttrs(m[0]);
    if (m[1].toLowerCase() === 'link') {
      if (!canonical && /(^|\s)canonical(\s|$)/i.test(a.rel || '') && a.href) canonical = a.href.trim();
    } else {
      const key = (a.property || a.name || '').toLowerCase();
      if (key === 'article:published_time' && !metaPublished) metaPublished = toUtcDate(a.content || '');
      if ((key === 'robots' || key === 'googlebot') && /noindex/i.test(a.content || '')) noindex = true;
    }
  }
  let published = null;
  for (const m of text.matchAll(/<script\b[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      published = findArticleDate(JSON.parse(m[1]));
    } catch {
      // malformed JSON-LD block: try the next one
    }
    if (published) break;
  }
  return { canonical, published: published || metaPublished, noindex };
}

// ---------------------------------------------------------------- loading posts

function listHtmlFiles(dir) {
  const out = [];
  for (const name of readdirSync(dir).sort()) {
    const full = join(dir, name);
    const st = statSync(full);
    if (st.isDirectory()) out.push(...listHtmlFiles(full));
    else if (name.endsWith('.html')) out.push(full);
  }
  return out;
}

/** Posts from a built dist directory. Returns { posts: [{url, published}], missing: bool }. */
export function loadDistPosts(distDir, prefix, warn = () => {}) {
  const dir = join(distDir, normalizePrefix(prefix).replace(/^\/|\/$/g, ''));
  if (!existsSync(dir)) {
    warn('the dist folder has no post folder');
    return { posts: [], missing: true };
  }
  const byUrl = new Map();
  for (const file of listHtmlFiles(dir)) {
    const info = extractPost(readFileSync(file, 'utf8'));
    if (!info.canonical) {
      warn(`a built page has no canonical link and was skipped: ${file.slice(distDir.length)}`);
      continue;
    }
    if (!isPostUrl(info.canonical, prefix)) continue; // hub or other non-post page
    if (info.noindex) continue;
    if (!info.published) {
      warn(`post has no publish date and was skipped: ${info.canonical}`);
      continue;
    }
    byUrl.set(info.canonical, { url: info.canonical, published: info.published });
  }
  return { posts: [...byUrl.values()], missing: false };
}

/** True when the URL is a post of this language: under its URL prefix, then under the post prefix, with a slug. */
export function isLanguagePostUrl(url, prefix, lang, langs) {
  let path;
  try {
    path = new URL(url).pathname;
  } catch {
    return false;
  }
  if (langOfPath(path, langs).code !== lang.code) return false;
  const rest = stripLangPath(path, langs);
  const p = normalizePrefix(prefix);
  return rest.startsWith(p) && rest.slice(p.length).replace(/\/+$/, '') !== '';
}

/**
 * Posts of one other language from a built dist directory: <dist>/<language path>/<prefix>.
 * A missing folder is a language with no posts yet, not a problem. Returns { posts: [{url, published}] }.
 */
export function loadDistLanguagePosts(distDir, prefix, lang, langs, warn = () => {}) {
  const trim = (x) => x.replace(/^\/|\/$/g, '');
  const dir = join(distDir, trim(lang.path), trim(normalizePrefix(prefix)));
  if (!existsSync(dir)) return { posts: [] };
  const byUrl = new Map();
  for (const file of listHtmlFiles(dir)) {
    const info = extractPost(readFileSync(file, 'utf8'));
    if (!info.canonical) {
      warn(`a built page has no canonical link and was skipped: ${file.slice(distDir.length)}`);
      continue;
    }
    if (!isLanguagePostUrl(info.canonical, prefix, lang, langs)) continue; // hub, or a page of another language
    if (info.noindex) continue;
    if (!info.published) {
      warn(`post has no publish date and was skipped: ${info.canonical}`);
      continue;
    }
    byUrl.set(info.canonical, { url: info.canonical, published: info.published });
  }
  return { posts: [...byUrl.values()] };
}

async function fetchText(fetchImpl, url) {
  const res = await fetchImpl(url, {
    headers: { 'User-Agent': USER_AGENT, Accept: 'text/html,application/xml,*/*' },
    redirect: 'follow',
    signal: AbortSignal.timeout(30000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.text();
}

/**
 * Posts from the live sitemap. New URLs are fetched (concurrency 3, ~300 ms apart); known ones come from
 * the cache. Mutates cache.urls. Returns { posts, transient, locs, sitemapOk } (locs: every sitemap URL;
 * sitemapOk: false when the sitemap or one of its children could not be fetched).
 */
export async function loadLivePosts({ origin, prefix, cache, fetchImpl, sleep, now, warn }) {
  let transient = false;
  let sitemapOk = true;
  const sitemapUrl = `${origin.replace(/\/+$/, '')}/sitemap.xml`;
  let locs = [];
  try {
    const root = parseSitemap(await fetchText(fetchImpl, sitemapUrl));
    if (root.type === 'index') {
      for (const child of root.locs) {
        try {
          const parsed = parseSitemap(await fetchText(fetchImpl, child));
          if (parsed.type === 'urlset') locs.push(...parsed.locs);
        } catch {
          warn('a child sitemap could not be fetched');
          transient = true;
          sitemapOk = false;
        }
      }
    } else locs = root.locs;
  } catch {
    warn('the live sitemap could not be fetched');
    return { posts: [], transient: true, locs: [], sitemapOk: false };
  }
  const urls = [...new Set(locs.filter((u) => isPostUrl(u, prefix)))];
  const toFetch = urls.filter((u) => {
    const e = cache.urls[u];
    if (e?.published) return false;
    return !e?.pageChecked || daysBetween(e.pageChecked, now) >= CACHE_DAYS;
  });
  await pool(toFetch, 3, async (url) => {
    try {
      const info = extractPost(await fetchText(fetchImpl, url));
      const entry = (cache.urls[url] ??= {});
      entry.pageChecked = now;
      if (info.noindex) entry.skip = 'noindex';
      else if (!info.published) entry.skip = 'no-date';
      else {
        entry.published = info.published;
        delete entry.skip;
      }
    } catch {
      warn(`a post page could not be fetched: ${url}`);
      transient = true;
    }
    await sleep(300);
  });
  const posts = [];
  for (const url of urls) {
    const e = cache.urls[url];
    if (e?.published) posts.push({ url, published: e.published });
    else if (e?.skip === 'no-date') warn(`post has no publish date and was skipped: ${url}`);
  }
  return { posts, transient, locs, sitemapOk };
}

/**
 * Publish dates of one language's live posts. fetchPages false: the cache only. Mutates cache.urls.
 * Returns { posts, transient, unknown } (unknown: URLs whose date is not in the cache and was not read).
 */
export async function loadLiveLanguagePosts({ urls, cache, fetchImpl, sleep, now, warn, fetchPages }) {
  let transient = false;
  if (fetchPages) {
    const toFetch = urls.filter((u) => {
      const e = cache.urls[u];
      if (e?.published) return false;
      return !e?.pageChecked || daysBetween(e.pageChecked, now) >= CACHE_DAYS;
    });
    await pool(toFetch, 3, async (url) => {
      try {
        const info = extractPost(await fetchText(fetchImpl, url));
        const entry = (cache.urls[url] ??= {});
        entry.pageChecked = now;
        if (info.noindex) entry.skip = 'noindex';
        else if (!info.published) entry.skip = 'no-date';
        else {
          entry.published = info.published;
          delete entry.skip;
        }
      } catch {
        warn(`a post page could not be fetched: ${url}`);
        transient = true;
      }
      await sleep(300);
    });
  }
  const posts = [];
  let unknown = 0;
  for (const url of urls) {
    const e = cache.urls[url];
    if (e?.published) posts.push({ url, published: e.published });
    else if (e?.skip === 'no-date') warn(`post has no publish date and was skipped: ${url}`);
    else if (e?.skip !== 'noindex') unknown++;
  }
  return { posts, transient, unknown };
}

// ---------------------------------------------------------------- dump (impressions)

/** Newest gsc-data-YYYY-MM-DD.json in a dir, or null. */
export function findNewestDump(gscDir) {
  if (!existsSync(gscDir)) return null;
  const files = readdirSync(gscDir)
    .map((name) => ({ name, m: /^gsc-data-(\d{4}-\d{2}-\d{2})\.json$/.exec(name) }))
    .filter((f) => f.m)
    .sort((a, b) => (a.m[1] < b.m[1] ? 1 : -1));
  return files.length ? { path: join(gscDir, files[0].name), date: files[0].m[1] } : null;
}

/** pages28 rows -> Map of normalised page URL to impressions (fragment rows are ignored). */
export function impressionsMap(dump) {
  const map = new Map();
  for (const row of dump?.pages28 ?? []) {
    const raw = row?.keys?.[0];
    if (typeof raw !== 'string' || raw.includes('#')) continue;
    const key = normalizeUrl(raw);
    map.set(key, (map.get(key) ?? 0) + (Number(row.impressions) || 0));
  }
  return map;
}

// ---------------------------------------------------------------- window, rate, tiers

/** Posts published 4 to 28 days before `now`; widened to 4-56 days when fewer than 3. */
export function computeWindow(posts, now) {
  const pick = (maxAge) =>
    posts.filter((p) => {
      const age = daysBetween(p.published, now);
      return age >= 4 && age <= maxAge;
    });
  let maxAge = 28;
  let picked = pick(28);
  let widened = false;
  if (picked.length < MIN_WINDOW_POSTS) {
    maxAge = 56;
    picked = pick(56);
    widened = true;
  }
  return {
    from: addDays(now, -maxAge),
    to: addDays(now, -4),
    posts: picked,
    widened,
    enough: picked.length >= MIN_WINDOW_POSTS,
  };
}

/** Posts published today and in the last 7 days (today included). Future-dated posts are ignored. */
export function countRecent(posts, now) {
  let today = 0;
  let last7 = 0;
  for (const p of posts) {
    const age = daysBetween(p.published, now);
    if (age === 0) today++;
    if (age >= 0 && age <= 6) last7++;
  }
  return { today, last7 };
}

export function computeAllowed(tier, today, last7) {
  const caps = CAPS[tier];
  return Math.max(0, Math.min(caps.day - today, caps.week - last7));
}

/**
 * Fast-tier prerequisites beyond the rate: first post 90+ days old, a fresh dump, and 70%+ of the posts
 * published 28-56 days ago having impressions. Returns { ok, reasons: [] }.
 */
export function fastPrereqs({ posts, firstPost, now, impressions, dumpFresh }) {
  const reasons = [];
  if (!firstPost || daysBetween(firstPost, now) < FAST_AGE_DAYS) reasons.push('first post is under 90 days old');
  if (!impressions || !dumpFresh) reasons.push('no fresh Search Console dump');
  else {
    const older = posts.filter((p) => {
      const age = daysBetween(p.published, now);
      return age >= 28 && age <= 56;
    });
    if (older.length === 0) reasons.push('no posts 28-56 days old');
    else {
      const seen = older.filter((p) => (impressions.get(normalizeUrl(p.url)) ?? 0) > 0).length;
      if (seen / older.length < 0.7) reasons.push('too few older posts have impressions');
    }
  }
  return { ok: reasons.length === 0, reasons };
}

/** Pure tier decision. */
export function decideTier({ brake, young, windowPosts, rate, fastOk }) {
  if (brake) return { tier: 'brake', reason: 'brake file is active' };
  if (young) return { tier: 'young', reason: `young: ${young}` };
  if (windowPosts < MIN_WINDOW_POSTS || rate === null || rate === undefined) {
    return { tier: 'slow', reason: 'not enough posts in the window to read a rate' };
  }
  if (rate < 0.5) return { tier: 'hold', reason: 'rate below 50%' };
  if (rate < 0.7) return { tier: 'slow', reason: 'rate 50% to 69%' };
  if (rate >= 0.85 && fastOk) return { tier: 'fast', reason: 'rate 85%+ and fast prerequisites met' };
  return { tier: 'normal', reason: rate >= 0.85 ? 'rate 85%+ but fast prerequisites not met' : 'rate 70%+' };
}

// ---------------------------------------------------------------- young state

/** True when two consecutive ISO weeks (both from the week of youngSince on) read 70%+. */
export function exitReached(weekly, youngSince) {
  const start = isoWeek(youngSince);
  return Object.keys(weekly).some(
    (w) => w >= start && weekly[w] >= 0.7 && (weekly[weekAdd(w, 1)] ?? -1) >= 0.7,
  );
}

/**
 * State transition. `age`: first post under 42 days old (or no posts yet is NOT persisted by the caller).
 * `noAccess`: definite 403. `rate`: this run's rate or null. Transient failures never reach this function.
 */
export function updateState(prev, { now, age, noAccess, rate }) {
  const s = { ...prev, weekly: { ...(prev?.weekly ?? {}) } };
  if (noAccess && (!s.youngSince || s.youngExited)) {
    s.youngSince = now;
    s.youngCause = 'no-access';
    delete s.youngExited;
  } else if (age && !s.youngSince) {
    s.youngSince = now;
    s.youngCause = 'age';
  }
  if (rate !== null && rate !== undefined) s.weekly[isoWeek(now)] = Math.round(rate * 1e4) / 1e4;
  const keys = Object.keys(s.weekly).sort();
  for (const k of keys.slice(0, Math.max(0, keys.length - 26))) delete s.weekly[k];
  if (s.youngSince && !s.youngExited && exitReached(s.weekly, s.youngSince)) s.youngExited = now;
  return s;
}

export const isRecordedYoung = (s) => Boolean(s?.youngSince && !s.youngExited);

// ---------------------------------------------------------------- cache

export function isCacheFresh(entry, now) {
  return Boolean(entry?.verdict && entry.checkedAt && daysBetween(entry.checkedAt, now) < CACHE_DAYS);
}

/** Merge an inspection result into a cache entry. firstIndexedSeen is set once and never overwritten. */
export function mergeInspection(entry, result, now) {
  const next = {
    ...entry,
    verdict: result.verdict,
    coverageState: result.coverageState,
    lastCrawlTime: result.lastCrawlTime,
    checkedAt: now,
  };
  if (result.verdict === 'PASS' && !entry?.firstIndexedSeen) next.firstIndexedSeen = now;
  return next;
}

/** Posts first seen indexed 28+ days ago with zero impressions in the dump. */
export function refreshOrMerge(posts, cache, impressions, now) {
  if (!impressions) return [];
  const out = [];
  for (const p of posts) {
    const seen = cache.urls[p.url]?.firstIndexedSeen;
    if (!seen || daysBetween(seen, now) < 28) continue;
    if ((impressions.get(normalizeUrl(p.url)) ?? 0) > 0) continue;
    out.push({ url: p.url, firstIndexedSeen: seen });
  }
  return out;
}

// ---------------------------------------------------------------- URL Inspection API

export async function getToken({ keyPath, fetchImpl }) {
  let key;
  try {
    key = JSON.parse(readFileSync(keyPath, 'utf8'));
  } catch {
    const err = new Error('key');
    err.kind = 'key';
    throw err;
  }
  try {
    const b64url = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
    const t = Math.floor(Date.now() / 1000);
    const header = b64url({ alg: 'RS256', typ: 'JWT' });
    const claims = b64url({ iss: key.client_email, scope: SCOPE, aud: TOKEN_URL, iat: t, exp: t + 3600 });
    const signer = createSign('RSA-SHA256');
    signer.update(`${header}.${claims}`);
    const assertion = `${header}.${claims}.${signer.sign(key.private_key, 'base64url')}`;
    const res = await fetchImpl(TOKEN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion }),
      signal: AbortSignal.timeout(30000),
    });
    const data = await res.json();
    if (!data.access_token) throw new Error('no token');
    return data.access_token;
  } catch {
    const err = new Error('token');
    err.kind = 'token';
    throw err;
  }
}

/**
 * Inspect one URL. Returns { kind: 'ok', verdict, coverageState, lastCrawlTime } | { kind: 'forbidden' }
 * | { kind: 'transient' } (429, 5xx or network after retries) | { kind: 'error' } (other 4xx).
 */
export async function inspectUrl({ url, property, token, fetchImpl, sleep, retries = 3, backoffMs = 1500 }) {
  for (let attempt = 0; attempt <= retries; attempt++) {
    let res;
    try {
      res = await fetchImpl(INSPECT_URL, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ inspectionUrl: url, siteUrl: property }),
        signal: AbortSignal.timeout(60000),
      });
    } catch {
      if (attempt < retries) await sleep(backoffMs * 2 ** attempt);
      continue;
    }
    if (res.status === 403) return { kind: 'forbidden' };
    if (res.status === 429 || res.status >= 500) {
      if (attempt < retries) await sleep(backoffMs * 2 ** attempt);
      continue;
    }
    if (!res.ok) return { kind: 'error' };
    let json;
    try {
      json = await res.json();
    } catch {
      if (attempt < retries) await sleep(backoffMs * 2 ** attempt);
      continue;
    }
    const x = json?.inspectionResult?.indexStatusResult;
    if (!x) return { kind: 'error' };
    return {
      kind: 'ok',
      verdict: x.verdict ?? 'VERDICT_UNSPECIFIED',
      coverageState: x.coverageState ?? '',
      lastCrawlTime: x.lastCrawlTime ?? '',
    };
  }
  return { kind: 'transient' };
}

// ---------------------------------------------------------------- run

function loadConfig(path) {
  const candidates = [resolve(process.cwd(), path), resolve(ROOT, path)];
  const found = candidates.find((p) => existsSync(p));
  if (!found) throw new Error('config not found');
  const cfg = JSON.parse(readFileSync(found, 'utf8'));
  if (!cfg.gsc?.property) throw new Error('config has no gsc.property');
  return cfg;
}

/**
 * One other language's verdict from its own posts: the same window, rate, young state and tiers as the
 * default language, plus tier "new" (no posts yet: it may start) and the per-language day limit.
 * r: { lang, posts, win, transient, unread, noAccess, warnings }. Returns { code, entry, state }
 * (state: what to remember for this language, or null when nothing was read).
 */
export function languageVerdict(r, { now, brake, cache, impressions, dumpFresh, prevState, perLanguage }) {
  const { posts, win } = r;
  const verdictOf = (p) => cache.urls[p.url]?.verdict;
  const inWindow = win.posts.map((p) => ({
    url: p.url,
    published: p.published,
    indexed: verdictOf(p) === 'PASS',
    coverageState: cache.urls[p.url]?.coverageState ?? '',
  }));
  const indexedCount = inWindow.filter((p) => p.indexed).length;
  const firstPost = posts.length ? posts.map((p) => p.published).sort()[0] : null;
  const ageYoung = firstPost !== null && daysBetween(firstPost, now) < YOUNG_AGE_DAYS;
  const unknown = r.unread || r.transient || r.noAccess;
  const rate = !unknown && win.enough ? indexedCount / win.posts.length : null;
  const recent = countRecent(posts, now);

  // Nothing is remembered for a language that was not read, or that has neither posts nor a past.
  let state = prevState && typeof prevState === 'object' ? prevState : null;
  if (!r.unread && (posts.length || state)) state = updateState(state ?? {}, { now, age: ageYoung && !r.transient, noAccess: r.noAccess, rate });
  const stateOut = !r.unread && (posts.length || prevState) ? state : null;

  let tier;
  let reason;
  let allowed;
  let caps;
  if (brake) {
    tier = 'brake';
    reason = 'brake file is active';
  } else if (r.unread) {
    tier = 'young';
    reason = 'young: not read this run (run with --languages)';
    allowed = 0;
  } else if (!posts.length && !r.transient && !r.noAccess) {
    tier = 'new';
    reason = 'no posts in this language yet';
    allowed = perLanguage;
    caps = { day: perLanguage, week: perLanguage * 7 };
  } else {
    let youngReason = null;
    if (r.noAccess) youngReason = 'no Search Console access for this property';
    else if (r.transient) youngReason = 'a transient failure this run';
    else if (ageYoung) youngReason = 'first post is under 6 weeks old';
    else if (isRecordedYoung(state)) youngReason = 'recorded young, waiting for two weekly reads at 70%+';
    const fast = fastPrereqs({ posts, firstPost, now, impressions, dumpFresh });
    ({ tier, reason } = decideTier({ brake: false, young: youngReason, windowPosts: win.posts.length, rate, fastOk: fast.ok }));
  }
  caps ??= CAPS[tier];
  allowed ??= computeAllowed(tier, recent.today, recent.last7);
  const entry = {
    tier,
    allowed,
    reason,
    rate,
    window: { from: win.from, to: win.to, posts: win.posts.length, indexed: indexedCount, widened: win.widened },
    caps,
    postsToday: recent.today,
    posts7d: recent.last7,
    posts: posts.length,
    firstPost,
    inWindow,
    unindexed: inWindow.filter((p) => !p.indexed).map((p) => p.url),
    refreshOrMerge: refreshOrMerge(posts, cache, impressions, now),
    warnings: r.warnings,
  };
  const dayLeft = Math.max(0, perLanguage - recent.today);
  if (entry.allowed > dayLeft) {
    entry.allowed = dayLeft;
    entry.limitedBy = 'per-language';
  }
  return { code: r.lang.code, entry, state: stateOut };
}

/**
 * The whole decision. opts: { live, dist, config, postPrefix, gscDir, dump, allPosts, now, languages, languagesFile }.
 * deps (tests): { fetch, sleep, keyPath, backoffMs }.
 * Returns { tier, allowed, warnings, languages: [{code, tier, allowed, warnings}], preview }.
 * Never throws for API or network trouble.
 */
export async function run(opts, deps = {}) {
  const warnings = [];
  const warn = (m) => {
    if (!warnings.includes(m)) warnings.push(m);
  };
  const fetchImpl = deps.fetch ?? globalThis.fetch;
  const sleep = deps.sleep ?? defaultSleep;
  const keyPath =
    deps.keyPath ??
    process.env.GOOGLE_APPLICATION_CREDENTIALS ??
    join(homedir(), 'GITHUB REPOS', 'karchi', 'scripts', 'service-account-key.json');
  const now = opts.now ?? todayUtc();
  const prefix = normalizePrefix(opts.postPrefix ?? '/blog/');
  // --now without --gsc-dir is a preview: the real files are read, nothing is written.
  const preview = Boolean(opts.now) && !opts.gscDir;

  // The site's language list. Missing: one language. Unreadable: ignored for this run, with a warning.
  let langs;
  try {
    langs = opts.languagesFile ? loadLanguages(expandHome(opts.languagesFile)) : loadLanguages();
  } catch {
    langs = noLanguages();
    warn('the languages file could not be read, so other languages are ignored this run');
  }
  const otherLangs = langs.languages.filter((l) => l.code !== langs.defaultLang);

  let config;
  try {
    config = loadConfig(opts.config ?? 'src/data/kw-config.json');
  } catch {
    warn('the site config could not be read, so no post is allowed this run');
    return { tier: 'young', allowed: 0, warnings, languages: otherLangs.map((l) => ({ code: l.code, tier: 'young', allowed: 0, warnings: [] })), preview };
  }
  const property = config.gsc.property;
  const gscDir = resolve(expandHome(opts.gscDir ?? dirname(expandHome(config.private_dir ?? '~/.claude/site-gsc/kw'))));
  if (!preview) mkdirSync(gscDir, { recursive: true });
  const paths = {
    cache: join(gscDir, 'index-cache.json'),
    state: join(gscDir, 'governor-state.json'),
    out: join(gscDir, 'governor.json'),
    brake: join(gscDir, 'governor-brake.json'),
  };
  const cache = readJson(paths.cache, { urls: {} }, () => warn('the index cache was unreadable and starts empty'));
  if (!cache || typeof cache.urls !== 'object' || !cache.urls) cache.urls = {};
  let state = readJson(paths.state, {}, () => warn('the governor state was unreadable and starts empty'));
  if (!state || typeof state !== 'object') state = {};
  const brakeFile = readJson(paths.brake, null, () => warn('the brake file was unreadable and is ignored'));
  const brake = brakeFile?.active === true;

  // ---- posts
  let transient = false;
  let posts = [];
  let source;
  let liveLocs = []; // every sitemap URL (--live), for the other languages
  let sourceOk = true; // false: the other languages' posts could not be listed either
  if (opts.dist) {
    source = `dist ${opts.dist}`;
    const loaded = loadDistPosts(resolve(opts.dist), prefix, warn);
    posts = loaded.posts;
    if (loaded.missing) transient = true;
    if (!existsSync(resolve(opts.dist))) sourceOk = false;
    for (const p of posts) (cache.urls[p.url] ??= {}).published = p.published;
  } else {
    const origin = opts.live ?? config.origin;
    source = `live ${origin}`;
    if (!origin) {
      warn('no origin to read the sitemap from');
      transient = true;
      sourceOk = false;
    } else {
      const loaded = await loadLivePosts({ origin, prefix, cache, fetchImpl, sleep, now, warn });
      posts = loaded.posts;
      if (loaded.transient) transient = true;
      liveLocs = loaded.locs ?? [];
      if (loaded.sitemapOk === false) sourceOk = false;
    }
  }
  const noPosts = posts.length === 0;
  if (noPosts && !transient) warn('no posts were found');

  // ---- dump
  let dumpInfo = null;
  let impressions = null;
  let dumpFresh = false;
  if (opts.dump) {
    const m = /gsc-data-(\d{4}-\d{2}-\d{2})/.exec(opts.dump);
    dumpInfo = { path: resolve(opts.dump), date: m ? m[1] : null };
  } else dumpInfo = findNewestDump(gscDir);
  if (!dumpInfo) warn('no Search Console dump was found, so the fast tier is not granted');
  else {
    try {
      const dump = JSON.parse(readFileSync(dumpInfo.path, 'utf8'));
      impressions = impressionsMap(dump);
      const date = dumpInfo.date ?? toUtcDate(dump.generated ?? '');
      if (!date) warn('the Search Console dump has no date, so the fast tier is not granted');
      else {
        dumpFresh = daysBetween(date, now) <= DUMP_MAX_AGE_DAYS;
        if (!dumpFresh) warn('the Search Console dump is stale, so the fast tier is not granted');
      }
    } catch {
      impressions = null;
      warn('the Search Console dump could not be read, so the fast tier is not granted');
    }
  }

  // ---- window, first post
  const win = computeWindow(posts, now);
  const firstPost = posts.length ? posts.map((p) => p.published).sort()[0] : null;
  const firstAge = firstPost ? daysBetween(firstPost, now) : null;
  const ageYoung = firstPost !== null && firstAge < YOUNG_AGE_DAYS;

  // ---- index state
  const toInspect = (opts.allPosts ? posts : win.posts).filter((p) => !isCacheFresh(cache.urls[p.url], now));
  let noAccess = false;
  let token = null;
  let tokenTried = false;
  if (toInspect.length) {
    tokenTried = true;
    try {
      token = await getToken({ keyPath, fetchImpl });
    } catch (err) {
      transient = true;
      warn(err.kind === 'key' ? 'the service account key could not be read' : 'the Google token request failed');
    }
    if (token) {
      await pool(toInspect, 4, async (p) => {
        if (noAccess) return;
        const r = await inspectUrl({
          url: p.url,
          property,
          token,
          fetchImpl,
          sleep,
          backoffMs: deps.backoffMs ?? 1500,
        });
        if (r.kind === 'ok') cache.urls[p.url] = mergeInspection(cache.urls[p.url], r, now);
        else if (r.kind === 'forbidden') noAccess = true;
        else if (r.kind === 'transient') {
          transient = true;
          warn('the URL Inspection API kept failing for some URLs');
        } else warn(`the URL Inspection API rejected a URL: ${p.url}`);
        await sleep(200);
      });
    }
  }
  if (noAccess) warn('the service account has no access to this Search Console property');

  // ---- other languages: their posts and index state. Nothing here changes the verdict of the default language.
  const readLanguages = Boolean(opts.languages || opts.allPosts);
  const langRuns = [];
  for (const lang of otherLangs) {
    const lw = [];
    const lwarn = (m) => {
      if (!lw.includes(m)) lw.push(m);
    };
    const r = { lang, warnings: lw, warn: lwarn, posts: [], transient: !sourceOk, unread: false, noAccess: false };
    if (sourceOk) {
      if (opts.dist) {
        r.posts = loadDistLanguagePosts(resolve(opts.dist), prefix, lang, langs, lwarn).posts;
        for (const p of r.posts) (cache.urls[p.url] ??= {}).published = p.published;
      } else {
        const urls = [...new Set(liveLocs.filter((u) => isLanguagePostUrl(u, prefix, lang, langs)))];
        const loaded = await loadLiveLanguagePosts({ urls, cache, fetchImpl, sleep, now, warn: lwarn, fetchPages: readLanguages });
        r.posts = loaded.posts;
        if (loaded.transient) r.transient = true;
        if (loaded.unknown) r.unread = true;
      }
    }
    r.win = computeWindow(r.posts, now);
    r.stale = (opts.allPosts ? r.posts : r.win.posts).filter((p) => !isCacheFresh(cache.urls[p.url], now));
    langRuns.push(r);
  }
  const langQueue = [];
  for (const r of langRuns) {
    if (!r.stale.length) continue;
    if (!readLanguages) r.unread = r.unread || r.win.posts.some((p) => !isCacheFresh(cache.urls[p.url], now));
    else if (noAccess) r.noAccess = true;
    else for (const p of r.stale) langQueue.push({ r, p });
  }
  if (langQueue.length) {
    if (!tokenTried) {
      try {
        token = await getToken({ keyPath, fetchImpl });
      } catch (err) {
        const m = err.kind === 'key' ? 'the service account key could not be read' : 'the Google token request failed';
        for (const { r } of langQueue) r.warn(m);
      }
    }
    if (!token) for (const { r } of langQueue) r.transient = true;
    else {
      let langNoAccess = false;
      await pool(langQueue, 4, async ({ r, p }) => {
        if (langNoAccess) return;
        const res = await inspectUrl({ url: p.url, property, token, fetchImpl, sleep, backoffMs: deps.backoffMs ?? 1500 });
        if (res.kind === 'ok') cache.urls[p.url] = mergeInspection(cache.urls[p.url], res, now);
        else if (res.kind === 'forbidden') langNoAccess = true;
        else if (res.kind === 'transient') {
          r.transient = true;
          r.warn('the URL Inspection API kept failing for some URLs');
        } else r.warn(`the URL Inspection API rejected a URL: ${p.url}`);
        await sleep(200);
      });
      if (langNoAccess)
        for (const { r } of langQueue) {
          r.noAccess = true;
          r.warn('the service account has no access to this Search Console property');
        }
    }
  }
  if (!preview) writeJsonAtomic(paths.cache, { engine: 'index-governor', version: VERSION, urls: cache.urls });

  // ---- rate
  const verdictOf = (p) => cache.urls[p.url]?.verdict;
  const inWindow = win.posts.map((p) => ({
    url: p.url,
    published: p.published,
    indexed: verdictOf(p) === 'PASS',
    coverageState: cache.urls[p.url]?.coverageState ?? '',
  }));
  const indexedCount = inWindow.filter((p) => p.indexed).length;
  const rateKnown = !noAccess && !transient && win.enough;
  const rate = rateKnown ? indexedCount / win.posts.length : null;

  // ---- state: age and no-access are persisted, transient failures never
  state = updateState(state, {
    now,
    age: ageYoung && !transient, // a half-loaded run could misjudge the first post, so it never records
    noAccess,
    rate,
  });

  // ---- other languages: verdicts (same rules, own posts), then the per-day limits
  const perLanguage = langs.translations.maxPerDayPerLanguage;
  let sharedLeft = langs.translations.maxPerDayAllLanguages;
  const prevLangStates = state.languages && typeof state.languages === 'object' ? state.languages : {};
  const nextLangStates = { ...prevLangStates };
  const languagesOut = {};
  const languageResults = [];
  const langVerdicts = langRuns.map((r) => {
    const v = languageVerdict(r, { now, brake, cache, impressions, dumpFresh, prevState: prevLangStates[r.lang.code], perLanguage });
    if (v.state) nextLangStates[r.lang.code] = v.state;
    sharedLeft -= v.entry.postsToday;
    return v;
  });
  sharedLeft = Math.max(0, sharedLeft);
  for (const v of langVerdicts) {
    const e = v.entry;
    if (e.allowed > sharedLeft) {
      e.allowed = sharedLeft;
      e.limitedBy = 'all-languages';
    }
    sharedLeft -= e.allowed;
    languagesOut[v.code] = e;
    languageResults.push({ code: v.code, tier: e.tier, allowed: e.allowed, warnings: e.warnings });
  }
  if (Object.keys(nextLangStates).length) state.languages = nextLangStates;
  if (!preview) writeJsonAtomic(paths.state, state);

  let youngReason = null;
  if (noAccess) youngReason = 'no Search Console access for this property';
  else if (transient) youngReason = 'a transient failure this run';
  else if (noPosts) youngReason = 'no posts yet';
  else if (ageYoung) youngReason = 'first post is under 6 weeks old';
  else if (isRecordedYoung(state)) youngReason = 'recorded young, waiting for two weekly reads at 70%+';

  const fast = fastPrereqs({ posts, firstPost, now, impressions, dumpFresh });
  const { tier, reason } = decideTier({
    brake,
    young: youngReason,
    windowPosts: win.posts.length,
    rate,
    fastOk: fast.ok,
  });
  const recent = countRecent(posts, now);
  const allowed = computeAllowed(tier, recent.today, recent.last7);

  const output = {
    engine: 'index-governor',
    version: VERSION,
    generated: new Date().toISOString(),
    site: config.site ?? null,
    source,
    tier,
    allowed,
    reason,
    rate,
    window: { from: win.from, to: win.to, posts: win.posts.length, indexed: indexedCount, widened: win.widened },
    caps: CAPS[tier],
    postsToday: recent.today,
    posts7d: recent.last7,
    firstPost,
    inWindow,
    unindexed: inWindow.filter((p) => !p.indexed).map((p) => p.url),
    refreshOrMerge: refreshOrMerge(posts, cache, impressions, now),
    warnings,
    languages: languagesOut,
  };
  if (!preview) writeJsonAtomic(paths.out, output);
  return { tier, allowed, warnings, languages: languageResults, preview };
}

// ---------------------------------------------------------------- CLI

export async function main(argv) {
  const parsed = parseArgs(argv);
  if (parsed.error) {
    console.error(`index-governor: ${parsed.error}\n${USAGE}`);
    return 64;
  }
  const { opts } = parsed;
  if (opts.version) {
    console.log(VERSION);
    return 0;
  }
  if (opts.help) {
    console.log(USAGE);
    return 0;
  }
  let result;
  try {
    result = await run(opts);
  } catch {
    result = { tier: 'young', allowed: 0, warnings: ['the governor hit an unexpected problem, so no post is allowed this run'], languages: [] };
  }
  for (const w of result.warnings) console.error(`governor: warning: ${w}`);
  const languages = opts.languages ? (result.languages ?? []) : [];
  for (const l of languages) for (const w of l.warnings ?? []) console.error(`governor: warning: [${l.code}] ${w}`);
  if (result.preview) console.error('governor: preview (--now without --gsc-dir): the real files were read, nothing was written');
  console.log(`governor: tier=${result.tier} allowed=${result.allowed}`);
  for (const l of languages) console.log(`governor: lang=${l.code} tier=${l.tier} allowed=${l.allowed}`);
  return 0;
}

const isMain = (() => {
  try {
    return Boolean(process.argv[1]) && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
})();

if (isMain) {
  main(process.argv.slice(2)).then((code) => {
    process.exitCode = code;
  });
}
