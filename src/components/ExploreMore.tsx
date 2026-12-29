import Reveal from './ui/Reveal';
import SectionHeading from './ui/SectionHeading';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import en from '../data/i18n/en/home.json';
import { useCopy, useIsLocalized } from '../i18n/LangContext';
import { Pic } from './PcScenes';

// In-body links from Home to the pages that answer the questions people ask before installing, each with one of the app's photographs.
const links = [
  { to: '/features', photo: 'prayer-hall-light' },
  { to: '/blog/quran-verse-iphone-lock-screen', photo: 'medina-blue-hour', wide: 'medina' },
  { to: '/blog/best-islamic-lock-screen-app-iphone', photo: 'quiet-courtyard', wide: 'courtyard' },
  { to: '/blog/best-muslim-app-for-iphone-2026', photo: 'the-white-dome', wide: 'white-dome' },
];

export default function ExploreMore() {
  const t = useCopy('home', en).explore;
  const localized = useIsLocalized();
  // These links go to English-only pages: a translated page does not show them.
  if (localized) return null;
  return (
    <section id="learn-more" className="s-read wide bg-surface pb-20 sm:pb-28 lg:pb-36">
      <div className="container-main">
        <SectionHeading className="read-head" align="center" eyebrow={t.eyebrow} title={t.title} />
        <Reveal className="mt-8 sm:mt-12">
          <ul className="overflow-hidden rounded-[28px] border border-white/[0.08] bg-white/[0.03] md:grid md:grid-cols-2">
            {links.map((link, i) => (
              <li key={link.to} className={`border-white/[0.08] ${i ? 'border-t' : ''} ${i === 1 ? 'md:border-t-0' : ''} ${i % 2 ? 'md:border-l' : ''}`}>
                <Link to={link.to} className="group flex h-full items-center gap-4 p-4 transition-colors hover:bg-white/[0.04] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand sm:gap-5 sm:p-5">
                  {i === 0 && <span aria-hidden="true" className="read-lead on-wide"><Pic name="arches-night" w={1689} h={1790} /></span>}
                  <picture className="contents">
                    {link.wide && <source className="hidden" media="(min-width:744px)" type="image/avif" srcSet={`/app/scenes/read-${link.wide}.avif`} />}
                    {link.wide && <source className="hidden" media="(min-width:744px)" srcSet={`/app/scenes/read-${link.wide}.webp`} />}
                    <img src={`/app/photo-${link.photo}.webp`} alt="" width={330} height={717} loading="lazy" decoding="async" className={`h-[5.5rem] w-[4.25rem] flex-none rounded-2xl object-cover ${i ? '' : 'on-phone'}`} />
                  </picture>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[17px] font-semibold leading-snug text-white [text-wrap:balance]">{t.items[i].anchor}</span>
                    <span className="mt-1 block text-sm leading-relaxed text-white/60">{t.items[i].body}</span>
                  </span>
                  <ChevronRight size={20} aria-hidden="true" className="flex-none text-white/45 transition-colors group-hover:text-brand" />
                </Link>
              </li>
            ))}
          </ul>
        </Reveal>
      </div>
    </section>
  );
}
