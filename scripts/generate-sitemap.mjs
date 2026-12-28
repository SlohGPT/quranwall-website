/**
 * Builds public/sitemap.xml from the blog post registry + pillar list.
 * Runs before `vite build` so the static asset is up to date with the latest posts.
 */
import { readFileSync, writeFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
import { localizedRoutes, pageIdOfDefaultPath, sitemapAlternates } from './i18n-lib.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');

const SITE = 'https://quranwall.com';
const today = new Date().toISOString().slice(0, 10);

// Real last-edit dates per route. Bump when content materially changes —
// Google ignores `lastmod` that always equals "today".
const STATIC_ROUTES = [
  { path: '/', lastmod: '2026-12-28', changefreq: 'weekly', priority: '1.0' },
  { path: '/features', lastmod: '2026-12-28', changefreq: 'monthly', priority: '0.8' },
  { path: '/support', lastmod: '2026-12-28', changefreq: 'monthly', priority: '0.5' },
  { path: '/blog', lastmod: '2026-11-17', changefreq: 'weekly', priority: '0.9' },
  { path: '/random-quran-verse', lastmod: '2026-12-03', changefreq: 'monthly', priority: '0.8' },
  { path: '/ayah-of-the-day', lastmod: '2026-12-19', changefreq: 'monthly', priority: '0.7' },
  { path: '/daily-ayah-lock-screen', lastmod: '2026-12-28', changefreq: 'monthly', priority: '0.8' },
  { path: '/support/set-up', lastmod: '2026-12-28', changefreq: 'monthly', priority: '0.6' },
  { path: '/support/ayah-not-showing', lastmod: '2026-12-28', changefreq: 'monthly', priority: '0.6' },
  { path: '/wallpapers', lastmod: '2026-12-19', changefreq: 'weekly', priority: '0.8' },
  { path: '/about/karol-billik', lastmod: '2026-11-17', changefreq: 'monthly', priority: '0.5' },
  { path: '/privacy-policy', lastmod: '2026-11-16', changefreq: 'monthly', priority: '0.3' },
  { path: '/terms-of-use', lastmod: '2026-11-16', changefreq: 'monthly', priority: '0.3' },
  { path: '/eula', lastmod: '2026-11-16', changefreq: 'monthly', priority: '0.3' },
];

const pillarsData = JSON.parse(
  readFileSync(join(root, 'src/data/pillars.json'), 'utf-8')
);

// Add pillar slugs back here once pillars.json is populated. Empty at launch.
const PILLARS = [];

const comparisons = JSON.parse(
  readFileSync(join(root, 'src/data/comparisons.json'), 'utf-8')
);

const posts = JSON.parse(
  readFileSync(join(root, 'src/data/blogPosts.json'), 'utf-8')
).filter((p) => p.isPublished !== false);

// Wallpaper library (src/data/wallpapers.json, docs/journal/17): one URL per page, with an image entry for every full-size
// picture of it (Google Images reads the image sitemap extension). Titles and captions are the page's own copy.
const wallpaperData = JSON.parse(readFileSync(join(root, 'src/data/wallpapers.json'), 'utf-8'));
const wallpaperImages = JSON.parse(readFileSync(join(root, 'src/data/wallpaperImages.json'), 'utf-8'));
const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
function wallpaperBlock(w) {
  const imgs = wallpaperImages.pages[w.slug] || [];
  const images = imgs
    .map(
      (i) => `
    <image:image>
      <image:loc>${SITE}/${wallpaperImages.dir}/${esc(i.file)}</image:loc>
      <image:title>${esc(w.name)} iPhone wallpaper</image:title>
      <image:caption>${esc(`${w.name}: ${i.says}, on ${i.look}`)}</image:caption>
    </image:image>`,
    )
    .join('');
  return `  <url>
    <loc>${SITE}/wallpapers/${w.slug}</loc>
    <lastmod>${w.lastmod}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.7</priority>${images}
  </url>`;
}

// hreflang in the sitemap: every URL of a page with live language twins lists all twins + x-default
// (src/data/i18n/routes.json). A page without live twins gets none, exactly like its HTML head.
function urlBlock(loc, lastmod, changefreq, priority, pageId = pageIdOfDefaultPath(loc)) {
  const alternates = pageId ? sitemapAlternates(pageId) : '';
  return `  <url>
    <loc>${SITE}${loc}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>${changefreq}</changefreq>
    <priority>${priority}</priority>${alternates}
  </url>`;
}

// Translated pages (live languages only). lastmod is the real date in routes.json, never "today".
const localized = localizedRoutes();
const LOCAL_PRIORITY = { home: '0.8', verse: '0.7', generator: '0.7', guide: '0.6' };
for (const r of localized) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(r.lastmod || ''))) {
    console.error(`generate-sitemap: page "${r.id}" has no lastmod date in src/data/i18n/routes.json`);
    process.exit(1);
  }
}

const blocks = [
  ...STATIC_ROUTES.map((r) => urlBlock(r.path, r.lastmod, r.changefreq, r.priority)),
  ...PILLARS.map((p) => {
    const pillar = pillarsData[p] || {};
    const lastmod = pillar.dateModified || pillar.datePublished || today;
    return urlBlock(`/${p}`, lastmod, 'monthly', '0.9');
  }),
  ...Object.values(comparisons).map((c) => {
    const lastmod = c.dateModified || c.datePublished || today;
    return urlBlock(`/${c.slug}`, lastmod, 'monthly', '0.8');
  }),
  ...posts.map((p) => {
    const modified = p.dateModified || p.datePublished || '';
    const lastmod = modified.slice(0, 10) || today;
    return urlBlock(`/blog/${p.slug}`, lastmod, 'monthly', '0.7');
  }),
  ...wallpaperData.pages.map(wallpaperBlock),
  // Translated pages, after all English URLs.
  ...localized.map((r) => urlBlock(r.path, r.lastmod, 'monthly', LOCAL_PRIORITY[r.type] ?? '0.6', r.id)),
];

const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"${localized.length > 0 ? ' xmlns:xhtml="http://www.w3.org/1999/xhtml"' : ''}>
${blocks.join('\n')}
</urlset>
`;

const out = join(root, 'public/sitemap.xml');
writeFileSync(out, xml);
console.log(`Sitemap written: ${out} (${STATIC_ROUTES.length} static + ${PILLARS.length} pillars + ${posts.length} posts + ${wallpaperData.pages.length} wallpapers + ${localized.length} translated)`);
