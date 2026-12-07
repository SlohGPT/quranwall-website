import postsRegistry from '../data/blogPosts.json';
import type { BlogPost, BlogPostListing } from '../types/blog';
import { orderedListings } from './clusters';
import { getPillar } from './pillars';

export { PILLAR_SLUGS, getPillar } from './pillars';

// One chunk per post: a post page downloads its own data, not every post on the site. scripts/prerender.mjs adds a
// modulepreload for that chunk to the post's <head>, and src/entry-server.tsx loads it before the server render.
const postLoaders = import.meta.glob<{ default: BlogPost }>('../data/posts/*.json');

const loaderBySlug: Record<string, () => Promise<{ default: BlogPost }>> = {};
for (const [path, load] of Object.entries(postLoaders)) {
  const slug = path.replace('../data/posts/', '').replace('.json', '');
  loaderBySlug[slug] = load;
}

type PostEntry =
  | { status: 'pending'; promise: Promise<void> }
  | { status: 'ready'; post: BlogPost }
  | { status: 'error'; error: unknown };

const postCache = new Map<string, PostEntry>();

function startLoad(slug: string, load: () => Promise<{ default: BlogPost }>): PostEntry {
  const promise = load().then(
    (mod) => {
      postCache.set(slug, { status: 'ready', post: mod.default ?? (mod as unknown as BlogPost) });
    },
    (error) => {
      postCache.set(slug, { status: 'error', error });
    },
  );
  const entry: PostEntry = { status: 'pending', promise };
  postCache.set(slug, entry);
  return entry;
}

/** Start loading a post's data (once). Resolves when readPost(slug) can answer without waiting; never rejects. */
export function preloadPost(slug: string): Promise<void> {
  const load = loaderBySlug[slug];
  if (!load) return Promise.resolve();
  const entry = postCache.get(slug) ?? startLoad(slug, load);
  return entry.status === 'pending' ? entry.promise : Promise.resolve();
}

export const allListings: BlogPostListing[] = (postsRegistry as BlogPostListing[])
  .filter((p) => p.isPublished !== false);

/** Thrown to keep what is on screen: React waits on it and it never settles. */
const NEVER = new Promise<never>(() => {});

/** The path this document was loaded as (client-side route changes do not alter it), or null if the browser cannot say. */
function documentPath(): string | null {
  const nav = performance.getEntriesByType?.('navigation')[0] as PerformanceNavigationTiming | undefined;
  if (!nav) return null;
  try {
    return new URL(nav.name).pathname.replace(/\/+$/, '');
  } catch {
    return null;
  }
}

/**
 * A post's data for rendering. Returns null when no such post exists. While the post's chunk is still loading it throws
 * the pending promise, so the nearest <Suspense> waits: during hydration React keeps the prerendered HTML in place, and
 * on a client-side route change the router's transition keeps the old page until the data is there.
 */
export function readPost(slug: string): BlogPost | null {
  const load = loaderBySlug[slug];
  if (!load) return null;
  const entry = postCache.get(slug) ?? startLoad(slug, load);
  if (entry.status === 'ready') return entry.post;
  if (entry.status === 'pending') throw entry.promise;

  // The chunk failed to load. On the server that is a broken build: fail the prerender loudly.
  if (typeof window === 'undefined') throw entry.error;
  // In the browser (no network, or a deploy replaced the file while this tab was open) never fetch again from here: the
  // next render would fail the same way and loop. A route change falls back to a full page load, because the prerendered
  // page holds the whole post. If this document already is that page, its server HTML stays on screen as it is.
  const path = `/blog/${slug}`;
  const loadedAs = documentPath();
  if (loadedAs !== null && loadedAs !== path) window.location.assign(path);
  throw NEVER;
}

export function getListing(slug: string): BlogPostListing | null {
  return allListings.find((p) => p.slug === slug) ?? null;
}

/**
 * Related guides: order every published post by cluster (fixed cluster order, registry order within a cluster) and take
 * the next `limit` posts after this one, wrapping around. Each post is then linked from exactly `limit` others, and a
 * post's same-cluster neighbours come first.
 */
export function getRelated(slug: string, limit = 3): BlogPostListing[] {
  const ordered = orderedListings();
  const at = ordered.findIndex((p) => p.slug === slug);
  if (at < 0) return [];
  const n = Math.min(limit, ordered.length - 1);
  return Array.from({ length: n }, (_, i) => ordered[(at + 1 + i) % ordered.length]);
}

export function getPillarFeatured(slug: string): BlogPostListing[] {
  const pillar = getPillar(slug);
  if (!pillar) return [];
  const featured = pillar.featured
    .map((s) => allListings.find((p) => p.slug === s))
    .filter((p): p is BlogPostListing => Boolean(p));
  if (featured.length >= 6) return featured.slice(0, 6);
  const extras = allListings
    .filter((p) => p.cluster === slug && !pillar.featured.includes(p.slug))
    .slice(0, 6 - featured.length);
  return [...featured, ...extras];
}

export function allSlugs(): string[] {
  return allListings.map((p) => p.slug);
}
