import { useId } from 'react';
import { Star } from 'lucide-react';
import facts from '../../data/facts.json';
import en from '../../data/i18n/en/home.json';
import { fill, localNumber } from '../../i18n/format';
import { useCopy, useNumberFormat } from '../../i18n/LangContext';

/** A blue glass App Store symbol (the same drawing as on faithwall.app). */
function AppStoreMark() {
  const id = useId();
  return (
    <svg viewBox="0 0 24 24" className="h-[22px] w-[22px] shrink-0" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}b`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2BC8FF" />
          <stop offset="1" stopColor="#1763E6" />
        </linearGradient>
        <linearGradient id={`${id}h`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".6" />
          <stop offset="1" stopColor="#fff" stopOpacity=".04" />
        </linearGradient>
      </defs>
      <rect x=".5" y=".5" width="23" height="23" rx="6.2" fill={`url(#${id}b)`} />
      <path d="M2 8.4C2 3.6 4 1.6 8.6 1.6h6.8c4.6 0 6.6 2 6.6 6.8-2.8 1.5-6.2 2.2-10 2.2S4.8 9.9 2 8.4z" fill={`url(#${id}h)`} opacity=".75" />
      <rect x=".9" y=".9" width="22.2" height="22.2" rx="5.8" fill="none" stroke="#fff" strokeOpacity=".5" strokeWidth=".8" />
      <path d="M10.8 6.3 16.9 17.2M13.2 6.3 9 13.8M7.9 15.8l-.7 1.3M5.3 14.4h7.4M15.6 14.4h3.1" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" fill="none" />
    </svg>
  );
}

/** Five stars, filled as far as the rating goes (4.5: four and a half), from the side the page reads from. */
function Stars({ value }: { value: number }) {
  return (
    <span className="flex gap-0.5" aria-hidden="true">
      {[0, 1, 2, 3, 4].map((i) => (
        <span key={i} className="relative block h-[15px] w-[15px] shrink-0">
          <Star className="h-[15px] w-[15px] fill-current text-white/25" />
          <span className="absolute inset-y-0 start-0 flex overflow-hidden" style={{ width: `${Math.round(Math.min(1, Math.max(0, value - i)) * 100)}%` }}>
            <Star className="h-[15px] w-[15px] shrink-0 fill-current text-amber-300" />
          </span>
        </span>
      ))}
    </span>
  );
}

/** "4.5 on the App Store" (all countries, facts.storeRating). Visible text only, no structured data. */
export default function StoreRating({ className = '' }: { className?: string }) {
  const t = useCopy('home', en).hero;
  const numberFormat = useNumberFormat();
  const value = Number(facts.storeRating.value);
  const rating = numberFormat ? localNumber(value, 1, numberFormat) : facts.storeRating.value;
  return (
    <p className={`flex items-center gap-2 text-sm text-white/80 ${className}`}>
      <AppStoreMark />
      <Stars value={value} />
      <span>{fill(t.rating, { rating })}</span>
    </p>
  );
}
