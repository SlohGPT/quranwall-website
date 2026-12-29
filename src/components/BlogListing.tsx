import BlogCard from './BlogCard';
import type { BlogPostListing } from '../types/blog';

/** The first this-many cards on a page load their cover eagerly; the very first one is the LCP candidate. */
const EAGER_CARDS = 3;

/**
 * From 744 px up the cards stand open in three columns. `lead`: the first article of the page is set large. Where the last row would
 * hold one card alone, the first of the topic takes a whole row.
 * `offset` = how many cards precede this list on the page (so the eager budget is page-wide, not per section).
 */
export default function BlogListing({ posts, offset = 0, lead = false }: { posts: BlogPostListing[]; offset?: number; lead?: boolean }) {
  if (posts.length === 0) {
    return (
      <div className="text-center py-20 text-white/65">
        <p className="text-lg">New posts coming soon.</p>
      </div>
    );
  }
  return (
    <div className="qb-grid grid grid-cols-1 gap-3">
      {posts.map((post, i) => (
        <BlogCard key={post.slug} post={post} large={i === 0 && (lead || posts.length % 3 === 1)} pair={posts.length === 2} eager={offset + i < EAGER_CARDS} priority={offset + i === 0} />
      ))}
    </div>
  );
}
