import { NEW_PHOTOS } from '../data/appGuides';

/** The new photographs in the app, as a strip that scrolls sideways on a phone and a grid from md up. Sizes are fixed, so nothing moves. */
export default function PhotoGallery() {
  return (
    <ul
      aria-label="New photographs in QuranWall"
      className="-mx-5 mt-8 flex snap-x gap-3 overflow-x-auto px-5 pb-3 md:mx-0 md:grid md:grid-cols-8 md:overflow-visible md:px-0"
    >
      {NEW_PHOTOS.map((p) => (
        <li key={p.name} className="w-28 shrink-0 snap-start md:w-auto">
          <img
            src={p.src}
            alt={`${p.name}, a photograph in QuranWall`}
            width={330}
            height={717}
            loading="lazy"
            decoding="async"
            className="h-auto w-full rounded-2xl border border-white/10"
          />
          <p className="mt-2 text-[13px] leading-snug text-white/70">{p.name}</p>
        </li>
      ))}
    </ul>
  );
}
