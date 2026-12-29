import AppStoreButton from './AppStoreButton';
import Reveal from './ui/Reveal';
import Line from './ui/Lines';
import StarPattern from './ui/StarPattern';
import { CAMPAIGNS } from '../lib/app-store';
import en from '../data/i18n/en/home.json';
import { splitAt } from '../i18n/format';
import { useAppStoreUrl, useCopy } from '../i18n/LangContext';
import { useDownloads } from './copyVars';

// Designed composition instead of a stock photo: the app icon with a gold halo over the star lattice.
export default function FinalCTA() {
  const t = useCopy('home', en).finalCta;
  const store = useAppStoreUrl();
  const downloads = useDownloads();
  const [joinBefore, joinAfter] = splitAt(t.join, 'downloads');
  return (
    <section data-hides-sticky className="section-space bg-surface">
      <div className="container-main">
        <Reveal variant="light">
          <div className="relative overflow-hidden rounded-[2rem] border border-brand/25 bg-gradient-to-b from-surface-elevated via-[#241748] to-surface shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
            <StarPattern opacity={0.04} />
            <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-0 h-[28rem] w-[44rem] max-w-none -translate-x-1/2 -translate-y-1/4 rounded-full bg-[radial-gradient(closest-side,rgba(217,185,104,0.22),transparent)]" />
            <div aria-hidden="true" className="absolute inset-x-12 top-0 h-px bg-gradient-to-r from-transparent via-brand/60 to-transparent" />

            <div className="relative flex flex-col items-center px-6 py-16 text-center sm:px-12 sm:py-24 lg:py-28">
              {/* app icon with halo */}
              <div className="relative mb-10 flex h-24 w-24 items-center justify-center sm:h-28 sm:w-28">
                <div aria-hidden="true" className="absolute -inset-10 rounded-full bg-[radial-gradient(closest-side,rgba(217,185,104,0.45),transparent)]" />
                <div aria-hidden="true" className="absolute -inset-5 rounded-full border border-brand/25" />
                <div aria-hidden="true" className="absolute -inset-10 rounded-full border border-brand/10" />
                <img
                  src="/icon-app-224.webp"
                  alt={t.iconAlt}
                  width={224}
                  height={224}
                  className="relative h-full w-full rounded-[22%] shadow-[0_12px_40px_rgba(0,0,0,0.45),0_0_0_1px_rgba(217,185,104,0.35)]"
                  loading="lazy"
                  decoding="async"
                />
              </div>

              <h2 className="mb-6 max-w-2xl text-4xl font-bold leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-6xl">
                <Line n={2}>{t.titleLine1}</Line>
                {' '}
                <Line n={3} className="text-white/40">{t.titleLine2}</Line>
              </h2>
              <p className="mb-9 max-w-xl text-base leading-relaxed text-white/60 sm:text-lg">
                {t.sub}
              </p>

              <AppStoreButton href={store(CAMPAIGNS.home)} size="lg" />

              <p className="mt-8 text-sm text-white/60">
                {joinBefore}<span className="font-semibold text-white">{downloads}</span>{joinAfter}
              </p>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
