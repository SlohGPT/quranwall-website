/**
 * Renders the QuranWall blog covers (2026-11-18, the quranwall-covers skill). Layout and rules come from
 * scripts/cover-engine.mjs, the same file on FaithWall, QuranWall and NoteWall: a short HOOK with one gold
 * accent word, the topic above it and a short fact below it as plain type (no pills, 2026-12-29); beside them an iPhone
 * with one of the app's photographs and one ayah in English, Saheeh International, exactly as the post or
 * src/data/showcaseVerses.ts quotes it, on a photograph of the articles (public/app/article).
 *
 * Input:  src/data/blogCovers.json  ({slug, wallpaper, ground, ayah: {key, text}, hook, tag, icon, badge?} per post)
 * Output: public/blog-thumbnails/<slug>-cover.jpg, and each post's meta.image + the listing's thumbnail point
 *         at it. The old cover jpg and its variants are removed once nothing points at them (covers are served
 *         immutable, so a new look needs a new file name). Then run `node scripts/build-blog-thumbnails.mjs`
 *         for the avif/webp variants and src/data/cover-sizes.json.
 *
 * Rules the script enforces: the ayah text must appear word for word in the post's own verse section or in
 * showcaseVerses.ts (no typed scripture, no Arabic on covers: the Uthmani text needs its own credit), hooks are
 * at most 6 words with one *accent* word, and no price/free/trial words.
 *
 *   node scripts/build-covers.mjs                 # all covers
 *   node scripts/build-covers.mjs <slug>...       # only these posts
 *   node scripts/build-covers.mjs --out <dir> ... # samples to a folder, no data file touched
 *   node scripts/build-covers.mjs --dry           # check the entries only
 *
 * Needs Google Chrome (CHROME_PATH to override).
 */
import { existsSync, readFileSync, writeFileSync, rmSync, readdirSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import * as Lucide from 'lucide-react';
import { launch, coverHtml, esc, LAYOUT_NAMES } from './cover-engine.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const coversPath = join(root, 'src/data/blogCovers.json');
const listingPath = join(root, 'src/data/blogPosts.json');
const postPath = (slug) => join(root, `src/data/posts/${slug}.json`);

// The site's own checked quotes in Saheeh International: the ayat of the home page's phones and its English texts.
const SHOWCASE = readFileSync(join(root, 'src/data/showcaseVerses.ts'), 'utf-8') + readFileSync(join(root, 'src/data/i18n/en/home.json'), 'utf-8');

// ---------- brand ----------
const b64 = (p) => readFileSync(join(root, p)).toString('base64');
const FONT_CSS = `
@font-face{font-family:'DM Sans';font-weight:100 1000;src:url(data:font/woff2;base64,${b64('public/fonts/dm-sans-latin.woff2')}) format('woff2')}
@font-face{font-family:'DM Sans';font-weight:100 1000;src:url(data:font/woff2;base64,${b64('public/fonts/dm-sans-latin-ext.woff2')}) format('woff2');unicode-range:U+0100-024F,U+1E00-1EFF}
@font-face{font-family:'QW Verse Serif';font-weight:300 700;src:url(data:font/woff2;base64,${b64('public/fonts/qw-verse-serif-latin-var.woff2')}) format('woff2')}`;
const SANS = "'DM Sans', system-ui, sans-serif";
const GOLD = '#D9B968';
const BRAND_CFG = {
  name: 'QuranWall',
  markHtml: '<span>Quran<b style="color:#D9B968">Wall</b></span>',
  iconSrc: `data:image/png;base64,${b64('public/icon-app-180.png')}`,
  fontCss: FONT_CSS,
  display: SANS,
  accent: '#E3C46B',
  accentInk: '#0C0D24',
  // Words are plain type on a photograph: no pills, no boxes, no icons. The phone is larger than the engine draws it.
  screenCss: `.glow,.pattern,.tag svg{display:none}
.tag{height:auto;padding:0;border-radius:0;background:none;box-shadow:none;color:${GOLD};font-weight:600;font-size:36px;letter-spacing:-.01em;text-transform:none;text-shadow:0 2px 18px rgba(0,0,0,.5)}
.hook{margin-top:22px;font-weight:700}
.badge{display:block;height:auto;margin-top:34px;padding:0;border-radius:0;background:none;box-shadow:none;color:rgba(255,255,255,.92);font-weight:500;font-size:36px;line-height:1.35;white-space:pre-line;text-shadow:0 2px 18px rgba(0,0,0,.5)}
.num{font-weight:700;background:none;color:${GOLD}}
.phone{transform-origin:50% 0;box-shadow:0 0 0 2px rgba(255,255,255,.16),inset 0 0 0 1px rgba(255,255,255,.08),0 50px 110px rgba(4,1,14,.75)}
.front{scale:1.13;top:96px!important}
.closeup .front{scale:1;top:-14px!important}
.date,.time{font-family:-apple-system,system-ui,sans-serif}
.date{font-weight:600;font-size:29px;opacity:1}.time{font-weight:600;letter-spacing:-6px}
.veil{position:absolute;inset:0;background:linear-gradient(rgba(6,3,20,.12),rgba(6,3,20,.3) 34%,rgba(6,3,20,.3) 60%,rgba(6,3,20,.05) 78%)}
.ayah{display:flex;flex-direction:column;align-items:center;text-align:center;height:100%;justify-content:center;text-shadow:0 2px 14px rgba(0,0,0,.65)}
.ayah p{font-family:'QW Verse Serif',Georgia,serif;font-weight:600;line-height:1.36;color:#fff;text-wrap:balance}
.ayah .ref{margin-top:24px;font-family:${SANS};font-weight:600;font-size:25px;color:rgba(255,255,255,.9)}`,
};
const photo = (name) => `url(data:image/webp;base64,${b64(`public/app/article/${name}.webp`)})`;
/** The photograph behind the phone, dark where the words stand (they stand right of the phone in the `left` layout). */
const ground = (c) => `linear-gradient(to ${c.layout === 'left' ? 'left' : 'right'},rgba(16,8,38,.93) 12%,rgba(16,8,38,.6) 46%,rgba(16,8,38,0) 74%),${photo(c.ground)} 50% 50%/cover`;

const has = (file) => existsSync(join(root, 'public/app/article', file));
const WALLS = readdirSync(join(root, 'public/app/article')).map((f) => /^wall-(.+)\.webp$/.exec(f)?.[1]).filter(Boolean);

/** fan layout: two more phones with other wallpapers behind the front one. They carry no ayah: it would be half covered. */
function fanWallpapers(c) {
  if (c.fanWallpapers) return c.fanWallpapers;
  const all = WALLS.filter((w) => w !== c.wallpaper);
  const h = [...c.slug].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7);
  return [all[h % all.length], all[(h + 1 + (h >> 3) % (all.length - 1)) % all.length]];
}

function screen(c, wallpaper = c.wallpaper) {
  return {
    bg: `${photo(`wall-${wallpaper}`)} 50% 50%/cover`,
    overlay: '<div class="veil"></div>',
    time: 'rgba(255,255,255,.96)',
    date: c.date || 'Friday, 20 June',
    inner: wallpaper !== c.wallpaper ? '' : `<div class="ayah"><p class="fit" data-min="26" data-max="60">${esc(c.ayah.text)}</p><div class="ref">Quran ${esc(c.ayah.key)} &middot; Saheeh Intl.</div></div>`,
  };
}

function iconSvg(name) {
  const Icon = Lucide[name];
  if (!Icon) throw new Error(`Unknown lucide icon ${name}`);
  return renderToStaticMarkup(createElement(Icon, { size: 30, strokeWidth: 2.25 }));
}

const HOOK_WORDS = 6;
const BANNED = /\b(free|price|priced|pricing|cost|costs|trial|subscribe|subscription|paywall|premium)\b|\$\d/i;
const norm = (s) => s.replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim();

// ---------- main ----------
const args = process.argv.slice(2);
const outIdx = args.indexOf('--out');
const outDir = outIdx >= 0 ? args[outIdx + 1] : null;
const dry = args.includes('--dry');
const only = new Set(args.filter((a, i) => !a.startsWith('--') && (outIdx < 0 || i !== outIdx + 1)));
const data = JSON.parse(readFileSync(coversPath, 'utf-8'));
let listingSrc = readFileSync(listingPath, 'utf-8');
const listing = JSON.parse(listingSrc);
const problems = [];
for (const c of data.covers) {
  if (!has(`wall-${c.wallpaper}.webp`)) problems.push(`${c.slug}: unknown wallpaper ${c.wallpaper}`);
  if (!has(`${c.ground}.webp`)) problems.push(`${c.slug}: unknown ground ${c.ground}`);
  if (!c.hook) problems.push(`${c.slug}: no hook`);
  else {
    const words = c.hook.replace(/\*/g, '').split(/\s+/).filter(Boolean).length;
    if (words > HOOK_WORDS) problems.push(`${c.slug}: hook has ${words} words (max ${HOOK_WORDS})`);
    if (!/\*[^*]+\*/.test(c.hook)) problems.push(`${c.slug}: hook needs one *accent* word`);
  }
  for (const f of ['hook', 'tag', 'badge']) if (c[f] && BANNED.test(c[f])) problems.push(`${c.slug}: no price/free/trial words on covers (${f}: ${c[f]})`);
  if (!c.tag) problems.push(`${c.slug}: no tag`);
  if (!LAYOUT_NAMES.includes(c.layout)) problems.push(`${c.slug}: layout must be one of ${LAYOUT_NAMES.join(', ')}`);
  if (c.layout === 'number' && !(c.number && c.hook.replace(/\*/g, '').startsWith(c.number + ' '))) problems.push(`${c.slug}: number layout needs "number" and a hook that starts with it`);
  if (c.float) {
    if (!Lucide[c.float.icon]) problems.push(`${c.slug}: unknown float icon ${c.float.icon}`);
    for (const f of ['title', 'text']) if (!c.float[f] || c.float[f].length > 24 || BANNED.test(c.float[f])) problems.push(`${c.slug}: float ${f} must be 1-24 characters, no price words`);
    if (!['right', 'left', 'number'].includes(c.layout)) problems.push(`${c.slug}: float cards only fit right, left, number`);
  }
  if (!Lucide[c.icon]) problems.push(`${c.slug}: unknown icon ${c.icon}`);
  if (c.badge && c.badge.length > 24) problems.push(`${c.slug}: badge longer than 24 characters`);
  // the ayah must be quoted, not typed: word for word in the post's verse section or in showcaseVerses.ts
  let post;
  try { post = JSON.parse(readFileSync(postPath(c.slug), 'utf-8')); } catch { problems.push(`${c.slug}: no post file`); continue; }
  const quoted = post.sections.filter((s) => s.type === 'verse' && s.reference.match(/(\d+:\d+)/)?.[1] === c.ayah?.key).map((s) => norm(s.text));
  const inShowcase = SHOWCASE.includes(c.ayah?.key ?? '\u00a7') && norm(SHOWCASE).includes(norm(c.ayah?.text || '§'));
  if (!c.ayah?.text || !(quoted.some((q) => q.includes(norm(c.ayah.text))) || inShowcase)) {
    problems.push(`${c.slug}: ayah ${c.ayah?.key} text is not quoted word for word in the post, showcaseVerses.ts or the English home.json`);
  }
  c.file = `/blog-thumbnails/${c.slug}-cover.jpg`;
  c.alt = `iPhone lock screen with Quran ${c.ayah?.key} (Saheeh International) on a QuranWall wallpaper`;
}
// Grid neighbours (blogPosts.json order, the order the blog grid shows) never share a layout: same style, a different
// picture each time. Pick one the 3 neighbours do not use (the covers skill, step 2).
{
  const bySlug = new Map(data.covers.map((c) => [c.slug, c]));
  const grid = listing.map((p) => bySlug.get(p.slug)).filter(Boolean);
  for (let i = 1; i < grid.length; i++) {
    if (grid[i].layout === grid[i - 1].layout) problems.push(`${grid[i].slug}: same layout (${grid[i].layout}) as its grid neighbour ${grid[i - 1].slug}`);
    if (grid[i].ground === grid[i - 1].ground) problems.push(`${grid[i].slug}: same photograph (${grid[i].ground}) as its grid neighbour ${grid[i - 1].slug}`);
  }
}
if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
if (dry) { console.log(`${data.covers.length} cover entries OK`); process.exit(0); }

const engine = await launch();
let n = 0;
try {
  for (const c of data.covers) {
    if (only.size && !only.has(c.slug)) continue;
    const html = coverHtml({ ...BRAND_CFG, base: ground(c) }, {
      hook: c.hook, tag: c.tag, tagIconSvg: iconSvg(c.icon), layout: c.layout, number: c.number,
      badge: [c.badge, c.float && `${c.float.title} \u00b7 ${c.float.text}`].filter(Boolean).join('\n'),
      glow: '#100826', screens: [screen(c), ...(c.layout === 'fan' ? fanWallpapers(c).map((w) => screen(c, w)) : [])],
    }).replace('class="stage', `class="stage ${c.layout}`);
    const { jpg, fit } = await engine.render(html);
    n++;
    if (outDir) {
      writeFileSync(join(outDir, `${c.slug}.jpg`), jpg);
      console.log(`${c.slug}  hook ${fit.hook}px  ayah ${fit.screens[0]}px  ${(jpg.length / 1024).toFixed(0)} KB`);
      continue;
    }
    writeFileSync(join(root, 'public', c.file), jpg);
    // post meta.image (+ alt) and the listing thumbnail; field-scoped text edits keep the files' formatting
    const pp = postPath(c.slug);
    let postSrc = readFileSync(pp, 'utf-8');
    const old = JSON.parse(postSrc).meta.image;
    postSrc = postSrc.replace(/^(\s*)"image": "[^"\n]*"/m, (_, ind) => `${ind}"image": ${JSON.stringify(c.file)}`);
    if (/"imageAlt": "[^"\n]*"/.test(postSrc)) postSrc = postSrc.replace(/"imageAlt": "[^"\n]*"/, `"imageAlt": ${JSON.stringify(c.alt)}`);
    JSON.parse(postSrc);
    writeFileSync(pp, postSrc);
    const at = listingSrc.indexOf(`"slug": ${JSON.stringify(c.slug)}`);
    if (at >= 0) {
      const end = listingSrc.indexOf('\n  }', at);
      const seg = listingSrc.slice(at, end).replace(/"thumbnail": "[^"\n]*"/, `"thumbnail": ${JSON.stringify(c.file)}`);
      listingSrc = listingSrc.slice(0, at) + seg + listingSrc.slice(end);
      const e = listing.find((p) => p.slug === c.slug);
      if (e) e.thumbnail = c.file;
    }
    if (old && old !== c.file && old.startsWith('/blog-thumbnails/') && !listing.some((p) => p.thumbnail === old)) {
      const base = old.replace(/^\/blog-thumbnails\//, '').replace(/\.jpg$/, '');
      for (const f of readdirSync(join(root, 'public/blog-thumbnails'))) {
        if (f === `${base}.jpg` || new RegExp(`^${base.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}-\\d+\\.(webp|avif)$`).test(f)) rmSync(join(root, 'public/blog-thumbnails', f));
      }
    }
    console.log(`${c.slug}  Quran ${c.ayah.key}  hook ${fit.hook}px  ayah ${fit.screens[0]}px  ${(jpg.length / 1024).toFixed(0)} KB`);
  }
} finally {
  engine.close();
}
if (!outDir) {
  writeFileSync(coversPath, JSON.stringify(data, null, 2) + '\n');
  JSON.parse(listingSrc);
  writeFileSync(listingPath, listingSrc);
}
console.log(`\n${n} cover(s) rendered${outDir ? ` to ${outDir}` : ''}`);
