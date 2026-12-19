#!/usr/bin/env node
/**
 * Wallpaper library for /wallpapers (2026-12-19, docs/journal/17).
 *
 * One page per ayah or short surah (src/data/wallpapers.json), each with two or three downloadable iPhone wallpapers
 * (1290 x 2796 JPEG, the size the app itself draws). The images are drawn here, from the site's own Wallpaper art
 * (src/components/mockup/Wallpaper.tsx) and the verse text below; no stock photos, no typed scripture.
 *
 *   node scripts/wallpapers.mjs build [slug ...]   rows from the stores + images (needs Google Chrome and sharp)
 *   node scripts/wallpapers.mjs rows               rows only (no images)
 *   node scripts/wallpapers.mjs check              offline: data, rows and images (runs at the start of `npm run build`)
 *   node scripts/wallpapers.mjs list               the pages and their styles
 *
 * Where the text comes from (never typed, checked on every build):
 *   - Arabic: the site's Tanzil Uthmani copy (public/quran/surah, CC BY 3.0, verbatim; Tanzil is credited with a link on
 *     every page). Only the basmala of ayah 1 is laid on its own line, as on the verse pages.
 *   - Translation: Saheeh International, copied by scripts/ayah-data.mjs from the QuranWall app's own edition into
 *     src/data/appAyahs.json. Add a ref first: node scripts/ayah-data.mjs add <ref>
 * Both are read through ayah-data.mjs build(), the function the `ayat` blocks use, so a wallpaper page and a verse
 * post can never disagree. Generated files: src/data/wallpaperVerses.json (rows per page), src/data/wallpaperImages.json
 * (file, size and an input hash per image) and public/wallpaper-images/<version>/. Never edit them by hand.
 *
 * `check` recomputes each image's input hash (ref, rows, style, engine version). A changed verse row, a new style or a new
 * engine version makes the hash differ, so an image that no longer shows the stored text fails the build.
 * Images are served with a long cache: a new look needs a new IMAGE_DIR version (bump ART_VERSION).
 */
import { readFileSync, writeFileSync, existsSync, mkdirSync, rmSync, mkdtempSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import { build as buildAyat, parseRef } from './ayah-data.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const PAGES_FILE = join(ROOT, 'src/data/wallpapers.json');
const VERSES_FILE = join(ROOT, 'src/data/wallpaperVerses.json');
const IMAGES_FILE = join(ROOT, 'src/data/wallpaperImages.json');
const STORE_FILE = join(ROOT, 'src/data/appAyahs.json');

export const ART_VERSION = 'v1';
export const IMAGE_DIR = `wallpaper-images/${ART_VERSION}`;
const ENGINE = 'qw-wallpaper-1.0.0';
const W = 1290;
const H = 2796;
/** The text block sits between the clock (top third) and the Lock Screen buttons (bottom): y 960 to 2260. */
const BLOCK = { top: 960, height: 1300, side: 110 };

/** Wallpaper art, text shown. `text`: en = translation, ar = Arabic, both = Arabic with the translation underneath. */
const STYLES = {
  night: { wallpaper: 'night', text: 'en', look: 'a night sky with a crescent moon and a mosque skyline' },
  emerald: { wallpaper: 'emerald', text: 'ar', look: 'a deep green background with a star lattice' },
  dusk: { wallpaper: 'dusk', text: 'both', look: 'a warm dusk sky' },
};
const TEXT_WORD = { en: 'english', ar: 'arabic', both: 'arabic-english' };
const TEXT_SAYS = { en: 'in English', ar: 'in Arabic', both: 'in Arabic with the English underneath' };
const STYLE_ORDER = ['night', 'emerald', 'dusk'];

const BANNED = /\b(free|price|priced|pricing|cost|costs|trial|subscribe|subscription|paywall|premium|no tracking)\b|\$\d/i;
const fail = (msg) => {
  console.error(`wallpapers: ${msg}`);
  process.exit(1);
};
const sha = (s) => createHash('sha256').update(s).digest('hex');
const readJson = (f) => JSON.parse(readFileSync(f, 'utf8'));
const store = () => readJson(STORE_FILE);

export function loadPages() {
  return readJson(PAGES_FILE).pages;
}

/** The rows of one page, from the stores. */
export function rowsFor(page, st = store()) {
  parseRef(page.ref);
  const filled = buildAyat({ ref: page.ref, edition: 'en', translit: false }, st);
  const out = { ref: page.ref, editionName: filled.editionName, rows: filled.rows };
  if (filled.basmala) out.basmala = filled.basmala;
  return out;
}

/** Style ids a page gets: its own list, else all three (a style whose text does not fit is dropped at build time). */
/** "112" -> "112:1-4", "2:255" -> "2:255", "94:5-6" -> "94:5-6": the reference as printed on a picture. */
export function refLabel(ref) {
  const { s, from, to } = parseRef(ref);
  return from === to ? `${s}:${from}` : `${s}:${from}-${to}`;
}

export const styleIds = (page) => (page.styles?.length ? page.styles : STYLE_ORDER);
export const fileName = (slug, id) => `${slug}-wallpaper-iphone-${STYLES[id].wallpaper}-${TEXT_WORD[STYLES[id].text]}`;
export const inputHash = (verses, id) => sha(JSON.stringify([ENGINE, ART_VERSION, id, STYLES[id], verses]));

// ---------- the picture ----------

const b64 = (p) => readFileSync(join(ROOT, p)).toString('base64');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const GOLD = '#E3C46B';

function fontCss() {
  return `@font-face{font-family:'Amiri Quran Tool';src:url(data:font/woff2;base64,${b64('public/fonts/amiri-quran-tool.woff2')}) format('woff2')}
@font-face{font-family:'QW Verse Serif';font-weight:300 700;src:url(data:font/woff2;base64,${b64('public/fonts/qw-verse-serif-latin-var.woff2')}) format('woff2')}
@font-face{font-family:'DM Sans';font-weight:100 1000;src:url(data:font/woff2;base64,${b64('public/fonts/dm-sans-latin.woff2')}) format('woff2')}`;
}

const GRAIN = `url("data:image/svg+xml;utf8,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="320"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .5 0"/></filter><rect width="320" height="320" filter="url(#n)"/></svg>',
)}")`;

function pageHtml({ svg, verses, text, label }) {
  const showAr = text === 'ar' || text === 'both';
  const showEn = text === 'en' || text === 'both';
  const arabic = [
    verses.basmala && showAr ? `<p class="basmala" lang="ar" dir="rtl">${esc(verses.basmala)}</p>` : '',
    ...(showAr ? verses.rows.map((r) => `<p class="ar" lang="ar" dir="rtl">${esc(r.arabic)}</p>`) : []),
  ].join('');
  const english = showEn ? verses.rows.map((r) => `<p class="en">${esc(r.translation)}</p>`).join('') : '';
  const ref = `Quran ${esc(label)}${showEn ? ' &middot; Saheeh International' : ''}`;
  return `<!doctype html><html><head><meta charset="utf-8"><style>${fontCss()}
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:${W}px;height:${H}px;overflow:hidden;background:#000}
.absolute{position:absolute}.inset-0{inset:0}.h-full{height:100%}.w-full{width:100%}.overflow-hidden{overflow:hidden}
.stage{position:relative;width:${W}px;height:${H}px;overflow:hidden}
.art{position:absolute;inset:0}
.art svg{position:absolute;inset:0;width:100%;height:100%}
.veil{position:absolute;inset:0;background:linear-gradient(to bottom,rgba(0,0,0,.14),rgba(0,0,0,0) 32%,rgba(0,0,0,.34))}
.grain{position:absolute;inset:0;background-image:${GRAIN};background-size:320px;opacity:.07;mix-blend-mode:overlay}
.block{position:absolute;left:${BLOCK.side}px;right:${BLOCK.side}px;top:${BLOCK.top}px;height:${BLOCK.height}px;display:flex;flex-direction:column;
  align-items:center;justify-content:center;text-align:center;color:rgba(255,255,255,.97);text-shadow:0 4px 30px rgba(0,0,0,.45)}
.inner{width:100%}
.basmala{font-family:'Amiri Quran Tool',serif;font-size:calc(var(--ar) * .62);line-height:1.9;color:${GOLD};margin-bottom:.2em}
.ar{font-family:'Amiri Quran Tool',serif;font-size:var(--ar);line-height:1.95;margin:0 0 .12em}
.ar + .ar{margin-top:.05em}
.en{font-family:'QW Verse Serif',Georgia,serif;font-weight:500;font-size:var(--en);line-height:1.42;color:rgba(255,255,255,.95);text-wrap:balance;margin-top:.55em}
.rule{width:150px;height:3px;border-radius:2px;background:${GOLD};opacity:.7;margin:44px auto 0}
.ref{margin-top:52px;font-family:'DM Sans',system-ui,sans-serif;font-weight:600;font-size:36px;letter-spacing:.02em;color:rgba(255,255,255,.8)}
.mark{position:absolute;left:0;right:0;top:2412px;text-align:center;font-family:'DM Sans',system-ui,sans-serif;font-weight:700;font-size:30px;letter-spacing:.16em;
  color:rgba(255,255,255,.5);text-transform:uppercase}
.mark b{color:${GOLD};font-weight:700}
</style></head><body><div class="stage"><div class="art">${svg}</div><div class="veil"></div><div class="grain"></div>
<div class="block"><div class="inner" id="inner">${arabic}${showAr && showEn ? '<div class="rule"></div>' : ''}${english}<div class="ref">${ref}</div></div></div>
<div class="mark">Quran<b>Wall</b>.com</div></div></body></html>`;
}

const SIZE_LIMITS = {
  // [max, min] px at the 1290 px width: the Arabic and the translation shrink together until the block fits.
  en: { ar: [0, 0], en: [76, 42] },
  ar: { ar: [132, 64], en: [0, 0] },
  both: { ar: [100, 56], en: [58, 38] },
};

/** Biggest size (steps of 2 %) at which the text block fits in the safe area; null when even the smallest does not. */
const FIT_JS = (text) => `(async()=>{await document.fonts.ready;
await Promise.all([document.fonts.load('60px "Amiri Quran Tool"'),document.fonts.load('500 40px "QW Verse Serif"'),document.fonts.load('600 30px "DM Sans"')]);
const L=${JSON.stringify(SIZE_LIMITS[text])},blk=document.querySelector('.block'),inner=document.getElementById('inner');
const set=(s)=>{document.body.style.setProperty('--ar',(L.ar[0]*s)+'px');document.body.style.setProperty('--en',(L.en[0]*s)+'px')};
const lo=Math.max(L.ar[0]?L.ar[1]/L.ar[0]:0,L.en[0]?L.en[1]/L.en[0]:0);
for(let s=1;s>=lo-1e-9;s-=0.02){set(s);if(inner.getBoundingClientRect().height<=blk.clientHeight)return {ok:true,scale:Math.round(s*100)/100,ar:L.ar[0]*s,en:L.en[0]*s};}
set(lo);return {ok:false,scale:lo};})()`;

async function launchChrome() {
  const chrome = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
  const dir = mkdtempSync(join(tmpdir(), 'qw-wallpapers-'));
  const port = 9300 + Math.floor(Math.random() * 600);
  const proc = spawn(chrome, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run', '--no-default-browser-check', `--remote-debugging-port=${port}`, `--user-data-dir=${dir}`, 'about:blank'], { stdio: 'ignore' });
  let ver;
  for (let i = 0; i < 80 && !ver; i++) {
    try {
      ver = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json();
    } catch {
      await new Promise((r) => setTimeout(r, 250));
    }
  }
  if (!ver) {
    proc.kill();
    fail('Chrome did not start (set CHROME_PATH)');
  }
  const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  const ws = new WebSocket(targets.find((t) => t.type === 'page').webSocketDebuggerUrl);
  await new Promise((res, rej) => {
    ws.onopen = res;
    ws.onerror = rej;
  });
  let id = 0;
  const pending = new Map();
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) {
      const { res, rej } = pending.get(m.id);
      pending.delete(m.id);
      m.error ? rej(new Error(m.error.message)) : res(m.result);
    }
  };
  const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pending.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params })); });
  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
  const { frameTree } = await send('Page.getFrameTree');
  return {
    async render(html, text) {
      await send('Page.setDocumentContent', { frameId: frameTree.frame.id, html });
      const r = await send('Runtime.evaluate', { expression: FIT_JS(text), awaitPromise: true, returnByValue: true });
      await new Promise((res) => setTimeout(res, 80));
      const shot = await send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: W, height: H, scale: 1 } });
      return { png: Buffer.from(shot.data, 'base64'), fit: r.result.value };
    },
    close() {
      try { ws.close(); } catch {}
      proc.kill();
      try { rmSync(dir, { recursive: true, force: true }); } catch {}
    },
  };
}

/** The site's own wallpaper art as static SVG, compiled from src/components/mockup/Wallpaper.tsx (as build-covers.mjs does). */
async function wallpaperSvgs() {
  const { build } = await import('esbuild');
  const bundled = await build({
    stdin: {
      contents: `import { createElement } from 'react'; import { renderToStaticMarkup } from 'react-dom/server';
import Wallpaper from './src/components/mockup/Wallpaper.tsx';
export const wallpaperSvg = (variant) => renderToStaticMarkup(createElement(Wallpaper, { variant }));`,
      resolveDir: ROOT, loader: 'tsx',
    },
    bundle: true, format: 'esm', platform: 'node', write: false, jsx: 'automatic', external: ['react', 'react-dom'], logLevel: 'error',
  });
  const tmp = join(ROOT, 'node_modules/.cache-qw-wallpapers.mjs');
  writeFileSync(tmp, bundled.outputFiles[0].text);
  try {
    return (await import(`${tmp}?t=${Date.now()}`)).wallpaperSvg;
  } finally {
    rmSync(tmp, { force: true });
  }
}

// ---------- commands ----------

function validatePages(pages) {
  const problems = [];
  const slugs = new Set();
  for (const p of pages) {
    const at = `page "${p.slug}"`;
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(p.slug || '')) problems.push(`${at}: slug must be lower-case words joined by hyphens`);
    if (slugs.has(p.slug)) problems.push(`${at}: duplicate slug`);
    slugs.add(p.slug);
    try { parseRef(p.ref); } catch (e) { problems.push(`${at}: ${e.message}`); }
    for (const f of ['name', 'title', 'h1', 'description', 'lead', 'meaning', 'when', 'published', 'lastmod', 'group']) {
      if (typeof p[f] !== 'string' || !p[f].trim()) problems.push(`${at}: missing "${f}"`);
    }
    for (const f of ['title', 'h1', 'description', 'lead', 'meaning', 'when', 'name']) {
      if (BANNED.test(p[f] || '')) problems.push(`${at}: "${f}" has a price, trial, subscription or "no tracking" word`);
    }
    if (p.title && p.title.length > 70) problems.push(`${at}: title is ${p.title.length} characters (max 70)`);
    if (p.description && (p.description.length < 70 || p.description.length > 165)) problems.push(`${at}: description is ${p.description.length} characters (70-165)`);
    for (const id of p.styles ?? []) if (!STYLES[id]) problems.push(`${at}: unknown style "${id}"`);
    for (const l of p.links ?? []) if (!/^\/[a-z0-9/-]+$/.test(l.to || '') || !l.label) problems.push(`${at}: bad link ${JSON.stringify(l)}`);
  }
  return problems;
}

function cmdRows() {
  const pages = loadPages();
  const problems = validatePages(pages);
  if (problems.length) fail(problems.join('\n'));
  const st = store();
  const out = { _note: 'Generated by scripts/wallpapers.mjs (do not edit by hand). Arabic: Tanzil Uthmani (CC BY 3.0), translation: Saheeh International from the QuranWall app, both through scripts/ayah-data.mjs.', pages: {} };
  for (const p of pages) out.pages[p.slug] = rowsFor(p, st);
  writeFileSync(VERSES_FILE, JSON.stringify(out, null, 2) + '\n');
  console.log(`wallpapers: rows written for ${pages.length} page(s)`);
  return out;
}

async function cmdBuild(args) {
  const verses = cmdRows();
  const only = new Set(args);
  const pages = loadPages().filter((p) => !only.size || only.has(p.slug));
  const unknown = [...only].filter((s) => !pages.some((p) => p.slug === s));
  if (unknown.length) fail(`unknown slug(s): ${unknown.join(', ')}`);
  const sharp = (await import('sharp')).default;
  const wallpaperSvg = await wallpaperSvgs();
  const images = existsSync(IMAGES_FILE) ? readJson(IMAGES_FILE) : { _note: '', dir: IMAGE_DIR, pages: {} };
  images._note = 'Generated by scripts/wallpapers.mjs build (do not edit by hand). One entry per page and style: file names, size and the hash of the inputs the picture was drawn from.';
  images.dir = IMAGE_DIR;
  const outDir = join(ROOT, 'public', IMAGE_DIR);
  mkdirSync(outDir, { recursive: true });
  const chrome = await launchChrome();
  try {
    for (const p of pages) {
      const v = verses.pages[p.slug];
      const made = [];
      for (const id of styleIds(p)) {
        const style = STYLES[id];
        const html = pageHtml({ svg: wallpaperSvg(style.wallpaper), verses: v, text: style.text, label: refLabel(p.ref) });
        const { png, fit } = await chrome.render(html, style.text);
        if (!fit.ok) {
          if (p.styles?.length) fail(`${p.slug}: style "${id}" does not fit its text at the smallest size (remove it from "styles")`);
          console.log(`  ${p.slug}: style "${id}" skipped (the text does not fit at the smallest size)`);
          continue;
        }
        const base = fileName(p.slug, id);
        const jpg = await sharp(png).jpeg({ quality: 88, mozjpeg: true }).toBuffer();
        writeFileSync(join(outDir, `${base}.jpg`), jpg);
        const thumb = await sharp(png).resize({ width: 540 }).webp({ quality: 80 }).toBuffer();
        writeFileSync(join(outDir, `${base}-preview.webp`), thumb);
        made.push({ id, wallpaper: style.wallpaper, text: style.text, file: `${base}.jpg`, preview: `${base}-preview.webp`, width: W, height: H, bytes: jpg.length, look: style.look, says: TEXT_SAYS[style.text], hash: inputHash(v, id) });
        console.log(`  ${p.slug} ${id}: ${(jpg.length / 1024).toFixed(0)} KB, text scale ${fit.scale}`);
      }
      if (!made.length) fail(`${p.slug}: no style fits`);
      images.pages[p.slug] = made;
    }
  } finally {
    chrome.close();
  }
  for (const slug of Object.keys(images.pages)) if (!loadPages().some((p) => p.slug === slug)) delete images.pages[slug];
  const ordered = {};
  for (const p of loadPages()) if (images.pages[p.slug]) ordered[p.slug] = images.pages[p.slug];
  images.pages = ordered;
  writeFileSync(IMAGES_FILE, JSON.stringify(images, null, 2) + '\n');
  console.log(`wallpapers: built ${pages.length} page(s)`);
}

async function cmdCheck() {
  const errors = [];
  const pages = loadPages();
  errors.push(...validatePages(pages));
  const st = store();
  let verses = {};
  let images = { pages: {} };
  try { verses = readJson(VERSES_FILE).pages; } catch { errors.push('src/data/wallpaperVerses.json is missing (run: node scripts/wallpapers.mjs build)'); }
  try { images = readJson(IMAGES_FILE); } catch { errors.push('src/data/wallpaperImages.json is missing (run: node scripts/wallpapers.mjs build)'); }
  let sharp = null;
  try { sharp = (await import('sharp')).default; } catch { /* the size check is skipped where sharp is not installed */ }
  let rows = 0;
  let pics = 0;
  for (const p of pages) {
    let expected;
    try { expected = rowsFor(p, st); } catch (e) { errors.push(`${p.slug}: ${e.message}`); continue; }
    if (JSON.stringify(verses[p.slug]) !== JSON.stringify(expected)) errors.push(`${p.slug}: the stored rows differ from the Tanzil text and the app's Saheeh text (run: node scripts/wallpapers.mjs build ${p.slug})`);
    rows += expected.rows.length;
    const made = images.pages[p.slug] ?? [];
    if (!made.length) errors.push(`${p.slug}: no images built`);
    for (const m of made) {
      if (!STYLES[m.id]) { errors.push(`${p.slug}: unknown style ${m.id}`); continue; }
      if (m.hash !== inputHash(expected, m.id)) errors.push(`${p.slug} ${m.id}: the image was drawn from other text or an older engine (run: node scripts/wallpapers.mjs build ${p.slug})`);
      for (const f of [m.file, m.preview]) {
        const path = join(ROOT, 'public', images.dir, f);
        if (!existsSync(path)) errors.push(`${p.slug} ${m.id}: missing file public/${images.dir}/${f}`);
      }
      if (sharp && existsSync(join(ROOT, 'public', images.dir, m.file))) {
        const meta = await sharp(join(ROOT, 'public', images.dir, m.file)).metadata();
        if (meta.width !== W || meta.height !== H) errors.push(`${p.slug} ${m.id}: ${meta.width}x${meta.height}, expected ${W}x${H}`);
      }
      pics++;
    }
  }
  for (const slug of Object.keys(verses)) if (!pages.some((p) => p.slug === slug)) errors.push(`${slug}: rows stored for a page that is not in wallpapers.json`);
  if (errors.length) {
    console.error(`wallpapers: ${errors.length} problem(s)`);
    for (const e of errors) console.error(`  - ${e}`);
    process.exit(1);
  }
  console.log(`wallpapers: ok (${pages.length} pages, ${rows} ayah rows equal Tanzil + the app's Saheeh text, ${pics} images match their inputs)`);
}

function cmdList() {
  for (const p of loadPages()) console.log(`${p.slug}  ${p.ref}  [${styleIds(p).join(', ')}]  ${p.published}`);
}

const isMain = process.argv[1] && process.argv[1] === fileURLToPath(import.meta.url);
if (isMain) {
  const [cmd, ...args] = process.argv.slice(2);
  if (cmd === 'build') await cmdBuild(args);
  else if (cmd === 'rows') cmdRows();
  else if (cmd === 'check') await cmdCheck();
  else if (cmd === 'list') cmdList();
  else fail('usage: wallpapers.mjs build [slug ...] | rows | check | list');
}
