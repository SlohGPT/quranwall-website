import { useRef, useEffect, useState } from 'react';
import { skipMotion, whenNear } from '../lib/reveal';
import Reveal from './ui/Reveal';
import StarPattern from './ui/StarPattern';
import Icon, { type IconName } from './visuals/icons';
import en from '../data/i18n/en/home.json';
import { useCopy, useNumberFormat } from '../i18n/LangContext';
import { localNumber, type NumberFormat } from '../i18n/format';

// NOTE: these numbers ship in the static/SSR HTML that crawlers and AI engines
// read, so they must be true and consistent with the rest of the site
// (Hero + FinalCTA both say "1,000+"). Update them all together when the real
// figures change. No App Store rating stat here yet — add one back (and the
// aggregateRating in index.html) only once there's a genuine public rating.
// The labels and suffixes are in src/data/i18n/<lang>/home.json (socialProof.stats), in this order.
const stats: { value: number; icon: IconName }[] = [
  { value: 92, icon: 'highlight' },
  { value: 1000, icon: 'users' },
  { value: 114, icon: 'book' },
];

// numberFormat is undefined on English pages: they keep toLocaleString('en-US').
function formatCount(n: number, decimals: number, suffix: string, numberFormat?: NumberFormat) {
  if (numberFormat) return localNumber(decimals === 0 ? Math.floor(n) : n, decimals, numberFormat) + suffix;
  if (decimals === 0 && n >= 1000) {
    return Math.floor(n).toLocaleString('en-US') + suffix;
  }
  return n.toFixed(decimals) + suffix;
}

function Counter({ value, suffix = '', decimals = 0 }: { value: number; suffix?: string; decimals?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const numberFormat = useNumberFormat();
  const final = formatCount(value, decimals, suffix, numberFormat);
  // Render the FINAL value ("92%" / "1,000+" / "114") in SSR so crawlers and
  // AI bots that don't execute JS read the real numbers, not "0.0". The
  // count-up runs on the client only for counters that are still below the viewport
  // (never one that is already on screen, never with reduced motion, a #hash or a
  // back/forward restore), and it starts as soon as the number is within 15 % of the viewport
  // bottom (shared observer, lib/reveal.ts), so it is already moving when it scrolls into view.
  // React-state-based update means React tracks the text changes (no direct DOM mutation, no drift).
  const [display, setDisplay] = useState(final);

  useEffect(() => {
    const el = ref.current;
    if (!el || skipMotion() || el.getBoundingClientRect().top < window.innerHeight) return;
    let raf = 0;
    setDisplay(formatCount(0, decimals, suffix, numberFormat));
    const cancel = whenNear(el, () => {
      // rAF tween 0 -> value over 1.1 s with an ease-out curve.
      const duration = 1100;
      const start = performance.now();
      const tick = (now: number) => {
        const t = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - t, 4);
        setDisplay(t < 1 ? formatCount(value * eased, decimals, suffix, numberFormat) : final);
        if (t < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    });
    return () => {
      cancel();
      cancelAnimationFrame(raf);
      setDisplay(final);
    };
  }, [value, decimals, suffix, final, numberFormat]);

  // .qa-count reserves the width of the final text (index.css), so the line never jitters while it counts.
  return (
    <span className="qa-count" data-final={final}>
      <span ref={ref}>{display}</span>
    </span>
  );
}

export default function SocialProof() {
  const t = useCopy('home', en).socialProof;
  return (
    <section aria-label={t.label} className="relative overflow-hidden bg-surface py-16 sm:py-20">
      <div className="container-main">
        <Reveal>
          <div className="relative">
            {/* hairlines top and bottom frame the band */}
            <div aria-hidden="true" className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-brand/40 to-transparent" />
            <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-white/15 to-transparent" />
            <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2 h-64 w-[min(90%,48rem)] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(217,185,104,0.10),transparent)]" />
            <StarPattern opacity={0.03} />

            <dl className="relative grid divide-y divide-white/10 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
              {stats.map((stat, i) => (
                <div key={t.stats[i].label} className="flex flex-col-reverse items-center justify-end px-6 py-10 text-center sm:py-14 lg:py-16">
                  <dt className="mt-3 max-w-[16rem] text-sm font-medium leading-snug text-white/60 sm:text-base">
                    {t.stats[i].label}
                  </dt>
                  <dd className="bg-gradient-to-b from-brand-light to-brand bg-clip-text text-6xl font-bold leading-none tracking-tight text-transparent sm:text-5xl lg:text-7xl">
                    <Counter value={stat.value} suffix={t.stats[i].suffix} />
                  </dd>
                  {/* flex-col-reverse: last in the DOM, first on screen. A pointed-arch badge, fixed 48x56 box. */}
                  <span aria-hidden="true" className="mb-5 flex h-14 w-12 items-center justify-center rounded-t-full border border-brand/35 bg-brand/[0.08] text-brand">
                    <Icon name={stat.icon} className="h-6 w-6" />
                  </span>
                </div>
              ))}
            </dl>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
