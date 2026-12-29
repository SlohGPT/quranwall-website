import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import ramadan from '../data/homeRamadan.json';
import { fill } from '../i18n/format';
import { appData } from './app/data';
import { lookSrc } from './app/LockWall';
import PhotoPhone from './home/PhotoPhone';
import Reveal from './ui/Reveal';
import { Ground, RamadanPhone } from './PcScenes';

const ayah = appData('en').ayah(ramadan.ayah);

/**
 * Seasonal card, English home page only: the first day's ayah of the app's Ramadan 2027 list on a drawn iPhone, over the
 * app's own photograph "Crescent and Palm". Words in src/data/homeRamadan.json; the details are in the guide.
 */
export default function RamadanCard() {
  return (
    <section aria-labelledby="ramadan-lock-screen" className="wide bg-surface pb-20 sm:pb-28 lg:pb-36">
      <div className="container-main">
        <Reveal className="scene">
          <div className="s-ram relative overflow-hidden rounded-[28px] border border-white/[0.08] bg-[#262a45] lg:grid lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:items-center">
            <Ground name="ramadan" />
            <picture className="on-phone absolute inset-0">
              <source media="(min-width: 1024px)" srcSet="/app/looks/ramadan-night-wide.webp" width={1320} height={760} />
              <img src="/app/looks/ramadan-night.webp" alt="" width={740} height={1430} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover object-top" />
            </picture>
            <div aria-hidden="true" className="on-phone absolute inset-0 bg-surface/30" />
            <div className="ram-text move relative px-6 pt-9 sm:px-12 sm:pt-14 lg:py-20 lg:pl-20">
              <p className="eyebrow text-xs font-semibold uppercase tracking-[0.2em] text-brand-light sm:text-[13px]">{ramadan.eyebrow}</p>
              <h2 id="ramadan-lock-screen" className="mt-4 text-[2rem] font-bold leading-[1.08] tracking-tight text-white sm:text-5xl">
                <span className="block">{ramadan.title}</span>{' '}
                <span className="block text-white/65">{ramadan.muted}</span>
              </h2>
              <div className="lead mt-4 max-w-md text-base leading-relaxed text-white/80 sm:mt-5 sm:text-lg">
                {ramadan.lines.map((line) => <p key={line} className="[text-wrap:balance]">{line}</p>)}
              </div>
              <Link to={ramadan.href} className="group mt-5 inline-flex min-h-[44px] items-center gap-2 font-semibold text-brand-light hover:text-white focus-visible:rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">
                {ramadan.linkText}
                <ArrowRight size={18} aria-hidden="true" className="transition-transform duration-200 group-hover:translate-x-0.5 motion-reduce:transform-none" />
              </Link>
            </div>
            <div role="img" aria-label={fill(ramadan.phoneLabel, { reference: ayah.ref })} className="ram-phone move relative mx-auto mt-6 h-[29.5rem] w-[19rem] sm:h-[31.5rem] sm:w-[20.5rem] lg:mb-0 lg:mt-14 lg:h-[31.5rem] lg:w-[20.5rem]">
              <RamadanPhone ayah={ayah} />
              <div className="on-phone"><PhotoPhone src={lookSrc(29)} ayah={ayah} size={27.5} /></div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
