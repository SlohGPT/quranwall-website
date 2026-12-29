import table from '../data/article-pictures.json';
import type { PhonePicture } from '../components/article/scenes';

/** What stands under one heading. */
export interface HeadingPictures {
  /** a phone beside the steps, or beside the rows of the list */
  steps?: PhonePicture;
  list?: PhonePicture;
  /** the photograph behind that phone; without it the violet of the app */
  on?: string;
  /** the wallpaper of that phone, when it is not the first of `walls` */
  wall?: string;
  /** a photograph in an arch beside the list */
  niche?: string;
  /** a photograph from edge to edge before the heading */
  view?: string;
}

/** The pictures of an article (src/data/article-pictures.json): which photographs, and where a phone or a niche stands. */
export interface ArticlePictures {
  /** Wallpapers of the drawn iPhones: first the one beside steps, then the one with the ayah. */
  walls: string[];
  /** The photograph behind the ayah of the post, or the wide view of a post without one. */
  ground: string;
  /** By the id of the heading, or "#3" for the third H2. */
  under: Record<string, HeadingPictures>;
}

const TABLE = table as unknown as Record<string, Partial<ArticlePictures>>;
const WALLS = ['dunes-moon', 'minarets', 'sunset', 'dusk', 'sky'];
const GROUNDS = ['arches-night', 'hall', 'istanbul', 'domes', 'fire-dunes', 'medina'];

/** Photographs with a light middle: words on them are dark. */
export const LIGHT = ['arcade', 'dawn', 'sand'];

export function articlePictures(slug: string): ArticlePictures {
  const n = [...slug].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  return { walls: [WALLS[n % 5], WALLS[(n + 2) % 5]], ground: GROUNDS[n % 6], under: {}, ...TABLE[slug] };
}
