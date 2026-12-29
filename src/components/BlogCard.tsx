import { Link } from 'react-router-dom';
import type { BlogPostListing } from '../types/blog';
import { CLUSTER_LABEL } from '../lib/clusters';
import ResponsiveImage from './ResponsiveImage';

interface Props {
  post: BlogPostListing;
  /** Above the fold: load the cover eagerly. */
  eager?: boolean;
  /** The single LCP candidate on the page: eager plus fetchpriority high. */
  priority?: boolean;
  /** From 744 px up: a whole row, the cover beside the words. */
  large?: boolean;
  /** One of only two cards of a topic: half a row each. */
  pair?: boolean;
}

/**
 * One <a> for the whole card. Phones: a compact row (112 px cover, label, title, meta, no excerpt).
 * 768 px and up: open cards, cover, title and excerpt without a box (BLOG_CSS in article/look.ts).
 */
export default function BlogCard({ post, eager = false, priority = false, large = false, pair = false }: Props) {
  return (
    <Link
      to={`/blog/${post.slug}`}
      className={`qb-card ${large ? 'qb-large' : ''} ${pair ? 'qb-half' : ''} group flex flex-row items-start gap-4 max-md:rounded-2xl max-md:border max-md:border-surface-border max-md:bg-surface-card max-md:p-2.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand`}
    >
      <div className="qb-cover w-28 shrink-0 aspect-[3/2] overflow-hidden rounded-lg bg-surface-elevated">
        <ResponsiveImage
          src={post.thumbnail}
          alt={post.title}
          sizes={large ? '(min-width: 1180px) 690px, (min-width: 768px) 55vw, 112px' : pair ? '(min-width: 1180px) 568px, (min-width: 768px) 48vw, 112px' : '(min-width: 1180px) 368px, (min-width: 768px) 31vw, 112px'}
          widths={large || pair ? [240, 480, 640, 800, 1280] : [240, 480, 640, 800]}
          loading={eager ? 'eager' : 'lazy'}
          priority={priority}
          className="w-full h-full object-cover"
        />
      </div>
      <div className="min-w-0 flex-1">
        <p className="qb-label text-[13px] font-semibold tracking-wide text-brand mb-1">
          {CLUSTER_LABEL[post.cluster] || post.cluster}
        </p>
        <h3 className="qb-title text-[17px] font-bold text-white leading-snug group-hover:text-brand transition-colors max-md:line-clamp-3">
          {post.title}
        </h3>
        <p className="qb-say max-md:hidden">
          {post.description}
        </p>
        <p className="qb-meta mt-2 text-[13px] text-white/65">
          {post.readTime} &middot; {post.date}
        </p>
      </div>
    </Link>
  );
}
