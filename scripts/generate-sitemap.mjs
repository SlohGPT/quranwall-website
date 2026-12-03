/**
 * Builds public/sitemap.xml from the blog post registry + pillar list.
 * Runs before `vite build` so the static asset is up to date with the latest posts.
 */
import { readFileSync, writeFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');

const SITE = 'https://quranwall.com';
const today = new Date().toISOString().slice(0, 10);

// Real last-edit dates per route. Bump when content materially changes —
// Google ignores `lastmod` that always equals "today".
const STATIC_ROUTES = [
  { path: '/', lastmod: '2026-11-20', changefreq: 'weekly', priority: '1.0' },
  { path: '/features', lastmod: '2026-12-01', changefreq: 'monthly', priority: '0.8' },
  { path: '/support', lastmod: '2026-11-16', changefreq: 'monthly', priority: '0.5' },
  { path: '/blog', lastmod: '2026-11-17', changefreq: 'weekly', priority: '0.9' },
  { path: '/random-quran-verse', lastmod: '2026-12-03', changefreq: 'monthly', priority: '0.8' },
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

function urlBlock(loc, lastmod, changefreq, priority) {
  return `  <url>
    <loc>${SITE}${loc}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>${changefreq}</changefreq>
    <priority>${priority}</priority>
  </url>`;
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
];

const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${blocks.join('\n')}
</urlset>
`;

const out = join(root, 'public/sitemap.xml');
writeFileSync(out, xml);
console.log(`Sitemap written: ${out} (${STATIC_ROUTES.length} static + ${PILLARS.length} pillars + ${posts.length} posts)`);
