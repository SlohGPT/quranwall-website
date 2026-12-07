#!/usr/bin/env node
/**
 * page-checks 1.1.0 - merge-gate checks on built (or live) pages.
 *
 * Shared engine: copied byte-for-byte to every app site, nothing site-specific inside.
 * Identity comes from src/data/kw-config.json (site, origin, private_dir); the language list
 * comes from src/data/i18n/languages.json. It imports the page extraction from ./dedupe-check.mjs
 * and the language helpers from ./seo-lang.mjs, which must both sit next to it.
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
 * Language checks. They need languages.json: a site without the file skips all three, and a site
 * with the file but no translated pages gets no finding from them.
 *   html-lang       indexable pages: <html lang> is the htmlLang of the language the path belongs to
 *   hreflang        indexable pages with <link rel="alternate" hreflang>: an entry for the page itself
 *                   (href = its canonical), no code twice, every code is x-default or a language of
 *                   the site and its target sits under that language's path, x-default equals the
 *                   default-language entry, every target exists (in dist, or answers 200 with --live),
 *                   is indexable, links back and carries the same set. A translated page with no
 *                   hreflang at all FAILs; a default-language page with none is fine.
 *   untranslated    indexable pages under another language's path: title, meta description and the
 *                   text blocks of <main> must not be English. Skipped: script, style, code, pre,
 *                   [translate="no"], elements whose own lang attribute names another language
 *                   (a marked quote), and the phrases of the allow-list (brand and product names).
 *
 * A post under a language path (/es/blog/<slug>) is a post: every post check runs on it. Its brief
 * is <briefs>/<language code>/<slug>.json; without that file brief-coverage is skipped for it.
 *
 * Usage:
 *   node scripts/page-checks.mjs [--dist dist | --live <origin>] [--config <file>] [--site <name>]
 *        [--post-prefix /blog/] [--briefs src/data/briefs] [--corpus <file>]
 *        [--page <path-or-url> ...] [--now YYYY-MM-DD] [--all-warnings]
 *        [--languages-file src/data/i18n/languages.json]
 *        [--untranslated-allow src/data/i18n/untranslated-allow.json]
 *   node scripts/page-checks.mjs --version | --help
 *
 * Allow-list file: { "phrases": ["Brand Name"], "pages": { "/es/some-path": ["exact phrase"] } }.
 * The phrases are removed from a text (case-insensitive) before it is judged.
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
  loadLangs,
  mapLimit,
  normUrl,
  parseArgs,
  readCorpusFile,
  siteFromConfig,
  slugOf,
  typesOf,
} from './dedupe-check.mjs';
import { baseLang, fold, langOfPath, scriptOf, stopwords as langStopwords, tokens as langTokens } from './seo-lang.mjs';

export const VERSION = '1.1.0';
export const MAX_QA_WORDS = 60;
export const MIN_OG_WIDTH = 1200;
export const FOCUS_MAX_WORDS = 5000;
export const FOCUS_MIN_WORDS = 500;
export const DEFAULT_ALLOW_FILE = 'src/data/i18n/untranslated-allow.json';
// untranslated: a text of EN_MIN_WORDS+ words is English when (1) it has EN_MIN_HITS+ English
// function words and they are at least EN_SHARE of its words, or (2) it has an English function
// word and not one function word of the page's own language (a headline), or (3) in a language
// with another script, it has LATIN_MIN_WORDS+ Latin words and LATIN_SHARE of its letters are
// basic Latin.
export const EN_MIN_WORDS = 5;
export const EN_MIN_HITS = 2;
export const EN_SHARE = 0.15;
export const EN_SHORT_MAX = 7;
export const LATIN_MIN_WORDS = 6;
export const LATIN_SHARE = 0.9;
export const UNTRANSLATED_MAX_LINES = 10;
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

/** Main words of a text. lang: a non-default language entry {code, wordSplit}; without it the English rules. */
export function mainWords(text, lang = null) {
  if (lang && lang.code) return new Set(langTokens(text || '', lang.code, { wordSplit: lang.wordSplit }));
  return new Set(contentTokens(text));
}

/** Does heading H answer sub-question Q, given the query's main words K? */
export function headingAnswers(headingText, subQuestion, queryWords, lang = null) {
  const Q = mainWords(subQuestion, lang);
  const H = mainWords(headingText, lang);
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
export function briefCoverage(brief, page, lang = null) {
  const K = mainWords(brief.query, lang);
  const titleText = page.title || page.h1 || '';
  const T = mainWords(titleText, lang);
  const missing = [...K].filter((w) => !T.has(w));
  const heads = (page.headings || []).filter((h) => h.level === 2 || h.level === 3);
  const answered = brief.sub_questions.filter((q) => heads.some((h) => headingAnswers(h.text, q, K, lang)));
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

/**
 * @param {object|null} [lang] the language entry of a translated post: its brief is optional (no
 *   brief = skipped) and its words are compared with that language's rules
 */
export function checkBrief(page, briefFile, state, slug, lang = null) {
  const out = [];
  const exists = briefFile && fs.existsSync(briefFile);
  if (!exists) {
    if (state === 'new' && !lang) out.push(F('FAIL', 'brief-coverage', `new post without a brief (expected ${slug}.json in the briefs folder)`));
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
  const cov = briefCoverage(brief, page, lang);
  if (!cov.titleOk) out.push(F('FAIL', 'brief-coverage', `title lacks query words: ${cov.missing.join(', ')} (query "${brief.query}")`));
  if (!cov.headingsOk) out.push(F('FAIL', 'brief-coverage', `${cov.answered.length} of ${brief.sub_questions.length} sub-questions answered by an h2/h3 (need 2)`));
  return out;
}

// ---------------------------------------------------------------------------
// Language checks: html-lang, hreflang, untranslated
// ---------------------------------------------------------------------------
/** The language list when the site has one (languages.json found), else null: the language checks are skipped. */
export function activeLangs(langs) {
  return langs && !langs.missing && Array.isArray(langs.languages) && langs.languages.length ? langs : null;
}

/** A URL in the form two hreflang links are compared in: normalised, percent-escapes decoded. */
export function urlKey(u) {
  const n = normUrl(u);
  if (!n) return '';
  try {
    return decodeURI(n);
  } catch {
    return n;
  }
}

function pathOfUrl(u) {
  let p;
  try {
    p = new URL(u, 'https://x.invalid').pathname;
  } catch {
    p = String(u || '').replace(/[?#].*$/, '');
  }
  try {
    p = decodeURIComponent(p);
  } catch {
    /* keep the escaped form */
  }
  return p.replace(/\/+$/, '') || '/';
}

export function checkHtmlLang(page, langs) {
  const url = page.pageUrl || page.url;
  const want = langOfPath(url, langs);
  const got = String(page.htmlLang || '').trim();
  if (!got) return [F('FAIL', 'html-lang', `<html> has no lang attribute (the path is ${want.code}, expected lang="${want.htmlLang}")`)];
  if (got.toLowerCase() !== String(want.htmlLang).toLowerCase()) {
    return [F('FAIL', 'html-lang', `<html lang="${got}"> but the path is ${want.code} (expected lang="${want.htmlLang}")`)];
  }
  return [];
}

/**
 * @param {object} page extracted page (pageUrl, canonical, hreflang [{code, href}])
 * @param {object} ctx {langs, lookup, pairs}
 *   lookup(url) -> {page} for a page that exists, {missing: reason} for one that does not, null when
 *   it cannot tell (then the target checks are skipped); pairs: a Set shared by one run, so that a
 *   difference between two twins is reported once
 */
export function checkHreflang(page, ctx) {
  const langs = ctx.langs;
  const out = [];
  const fail = (msg) => out.push(F('FAIL', 'hreflang', msg));
  const self = page.pageUrl || page.url;
  const selfKey = urlKey(page.canonical || self);
  const def = langs.languages.find((l) => l.code === langs.defaultLang) || langs.languages[0];
  const pageLang = langOfPath(self, langs);
  const raw = page.hreflang || [];
  if (!raw.length) {
    if (pageLang.code !== def.code) fail(`a ${pageLang.code} page without hreflang links (it needs one for itself, one per twin and x-default)`);
    return out;
  }
  let selfHost = '';
  try {
    selfHost = new URL(self).host.toLowerCase();
  } catch {
    /* no usable page URL */
  }
  const entries = raw.map((h) => {
    const absolute = /^https?:\/\//i.test(h.href || '');
    const abs = absolute ? h.href : resolveUrl(h.href || '', self) || h.href || '';
    return { code: h.code, lc: String(h.code || '').toLowerCase(), href: h.href || '', absolute, url: normUrl(abs), key: urlKey(abs) };
  });
  for (const e of entries) if (!e.absolute) fail(`hreflang="${e.code}" href is not an absolute URL: "${e.href}"`);

  // itself
  if (!entries.some((e) => e.lc !== 'x-default' && e.key === selfKey)) {
    fail(`no hreflang entry points at the page itself (${normUrl(page.canonical || self)})`);
  }
  // a code twice
  const byCode = new Map();
  for (const e of entries) {
    if (!byCode.has(e.lc)) byCode.set(e.lc, []);
    byCode.get(e.lc).push(e);
  }
  for (const list of byCode.values()) {
    if (list.length > 1) fail(`hreflang="${list[0].code}" is listed ${list.length} times (${list.map((e) => e.url).join(' and ')})`);
  }
  // codes and the path each one points at
  for (const e of entries) {
    if (e.lc === 'x-default') continue;
    const lang = langs.languages.find((l) => String(l.hreflang).toLowerCase() === e.lc);
    if (!lang) {
      fail(`hreflang="${e.code}" is not a language of this site (${e.url})`);
      continue;
    }
    let host = '';
    try {
      host = new URL(e.url).host.toLowerCase();
    } catch {
      /* reported below as a missing target */
    }
    if (selfHost && host && host !== selfHost) {
      fail(`hreflang="${e.code}" points at another host: ${e.url}`);
      continue;
    }
    const at = langOfPath(e.url, langs);
    if (at.code !== lang.code) fail(`hreflang="${e.code}" points at ${e.url}, which is a ${at.code} path (${at.path || '/'})`);
  }
  // x-default
  const xd = byCode.get('x-default');
  const defEntries = byCode.get(String(def.hreflang).toLowerCase());
  if (!xd) fail('no hreflang="x-default" entry');
  if (!defEntries) fail(`no hreflang="${def.hreflang}" entry: every set needs its ${def.code} twin, and x-default must equal it`);
  if (xd && defEntries && xd[0].key !== defEntries[0].key) {
    fail(`x-default points at ${xd[0].url}, but the hreflang="${def.hreflang}" entry points at ${defEntries[0].url}`);
  }
  // targets
  if (typeof ctx.lookup !== 'function') return out;
  const setOf = (list) => new Set(list.map((e) => `${e.lc} ${e.key}`));
  const mine = setOf(entries);
  const seen = new Set([selfKey, urlKey(self)]);
  for (const e of entries) {
    if (seen.has(e.key)) continue;
    seen.add(e.key);
    const got = ctx.lookup(e.url);
    if (!got) continue;
    if (got.missing) {
      fail(`hreflang="${e.code}" target not found: ${e.url} (${got.missing}); linked from ${normUrl(self)}`);
      continue;
    }
    const t = got.page;
    if (!isIndexable(t)) {
      fail(`hreflang="${e.code}" target ${e.url} is not indexable (${t.noindex ? 'noindex' : `canonical ${t.canonical}`}); linked from ${normUrl(self)}`);
      continue;
    }
    const theirs = (t.hreflang || []).map((h) => {
      const abs = /^https?:\/\//i.test(h.href || '') ? h.href : resolveUrl(h.href || '', t.pageUrl || e.url) || h.href || '';
      return { lc: String(h.code || '').toLowerCase(), key: urlKey(abs) };
    });
    if (!theirs.some((h) => h.lc !== 'x-default' && h.key === selfKey)) {
      fail(`not two-way: ${normUrl(self)} names ${e.url} as hreflang="${e.code}", but ${e.url} has no hreflang entry back to ${normUrl(page.canonical || self)}`);
      continue;
    }
    const their = setOf(theirs);
    const onlyHere = [...mine].filter((x) => !their.has(x));
    const onlyThere = [...their].filter((x) => !mine.has(x));
    if (onlyHere.length || onlyThere.length) {
      const pair = [selfKey, e.key].sort().join(' | ');
      if (ctx.pairs && ctx.pairs.has(pair)) continue;
      if (ctx.pairs) ctx.pairs.add(pair);
      const show = (list) => list.map((x) => x.replace(' ', '=')).join(', ');
      const parts = [];
      if (onlyHere.length) parts.push(`only on the first: ${show(onlyHere)}`);
      if (onlyThere.length) parts.push(`only on the second: ${show(onlyThere)}`);
      fail(`twins carry different hreflang sets: ${normUrl(self)} and ${e.url} (${parts.join('; ')})`);
    }
  }
  return out;
}

// English function words. A page language's own words that look the same are taken out below.
const EN_MARKERS = (
  'the and of to in is that it for with as was on are be this by from at or an have has had not but you your we our ' +
  'they their his her its which who what when where how why can will would should could if then than there these those ' +
  'about into more most all any each every one do does did been were am i my me he she him them us so no up out over ' +
  'after before just only also here a because through without while between under again upon some many other others ' +
  'such very too may must shall now never always both own off down away today yours yourself anything everything ' +
  'something nothing anyone everyone someone until though whether since during against around like get let whose ' +
  'whoever cannot thou thy thee unto ye hath'
).split(' ');
// Words that are English function words and also everyday words of the language.
const EN_COLLIDE = {
  es: 'a me no he has as',
  pt: 'a as do no me for more some',
  fr: 'a on me or as an but',
  de: 'in was an am so also her will all not such most',
  it: 'a i in me no do all or so',
  pl: 'a i to do on we my no by was as one me most',
  nl: 'in is was of over had we me been were let',
};
// Other Latin-script languages: every word above counts as doubtful.
const EN_DOUBTFUL = new Set(Object.values(EN_COLLIDE).join(' ').split(' ').concat(['at', 'be', 'us', 'if', 'he', 'up', 'under', 'like', 'her', 'his']));
const markerCache = new Map();
const ownCache = new Map();

/** Function words of the page language that are not English function words too. */
function ownWords(code) {
  const b = baseLang(code);
  let set = ownCache.get(b);
  if (set) return set;
  const en = new Set(EN_MARKERS);
  set = new Set([...langStopwords(b)].filter((w) => !en.has(w)));
  ownCache.set(b, set);
  return set;
}

/** The English function words that prove English inside a page of the given language. */
export function englishMarkers(code) {
  const b = baseLang(code);
  let set = markerCache.get(b);
  if (set) return set;
  set = new Set(EN_MARKERS);
  if (scriptOf(b) === 'latin') {
    for (const w of langStopwords(b)) set.delete(w);
    const own = EN_COLLIDE[b] ? EN_COLLIDE[b].split(' ') : EN_DOUBTFUL;
    for (const w of own) set.delete(w);
  }
  markerCache.set(b, set);
  return set;
}

const URLISH_RE = /\bhttps?:\/\/\S+|\b[\w.+-]+@[\w-]+(?:\.[\w-]+)+|\b[\w-]+(?:\.[\w-]+)*\.[a-z]{2,}(?:\/\S*)?/gi;
const EN_WORD_RE = /[\p{L}\p{M}]+(?:['\u2019-][\p{L}\p{M}]+)*/gu;
const LATIN_WORD_RE = /^[A-Za-z'\u2019-]+$/;

/** Counts behind the English verdict of a text: words, English function words, Latin words, Latin letter share. */
export function englishStats(text, code) {
  const clean = String(text || '').replace(URLISH_RE, ' ');
  const toks = clean.match(EN_WORD_RE) || [];
  const markers = englishMarkers(code);
  const mine = ownWords(code);
  let hits = 0;
  let own = 0;
  let latinWords = 0;
  for (const t of toks) {
    const head = t.split(/['\u2019-]/)[0].toLowerCase();
    if (markers.has(head)) hits++;
    else if (mine.size) {
      const w = t.toLowerCase();
      if (mine.has(w) || mine.has(fold(w, code)) || mine.has(head) || mine.has(fold(head, code))) own++;
    }
    // names of editions and products in capitals (KJV, NIV) are not prose
    if (t.length >= 2 && LATIN_WORD_RE.test(t) && !(t.length <= 5 && t === t.toUpperCase())) latinWords++;
  }
  const letters = clean.match(/\p{L}/gu) || [];
  const latin = letters.filter((c) => /[A-Za-z]/.test(c)).length;
  return { words: toks.length, hits, own, ownKnown: mine.size > 0, latinWords, latinShare: letters.length ? latin / letters.length : 0 };
}

/** Is this text English, inside a page of language `code`? Returns null, or {rule, words}. */
export function englishVerdict(text, code) {
  const s = englishStats(text, code);
  if (s.words >= EN_MIN_WORDS && s.hits >= EN_MIN_HITS && s.hits / s.words >= EN_SHARE) return { rule: 'function-words', words: s.words };
  if (s.words >= EN_MIN_WORDS && s.hits >= 1 && s.ownKnown && s.own === 0 && scriptOf(code) === 'latin') return { rule: 'no-own-words', words: s.words };
  if (scriptOf(code) !== 'latin' && s.latinWords >= LATIN_MIN_WORDS && s.latinShare >= LATIN_SHARE) return { rule: 'latin-only', words: s.latinWords };
  return null;
}

/** Read the allow-list. A missing file is an empty list; a broken one throws. */
export function loadUntranslatedAllow(file) {
  const empty = { phrases: [], pages: {} };
  if (!file || !fs.existsSync(file)) return empty;
  let raw;
  try {
    raw = JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (e) {
    throw new Error(`allow-list is not valid JSON (${file}): ${e.message}`);
  }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error(`allow-list must be an object {phrases, pages} (${file})`);
  const strs = (v, where) => {
    if (v === undefined) return [];
    if (!Array.isArray(v) || !v.every((x) => typeof x === 'string')) throw new Error(`allow-list: ${where} must be an array of strings (${file})`);
    return v.map((x) => collapse(x)).filter(Boolean);
  };
  const pages = {};
  if (raw.pages !== undefined) {
    if (!raw.pages || typeof raw.pages !== 'object' || Array.isArray(raw.pages)) throw new Error(`allow-list: pages must be an object {path: [phrases]} (${file})`);
    for (const [k, v] of Object.entries(raw.pages)) pages[pathOfUrl(k).toLowerCase()] = strs(v, `pages["${k}"]`);
  }
  return { phrases: strs(raw.phrases, 'phrases'), pages };
}

const reEscape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** A function that removes the allowed phrases of a page from a text (longest first, any case). */
export function allowStripper(allow, url) {
  const list = [...((allow && allow.phrases) || []), ...((allow && allow.pages && allow.pages[pathOfUrl(url).toLowerCase()]) || [])];
  const uniq = [...new Set(list.map((p) => p.toLowerCase()))].sort((a, b) => b.length - a.length);
  if (!uniq.length) return (t) => t;
  const re = new RegExp(`(?<![\\p{L}\\p{N}])(?:${uniq.map((p) => reEscape(p).replace(/ /g, '\\s+')).join('|')})(?![\\p{L}\\p{N}])`, 'giu');
  return (t) => String(t || '').replace(re, ' ');
}

/**
 * @param {object} page extracted page with title, description and blocks [{tag, text}]
 * @param {object} ctx {langs, allow}
 */
export function checkUntranslated(page, ctx) {
  const langs = ctx.langs;
  const url = page.pageUrl || page.url;
  const lang = langOfPath(url, langs);
  if (lang.code === langs.defaultLang || baseLang(lang.code) === 'en') return [];
  const strip = allowStripper(ctx.allow, url);
  const items = [];
  if (page.title) items.push({ where: 'title', text: page.title, head: true });
  if (page.description) items.push({ where: 'meta description', text: page.description, head: false });
  for (const b of page.blocks || []) items.push({ where: `<${b.tag}>`, text: b.text, head: b.tag === 'h1' });
  const hits = [];
  const seen = new Set();
  for (const it of items) {
    const key = `${it.head ? 'h' : 'b'} ${it.text}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const v = englishVerdict(strip(it.text), lang.code);
    if (v) hits.push({ ...it, words: v.words });
  }
  const short = hits.filter((h) => !h.head && h.words <= EN_SHORT_MAX);
  const out = [];
  let more = 0;
  for (const h of hits) {
    const level = !h.head && h.words <= EN_SHORT_MAX && short.length === 1 ? 'WARN' : 'FAIL';
    if (level === 'FAIL' && out.filter((f) => f.level === 'FAIL').length >= UNTRANSLATED_MAX_LINES) {
      more++;
      continue;
    }
    const shown = h.text.length > 80 ? `${h.text.slice(0, 80)}...` : h.text;
    out.push(F(level, 'untranslated', `English text in a ${lang.code} page, ${h.where}: "${shown}"`));
  }
  if (more) out.push(F('FAIL', 'untranslated', `and ${more} more English text blocks on this ${lang.code} page`));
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
 * @param {object} ctx {prefix, corpusMap, briefsDir, now, og} and, for the language checks,
 *   {langs, lookup, allow, pairs}: langs is the loadLangs() result (the checks are skipped without
 *   it or when the site has no languages.json), the others are described at checkHreflang and
 *   checkUntranslated
 */
export function checkPage(page, ctx) {
  const url = page.pageUrl || page.url;
  const findings = [];
  const langs = activeLangs(ctx.langs);
  const lang = langs ? langOfPath(url, langs) : null;
  const translated = !!lang && lang.code !== langs.defaultLang;
  const meta = { indexable: isIndexable(page), post: false, state: null, lang: lang ? lang.code : null };
  if (!meta.indexable) return { url, findings, meta };
  const post = isPostUrl(url, ctx.prefix, langs);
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
    let slug = slugOf(url);
    if (translated) {
      try {
        slug = decodeURIComponent(slug);
      } catch {
        /* keep the escaped slug */
      }
    }
    // a translated post has its own brief folder: <briefs>/<language code>/<slug>.json
    const briefFile = ctx.briefsDir ? (translated ? path.join(ctx.briefsDir, lang.code, `${slug}.json`) : path.join(ctx.briefsDir, `${slug}.json`)) : null;
    findings.push(...checkBrief(page, briefFile, state, slug, translated ? lang : null));
  }
  if (langs) {
    findings.push(...checkHtmlLang(page, langs));
    findings.push(...checkHreflang(page, { langs, lookup: ctx.lookup, pairs: ctx.pairs }));
    if (translated) findings.push(...checkUntranslated(page, { langs, allow: ctx.allow }));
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
       [--languages-file src/data/i18n/languages.json]
       [--untranslated-allow src/data/i18n/untranslated-allow.json]
  WARNs on unchanged posts are counted, not listed; --all-warnings lists them too
  language checks (html-lang, hreflang, untranslated) need the languages file; without it they are skipped
  a post under a language path is a post; its brief is <briefs>/<language code>/<slug>.json (optional)
  exit codes: 0 pass, 1 FAIL, 2 could not run, 64 bad usage`;

const SPEC = {
  bool: ['help', 'version', 'all-warnings'],
  value: ['dist', 'live', 'config', 'site', 'post-prefix', 'briefs', 'corpus', 'now', 'languages-file', 'untranslated-allow'],
  multi: ['page'],
};

const CHECKS = ['snippet-ready', 'honest-dates', 'quick-answer', 'schema', 'images', 'brief-coverage', 'focus', 'html-lang', 'hreflang', 'untranslated'];

function looksLikeStub(html) {
  return /<meta[^>]+http-equiv=["']?refresh/i.test(html) || !/<html[\s>]/i.test(html);
}

/**
 * @param {string[]} argv
 * @param {(line: string) => void} [log]
 * @param {{fetchUrl?: Function, listSitemapUrls?: Function}} [deps] network functions, for tests
 */
export async function main(argv, log = console.log, deps = {}) {
  const fetchPage = deps.fetchUrl || fetchUrl;
  const sitemapUrls = deps.listSitemapUrls || listSitemapUrls;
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

  // Languages: without languages.json the site has one language and the language checks are skipped
  let langs = null;
  let allow = null;
  try {
    langs = activeLangs(loadLangs(flags['languages-file']));
    if (langs) {
      const allowFile = path.resolve(expandHome(flags['untranslated-allow'] || DEFAULT_ALLOW_FILE));
      if (flags['untranslated-allow'] && !fs.existsSync(allowFile)) throw new Error(`allow-list not found: ${allowFile}`);
      allow = loadUntranslatedAllow(allowFile);
    }
  } catch (e) {
    console.error(`page-checks: ${e.message}`);
    return 2;
  }

  // Corpus
  const warns = [];
  let corpusMap = null;
  const corpusFile = flags.corpus ? path.resolve(expandHome(flags.corpus)) : site ? corpusPath(site, defaultCorpusDir()) : null;
  const lines = corpusFile ? readCorpusFile(corpusFile) : null;
  if (lines) corpusMap = new Map(lines.map((l) => [normUrl(l.url), l]));
  else warns.push({ level: 'WARN', check: 'corpus', url: '-', msg: `corpus missing${corpusFile ? ` (${corpusFile})` : ''}: every post counts as unchanged, run dedupe-check --export` });

  const briefsDir = path.resolve(flags.briefs || 'src/data/briefs');

  // Pages
  // decoded, so that a localized slug given in either form finds its folder
  const wantedPaths = (flags.page || []).map((p) => pathOfUrl(p));
  const pages = [];
  try {
    if (live) {
      let urls;
      if (flags.page && flags.page.length) urls = flags.page.map((p) => resolveUrl(p, origin + '/'));
      else urls = await sitemapUrls(origin, fetchPage);
      const got = await mapLimit(urls, async (u) => {
        try {
          const r = await fetchPage(u);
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

  // One extraction per page. With a language list a page also carries its language, and a page
  // under another language's path its text blocks.
  const extract = (url, html) => {
    const opts = { url };
    if (langs) {
      opts.langs = langs;
      opts.blocks = langOfPath(url, langs).code !== langs.defaultLang;
    }
    const page = extractPage(html, opts);
    page.pageUrl = normUrl(url);
    return page;
  };
  // hreflang targets: the pages of this run first, then the dist folder or one request per target
  const known = new Map();
  let distFiles = null;
  let siteHost = '';
  try {
    siteHost = new URL(origin || 'https://x.invalid').host.toLowerCase();
  } catch {
    /* a bad origin: every target counts as unknown */
  }
  const lookup = (url) => {
    const key = urlKey(url);
    if (known.has(key)) return known.get(key);
    if (live) return null;
    let res = null;
    try {
      const u = new URL(url);
      if (!siteHost || u.host.toLowerCase() !== siteHost) return null;
      if (!distFiles) distFiles = new Map(listHtmlFiles(dist).map((f) => [distFileToPath(f, dist).replace(/\/+$/, '') || '/', f]));
      const file = distFiles.get(pathOfUrl(url));
      if (!file) res = { missing: `not in ${path.basename(dist)}/` };
      else {
        const html = fs.readFileSync(file, 'utf8');
        res = looksLikeStub(html) ? { missing: 'a redirect stub, not a page' } : { page: extract(url, html) };
      }
    } catch (e) {
      res = { missing: e.message };
    }
    known.set(key, res);
    return res;
  };
  const fetchTargets = async (page) => {
    for (const h of page.hreflang || []) {
      const abs = /^https?:\/\//i.test(h.href || '') ? h.href : resolveUrl(h.href || '', page.pageUrl);
      if (!abs) continue;
      const key = urlKey(abs);
      if (known.has(key)) continue;
      let res;
      try {
        const r = await fetchPage(abs);
        res = r.ok ? { page: extract(abs, r.text) } : { missing: `HTTP ${r.status}` };
      } catch (e) {
        res = { missing: e.message };
      }
      known.set(key, res);
    }
  };
  const extracted = pages.map((p) => extract(p.url, p.html));
  if (langs) for (const page of extracted) known.set(urlKey(page.pageUrl), { page });
  const pairs = new Set();
  const byLang = new Map();
  for (const page of extracted) {
    const indexablePage = isIndexable(page);
    const og = indexablePage ? await resolveOgWidth(page, env, ogCache) : null;
    if (langs && live && indexablePage) await fetchTargets(page);
    const res = checkPage(page, { prefix, corpusMap, briefsDir, now, og, langs, lookup, allow, pairs });
    if (res.meta.lang) byLang.set(res.meta.lang, (byLang.get(res.meta.lang) || 0) + 1);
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
  // only when the run saw a page of another language
  if (langs && [...byLang.keys()].some((c) => c !== langs.defaultLang)) {
    log(`by language: ${langs.languages.filter((l) => byLang.has(l.code)).map((l) => `${l.code} ${byLang.get(l.code)}`).join(', ')}`);
  }
  log(`page-checks ${VERSION}: ${pages.length} pages (${indexable} indexable), ${posts} posts (${isNew} new, ${changed} changed), ${fails} FAIL, ${nWarn} WARN`);
  return fails ? 1 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2)).then((code) => process.exit(code));
}
