#!/usr/bin/env node
/**
 * page-checks 1.0.0 - merge-gate checks on built (or live) pages.
 *
 * Shared engine: copied byte-for-byte to every app site, nothing site-specific inside.
 * Identity comes from src/data/kw-config.json (site, origin, private_dir). It imports the
 * page extraction from ./dedupe-check.mjs, which must sit next to it.
 *
 * Checks:
 *   snippet-ready   indexable pages: no nosnippet, no max-snippet:0 (or negative other than -1),
 *                   max-image-preview:large present; posts: quick answer not inside [data-nosnippet]
 *   honest-dates    posts: dateModified moves only when the text changed, dates in order, none in future
 *   quick-answer    posts: the answer after the H1 exists and has at most 60 words
 *   schema          posts: Article/BlogPosting/NewsArticle with a Person author, plus BreadcrumbList
 *   images          posts: an alt attribute on every article image (alt="" marks a decorative image:
 *                   WARN only when it is the cover or sits in a <figure>); indexable pages: og:image
 *                   at least 1200 px wide
 *   brief-coverage  posts with a brief (and every new post): title holds the query words, 2+ headings
 *                   answer sub-questions of the SERP brief
 *   focus           posts: WARN above 5,000 or below 500 words
 *
 * Usage:
 *   node scripts/page-checks.mjs [--dist dist | --live <origin>] [--config <file>] [--site <name>]
 *        [--post-prefix /blog/] [--briefs src/data/briefs] [--corpus <file>]
 *        [--page <path-or-url> ...] [--now YYYY-MM-DD] [--all-warnings]
 *   node scripts/page-checks.mjs --version | --help
 *
 * Output: "FAIL <check> <url>: <reason>", "WARN ...", then a summary. Every FAIL is listed. WARN
 * lines are listed for new and changed posts and for pages that are not posts; WARNs on unchanged
 * posts (the old backlog) are only counted, unless --all-warnings. Exit codes: 0 pass (warnings
 * allowed), 1 at least one FAIL, 2 could not run (no pages), 64 bad usage.
 */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  USER_AGENT,
  collapse,
  contentTokens,
  corpusPath,
  defaultCorpusDir,
  distFileToPath,
  expandHome,
  extractPage,
  fetchUrl,
  findArticleNode,
  buildIdIndex,
  isPostUrl,
  listHtmlFiles,
  listSitemapUrls,
  loadConfig,
  mapLimit,
  normUrl,
  parseArgs,
  readCorpusFile,
  siteFromConfig,
  slugOf,
  typesOf,
} from './dedupe-check.mjs';

export const VERSION = '1.0.0';
export const MAX_QA_WORDS = 60;
export const MIN_OG_WIDTH = 1200;
export const FOCUS_MAX_WORDS = 5000;
export const FOCUS_MIN_WORDS = 500;
export { USER_AGENT };

// ---------------------------------------------------------------------------
// Robots directives
// ---------------------------------------------------------------------------
export function parseRobots(content) {
  const out = { noindex: false, nosnippet: false, maxSnippet: [], maxImagePreview: [] };
  for (const part of String(content || '').toLowerCase().split(',')) {
    const t = part.trim();
    if (!t) continue;
    const m = /^([a-z-]+)\s*:\s*(\S+)$/.exec(t);
    if (m) {
      if (m[1] === 'max-snippet') out.maxSnippet.push(parseInt(m[2], 10));
      else if (m[1] === 'max-image-preview') out.maxImagePreview.push(m[2]);
    } else if (t === 'noindex' || t === 'none') out.noindex = true;
    else if (t === 'nosnippet') out.nosnippet = true;
  }
  return out;
}

// ---------------------------------------------------------------------------
// Image headers
// ---------------------------------------------------------------------------
/** Width and height from the first bytes of a PNG, JPEG, WebP, GIF or AVIF file. Null if unknown. */
export function imageSize(buf) {
  if (!buf || buf.length < 12) return null;
  if (buf.length >= 24 && buf.readUInt32BE(0) === 0x89504e47 && buf.readUInt32BE(4) === 0x0d0a1a0a) {
    return { type: 'png', width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
  }
  if (buf[0] === 0xff && buf[1] === 0xd8) {
    let i = 2;
    while (i + 9 <= buf.length) {
      if (buf[i] !== 0xff) {
        i++;
        continue;
      }
      const marker = buf[i + 1];
      if (marker === 0xff) {
        i++;
        continue;
      }
      if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
        i += 2;
        continue;
      }
      if (marker === 0xd9) return null;
      const len = buf.readUInt16BE(i + 2);
      if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
        return { type: 'jpeg', height: buf.readUInt16BE(i + 5), width: buf.readUInt16BE(i + 7) };
      }
      i += 2 + len;
    }
    return null;
  }
  if (buf.toString('latin1', 0, 4) === 'RIFF' && buf.toString('latin1', 8, 12) === 'WEBP' && buf.length >= 30) {
    const kind = buf.toString('latin1', 12, 16);
    if (kind === 'VP8 ') return { type: 'webp', width: buf.readUInt16LE(26) & 0x3fff, height: buf.readUInt16LE(28) & 0x3fff };
    if (kind === 'VP8L') {
      const b = buf.readUInt32LE(21);
      return { type: 'webp', width: (b & 0x3fff) + 1, height: ((b >> 14) & 0x3fff) + 1 };
    }
    if (kind === 'VP8X') {
      return {
        type: 'webp',
        width: 1 + (buf[24] | (buf[25] << 8) | (buf[26] << 16)),
        height: 1 + (buf[27] | (buf[28] << 8) | (buf[29] << 16)),
      };
    }
    return null;
  }
  if (buf.toString('latin1', 0, 4) === 'GIF8') return { type: 'gif', width: buf.readUInt16LE(6), height: buf.readUInt16LE(8) };
  if (buf.toString('latin1', 4, 8) === 'ftyp') {
    const i = buf.indexOf('ispe', 8, 'latin1');
    if (i > 0 && i + 16 <= buf.length) return { type: 'avif', width: buf.readUInt32BE(i + 8), height: buf.readUInt32BE(i + 12) };
  }
  return null;
}

// ---------------------------------------------------------------------------
// Brief: schema and coverage
// ---------------------------------------------------------------------------
export const BRIEF_KEYS = ['query', 'page_types', 'must_answer', 'sub_questions', 'gap', 'app_fact', 'written', 'sources'];
export const BRIEF_REQUIRED = ['query', 'page_types', 'must_answer', 'sub_questions', 'gap', 'app_fact', 'written'];
export const PAGE_TYPES = ['help', 'guide', 'video', 'forum', 'list', 'comparison', 'tool', 'news', 'product', 'other'];

const isStr = (v) => typeof v === 'string' && v.trim().length > 0;

/** Strict brief validation. Unknown keys are errors. Returns a list of error strings (empty = valid). */
export function validateBrief(b) {
  const errs = [];
  if (!b || typeof b !== 'object' || Array.isArray(b)) return ['brief must be a JSON object'];
  for (const k of Object.keys(b)) if (!BRIEF_KEYS.includes(k)) errs.push(`unknown key "${k}"`);
  for (const k of BRIEF_REQUIRED) if (!(k in b)) errs.push(`missing key "${k}"`);
  if ('query' in b && !isStr(b.query)) errs.push('query must be a non-empty string');
  if ('page_types' in b) {
    if (!Array.isArray(b.page_types) || b.page_types.length < 1) errs.push('page_types must be a non-empty array');
    else
      for (const t of b.page_types) if (!PAGE_TYPES.includes(t)) errs.push(`page_types: "${t}" is not one of ${PAGE_TYPES.join(', ')}`);
  }
  if ('must_answer' in b) {
    if (!Array.isArray(b.must_answer) || b.must_answer.length < 1) errs.push('must_answer needs at least 1 question');
    else if (!b.must_answer.every(isStr)) errs.push('must_answer must hold non-empty strings');
  }
  if ('sub_questions' in b) {
    if (!Array.isArray(b.sub_questions) || b.sub_questions.length < 3 || b.sub_questions.length > 5) errs.push('sub_questions needs 3 to 5 questions');
    else if (!b.sub_questions.every(isStr)) errs.push('sub_questions must hold non-empty strings');
  }
  if ('gap' in b && !isStr(b.gap)) errs.push('gap must be a non-empty string');
  if ('app_fact' in b && !isStr(b.app_fact)) errs.push('app_fact must be a non-empty string');
  if ('written' in b) {
    const ok = typeof b.written === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(b.written) && !Number.isNaN(Date.parse(b.written)) && new Date(b.written).toISOString().slice(0, 10) === b.written;
    if (!ok) errs.push('written must be a date, YYYY-MM-DD');
  }
  if ('sources' in b) {
    if (!Array.isArray(b.sources) || b.sources.length > 5) errs.push('sources must be an array of at most 5');
    else
      b.sources.forEach((s, i) => {
        if (!s || typeof s !== 'object' || Array.isArray(s)) return errs.push(`sources[${i}] must be an object {url, title}`);
        for (const k of Object.keys(s)) if (k !== 'url' && k !== 'title') errs.push(`sources[${i}]: unknown key "${k}"`);
        if (!isStr(s.url) || !/^https?:\/\//i.test(s.url)) errs.push(`sources[${i}].url must be an http(s) URL`);
        if (!isStr(s.title)) errs.push(`sources[${i}].title must be a non-empty string`);
      });
  }
  return errs;
}

export function mainWords(text) {
  return new Set(contentTokens(text));
}

/** Does heading H answer sub-question Q, given the query's main words K? */
export function headingAnswers(headingText, subQuestion, queryWords) {
  const Q = mainWords(subQuestion);
  const H = mainWords(headingText);
  if (!Q.size) return false;
  const D = new Set([...Q].filter((w) => !queryWords.has(w)));
  if (D.size > 0) {
    let n = 0;
    for (const w of D) if (H.has(w)) n++;
    return n / D.size >= 0.5;
  }
  let n = 0;
  for (const w of Q) if (H.has(w)) n++;
  return n / Q.size >= 0.75;
}

/** Coverage of a brief by a page: title words and answered sub-questions. */
export function briefCoverage(brief, page) {
  const K = mainWords(brief.query);
  const titleText = page.title || page.h1 || '';
  const T = mainWords(titleText);
  const missing = [...K].filter((w) => !T.has(w));
  const heads = (page.headings || []).filter((h) => h.level === 2 || h.level === 3);
  const answered = brief.sub_questions.filter((q) => heads.some((h) => headingAnswers(h.text, q, K)));
  return { missing, answered, unanswered: brief.sub_questions.filter((q) => !answered.includes(q)), titleOk: missing.length === 0, headingsOk: answered.length >= 2 };
}

// ---------------------------------------------------------------------------
// Individual checks. Each returns [{level, check, msg}]
// ---------------------------------------------------------------------------
const F = (level, check, msg) => ({ level, check, msg });

export function checkSnippet(page, isPost) {
  const out = [];
  const r = parseRobots(page.robots);
  if (r.nosnippet) out.push(F('FAIL', 'snippet-ready', 'robots meta has nosnippet'));
  for (const n of r.maxSnippet) if (n === 0 || (Number.isFinite(n) && n < 0 && n !== -1)) out.push(F('FAIL', 'snippet-ready', `robots meta has max-snippet:${n}`));
  const ip = r.maxImagePreview;
  if (!ip.length) out.push(F('FAIL', 'snippet-ready', 'max-image-preview:large is missing'));
  else if (ip.some((v) => v !== 'large')) out.push(F('FAIL', 'snippet-ready', `max-image-preview:${ip.find((v) => v !== 'large')} (needs large)`));
  if (isPost && page.quickAnswer && page.quickAnswer.nosnippet) out.push(F('FAIL', 'snippet-ready', 'the quick answer sits inside [data-nosnippet]'));
  return out;
}

const day = (s) => (s ? String(s).slice(0, 10) : null);

/**
 * @param {object} page extracted page
 * @param {object|null} line the site's corpus line for this URL (null for a new post or no corpus)
 * @param {string} now YYYY-MM-DD
 */
export function checkDates(page, line, now) {
  const out = [];
  const dp = page.datePublished;
  const dm = page.dateModified;
  if (!dp) out.push(F('WARN', 'honest-dates', 'no datePublished'));
  if (!dm) out.push(F('WARN', 'honest-dates', 'no dateModified'));
  if (dp && day(dp) > now) out.push(F('FAIL', 'honest-dates', `datePublished ${day(dp)} is in the future (today ${now})`));
  if (dp && dm && day(dm) < day(dp)) out.push(F('FAIL', 'honest-dates', `dateModified ${day(dm)} is earlier than datePublished ${day(dp)}`));
  if (line && dm) {
    const same = line.text_hash === page.textHash;
    if (same && line.date_modified && String(line.date_modified) !== String(dm)) {
      out.push(F('FAIL', 'honest-dates', `date moved without a text change: dateModified ${line.date_modified} -> ${dm}`));
    }
    if (!same && line.date_modified && String(line.date_modified) === String(dm)) {
      out.push(F('WARN', 'honest-dates', `text changed but dateModified did not move (${dm})`));
    }
  }
  const art = findArticleNode(page.jsonld || []);
  const check = (ldv, metaV, label) => {
    if (ldv && metaV && day(String(ldv)) !== day(metaV)) out.push(F('WARN', 'honest-dates', `JSON-LD ${label} ${day(String(ldv))} differs from article:${label === 'datePublished' ? 'published' : 'modified'}_time ${day(metaV)}`));
  };
  if (art) {
    check(art.datePublished, page.metaPublished, 'datePublished');
    check(art.dateModified, page.metaModified, 'dateModified');
  }
  return out;
}

/** @param {'new'|'changed'|'unchanged'} state */
export function checkQuickAnswer(page, state, line) {
  const qa = page.quickAnswer;
  let reason = null;
  if (!qa || !qa.words) reason = 'no quick answer found after the H1';
  else if (qa.words > MAX_QA_WORDS) reason = `quick answer is ${qa.words} words (max ${MAX_QA_WORDS}, source ${qa.source})`;
  if (!reason) return [];
  if (state === 'new') return [F('FAIL', 'quick-answer', reason)];
  if (state === 'changed') {
    const was = line && Number.isFinite(line.qa_words) ? line.qa_words : 0;
    if (was >= 1 && was <= MAX_QA_WORDS) return [F('FAIL', 'quick-answer', `${reason}; it was ${was} words before this change`)];
    return [F('WARN', 'quick-answer', reason)];
  }
  return [F('WARN', 'quick-answer', reason)];
}

export function checkSchema(page) {
  const out = [];
  const nodes = page.jsonld || [];
  const art = findArticleNode(nodes);
  if (!art) {
    out.push(F('FAIL', 'schema', 'no Article, BlogPosting or NewsArticle JSON-LD'));
  } else {
    const idx = buildIdIndex(page.jsonldBlocks || []);
    const raw = art.author;
    const authors = (Array.isArray(raw) ? raw : raw ? [raw] : []).map((a) => {
      if (a && typeof a === 'object' && Object.keys(a).length === 1 && typeof a['@id'] === 'string' && idx.has(a['@id'])) return idx.get(a['@id']);
      return a;
    });
    if (!authors.length) out.push(F('FAIL', 'schema', 'Article has no author'));
    else if (!authors.some((a) => a && typeof a === 'object' && typesOf(a).includes('Person'))) {
      const seen = authors.map((a) => (a && typeof a === 'object' ? typesOf(a).join('/') || 'untyped' : 'a plain string')).join(', ');
      out.push(F('FAIL', 'schema', `author is not @type Person (${seen})`));
    }
  }
  if (!nodes.some((n) => typesOf(n).includes('BreadcrumbList'))) out.push(F('FAIL', 'schema', 'no BreadcrumbList JSON-LD'));
  return out;
}

/**
 * @param {{width: number|null, reason?: string}|null} og resolved og:image width (null when there is no og:image)
 */
export function checkImages(page, isPost, og) {
  const out = [];
  const fileName = (u) => String(u).split('#')[0].split('?')[0].split('/').pop();
  if (isPost) {
    const cover = page.ogImage ? fileName(page.ogImage) : null;
    page.images.forEach((img) => {
      const name = img.src ? fileName(img.src) : '(no src)';
      if (img.alt === null) out.push(F('FAIL', 'images', `<img> without an alt attribute: ${name}`));
      else if (img.alt.trim() === '' && !img.decorative) {
        // alt="" marks a decorative image (an icon next to its name); the cover and figure images carry content
        if (cover && name === cover) out.push(F('WARN', 'images', `empty alt on the cover image: ${name}`));
        else if (img.inFigure) out.push(F('WARN', 'images', `empty alt on a figure image: ${name}`));
      }
    });
  }
  if (!page.ogImage) out.push(F('FAIL', 'images', 'no og:image'));
  else if (og) {
    if (og.width === null || og.width === undefined) out.push(F('WARN', 'images', `og:image width unreadable (${og.reason || 'unknown'})`));
    else if (og.width < MIN_OG_WIDTH) out.push(F('FAIL', 'images', `og:image is ${og.width} px wide (min ${MIN_OG_WIDTH})`));
  }
  return out;
}

export function checkFocus(page) {
  if (page.words > FOCUS_MAX_WORDS) return [F('WARN', 'focus', `${page.words} words (over ${FOCUS_MAX_WORDS})`)];
  if (page.words < FOCUS_MIN_WORDS) return [F('WARN', 'focus', `${page.words} words (under ${FOCUS_MIN_WORDS})`)];
  return [];
}

export function checkBrief(page, briefFile, state, slug) {
  const out = [];
  const exists = briefFile && fs.existsSync(briefFile);
  if (!exists) {
    if (state === 'new') out.push(F('FAIL', 'brief-coverage', `new post without a brief (expected ${slug}.json in the briefs folder)`));
    return out;
  }
  let brief;
  try {
    brief = JSON.parse(fs.readFileSync(briefFile, 'utf8'));
  } catch (e) {
    return [F('FAIL', 'brief-coverage', `brief is not valid JSON: ${e.message}`)];
  }
  const errs = validateBrief(brief);
  if (errs.length) return [F('FAIL', 'brief-coverage', `brief invalid: ${errs.join('; ')}`)];
  const cov = briefCoverage(brief, page);
  if (!cov.titleOk) out.push(F('FAIL', 'brief-coverage', `title lacks query words: ${cov.missing.join(', ')} (query "${brief.query}")`));
  if (!cov.headingsOk) out.push(F('FAIL', 'brief-coverage', `${cov.answered.length} of ${brief.sub_questions.length} sub-questions answered by an h2/h3 (need 2)`));
  return out;
}

// ---------------------------------------------------------------------------
// Orchestration
// ---------------------------------------------------------------------------
export function postState(page, corpusMap) {
  if (!corpusMap) return { state: 'unchanged', line: null };
  const line = corpusMap.get(normUrl(page.url)) || null;
  if (!line) return { state: 'new', line: null };
  return { state: line.text_hash === page.textHash ? 'unchanged' : 'changed', line };
}

export function isIndexable(page) {
  if (page.noindex) return false;
  if (page.canonical && page.pageUrl && normUrl(page.canonical) !== normUrl(page.pageUrl)) return false;
  return true;
}

/**
 * Run all checks on one page.
 * @param {object} page extractPage() result (with pageUrl set)
 * @param {object} ctx {prefix, corpusMap, briefsDir, now, og}
 */
export function checkPage(page, ctx) {
  const url = page.pageUrl || page.url;
  const findings = [];
  const meta = { indexable: isIndexable(page), post: false, state: null };
  if (!meta.indexable) return { url, findings, meta };
  const post = isPostUrl(url, ctx.prefix);
  meta.post = post;
  findings.push(...checkSnippet(page, post));
  findings.push(...checkImages(page, post, ctx.og || null));
  if (post) {
    const { state, line } = postState({ ...page, url: page.pageUrl || page.url }, ctx.corpusMap);
    meta.state = state;
    findings.push(...checkDates(page, state === 'new' ? null : line, ctx.now));
    findings.push(...checkQuickAnswer(page, state, line));
    findings.push(...checkSchema(page));
    findings.push(...checkFocus(page));
    const slug = slugOf(url);
    const briefFile = ctx.briefsDir ? path.join(ctx.briefsDir, `${slug}.json`) : null;
    findings.push(...checkBrief(page, briefFile, state, slug));
  }
  return { url, findings, meta };
}

function resolveUrl(u, base) {
  try {
    return new URL(u, base).toString();
  } catch {
    return null;
  }
}

/** Width of the og:image: meta first, then the image header. */
async function resolveOgWidth(page, env, cache) {
  if (!page.ogImage) return null;
  if (page.ogImageWidth) return { width: page.ogImageWidth };
  const abs = resolveUrl(page.ogImage, page.pageUrl || page.url);
  if (!abs) return { width: null, reason: 'bad og:image URL' };
  if (cache.has(abs)) return cache.get(abs);
  let res;
  try {
    if (env.mode === 'dist') {
      const u = new URL(abs);
      const siteHost = env.origin ? new URL(env.origin).host : u.host;
      if (u.host !== siteHost) res = { width: null, reason: `image is on another host (${u.host})` };
      else {
        const file = path.join(env.dist, decodeURIComponent(u.pathname));
        if (!fs.existsSync(file)) res = { width: null, reason: `${u.pathname} not found in ${path.basename(env.dist)}/` };
        else {
          const fd = fs.openSync(file, 'r');
          const buf = Buffer.alloc(65536);
          const n = fs.readSync(fd, buf, 0, buf.length, 0);
          fs.closeSync(fd);
          const size = imageSize(buf.subarray(0, n));
          res = size ? { width: size.width } : { width: null, reason: 'unknown image format' };
        }
      }
    } else {
      const r = await fetchUrl(abs, { range: 'bytes=0-65535' });
      if (!r.ok) res = { width: null, reason: `HTTP ${r.status}` };
      else {
        const size = imageSize(r.buf.subarray(0, 65536));
        res = size ? { width: size.width } : { width: null, reason: 'unknown image format' };
      }
    }
  } catch (e) {
    res = { width: null, reason: e.message };
  }
  cache.set(abs, res);
  return res;
}

const HELP = `page-checks ${VERSION}

  node scripts/page-checks.mjs [--dist dist | --live <origin>] [--config <file>] [--site <name>]
       [--post-prefix /blog/] [--briefs src/data/briefs] [--corpus <file>]
       [--page <path-or-url> ...] [--now YYYY-MM-DD] [--all-warnings]
  WARNs on unchanged posts are counted, not listed; --all-warnings lists them too
  exit codes: 0 pass, 1 FAIL, 2 could not run, 64 bad usage`;

const SPEC = {
  bool: ['help', 'version', 'all-warnings'],
  value: ['dist', 'live', 'config', 'site', 'post-prefix', 'briefs', 'corpus', 'now'],
  multi: ['page'],
};

const CHECKS = ['snippet-ready', 'honest-dates', 'quick-answer', 'schema', 'images', 'brief-coverage', 'focus'];

function looksLikeStub(html) {
  return /<meta[^>]+http-equiv=["']?refresh/i.test(html) || !/<html[\s>]/i.test(html);
}

export async function main(argv, log = console.log) {
  const { flags, positional, errors } = parseArgs(argv, SPEC);
  if (flags.version) {
    log(VERSION);
    return 0;
  }
  if (flags.help) {
    log(HELP);
    return 0;
  }
  if (errors.length || positional.length || (flags.dist && flags.live)) {
    for (const e of errors) console.error(e);
    if (positional.length) console.error(`unexpected argument: ${positional[0]}`);
    if (flags.dist && flags.live) console.error('use either --dist or --live, not both');
    console.error(HELP);
    return 64;
  }
  const now = flags.now || new Date().toISOString().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(now)) {
    console.error('--now needs YYYY-MM-DD');
    return 64;
  }
  let cfg = null;
  try {
    cfg = loadConfig(flags.config, { required: false });
  } catch (e) {
    console.error(e.message);
    return 64;
  }
  const site = flags.site || siteFromConfig(cfg);
  const prefix = flags['post-prefix'] || '/blog/';
  const live = !!flags.live;
  const origin = (flags.live || (cfg && cfg.origin) || '').replace(/\/+$/, '');
  const dist = path.resolve(flags.dist || 'dist');
  const env = { mode: live ? 'live' : 'dist', dist, origin };

  // Corpus
  const warns = [];
  let corpusMap = null;
  const corpusFile = flags.corpus ? path.resolve(expandHome(flags.corpus)) : site ? corpusPath(site, defaultCorpusDir()) : null;
  const lines = corpusFile ? readCorpusFile(corpusFile) : null;
  if (lines) corpusMap = new Map(lines.map((l) => [normUrl(l.url), l]));
  else warns.push({ level: 'WARN', check: 'corpus', url: '-', msg: `corpus missing${corpusFile ? ` (${corpusFile})` : ''}: every post counts as unchanged, run dedupe-check --export` });

  const briefsDir = path.resolve(flags.briefs || 'src/data/briefs');

  // Pages
  const wantedPaths = (flags.page || []).map((p) => {
    try {
      return new URL(p, 'https://x.invalid').pathname.replace(/\/+$/, '') || '/';
    } catch {
      return p;
    }
  });
  const pages = [];
  try {
    if (live) {
      let urls;
      if (flags.page && flags.page.length) urls = flags.page.map((p) => resolveUrl(p, origin + '/'));
      else urls = await listSitemapUrls(origin);
      const got = await mapLimit(urls, async (u) => {
        try {
          const r = await fetchUrl(u);
          if (!r.ok) {
            log(`WARN fetch ${u}: HTTP ${r.status}`);
            return null;
          }
          const ct = r.headers.get('content-type') || '';
          if (ct && !/html/i.test(ct)) return null;
          return { url: u, html: r.text };
        } catch (e) {
          log(`WARN fetch ${u}: ${e.message}`);
          return null;
        }
      });
      pages.push(...got.filter(Boolean));
    } else {
      if (!fs.existsSync(dist)) {
        console.error(`page-checks: dist folder not found: ${dist}`);
        return 2;
      }
      for (const file of listHtmlFiles(dist)) {
        if (path.basename(file) === '404.html' && path.dirname(file) === dist) continue;
        const p = distFileToPath(file, dist);
        if (wantedPaths.length && !wantedPaths.includes(p.replace(/\/+$/, '') || '/')) continue;
        const html = fs.readFileSync(file, 'utf8');
        if (looksLikeStub(html)) continue;
        pages.push({ url: (origin || 'https://x.invalid') + p, html });
      }
    }
  } catch (e) {
    console.error(`page-checks: ${e.message}`);
    return 2;
  }
  if (!pages.length) {
    console.error('page-checks: no pages found');
    return 2;
  }

  const all = [...warns.map((w) => ({ ...w }))];
  const counts = Object.fromEntries(CHECKS.map((c) => [c, { FAIL: 0, WARN: 0 }]));
  let indexable = 0;
  let posts = 0;
  let isNew = 0;
  let changed = 0;
  const ogCache = new Map();
  for (const p of pages) {
    const page = extractPage(p.html, { url: p.url });
    page.pageUrl = normUrl(p.url);
    const indexablePage = isIndexable(page);
    const og = indexablePage ? await resolveOgWidth(page, env, ogCache) : null;
    const res = checkPage(page, { prefix, corpusMap, briefsDir, now, og });
    if (res.meta.indexable) indexable++;
    if (res.meta.post) {
      posts++;
      if (res.meta.state === 'new') isNew++;
      if (res.meta.state === 'changed') changed++;
    }
    // WARNs on unchanged posts are the old backlog: counted, listed only with --all-warnings
    const quiet = res.meta.post && res.meta.state === 'unchanged';
    for (const f of res.findings) all.push({ ...f, url: res.url, quiet: quiet && f.level === 'WARN' });
  }
  const unlisted = {};
  for (const w of all) {
    if (counts[w.check]) counts[w.check][w.level]++;
    if (w.quiet && !flags['all-warnings']) unlisted[w.check] = (unlisted[w.check] || 0) + 1;
    else log(`${w.level} ${w.check} ${w.url}: ${w.msg}`);
  }
  const fails = all.filter((f) => f.level === 'FAIL').length;
  const nWarn = all.filter((f) => f.level === 'WARN').length;
  log(`by check: ${CHECKS.map((c) => `${c} ${counts[c].FAIL}F/${counts[c].WARN}W`).join(', ')}`);
  const nUnlisted = Object.values(unlisted).reduce((a, b) => a + b, 0);
  if (nUnlisted) log(`not listed: ${nUnlisted} WARN on unchanged posts (${Object.entries(unlisted).map(([c, n]) => `${c} ${n}`).join(', ')}); --all-warnings lists them`);
  log(`page-checks ${VERSION}: ${pages.length} pages (${indexable} indexable), ${posts} posts (${isNew} new, ${changed} changed), ${fails} FAIL, ${nWarn} WARN`);
  return fails ? 1 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2)).then((code) => process.exit(code));
}
