import table from '../data/article-pictures.json';
import type { StepsPicture } from '../components/article/scenes';

/** The pictures of an article (src/data/article-pictures.json): which photographs, and where a phone or a niche stands. */
export interface ArticlePictures {
  /** Wallpapers of the drawn iPhones: first the one beside steps, then the one with the ayah. */
  walls: string[];
  /** The photograph behind an ayah with its steps, or the wide view. */
  ground: string;
  /** By the id of the heading: a phone beside its steps, a niche beside its list. */
  under: Record<string, { steps?: StepsPicture; niche?: string }>;
}

const TABLE = table as unknown as Record<string, Partial<ArticlePictures>>;
const WALLS = ['dome', 'dunes-moon', 'rose-dunes', 'minarets', 'sunset'];

export function articlePictures(slug: string): ArticlePictures {
  const n = [...slug].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  return { walls: [WALLS[n % 5], WALLS[(n + 2) % 5]], ground: n % 2 ? 'arches-night' : 'hall', under: {}, ...TABLE[slug] };
}
