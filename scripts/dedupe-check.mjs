#!/usr/bin/env node
/**
 * dedupe-check 1.1.0 - local duplicate gate for blog posts (no network APIs, no embeddings).
 *
 * Shared engine: this file is copied byte-for-byte to every app site. Nothing here is
 * site-specific. Identity comes from src/data/kw-config.json (site, origin, private_dir), the
 * language list from src/data/i18n/languages.json (read through ./seo-lang.mjs, which must sit
 * next to this file); everything else comes from flags.
 *
 * It also holds the shared page extraction (extractPage) that scripts/page-checks.mjs imports.
 *
 * Languages (1.1.0): every page and corpus line has a language, from the URL's language prefix
 * (languages.json), else from <html lang>. A post is a page whose path, without the language
 * prefix, starts with the post prefix, so /es/blog/x is a Spanish post. Posts are compared only
 * with posts of the same language (IDF and boilerplate are built per language) and never with
 * their own hreflang twins. The default language is tokenized exactly as in 1.0.0; the other
 * languages use the stopwords, stems and word splitting of seo-lang. A site without
 * languages.json has one language and behaves as 1.0.0 did. The thresholds were calibrated on
 * English posts; a calibration per language is still open.
 *
 * Measures (all local text maths):
 *   topic    TF-IDF cosine between posts of the same site (same topic).
 *   copy     5-word shingles of the text minus quotes: longest shared run and containment,
 *            against every post on every site (copied passages).
 *   outline  similarity of the h2 heading skeleton (same outline), against the 20 newest
 *            posts of the site and the 50 newest posts of the other sites.
 *
 * Usage:
 *   node scripts/dedupe-check.mjs --export [--dist <dir> | --live <origin>] [--site <name>]
 *        [--config <file>] [--post-prefix /blog/] [--out <file>] [--corpus-dir <dir>]
 *   node scripts/dedupe-check.mjs --gate [--dist dist] [--config <file>] [--corpus-dir <dir>]
 *   node scripts/dedupe-check.mjs --check <file.html|url> ... [--dist <dir>] [--config <file>]
 *   node scripts/dedupe-check.mjs --calibrate [--corpus-dir ~/.claude/seo-corpus]
 *   node scripts/dedupe-check.mjs --version | --help
 *
 * Common: --allow <file> (default src/data/dedupe-allow.json, {"pairs":[[urlA,urlB,reason]]})
 *   skips the listed pairs. --t-topic / --t-run / --t-contain / --t-skel override the thresholds.
 *   --languages-file <file> (default src/data/i18n/languages.json; a missing file = one language).
 *
 * Private data: corpus files live in ~/.claude/seo-corpus/<site>.jsonl (never in the repo).
 *
 * Exit codes: 0 pass (warnings allowed), 1 at least one FAIL, 2 could not run, 64 bad usage.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { pathToFileURL } from 'node:url';
import {
  baseLang,
  fold as langFold,
  langOfPath,
  loadLanguages,
  noLanguages,
  stem as langStem,
  stopwords as langStopwords,
  stripLangPath,
  tokens as langTokens,
  words as langWords,
} from './seo-lang.mjs';

export const VERSION = '1.1.0';
export const ENGINE = `dedupe-check ${VERSION}`;

// ---------------------------------------------------------------------------
// Thresholds, set from the calibration (see --calibrate). One set for all sites.
// ---------------------------------------------------------------------------
// Calibrated 2026-12-06 on faithwall 47, quranwall 10, notewall 100, vocabee 9, dreamwall 2 posts
// (samuraivault had none yet): cosine / containment / skeleton = max + 0.03 rounded up to 2 decimals,
// run = max + 5 words. FaithWall's src/data/dedupe-allow.json skips two comparison-template pairs
// (faithwall-vs-lectio-365 with faithwall-vs-pray-com: same outline, skeleton 1.0; with
// faithwall-vs-bible-app: one shared 54-word paragraph). Counted, they would give a run limit of 59
// and a skeleton limit above 1, so the outline check could never fire. Calibrate in FaithWall, or pass
// its allow-list with --allow, or those two pairs show as FAIL.
export const T_TOPIC = 0.6; // TF-IDF cosine, same site
export const T_RUN = 49; // longest run of shared words (boilerplate removed), any pair
export const T_CONTAIN = 0.15; // shingle containment |A and B| / min(|A|,|B|), any pair
export const T_SKEL = 0.63; // h2 skeleton similarity

export const USER_AGENT = 'Mozilla/5.0 (compatible; seo-gates/1.0)';
export const SHINGLE = 5;
export const BOILER_SHARE = 0.3;
export const BOILER_MIN_POSTS = 3;
export const SKEL_SAME_SITE = 20;
export const SKEL_OTHER_SITES = 50;
export const SKEL_MIN_HEADINGS = 3;

// ---------------------------------------------------------------------------
// Small utilities
// ---------------------------------------------------------------------------
export function expandHome(p) {
  if (!p) return p;
  if (p === '~') return os.homedir();
  if (p.startsWith('~/')) return path.join(os.homedir(), p.slice(2));
  return p;
}

export function defaultCorpusDir() {
  return path.join(os.homedir(), '.claude', 'seo-corpus');
}

export function collapse(s) {
  return String(s ?? '').replace(/\s+/g, ' ').trim();
}

export function sha256(s) {
  return crypto.createHash('sha256').update(s).digest('hex');
}

export function hashText(text) {
  return sha256(collapse(String(text ?? '').normalize('NFC')));
}

export function writeFileAtomic(file, data) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.tmp-${process.pid}-${Date.now()}`;
  fs.writeFileSync(tmp, data);
  fs.renameSync(tmp, file);
}

export function normUrl(u) {
  if (!u) return u;
  let s = String(u).trim().replace(/#.*$/, '');
  try {
    const x = new URL(s);
    let p = x.pathname.replace(/\/+$/, '');
    if (p === '') p = '';
    return `${x.protocol}//${x.host.toLowerCase()}${p}${x.search}`;
  } catch {
    return s.replace(/\/+$/, '');
  }
}

export function parseArgs(argv, spec) {
  const bool = new Set(spec.bool || []);
  const value = new Set(spec.value || []);
  const multi = new Set(spec.multi || []);
  const flags = {};
  const positional = [];
  const errors = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--') {
      positional.push(...argv.slice(i + 1));
      break;
    }
    if (a.startsWith('--')) {
      let name = a.slice(2);
      let val;
      const eq = name.indexOf('=');
      if (eq >= 0) {
        val = name.slice(eq + 1);
        name = name.slice(0, eq);
      }
      if (bool.has(name)) {
        flags[name] = true;
      } else if (value.has(name) || multi.has(name)) {
        if (val === undefined) {
          val = argv[++i];
          if (val === undefined || (val.startsWith('--') && val.length > 2)) {
            errors.push(`--${name} needs a value`);
            continue;
          }
        }
        if (multi.has(name)) (flags[name] ||= []).push(val);
        else flags[name] = val;
      } else {
        errors.push(`unknown flag --${name}`);
      }
    } else {
      positional.push(a);
    }
  }
  return { flags, positional, errors };
}

// ---------------------------------------------------------------------------
// Tokenizing
// ---------------------------------------------------------------------------
export const STOPWORDS = new Set(
  (
    'a about above after again all also am an and any are aren as at be because been before being below between both but by ' +
    'can cannot could couldnt did didnt do does doesnt doing dont down during each few for from further had hadnt has hasnt have ' +
    'havent having he her here hers herself him himself his how i if in into is isnt it its itself just let like me more most my ' +
    'myself no nor not of off on once only or other our ours ourselves out over own same she should shouldnt so some such than ' +
    'that the their theirs them themselves then there these they this those through to too under until up us very was wasnt we ' +
    'were werent what when where which while who whom whose why will with wont would wouldnt you your yours yourself yourselves ' +
    'm s t d ll re ve y ok get gets got one two via vs per'
  ).split(' '),
);

export function tokenize(text) {
  return String(text ?? '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .replace(/['’]/g, '')
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);
}

/** Light plural stemming: ies -> y, sses -> ss, (ch|sh|x|z)es -> drop es, trailing s dropped. */
export function stem(w) {
  if (w.length <= 3) return w;
  if (w.endsWith('ies') && w.length > 4) return w.slice(0, -3) + 'y';
  if (w.endsWith('sses')) return w.slice(0, -2);
  if (/(ch|sh|x|z)es$/.test(w)) return w.slice(0, -2);
  if (w.endsWith('s') && !/(ss|us|is)$/.test(w)) return w.slice(0, -1);
  return w;
}

/** Stemmed content tokens, stopwords dropped. */
export function contentTokens(text) {
  const out = [];
  for (const t of tokenize(text)) {
    if (STOPWORDS.has(t)) continue;
    out.push(stem(t));
  }
  return out;
}

// ---------------------------------------------------------------------------
// Languages
// ---------------------------------------------------------------------------
/** The site's language list. A missing file gives one default language; a broken file throws. */
export function loadLangs(file) {
  return file ? loadLanguages(expandHome(file)) : loadLanguages();
}

const LEGACY_MODE = Object.freeze({ key: '', legacy: true, code: null, wordSplit: undefined });
const recMode = new WeakMap();

function computeMode(rec, langs) {
  const def = langs ? langs.defaultLang : null;
  const code = rec && rec.lang ? String(rec.lang) : def;
  if (!code) return LEGACY_MODE;
  // The default language keeps the 1.0.0 tokenizer. Without a language list, English does.
  const legacy = baseLang(code) === baseLang(def || 'en');
  const entry = langs ? langs.languages.find((l) => l.code.toLowerCase() === code.toLowerCase()) : null;
  return { key: baseLang(code), legacy, code, wordSplit: entry ? entry.wordSplit : undefined };
}

/** How a record is tokenized and which records it may be compared with (same key). */
export function modeOf(rec) {
  let m = recMode.get(rec);
  if (!m) recMode.set(rec, (m = computeMode(rec, null)));
  return m;
}

/** Set the language mode of records from the site's language list. Lines without lang count as the default language. */
export function tagRecords(recs, langs) {
  for (const rec of recs) {
    const m = computeMode(rec, langs);
    const old = recMode.get(rec);
    if (old && (old.key !== m.key || old.legacy !== m.legacy || old.code !== m.code || old.wordSplit !== m.wordSplit)) prepCache.delete(rec);
    recMode.set(rec, m);
  }
  return recs;
}

/** Same-language test for two records (after tagRecords). */
export function sameLanguage(a, b) {
  return modeOf(a).key === modeOf(b).key;
}

function modeTokens(text, m) {
  return m.legacy ? contentTokens(text) : langTokens(text || '', m.code, { wordSplit: m.wordSplit });
}

function modeWords(text, m) {
  return m.legacy ? tokenize(text) : langWords(text || '', m.code, { wordSplit: m.wordSplit });
}

/**
 * The language code of a page: the URL's language prefix when it names a non-default language,
 * else <html lang> when it names a language of the list, else the default language.
 */
export function resolvePageLang(url, htmlLang, langs) {
  if (!langs) return null;
  let p = null;
  try {
    p = new URL(url).pathname;
  } catch {
    /* no usable URL */
  }
  if (p !== null) {
    const byPath = langOfPath(p, langs);
    if (byPath.code !== langs.defaultLang) return byPath.code;
  }
  const h = String(htmlLang || '').trim().toLowerCase();
  if (h) {
    const exact = langs.languages.find((l) => [l.htmlLang, l.hreflang, l.code].some((v) => String(v).toLowerCase() === h));
    if (exact) return exact.code;
    const sameBase = langs.languages.filter((l) => baseLang(l.code) === baseLang(h));
    if (sameBase.length === 1) return sameBase[0].code;
  }
  return langs.defaultLang;
}

// ---------------------------------------------------------------------------
// HTML parser (small, tolerant)
// ---------------------------------------------------------------------------
const ENTITIES = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—',
  hellip: '…', lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”', sbquo: '‚',
  bdquo: '„', copy: '©', reg: '®', trade: '™', middot: '·', bull: '•',
  laquo: '«', raquo: '»', times: '×', divide: '÷', rarr: '→', larr: '←',
  uarr: '↑', darr: '↓', deg: '°', plusmn: '±', frac12: '½', frac14: '¼',
  frac34: '¾', sect: '§', para: '¶', euro: '€', pound: '£', yen: '¥', cent: '¢',
  eacute: 'é', egrave: 'è', ecirc: 'ê', aacute: 'á', agrave: 'à', acirc: 'â',
  iacute: 'í', oacute: 'ó', uacute: 'ú', ntilde: 'ñ', ccedil: 'ç', uuml: 'ü',
  ouml: 'ö', auml: 'ä', szlig: 'ß', thinsp: ' ', ensp: ' ', emsp: ' ',
  hairsp: ' ', shy: '', zwj: '', zwnj: '', check: '✓', hearts: '♥', star: '☆',
};

export function decodeEntities(s) {
  if (s.indexOf('&') < 0) return s;
  return s.replace(/&(#x[0-9a-fA-F]+|#\d+|[A-Za-z][A-Za-z0-9]*);/g, (m, e) => {
    if (e[0] === '#') {
      const code = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      if (!Number.isFinite(code) || code <= 0 || code > 0x10ffff) return m;
      try {
        return String.fromCodePoint(code);
      } catch {
        return m;
      }
    }
    const v = ENTITIES[e] ?? ENTITIES[e.toLowerCase()];
    return v === undefined ? m : v;
  });
}

const VOID = new Set('area base br col embed hr img input link meta param source track wbr'.split(' '));
const RAW_TEXT = new Set(['script', 'style']);
const RC_DATA = new Set(['title', 'textarea']);
const P_CLOSERS = new Set(
  'address article aside blockquote details div dl fieldset figcaption figure footer form h1 h2 h3 h4 h5 h6 header hgroup hr main menu nav ol p pre section table ul'.split(' '),
);
const SCOPE_STOP = new Set(['table', 'td', 'th', 'caption', 'template', 'button', 'svg', 'html']);
const TAG_RE = /<(\/?)([a-zA-Z][a-zA-Z0-9:_-]*)((?:"[^"]*"|'[^']*'|[^>"'])*)>/y;
const ATTR_RE = /([^\s"'<>\/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;

function parseAttrs(s) {
  const attrs = {};
  ATTR_RE.lastIndex = 0;
  let m;
  while ((m = ATTR_RE.exec(s))) {
    const name = m[1].toLowerCase();
    if (name === '/') continue;
    const v = m[2] ?? m[3] ?? m[4] ?? '';
    if (!(name in attrs)) attrs[name] = decodeEntities(v);
  }
  return attrs;
}

export function parseHtml(html) {
  const root = { type: 'element', tag: '#root', attrs: {}, children: [], parent: null };
  const stack = [root];
  const n = html.length;
  let i = 0;
  const top = () => stack[stack.length - 1];
  const addText = (s) => {
    if (!s) return;
    const t = top();
    const last = t.children[t.children.length - 1];
    if (last && last.type === 'text') last.text += s;
    else t.children.push({ type: 'text', text: s, parent: t });
  };
  const popTo = (k) => {
    stack.length = k;
  };
  const closeP = () => {
    for (let k = stack.length - 1; k > 0; k--) {
      const t = stack[k].tag;
      if (t === 'p') return popTo(k);
      if (SCOPE_STOP.has(t)) return;
    }
  };
  const closeIn = (names, stops) => {
    for (let k = stack.length - 1; k > 0; k--) {
      const t = stack[k].tag;
      if (names.has(t)) return popTo(k);
      if (stops.has(t)) return;
    }
  };
  const LI = new Set(['li']);
  const LIST_STOP = new Set(['ul', 'ol', 'menu', 'table']);
  const DTDD = new Set(['dt', 'dd']);
  const DL_STOP = new Set(['dl', 'table']);
  const TD = new Set(['td', 'th']);
  const TR = new Set(['tr']);
  const ROWGROUP = new Set(['thead', 'tbody', 'tfoot']);
  const TABLE_STOP = new Set(['table']);
  const OPT = new Set(['option']);
  const SEL_STOP = new Set(['select', 'datalist']);

  while (i < n) {
    const lt = html.indexOf('<', i);
    if (lt === -1) {
      addText(decodeEntities(html.slice(i)));
      break;
    }
    if (lt > i) addText(decodeEntities(html.slice(i, lt)));
    i = lt;
    if (html.startsWith('<!--', i)) {
      const e = html.indexOf('-->', i + 4);
      i = e === -1 ? n : e + 3;
      continue;
    }
    if (html.startsWith('<!', i) || html.startsWith('<?', i)) {
      const e = html.indexOf('>', i);
      i = e === -1 ? n : e + 1;
      continue;
    }
    TAG_RE.lastIndex = i;
    const m = TAG_RE.exec(html);
    if (!m) {
      addText('<');
      i++;
      continue;
    }
    i = TAG_RE.lastIndex;
    const closing = m[1] === '/';
    const tag = m[2].toLowerCase();
    if (closing) {
      for (let k = stack.length - 1; k > 0; k--) {
        if (stack[k].tag === tag) {
          popTo(k);
          break;
        }
      }
      continue;
    }
    const attrStr = m[3];
    const selfClose = /\/\s*$/.test(attrStr);
    if (P_CLOSERS.has(tag)) closeP();
    if (tag === 'li') closeIn(LI, LIST_STOP);
    else if (tag === 'dt' || tag === 'dd') closeIn(DTDD, DL_STOP);
    else if (tag === 'tr') {
      closeIn(TD, TABLE_STOP);
      closeIn(TR, TABLE_STOP);
    } else if (tag === 'td' || tag === 'th') closeIn(TD, new Set(['tr', 'table']));
    else if (ROWGROUP.has(tag)) {
      closeIn(TR, TABLE_STOP);
      closeIn(ROWGROUP, TABLE_STOP);
    } else if (tag === 'option') closeIn(OPT, SEL_STOP);
    const el = { type: 'element', tag, attrs: parseAttrs(attrStr), children: [], parent: top() };
    top().children.push(el);
    if (VOID.has(tag) || selfClose) continue;
    if (RAW_TEXT.has(tag) || RC_DATA.has(tag)) {
      const re = new RegExp(`</${tag}\\s*>`, 'ig');
      re.lastIndex = i;
      const em = re.exec(html);
      const body = em ? html.slice(i, em.index) : html.slice(i);
      if (body) el.children.push({ type: 'text', text: RC_DATA.has(tag) ? decodeEntities(body) : body, parent: el });
      i = em ? em.index + em[0].length : n;
      continue;
    }
    stack.push(el);
  }
  return root;
}

// ---------------------------------------------------------------------------
// DOM helpers
// ---------------------------------------------------------------------------
export function isEl(n) {
  return n && n.type === 'element';
}

export function walkEls(node, fn) {
  // fn returns false to skip the subtree
  for (const c of node.children || []) {
    if (!isEl(c)) continue;
    if (fn(c) === false) continue;
    walkEls(c, fn);
  }
}

export function findAll(node, pred) {
  const out = [];
  walkEls(node, (el) => {
    if (pred(el)) out.push(el);
  });
  return out;
}

export function findFirst(node, pred) {
  let found = null;
  const rec = (nd) => {
    for (const c of nd.children || []) {
      if (found) return;
      if (!isEl(c)) continue;
      if (pred(c)) {
        found = c;
        return;
      }
      rec(c);
    }
  };
  rec(node);
  return found;
}

function hasAttr(el, name) {
  return Object.prototype.hasOwnProperty.call(el.attrs, name);
}

function classTokens(el) {
  return (el.attrs.class || '').split(/\s+/).filter(Boolean);
}

function ancestorOrSelf(el, pred) {
  for (let n = el; n && n.tag !== '#root'; n = n.parent) if (pred(n)) return n;
  return null;
}

const BLOCK_TAGS = new Set(
  'address article aside blockquote body br caption dd details div dl dt fieldset figcaption figure footer form h1 h2 h3 h4 h5 h6 header hr li main nav ol p pre section summary table tbody td tfoot th thead tr ul'.split(' '),
);
const INLINE_TAGS = new Set(
  'a abbr b bdi bdo br cite code data del dfn em i img ins kbd label mark picture q s samp small source span strong sub sup time u var wbr svg'.split(' '),
);
const DROP_TAGS = new Set(
  'script style svg noscript template nav footer aside form button select head title'.split(' '),
);
const SHINGLE_DROP_TAGS = new Set(['blockquote', 'figure', 'figcaption', 'q', 'caption']);
const LINK_DENSE_TAGS = new Set(['ul', 'ol', 'div', 'section', 'dl', 'details']);
const RELATED_HEAD_RE = /^(keep reading|continue reading|related( (posts|guides|articles|reading|stories))?|more (guides|posts|articles|from)\b.*|read next|you may also like|further reading|up next)$/i;

function isRelatedBlock(el) {
  if (!['section', 'div', 'aside'].includes(el.tag)) return false;
  const first = el.children.find((c) => isEl(c));
  return !!first && /^h[2-4]$/.test(first.tag) && RELATED_HEAD_RE.test(plainText(first));
}

function gather(node, skip, out) {
  if (node.type === 'text') {
    out.push(node.text);
    return;
  }
  if (skip(node)) return;
  const b = BLOCK_TAGS.has(node.tag);
  if (b) out.push(' ');
  for (const c of node.children) gather(c, skip, out);
  if (b) out.push(' ');
}

export function plainText(node, skip = () => false) {
  const out = [];
  gather(node, (el) => skip(el) || el.tag === 'script' || el.tag === 'style' || el.tag === 'svg' || el.tag === 'template' || el.tag === 'noscript', out);
  return collapse(out.join(''));
}

function nonSpaceLen(s) {
  return s.replace(/\s+/g, '').length;
}

/** [total, linked] character counts of the visible text below an element. */
function linkCounts(node, cache) {
  if (node.type === 'text') return [nonSpaceLen(node.text), 0];
  if (cache.has(node)) return cache.get(node);
  let res;
  if (node.tag === 'nav') {
    // navigation counts as link text: a <details> holding a table of contents is link-dense
    const t = nonSpaceLen(plainText(node));
    res = [t, t];
  } else if (DROP_TAGS.has(node.tag)) res = [0, 0];
  else {
    let t = 0;
    let l = 0;
    for (const c of node.children) {
      const [ct, cl] = linkCounts(c, cache);
      t += ct;
      l += cl;
    }
    if (node.tag === 'a') l = t;
    res = [t, l];
  }
  cache.set(node, res);
  return res;
}

const BYLINE_CLASS_RE = /(^|[-_])(byline|dateline|by|meta)$|^(byline|dateline|by|meta)$/i;
const MIN_READ_RE = /\b\d+\s*min(ute)?s?\s*read\b/i;

/** The author / date / reading-time row under the H1. */
export function isBylineRow(el, textCache) {
  if (classTokens(el).some((c) => BYLINE_CLASS_RE.test(c))) return true;
  if (el.tag !== 'p' && el.tag !== 'div') return false;
  if (findFirst(el, (e) => /^h[1-6]$/.test(e.tag))) return false;
  const t = textCache ? (textCache.get(el) ?? textCache.set(el, plainText(el)).get(el)) : plainText(el);
  if (t.length > 200 || t.length === 0) return false;
  if (MIN_READ_RE.test(t)) return true;
  if (findFirst(el, (e) => e.tag === 'time') && !findFirst(el, (e) => e.tag === 'p' || e.tag === 'div')) return true;
  if (/^by\s/i.test(t) && t.length < 80 && findFirst(el, (e) => e.tag === 'a' && /\/about\b/.test(e.attrs.href || ''))) return true;
  return false;
}

// ---------------------------------------------------------------------------
// JSON-LD
// ---------------------------------------------------------------------------
export function flattenJsonLd(blocks) {
  const nodes = [];
  const push = (o) => {
    if (!o || typeof o !== 'object') return;
    if (Array.isArray(o)) return o.forEach(push);
    nodes.push(o);
    if (Array.isArray(o['@graph'])) o['@graph'].forEach(push);
  };
  blocks.forEach(push);
  return nodes;
}

export function typesOf(node) {
  const t = node && node['@type'];
  return (Array.isArray(t) ? t : t ? [t] : []).map(String);
}

export const ARTICLE_TYPES = new Set(['Article', 'BlogPosting', 'NewsArticle']);

export function findArticleNode(nodes) {
  return nodes.find((n) => typesOf(n).some((t) => ARTICLE_TYPES.has(t))) || null;
}

/** Resolve an {"@id": ...} reference against all objects in the JSON-LD blocks. */
export function buildIdIndex(blocks) {
  const idx = new Map();
  const rec = (o) => {
    if (!o || typeof o !== 'object') return;
    if (Array.isArray(o)) return o.forEach(rec);
    if (typeof o['@id'] === 'string' && (typesOf(o).length || Object.keys(o).length > 1)) {
      if (!idx.has(o['@id'])) idx.set(o['@id'], o);
    }
    for (const v of Object.values(o)) rec(v);
  };
  blocks.forEach(rec);
  return idx;
}

// ---------------------------------------------------------------------------
// Page extraction
// ---------------------------------------------------------------------------
const LABEL_RE = /^(quick|short) answer\b|^the short answer\b|^in short\b|^answer\b/i;
const LABEL_STRIP_RE = /^(?:(?:quick|short) answer|the short answer|in short|answer)\b\s*[:.,\-–—]*\s*/i;

function countWords(s) {
  const t = collapse(s);
  return t ? t.split(' ').length : 0;
}

function metaMap(root) {
  const metas = [];
  walkEls(root, (el) => {
    if (el.tag === 'meta') metas.push(el);
  });
  return metas;
}

function metaContent(metas, key, attr = 'property') {
  for (const m of metas) {
    const k = (m.attrs[attr] || '').toLowerCase();
    if (k === key && hasAttr(m, 'content')) return collapse(m.attrs.content);
  }
  return null;
}

function metaAny(metas, key) {
  return metaContent(metas, key, 'property') ?? metaContent(metas, key, 'name');
}

function buildDropper(scopeRoot, { shingle }) {
  const linkCache = new Map();
  const textCache = new Map();
  return (el) => {
    if (DROP_TAGS.has(el.tag)) return true;
    if (shingle && SHINGLE_DROP_TAGS.has(el.tag)) return true;
    if (el.attrs['aria-hidden'] === 'true') return true;
    if (hasAttr(el, 'data-nosnippet')) return true;
    if (el === scopeRoot) return false;
    if (el.tag === 'article') return true; // cards nested in the post (related posts)
    if (/^h[2-4]$/.test(el.tag) && RELATED_HEAD_RE.test(plainText(el))) return true;
    if (isRelatedBlock(el)) return true;
    if (isBylineRow(el, textCache)) return true;
    if (LINK_DENSE_TAGS.has(el.tag)) {
      const [t, l] = linkCounts(el, linkCache);
      if (t > 0 && l / t >= 0.6) return true;
    }
    return false;
  };
}

function findQuickAnswer(scope, h1) {
  // 1. explicit marker
  const marked = findFirst(scope, (el) => hasAttr(el, 'data-quick-answer'));
  const nosnip = (el) => !!ancestorOrSelf(el, (n) => hasAttr(n, 'data-nosnippet'));
  const strip = (t) => collapse(t).replace(LABEL_STRIP_RE, '').trim() || collapse(t);
  if (marked) {
    const t = plainText(marked);
    const stripped = LABEL_RE.test(t) ? t.replace(LABEL_STRIP_RE, '').trim() : t;
    const text = stripped || t;
    return { text, words: countWords(text), source: 'marker', nosnippet: nosnip(marked) };
  }

  // Intro zone: elements after the H1, before the first h2, minus header/figure/nav/details etc.
  const SKIP = new Set(['header', 'figure', 'nav', 'details', 'aside', 'footer', 'script', 'style', 'svg', 'template', 'noscript', 'form', 'button', 'select']);
  const skipNode = (el) => SKIP.has(el.tag) || el.attrs['aria-hidden'] === 'true' || isBylineClass(el);
  const isBylineClass = (el) => classTokens(el).some((c) => BYLINE_CLASS_RE.test(c) || /(^|[-_])dek$/i.test(c));
  const intro = [];
  let seenH1 = !h1;
  let stop = false;
  const visit = (node, inH1) => {
    for (const c of node.children) {
      if (stop || !isEl(c)) continue;
      if (c === h1) {
        seenH1 = true;
        continue;
      }
      if (!seenH1) {
        // descend only into elements that contain the h1
        if (h1 && containsNode(c, h1)) visit(c, false);
        continue;
      }
      if (c.tag === 'h2') {
        stop = true;
        return;
      }
      if (skipNode(c)) continue;
      intro.push(c);
      visit(c, false);
    }
  };
  visit(scope, false);

  // 2. label
  const textCache = new Map();
  const tx = (el) => textCache.get(el) ?? textCache.set(el, plainText(el)).get(el);
  let E = intro.find((el) => LABEL_RE.test(tx(el)));
  if (E) {
    // descend to the deepest element that still starts with the label
    for (;;) {
      const child = E.children.find((c) => isEl(c) && !skipNode(c) && LABEL_RE.test(tx(c)));
      if (!child) break;
      E = child;
    }
    let answer = null;
    const rem = strip(tx(E)) !== tx(E) ? tx(E).replace(LABEL_STRIP_RE, '').trim() : '';
    if (rem) answer = { el: E, text: rem };
    if (!answer) {
      const parent = E.parent;
      const parentHasBlock = parent && parent.children.some((c) => isEl(c) && !INLINE_TAGS.has(c.tag));
      if (INLINE_TAGS.has(E.tag) && parent && parent.tag !== '#root' && !parentHasBlock) {
        const r = tx(parent).replace(LABEL_STRIP_RE, '').trim();
        if (r && r !== tx(parent)) answer = { el: parent, text: r };
      }
    }
    if (!answer) {
      // label alone: the answer is the next non-empty sibling, climbing while the label is alone
      let cur = E;
      while (cur.parent && cur.parent !== scope && tx(cur.parent) === tx(E)) cur = cur.parent;
      let node = cur;
      let found = null;
      while (node && node !== scope && !found) {
        const sibs = node.parent.children;
        for (let k = sibs.indexOf(node) + 1; k < sibs.length; k++) {
          const s = sibs[k];
          if (isEl(s) && !SKIP.has(s.tag) && s.attrs['aria-hidden'] !== 'true' && tx(s)) {
            found = s;
            break;
          }
        }
        node = node.parent;
      }
      if (found) answer = { el: found, text: tx(found) };
    }
    if (answer) {
      return { text: answer.text, words: countWords(answer.text), source: 'label', nosnippet: nosnip(answer.el) };
    }
  }

  // 3. first paragraph of the post body
  const p = intro.find((el) => el.tag === 'p' && tx(el) && !nosnip(el)) || firstBodyParagraph(scope, h1, skipNode, nosnip, tx);
  if (p) {
    const text = tx(p);
    return { text, words: countWords(text), source: 'first-paragraph', nosnippet: nosnip(p) };
  }
  return null;
}

function firstBodyParagraph(scope, h1, skipNode, nosnip, tx) {
  let seen = !h1;
  let found = null;
  const rec = (node) => {
    for (const c of node.children) {
      if (found || !isEl(c)) continue;
      if (c === h1) {
        seen = true;
        continue;
      }
      if (seen && skipNode(c)) continue;
      if (seen && c.tag === 'p' && tx(c) && !nosnip(c)) {
        found = c;
        return;
      }
      rec(c);
    }
  };
  rec(scope);
  return found;
}

function containsNode(root, target) {
  for (let n = target; n; n = n.parent) if (n === root) return true;
  return false;
}

const BLOCK_TEXT_TAGS = new Set('p li h1 h2 h3 h4 h5 h6 td th figcaption blockquote summary label button'.split(' '));
const BLOCK_SKIP_TAGS = new Set('script style code pre svg noscript template'.split(' '));

/**
 * Text blocks of the main content, for the untranslated check of page-checks: [{tag, text}].
 * Blocks: p, li, h1-h6, td, th, figcaption, blockquote, summary, label, button, and the text of a
 * link of 4+ words that sits outside those. Skipped: script, style, code, pre, [translate="no"] and
 * any element whose own lang attribute names another language than the page (a marked quote).
 */
export function textBlocks(root, pageLang) {
  const main = findFirst(root, (el) => el.tag === 'main') || findFirst(root, (el) => el.tag === 'body') || root;
  const base = baseLang(pageLang || '');
  const skip = (el) =>
    BLOCK_SKIP_TAGS.has(el.tag) ||
    (el.attrs.translate || '').trim().toLowerCase() === 'no' ||
    (!!base && hasAttr(el, 'lang') && !!el.attrs.lang.trim() && baseLang(el.attrs.lang) !== base);
  const ownText = (el) => {
    const parts = [];
    const rec = (n) => {
      for (const c of n.children) {
        if (c.type === 'text') parts.push(c.text);
        else if (isEl(c)) {
          if (skip(c) || BLOCK_TEXT_TAGS.has(c.tag)) {
            parts.push(' ');
            continue;
          }
          const b = BLOCK_TAGS.has(c.tag);
          if (b) parts.push(' ');
          rec(c);
          if (b) parts.push(' ');
        }
      }
    };
    rec(el);
    return collapse(parts.join(''));
  };
  const out = [];
  const visit = (node, inBlock) => {
    for (const c of node.children) {
      if (!isEl(c) || skip(c)) continue;
      if (BLOCK_TEXT_TAGS.has(c.tag)) {
        const t = ownText(c);
        if (t) out.push({ tag: c.tag, text: t });
        visit(c, true);
      } else if (c.tag === 'a' && !inBlock) {
        const t = ownText(c);
        if (t && t.split(' ').length >= 4) out.push({ tag: 'a', text: t });
        visit(c, true);
      } else visit(c, inBlock);
    }
  };
  visit(main, false);
  return out;
}

/**
 * Extract everything the gates need from one HTML page.
 * @param {string} html
 * @param {{url?: string, langs?: object, blocks?: boolean}} [opts] langs: the loadLangs() result,
 *   sets `lang`; blocks: also return the text blocks of the main content
 */
export function extractPage(html, opts = {}) {
  const root = parseHtml(html);
  const metas = metaMap(root);
  const htmlEl = findFirst(root, (el) => el.tag === 'html');
  const htmlLang = htmlEl && hasAttr(htmlEl, 'lang') ? collapse(htmlEl.attrs.lang) : '';
  const hreflang = [];
  walkEls(root, (el) => {
    if (el.tag === 'link' && /(^|\s)alternate(\s|$)/i.test(el.attrs.rel || '') && hasAttr(el, 'hreflang')) {
      hreflang.push({ code: collapse(el.attrs.hreflang), href: collapse(el.attrs.href || '') });
    }
  });
  const canonicalEl = findFirst(root, (el) => el.tag === 'link' && /(^|\s)canonical(\s|$)/i.test(el.attrs.rel || '') && el.attrs.href);
  const canonical = canonicalEl ? collapse(canonicalEl.attrs.href) : null;
  const titleEl = findFirst(root, (el) => el.tag === 'title' && !ancestorOrSelf(el, (n) => n.tag === 'svg'));
  const title = titleEl ? collapse(plainText(titleEl)) : '';

  const robotsParts = [];
  for (const m of metas) {
    const k = (m.attrs.name || '').toLowerCase();
    if ((k === 'robots' || k === 'googlebot') && hasAttr(m, 'content')) robotsParts.push(collapse(m.attrs.content));
  }
  const robots = robotsParts.join(', ');
  const noindex = /(^|[\s,])(noindex|none)([\s,]|$)/i.test(robots);

  // JSON-LD
  const blocks = [];
  walkEls(root, (el) => {
    if (el.tag === 'script' && /ld\+json/i.test(el.attrs.type || '')) {
      const raw = el.children.map((c) => c.text || '').join('');
      try {
        blocks.push(JSON.parse(raw));
      } catch {
        /* ignore malformed JSON-LD */
      }
    }
  });
  const jsonld = flattenJsonLd(blocks);
  const art = findArticleNode(jsonld);
  const metaPublished = metaAny(metas, 'article:published_time');
  const metaModified = metaAny(metas, 'article:modified_time');
  const datePublished = (art && art.datePublished ? String(art.datePublished) : null) || metaPublished;
  const dateModified = (art && art.dateModified ? String(art.dateModified) : null) || metaModified;

  const ogImage = metaAny(metas, 'og:image');
  const widthRaw = metaAny(metas, 'og:image:width');
  const ogImageWidth = widthRaw && /^\d+$/.test(widthRaw) ? parseInt(widthRaw, 10) : null;

  // Scope: the <article> holding the H1, else <main>, else <body>
  const h1s = findAll(root, (el) => el.tag === 'h1' && !ancestorOrSelf(el, (n) => n.tag === 'svg'));
  const h1El = h1s[0] || null;
  let scope = null;
  if (h1El) scope = ancestorOrSelf(h1El.parent || h1El, (n) => n.tag === 'article');
  scope ||= findFirst(root, (el) => el.tag === 'main');
  scope ||= findFirst(root, (el) => el.tag === 'body');
  scope ||= root;
  const h1 = h1El ? collapse(plainText(h1El)) : '';

  // Text
  const textDropper = buildDropper(scope, { shingle: false });
  const shingleDropper = buildDropper(scope, { shingle: true });
  const text = plainText(scope, textDropper);
  const shingleText = plainText(scope, shingleDropper);

  // Headings (h2/h3 that are visible article content)
  const headings = [];
  const hrec = (node) => {
    for (const c of node.children) {
      if (!isEl(c)) continue;
      if (textDropper(c)) continue;
      if (c.tag === 'h2' || c.tag === 'h3') {
        const t = plainText(c);
        if (t) headings.push({ level: c.tag === 'h2' ? 2 : 3, text: t });
      }
      hrec(c);
    }
  };
  hrec(scope);

  // Images in the article
  const images = [];
  walkEls(scope, (el) => {
    if (el.tag === 'noscript' || el.tag === 'template' || el.tag === 'svg') return false;
    if (el.tag === 'img') {
      const role = (el.attrs.role || '').toLowerCase();
      const decorative = !!ancestorOrSelf(el, (n) => n.attrs['aria-hidden'] === 'true') || role === 'presentation' || role === 'none';
      images.push({
        src: el.attrs.src || el.attrs['data-src'] || '',
        alt: hasAttr(el, 'alt') ? el.attrs.alt : null,
        decorative,
        inFigure: !!ancestorOrSelf(el, (n) => n.tag === 'figure'),
      });
    }
    return true;
  });

  const quickAnswer = findQuickAnswer(scope, h1El);
  const normText = collapse(text);
  let words = countWords(normText);

  // Language: only when the caller passes the site's language list
  const lang = opts.langs ? resolvePageLang(opts.url || canonical || '', htmlLang, opts.langs) : null;
  if (lang) {
    const entry = opts.langs.languages.find((l) => l.code === lang);
    if (entry && entry.wordSplit === 'segmenter') {
      // languages written without spaces: count words with the segmenter
      const count = (s) => langWords(s, lang, { wordSplit: 'segmenter' }).length;
      words = count(normText);
      if (quickAnswer) quickAnswer.words = count(quickAnswer.text);
    }
  }

  return {
    url: normUrl(canonical || opts.url || ''),
    pageUrl: opts.url ? normUrl(opts.url) : null,
    canonical: canonical ? normUrl(canonical) : null,
    lang,
    htmlLang,
    hreflang,
    description: metaContent(metas, 'description', 'name') || '',
    blocks: opts.blocks ? textBlocks(root, lang || htmlLang) : null,
    title,
    h1,
    h1Count: h1s.length,
    robots,
    noindex,
    headings,
    datePublished,
    dateModified,
    metaPublished,
    metaModified,
    jsonld,
    jsonldBlocks: blocks,
    ogImage,
    ogImageWidth,
    images,
    text: normText,
    shingleText: collapse(shingleText),
    words,
    quickAnswer,
    textHash: hashText(normText),
  };
}

// ---------------------------------------------------------------------------
// Config, corpus, pages
// ---------------------------------------------------------------------------
export function resolveConfigPath(flag) {
  if (flag) return path.resolve(expandHome(flag));
  const a = path.resolve('src/data/kw-config.json');
  if (fs.existsSync(a)) return a;
  const b = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', 'src', 'data', 'kw-config.json');
  return fs.existsSync(b) ? b : a;
}

export function loadConfig(flag, { required = false } = {}) {
  const file = resolveConfigPath(flag);
  if (!fs.existsSync(file)) {
    if (required || flag) throw new Error(`config not found: ${file}`);
    return null;
  }
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

export function siteFromConfig(cfg) {
  if (!cfg || !cfg.private_dir) return null;
  const parent = path.basename(path.dirname(expandHome(cfg.private_dir)));
  return parent.replace(/-gsc$/, '');
}

export function corpusPath(site, dir = defaultCorpusDir()) {
  return path.join(expandHome(dir), `${site}.jsonl`);
}

export function readCorpusFile(file) {
  if (!fs.existsSync(file)) return null;
  const out = [];
  for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
    if (!line.trim()) continue;
    try {
      out.push(JSON.parse(line));
    } catch {
      /* skip a broken line */
    }
  }
  return out;
}

export function listCorpusFiles(dir) {
  const d = expandHome(dir);
  if (!fs.existsSync(d)) return [];
  return fs
    .readdirSync(d)
    .filter((f) => f.endsWith('.jsonl'))
    .sort()
    .map((f) => ({ site: f.replace(/\.jsonl$/, ''), file: path.join(d, f) }));
}

/** A post: the path, without its language prefix (when langs is given), is <prefix><slug>. */
export function isPostUrl(url, prefix = '/blog/', langs = null) {
  let p;
  try {
    p = new URL(url, 'https://x.invalid').pathname;
  } catch {
    return false;
  }
  if (langs) p = stripLangPath(p, langs);
  p = p.replace(/\/+$/, '');
  const pre = prefix.replace(/\/+$/, '') + '/';
  if (!p.startsWith(pre)) return false;
  const rest = p.slice(pre.length);
  return rest.length > 0 && !rest.includes('/');
}

export function slugOf(url) {
  try {
    return new URL(url, 'https://x.invalid').pathname.replace(/\/+$/, '').split('/').pop() || '';
  } catch {
    return '';
  }
}

export function distFileToPath(file, dist) {
  let rel = path.relative(dist, file).split(path.sep).join('/');
  if (rel === 'index.html') return '/';
  if (rel.endsWith('/index.html')) return '/' + rel.slice(0, -'/index.html'.length);
  if (rel.endsWith('.html')) return '/' + rel.slice(0, -'.html'.length);
  return '/' + rel;
}

export function listHtmlFiles(dir) {
  const out = [];
  const rec = (d) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) rec(p);
      else if (e.name.endsWith('.html')) out.push(p);
    }
  };
  rec(dir);
  return out.sort();
}

export function toRecord(page, site) {
  return {
    url: page.url,
    site,
    ...(page.lang ? { lang: page.lang } : {}),
    title: page.title,
    h1: page.h1,
    headings: page.headings,
    date_published: page.datePublished,
    date_modified: page.dateModified,
    text_hash: page.textHash,
    qa_words: page.quickAnswer ? page.quickAnswer.words : 0,
    words: page.words,
    text: page.text,
    shingle_text: page.shingleText,
    exported_at: new Date().toISOString(),
    engine: ENGINE,
  };
}

/** The URLs of a page's hreflang twins (its own URL included). */
export function twinUrls(page) {
  return (page.hreflang || []).map((h) => normUrl(h.href)).filter(Boolean);
}

/** Post records from a built dist folder. langs: the site's language list (posts of every language). */
export function readDistPosts(dist, { origin, site, prefix, langs = null }) {
  const posts = [];
  for (const file of listHtmlFiles(dist)) {
    const p = distFileToPath(file, dist);
    if (!isPostUrl(p, prefix, langs)) continue;
    const url = origin.replace(/\/+$/, '') + p;
    const html = fs.readFileSync(file, 'utf8');
    if (/<meta[^>]+http-equiv=["']?refresh/i.test(html)) continue;
    const page = extractPage(html, { url, langs });
    posts.push({ ...toRecord(page, site), _page: page, _twins: twinUrls(page) });
  }
  return posts;
}

// ---------------------------------------------------------------------------
// Live fetching: User-Agent, concurrency 3, ~250 ms spacing
// ---------------------------------------------------------------------------
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export function makeLimiter({ concurrency = 3, spacingMs = 250 } = {}) {
  let slots = concurrency;
  const waiters = [];
  let gate = Promise.resolve();
  let lastStart = 0;
  return async function run(fn) {
    if (slots > 0) slots--;
    else await new Promise((r) => waiters.push(r));
    try {
      gate = gate.then(async () => {
        const wait = lastStart + spacingMs - Date.now();
        if (wait > 0) await sleep(wait);
        lastStart = Date.now();
      });
      await gate;
      return await fn();
    } finally {
      const next = waiters.shift();
      if (next) next();
      else slots++;
    }
  };
}

const limiter = makeLimiter();

/** GET a URL. Returns {status, ok, text, buf, headers}. Retries once on network errors and 5xx. */
export async function fetchUrl(url, { range } = {}) {
  let last;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await limiter(async () => {
        const headers = { 'User-Agent': USER_AGENT, Accept: '*/*' };
        if (range) headers.Range = range;
        const r = await fetch(url, { headers, redirect: 'follow', signal: AbortSignal.timeout(30000) });
        const buf = Buffer.from(await r.arrayBuffer());
        return { status: r.status, ok: r.ok, buf, headers: r.headers, finalUrl: r.url };
      });
      if (res.status >= 500 && attempt === 0) {
        last = new Error(`HTTP ${res.status}`);
        continue;
      }
      res.text = res.buf.toString('utf8');
      return res;
    } catch (e) {
      last = e;
    }
  }
  throw new Error(`fetch failed for ${url}: ${last && last.message}`);
}

export function parseSitemap(xml) {
  const isIndex = /<sitemapindex\b/i.test(xml);
  const locs = [];
  const re = /<loc>\s*([^<]+?)\s*<\/loc>/gi;
  let m;
  while ((m = re.exec(xml))) locs.push(decodeEntities(m[1]));
  return { isIndex, locs };
}

/** All page URLs of a sitemap, following one level of sitemapindex. */
export async function listSitemapUrls(origin, fetcher = fetchUrl) {
  const base = origin.replace(/\/+$/, '');
  const first = await fetcher(`${base}/sitemap.xml`);
  if (!first.ok) throw new Error(`sitemap ${base}/sitemap.xml returned ${first.status}`);
  const top = parseSitemap(first.text);
  if (!top.isIndex) return [...new Set(top.locs)];
  const urls = [];
  for (const child of top.locs) {
    const r = await fetcher(child);
    if (!r.ok) continue;
    const s = parseSitemap(r.text);
    if (!s.isIndex) urls.push(...s.locs);
  }
  return [...new Set(urls)];
}

export async function mapLimit(items, fn, concurrency = 3) {
  const results = new Array(items.length);
  let next = 0;
  const workers = Array.from({ length: Math.min(concurrency, items.length) }, async () => {
    while (true) {
      const i = next++;
      if (i >= items.length) return;
      results[i] = await fn(items[i], i);
    }
  });
  await Promise.all(workers);
  return results;
}

// ---------------------------------------------------------------------------
// Similarity maths
// ---------------------------------------------------------------------------
const prepCache = new WeakMap();

/** Cached per-record data: term counts, shingles, topic stems. */
export function prep(rec) {
  let p = prepCache.get(rec);
  if (p) return p;
  const m = modeOf(rec);
  const tf = new Map();
  for (const t of modeTokens(rec.text || '', m)) tf.set(t, (tf.get(t) || 0) + 1);
  const words = modeWords(rec.shingle_text || '', m);
  const list = [];
  for (let i = 0; i + SHINGLE <= words.length; i++) list.push(words.slice(i, i + SHINGLE).join(' '));
  p = { tf, shingleList: list, shingleSet: new Set(list), vec: null, skel: null, time: rec.date_published ? Date.parse(rec.date_published) || 0 : 0 };
  prepCache.set(rec, p);
  return p;
}

export function buildIdf(recs) {
  const df = new Map();
  for (const r of recs) for (const t of prep(r).tf.keys()) df.set(t, (df.get(t) || 0) + 1);
  const N = recs.length;
  const idf = new Map();
  for (const [t, d] of df) idf.set(t, Math.log((N + 1) / (d + 1)) + 1);
  idf.default = Math.log(N + 1) + 1;
  return idf;
}

export function tfidfVector(rec, idf) {
  const p = prep(rec);
  const vec = new Map();
  let norm = 0;
  for (const [t, c] of p.tf) {
    const w = (1 + Math.log(c)) * (idf.get(t) ?? idf.default);
    vec.set(t, w);
    norm += w * w;
  }
  return { vec, norm: Math.sqrt(norm) };
}

export function cosine(a, b) {
  if (!a.norm || !b.norm) return 0;
  let [s, l] = a.vec.size <= b.vec.size ? [a.vec, b.vec] : [b.vec, a.vec];
  let dot = 0;
  for (const [t, w] of s) {
    const o = l.get(t);
    if (o) dot += w * o;
  }
  return dot / (a.norm * b.norm);
}

/** Shingles found in >= 30% of a site's posts (and at least 3 posts). */
export function boilerplateSet(recs) {
  const out = new Set();
  const n = recs.length;
  if (n < BOILER_MIN_POSTS) return out;
  const need = Math.max(BOILER_MIN_POSTS, Math.ceil(BOILER_SHARE * n - 1e-9));
  const df = new Map();
  for (const r of recs) for (const s of prep(r).shingleSet) df.set(s, (df.get(s) || 0) + 1);
  for (const [s, c] of df) if (c >= need) out.add(s);
  return out;
}

/**
 * Copied-passage measures between two records.
 * A shingle that is boilerplate on either site is dropped.
 * Returns {run (in words), containment, shared}.
 */
export function copyScore(a, b, boilA = new Set(), boilB = new Set()) {
  const pa = prep(a);
  const pb = prep(b);
  const drop = (s) => boilA.has(s) || boilB.has(s);
  let sizeA = 0;
  let sizeB = 0;
  let shared = 0;
  for (const s of pa.shingleSet) {
    if (drop(s)) continue;
    sizeA++;
    if (pb.shingleSet.has(s)) shared++;
  }
  for (const s of pb.shingleSet) if (!drop(s)) sizeB++;
  let best = 0;
  let bestEnd = -1;
  let cur = 0;
  pa.shingleList.forEach((s, i) => {
    if (pb.shingleSet.has(s) && !drop(s)) {
      cur++;
      if (cur > best) {
        best = cur;
        bestEnd = i;
      }
    } else cur = 0;
  });
  // The first 8 words of the longest run, so a FAIL can say which passage to rewrite.
  let start = '';
  if (best > 0) {
    const i0 = bestEnd - best + 1;
    const ws = pa.shingleList[i0].split(' ');
    for (let k = i0 + 1; k <= bestEnd && ws.length < 8; k++) ws.push(pa.shingleList[k].split(' ').pop());
    start = ws.slice(0, 8).join(' ');
  }
  const min = Math.min(sizeA, sizeB);
  return { run: best > 0 ? best + SHINGLE - 1 : 0, containment: min > 0 ? shared / min : 0, shared, start };
}

function decodedSlug(url) {
  const s = slugOf(url);
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
}

export function topicStems(rec) {
  const m = modeOf(rec);
  const set = new Set();
  const slug = m.legacy ? slugOf(rec.url) : decodedSlug(rec.url);
  for (const src of [rec.title, rec.h1, slug.replace(/-/g, ' ')]) for (const t of modeTokens(src || '', m)) set.add(t);
  return set;
}

/**
 * One heading to a set of normalized tokens (topic words removed, digits -> #, stemmed).
 * mode: the record's language mode (modeOf); without it the 1.0.0 English rules apply.
 */
export function normalizeHeading(text, topic, mode = LEGACY_MODE) {
  const out = new Set();
  if (mode.legacy) {
    for (const raw of tokenize(text)) {
      if (STOPWORDS.has(raw)) continue;
      const t = stem(raw.replace(/\d+/g, '#'));
      if (topic && topic.has(t)) continue;
      out.add(t);
    }
    return out;
  }
  const stop = langStopwords(mode.code);
  for (const raw of langWords(text || '', mode.code, { wordSplit: mode.wordSplit })) {
    const f = langFold(raw, mode.code);
    if (stop.has(raw) || stop.has(f)) continue;
    const t = langStem(f.replace(/\d+/g, '#'), mode.code);
    if (topic && topic.has(t)) continue;
    out.add(t);
  }
  return out;
}

export function skeletonOf(rec) {
  const p = prep(rec);
  if (p.skel) return p.skel;
  const topic = topicStems(rec);
  const m = modeOf(rec);
  p.skel = (rec.headings || [])
    .filter((h) => h.level === 2)
    .map((h) => ({ raw: collapse(h.text).toLowerCase(), tokens: normalizeHeading(h.text, topic, m) }));
  return p.skel;
}

export function jaccard(a, b) {
  if (!a.size && !b.size) return 0;
  let inter = 0;
  for (const t of a) if (b.has(t)) inter++;
  return inter / (a.size + b.size - inter);
}

function headingsMatch(x, y) {
  if (!x.tokens.size && !y.tokens.size) return x.raw === y.raw;
  return jaccard(x.tokens, y.tokens) >= 0.5;
}

export function skeletonSimilarity(a, b) {
  const sa = skeletonOf(a);
  const sb = skeletonOf(b);
  if (sa.length < SKEL_MIN_HEADINGS || sb.length < SKEL_MIN_HEADINGS) return null;
  const n = sa.length;
  const m = sb.length;
  let prev = new Array(m + 1).fill(0);
  for (let i = 1; i <= n; i++) {
    const cur = new Array(m + 1).fill(0);
    for (let j = 1; j <= m; j++) {
      cur[j] = headingsMatch(sa[i - 1], sb[j - 1]) ? prev[j - 1] + 1 : Math.max(prev[j], cur[j - 1]);
    }
    prev = cur;
  }
  return prev[m] / Math.max(n, m);
}

// ---------------------------------------------------------------------------
// Allow-list
// ---------------------------------------------------------------------------
export function loadAllow(file) {
  const set = new Set();
  const f = file ? path.resolve(expandHome(file)) : path.resolve('src/data/dedupe-allow.json');
  if (!fs.existsSync(f)) return set;
  try {
    const j = JSON.parse(fs.readFileSync(f, 'utf8'));
    for (const p of j.pairs || []) if (Array.isArray(p) && p.length >= 2) set.add(pairKey(p[0], p[1]));
  } catch (e) {
    // A broken allow-list skips nothing (stricter), but say so.
    console.error(`dedupe-check: WARN allow-list ${f} could not be read (${e.message}); no pairs are skipped`);
  }
  return set;
}

export function pairKey(a, b) {
  const x = normUrl(a);
  const y = normUrl(b);
  return x < y ? `${x}\n${y}` : `${y}\n${x}`;
}

// ---------------------------------------------------------------------------
// Candidate analysis (shared by --gate and --check)
// ---------------------------------------------------------------------------
export function defaultThresholds() {
  return { topic: T_TOPIC, run: T_RUN, contain: T_CONTAIN, skel: T_SKEL };
}

function newest(recs, n) {
  return [...recs].sort((a, b) => prep(b).time - prep(a).time || (a.url < b.url ? -1 : 1)).slice(0, n);
}

function groupByLanguage(recs) {
  const m = new Map();
  for (const r of recs) {
    const k = modeOf(r).key;
    if (!m.has(k)) m.set(k, []);
    m.get(k).push(r);
  }
  return m;
}

/**
 * Compare candidates against the site's posts and other sites' corpora. A candidate is compared
 * only with posts of its own language, and never with its hreflang twins (cand._twins).
 * @param {object[]} candidates records (corpus-line shape)
 * @param {{sitePosts: object[], otherSites: Map<string, object[]>, site: string, allow?: Set<string>, thresholds?: object, langs?: object}} ctx
 */
export function analyze(candidates, ctx) {
  const T = ctx.thresholds || defaultThresholds();
  const allow = ctx.allow || new Set();
  const langs = ctx.langs || noLanguages();
  const sitePool = [...ctx.sitePosts];
  for (const c of candidates) if (!sitePool.some((r) => r.url === c.url)) sitePool.push(c);
  tagRecords(sitePool, langs);
  tagRecords(candidates, langs);
  for (const recs of ctx.otherSites.values()) tagRecords(recs, langs);
  // IDF and boilerplate per language (one language: exactly the 1.0.0 numbers)
  const idfs = new Map();
  const boilSite = new Map();
  for (const [k, recs] of groupByLanguage(sitePool)) {
    idfs.set(k, buildIdf(recs));
    boilSite.set(k, boilerplateSet(recs));
  }
  const noIdf = buildIdf([]);
  const noBoil = new Set();
  const vecs = new Map();
  const vecOf = (r) => vecs.get(r) ?? vecs.set(r, tfidfVector(r, idfs.get(modeOf(r).key) || noIdf)).get(r);
  const boilOther = new Map();
  const otherAll = [];
  for (const [s, recs] of ctx.otherSites) {
    for (const [k, group] of groupByLanguage(recs)) boilOther.set(`${s}\n${k}`, boilerplateSet(group));
    for (const r of recs) otherAll.push({ r, s });
  }

  const results = [];
  for (const cand of candidates) {
    const findings = [];
    const best = { topic: null, run: null, contain: null, skel: null };
    const upd = (k, score, other, extra = {}) => {
      if (!best[k] || score > best[k].score) best[k] = { score, url: other.url, ...extra };
    };
    const key = modeOf(cand).key;
    const twins = new Set((cand._twins || []).map(normUrl));
    const comparable = (r) => r.url !== cand.url && modeOf(r).key === key && !twins.has(normUrl(r.url)) && !allow.has(pairKey(cand.url, r.url));
    const ownBoil = boilSite.get(key) || noBoil;
    const sameOthers = sitePool.filter(comparable);
    const cv = vecOf(cand);
    for (const o of sameOthers) {
      const cos = cosine(cv, vecOf(o));
      upd('topic', cos, o);
      const cp = copyScore(cand, o, ownBoil, ownBoil);
      upd('run', cp.run, o, { start: cp.start });
      upd('contain', cp.containment, o);
    }
    for (const { r: o, s } of otherAll) {
      if (!comparable(o)) continue;
      const cp = copyScore(cand, o, ownBoil, boilOther.get(`${s}\n${key}`) || noBoil);
      upd('run', cp.run, o, { start: cp.start });
      upd('contain', cp.containment, o);
    }
    // skeletons: 20 newest same-site, 50 newest other-site posts
    const sk = [];
    for (const o of newest(sameOthers, SKEL_SAME_SITE)) sk.push(o);
    const otherPool = otherAll.filter(({ r }) => comparable(r)).map(({ r }) => r);
    for (const o of newest(otherPool, SKEL_OTHER_SITES)) sk.push(o);
    for (const o of sk) {
      const s = skeletonSimilarity(cand, o);
      if (s !== null) upd('skel', s, o);
    }

    // verdicts: the strongest pair per measure
    if (best.topic && best.topic.score >= T.topic) findings.push({ level: 'FAIL', check: 'topic', msg: `TF-IDF cosine ${best.topic.score.toFixed(2)} >= ${T.topic} with ${best.topic.url}` });
    if (best.run && best.run.score >= T.run) findings.push({ level: 'FAIL', check: 'copy', msg: `${best.run.score}-word copied run >= ${T.run} with ${best.run.url}, starting "${best.run.start} ..."` });
    if (best.contain && best.contain.score >= T.contain) findings.push({ level: 'FAIL', check: 'copy', msg: `shingle containment ${best.contain.score.toFixed(2)} >= ${T.contain} with ${best.contain.url}` });
    if (best.skel && best.skel.score >= T.skel) findings.push({ level: 'FAIL', check: 'outline', msg: `heading skeleton similarity ${best.skel.score.toFixed(2)} >= ${T.skel} with ${best.skel.url}` });
    results.push({ rec: cand, best, findings });
  }
  return results;
}

function fmtBest(best) {
  const f = (k, d = 2) => (best[k] ? `${typeof best[k].score === 'number' && d ? best[k].score.toFixed(d) : best[k].score}` : '-');
  return `topic ${f('topic')} | run ${best.run ? best.run.score : '-'} words | contain ${f('contain')} | skeleton ${f('skel')}`;
}

// ---------------------------------------------------------------------------
// Calibration
// ---------------------------------------------------------------------------
export function percentile(sortedAsc, q) {
  if (!sortedAsc.length) return null;
  const idx = Math.min(sortedAsc.length - 1, Math.max(0, Math.ceil(q * sortedAsc.length) - 1));
  return sortedAsc[idx];
}

export function loadAllCorpora(dir) {
  const bySite = new Map();
  for (const { site, file } of listCorpusFiles(dir)) bySite.set(site, readCorpusFile(file) || []);
  return bySite;
}

/** All pair sets that mirror the gate: pairs of the same language only. */
export function calibrationPairs(bySite, allow = new Set(), langs = noLanguages()) {
  const topic = []; // {a,b,score,group}
  const run = [];
  const contain = [];
  const skel = [];
  const boil = new Map();
  const all = [];
  const noBoil = new Set();
  const boilOf = (x) => boil.get(`${x.site}\n${modeOf(x.r).key}`) || noBoil;
  for (const [site, recs] of bySite) {
    tagRecords(recs, langs);
    for (const [k, group] of groupByLanguage(recs)) boil.set(`${site}\n${k}`, boilerplateSet(group));
    for (const r of recs) all.push({ r, site });
  }
  // topic: same-site pairs
  for (const [site, recs] of bySite) {
    const idfs = new Map();
    for (const [k, group] of groupByLanguage(recs)) idfs.set(k, buildIdf(group));
    const vs = recs.map((r) => tfidfVector(r, idfs.get(modeOf(r).key)));
    for (let i = 0; i < recs.length; i++)
      for (let j = i + 1; j < recs.length; j++) {
        if (recs[i].url === recs[j].url || !sameLanguage(recs[i], recs[j]) || allow.has(pairKey(recs[i].url, recs[j].url))) continue;
        topic.push({ a: recs[i].url, b: recs[j].url, score: cosine(vs[i], vs[j]), group: site });
      }
  }
  // copy: all pairs
  for (let i = 0; i < all.length; i++)
    for (let j = i + 1; j < all.length; j++) {
      const x = all[i];
      const y = all[j];
      if (x.r.url === y.r.url || !sameLanguage(x.r, y.r) || allow.has(pairKey(x.r.url, y.r.url))) continue;
      const cp = copyScore(x.r, y.r, boilOf(x), boilOf(y));
      const group = x.site === y.site ? x.site : 'cross-site';
      run.push({ a: x.r.url, b: y.r.url, score: cp.run, group });
      contain.push({ a: x.r.url, b: y.r.url, score: cp.containment, group });
    }
  // skeleton: each post vs. the 20 posts before it on its site and the 50 before it on other sites
  const order = (x, y) => prep(x.r).time - prep(y.r).time || (x.r.url < y.r.url ? -1 : x.r.url > y.r.url ? 1 : 0);
  const sorted = [...all].sort(order);
  for (const d of sorted) {
    const idx = sorted.indexOf(d);
    const before = sorted.slice(0, idx);
    const same = before.filter((o) => o.site === d.site && sameLanguage(o.r, d.r)).slice(-SKEL_SAME_SITE);
    const other = before.filter((o) => o.site !== d.site && sameLanguage(o.r, d.r)).slice(-SKEL_OTHER_SITES);
    for (const o of [...same, ...other]) {
      if (o.r.url === d.r.url || allow.has(pairKey(o.r.url, d.r.url))) continue;
      const s = skeletonSimilarity(d.r, o.r);
      if (s === null) continue;
      skel.push({ a: d.r.url, b: o.r.url, score: s, group: o.site === d.site ? d.site : 'cross-site' });
    }
  }
  return { topic, run, contain, skel };
}

function ceil2(x) {
  return Math.ceil(x * 100 - 1e-9) / 100;
}

export function suggestThresholds(pairs) {
  const maxOf = (arr) => (arr.length ? Math.max(...arr.map((p) => p.score)) : 0);
  const secondOf = (arr) => {
    const s = arr.map((p) => p.score).sort((a, b) => b - a);
    return s.length > 1 ? s[1] : s[0] || 0;
  };
  const mk = (arr, margin, kind) => {
    const f = (m) => (kind === 'words' ? Math.ceil(m + margin) : ceil2(m + margin));
    return { max: maxOf(arr), threshold: f(maxOf(arr)), withoutTop: f(secondOf(arr)) };
  };
  return {
    topic: mk(pairs.topic, 0.03),
    run: mk(pairs.run, 5, 'words'),
    contain: mk(pairs.contain, 0.03),
    skel: mk(pairs.skel, 0.03),
  };
}

function calibrationReport(pairs, thresholds, log) {
  const measures = [
    ['topic', 'topic (TF-IDF cosine, same-site pairs)', 3],
    ['run', 'copy: longest shared run (words)', 0],
    ['contain', 'copy: shingle containment', 3],
    ['skel', 'outline: h2 skeleton similarity', 3],
  ];
  const sug = suggestThresholds(pairs);
  let ok = true;
  const fmt = (v, d) => (v === null || v === undefined ? '-' : d ? v.toFixed(d) : String(v));
  for (const [key, label, d] of measures) {
    log(`\n== ${label}`);
    const groups = new Map();
    for (const p of pairs[key]) (groups.get(p.group) || groups.set(p.group, []).get(p.group)).push(p);
    const rows = [...groups.entries()].sort(([a], [b]) => (a === 'cross-site') - (b === 'cross-site') || a.localeCompare(b));
    rows.push(['ALL', pairs[key]]);
    log(`${'group'.padEnd(14)}${'pairs'.padStart(8)}${'p50'.padStart(9)}${'p90'.padStart(9)}${'p99'.padStart(9)}${'max'.padStart(9)}`);
    for (const [g, arr] of rows) {
      const s = arr.map((p) => p.score).sort((a, b) => a - b);
      log(`${g.padEnd(14)}${String(s.length).padStart(8)}${fmt(percentile(s, 0.5), d).padStart(9)}${fmt(percentile(s, 0.9), d).padStart(9)}${fmt(percentile(s, 0.99), d).padStart(9)}${fmt(s[s.length - 1] ?? null, d).padStart(9)}`);
    }
    const top = [...pairs[key]].sort((a, b) => b.score - a.score).slice(0, 10);
    log('top 10 pairs:');
    for (const p of top) log(`  ${fmt(p.score, d)}  [${p.group}]  ${p.a}  <->  ${p.b}`);
  }
  log('\n== thresholds');
  const consts = { topic: T_TOPIC, run: T_RUN, contain: T_CONTAIN, skel: T_SKEL };
  const names = { topic: 'T_TOPIC', run: 'T_RUN', contain: 'T_CONTAIN', skel: 'T_SKEL' };
  for (const key of ['topic', 'run', 'contain', 'skel']) {
    const s = sug[key];
    const pass = s.max < consts[key];
    if (!pass) ok = false;
    log(`${names[key].padEnd(10)} max ${key === 'run' ? s.max : s.max.toFixed(3)}  suggested ${s.threshold}  (without the top pair ${s.withoutTop})  file has ${consts[key]}  ${pass ? 'PASS' : 'FAIL: an existing pair would fail'}`);
  }
  return ok;
}

// ---------------------------------------------------------------------------
// Commands
// ---------------------------------------------------------------------------
const HELP = `dedupe-check ${VERSION}

  --export [--dist <dir> | --live <origin>] [--site <name>] [--config <file>] [--post-prefix /blog/] [--out <file>]
  --gate [--dist dist] [--config <file>]
  --check <file.html|url> ... [--dist <dir>] [--config <file>]
  --calibrate [--corpus-dir ~/.claude/seo-corpus]
  common: --corpus-dir <dir> --allow <file> --verbose --t-topic N --t-run N --t-contain N --t-skel N
          --languages-file <file> (default src/data/i18n/languages.json; a missing file = one language)
  posts are compared only with posts of the same language, never with their hreflang twins
  exit codes: 0 pass, 1 FAIL, 2 could not run, 64 bad usage`;

const SPEC = {
  bool: ['export', 'gate', 'check', 'calibrate', 'help', 'version', 'verbose'],
  value: ['dist', 'live', 'site', 'config', 'post-prefix', 'out', 'corpus-dir', 'allow', 't-topic', 't-run', 't-contain', 't-skel', 'languages-file'],
};

function thresholdsFromFlags(flags) {
  const t = defaultThresholds();
  for (const [f, k] of [['t-topic', 'topic'], ['t-run', 'run'], ['t-contain', 'contain'], ['t-skel', 'skel']]) {
    if (flags[f] !== undefined) {
      const v = Number(flags[f]);
      if (!Number.isFinite(v)) throw new UsageError(`--${f} needs a number`);
      t[k] = v;
    }
  }
  return t;
}

class UsageError extends Error {}

function identity(flags, { needOrigin = false } = {}) {
  const cfg = loadConfig(flags.config, { required: false });
  const site = flags.site || siteFromConfig(cfg);
  if (!site) throw new UsageError('no site name: pass --site or a config with private_dir');
  const origin = (flags.live || (cfg && cfg.origin) || '').replace(/\/+$/, '');
  if (needOrigin && !origin) throw new UsageError('no origin: pass --live <origin> or a config with origin');
  let langs;
  try {
    langs = loadLangs(flags['languages-file']);
  } catch (e) {
    throw new CouldNotRun(e.message);
  }
  return { cfg, site, origin, prefix: flags['post-prefix'] || '/blog/', langs };
}

async function cmdExport(flags, log) {
  const { site, origin, prefix, langs } = identity(flags, { needOrigin: true });
  let records = [];
  if (flags.live) {
    const urls = (await listSitemapUrls(origin)).filter((u) => isPostUrl(u, prefix, langs));
    log(`INFO ${site}: ${urls.length} post URLs in the sitemap`);
    const pages = await mapLimit(urls, async (u) => {
      const r = await fetchUrl(u);
      if (!r.ok) {
        log(`WARN export ${u}: HTTP ${r.status}`);
        return null;
      }
      return extractPage(r.text, { url: u, langs });
    });
    records = pages.filter(Boolean).map((p) => toRecord(p, site));
  } else {
    const dist = path.resolve(flags.dist || 'dist');
    if (!fs.existsSync(dist)) throw new CouldNotRun(`dist folder not found: ${dist}`);
    records = readDistPosts(dist, { origin, site, prefix, langs }).map(({ _page, _twins, ...r }) => r);
  }
  records.sort((a, b) => (a.url < b.url ? -1 : 1));
  const out = flags.out ? path.resolve(expandHome(flags.out)) : corpusPath(site, flags['corpus-dir'] || defaultCorpusDir());
  writeFileAtomic(out, records.map((r) => JSON.stringify(r)).join('\n') + (records.length ? '\n' : ''));
  log(`dedupe-check export: ${records.length} posts -> ${out}`);
  return 0;
}

class CouldNotRun extends Error {}

function otherSitesFromDir(dir, site) {
  const m = new Map();
  for (const { site: s, file } of listCorpusFiles(dir)) {
    if (s === site) continue;
    m.set(s, readCorpusFile(file) || []);
  }
  return m;
}

function report(results, log, verbose) {
  let fails = 0;
  for (const r of results) {
    if (verbose || !r.findings.length) log(`INFO ${r.rec.url}: ${fmtBest(r.best)}`);
    for (const f of r.findings) {
      log(`${f.level} ${f.check} ${r.rec.url}: ${f.msg}`);
      if (f.level === 'FAIL') fails++;
    }
  }
  return fails;
}

async function cmdGate(flags, log) {
  const { site, origin, prefix, langs } = identity(flags, { needOrigin: true });
  const dir = flags['corpus-dir'] || defaultCorpusDir();
  const dist = path.resolve(flags.dist || 'dist');
  if (!fs.existsSync(dist)) throw new CouldNotRun(`dist folder not found: ${dist}`);
  const own = readCorpusFile(corpusPath(site, dir));
  if (!own) {
    log(`WARN corpus ${site}: corpus missing, run --export (${corpusPath(site, dir)})`);
    log('dedupe-check gate: 0 candidates, 0 FAIL, 1 WARN');
    return 0;
  }
  const posts = readDistPosts(dist, { origin, site, prefix, langs });
  if (!posts.length) throw new CouldNotRun(`no posts found under ${prefix} in ${dist}`);
  const ownMap = new Map(own.map((r) => [normUrl(r.url), r]));
  const candidates = posts.filter((p) => {
    const o = ownMap.get(normUrl(p.url));
    return !o || o.text_hash !== p.text_hash;
  });
  const results = analyze(candidates, {
    site,
    sitePosts: posts,
    otherSites: otherSitesFromDir(dir, site),
    allow: loadAllow(flags.allow),
    thresholds: thresholdsFromFlags(flags),
    langs,
  });
  for (const c of candidates) {
    const o = ownMap.get(normUrl(c.url));
    log(`INFO candidate ${c.url}: ${o ? 'changed (text hash differs)' : 'new'}`);
  }
  const fails = report(results, log, flags.verbose);
  log(`dedupe-check gate: ${posts.length} posts in dist, ${candidates.length} candidates, ${fails} FAIL`);
  return fails ? 1 : 0;
}

async function cmdCheck(flags, targets, log) {
  if (!targets.length) throw new UsageError('--check needs at least one file or URL');
  const { site, origin, prefix, langs } = identity(flags, { needOrigin: false });
  const dir = flags['corpus-dir'] || defaultCorpusDir();
  const pool = new Map();
  for (const r of readCorpusFile(corpusPath(site, dir)) || []) pool.set(normUrl(r.url), r);
  if (flags.dist) {
    const dist = path.resolve(flags.dist);
    if (!fs.existsSync(dist)) throw new CouldNotRun(`dist folder not found: ${dist}`);
    for (const r of readDistPosts(dist, { origin: origin || 'https://x.invalid', site, prefix, langs })) pool.set(normUrl(r.url), r);
  } else if (!pool.size && fs.existsSync(path.resolve('dist'))) {
    for (const r of readDistPosts(path.resolve('dist'), { origin: origin || 'https://x.invalid', site, prefix, langs })) pool.set(normUrl(r.url), r);
  }
  if (!pool.size) log(`WARN check: no corpus for ${site} and no dist, same-site comparisons skipped`);
  const cands = [];
  for (const t of targets) {
    let html;
    let url;
    if (/^https?:\/\//i.test(t)) {
      const r = await fetchUrl(t);
      if (!r.ok) throw new CouldNotRun(`${t} returned HTTP ${r.status}`);
      html = r.text;
      url = t;
    } else {
      if (!fs.existsSync(t)) throw new CouldNotRun(`file not found: ${t}`);
      html = fs.readFileSync(t, 'utf8');
      url = `file://${path.resolve(t)}`;
    }
    const page = extractPage(html, { url, langs });
    cands.push({ ...toRecord(page, site), _twins: twinUrls(page) });
  }
  const results = analyze(cands, {
    site,
    sitePosts: [...pool.values()],
    otherSites: otherSitesFromDir(dir, site),
    allow: loadAllow(flags.allow),
    thresholds: thresholdsFromFlags(flags),
    langs,
  });
  const fails = report(results, log, true);
  log(`dedupe-check check: ${cands.length} pages, ${fails} FAIL`);
  return fails ? 1 : 0;
}

async function cmdCalibrate(flags, log) {
  const dir = flags['corpus-dir'] || defaultCorpusDir();
  const bySite = loadAllCorpora(dir);
  const total = [...bySite.values()].reduce((n, r) => n + r.length, 0);
  if (!total) throw new CouldNotRun(`no corpus files in ${expandHome(dir)}`);
  log(`dedupe-check calibrate: ${[...bySite].map(([s, r]) => `${s} ${r.length}`).join(', ')}`);
  let langs;
  try {
    langs = loadLangs(flags['languages-file']);
  } catch (e) {
    throw new CouldNotRun(e.message);
  }
  const pairs = calibrationPairs(bySite, loadAllow(flags.allow), langs);
  const ok = calibrationReport(pairs, defaultThresholds(), log);
  log(`\ndedupe-check calibrate: constants ${ok ? 'PASS' : 'FAIL'}`);
  return ok ? 0 : 1;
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
  const modes = ['export', 'gate', 'check', 'calibrate'].filter((m) => flags[m]);
  if (errors.length || modes.length !== 1) {
    for (const e of errors) console.error(e);
    if (modes.length !== 1) console.error('choose exactly one of --export, --gate, --check, --calibrate');
    console.error(HELP);
    return 64;
  }
  try {
    if (flags.export) return await cmdExport(flags, log);
    if (flags.gate) return await cmdGate(flags, log);
    if (flags.check) return await cmdCheck(flags, positional, log);
    return await cmdCalibrate(flags, log);
  } catch (e) {
    if (e instanceof UsageError) {
      console.error(e.message);
      console.error(HELP);
      return 64;
    }
    console.error(`dedupe-check: ${e.message}`);
    return 2;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2)).then((code) => process.exit(code));
}
