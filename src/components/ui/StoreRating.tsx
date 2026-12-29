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
    <svg className="h-6 w-6 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}g`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3fd0ff" /><stop offset=".5" stopColor="#1f93fb" /><stop offset="1" stopColor="#0f55dd" /></linearGradient>
        <radialGradient id={`${id}l`} cx=".28" cy="0" r=".8"><stop offset="0" stopColor="#fff" stopOpacity=".62" /><stop offset=".55" stopColor="#fff" stopOpacity=".12" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient>
        <radialGradient id={`${id}u`} cx=".7" cy="1.05" r=".6"><stop offset="0" stopColor="#6fe6ff" stopOpacity=".75" /><stop offset="1" stopColor="#6fe6ff" stopOpacity="0" /></radialGradient>
        <linearGradient id={`${id}r`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".95" /><stop offset=".38" stopColor="#fff" stopOpacity=".18" /><stop offset=".68" stopColor="#fff" stopOpacity=".12" /><stop offset="1" stopColor="#fff" stopOpacity=".8" /></linearGradient>
        <linearGradient id={`${id}a`} x1="0" y1="5" x2="0" y2="18" gradientUnits="userSpaceOnUse"><stop offset="0" stopColor="#fff" /><stop offset="1" stopColor="#d9efff" /></linearGradient>
      </defs>
      <rect width="24" height="24" rx="6.6" fill={`url(#${id}g)`} />
      <rect width="24" height="24" rx="6.6" fill={`url(#${id}u)`} />
      <rect width="24" height="24" rx="6.6" fill={`url(#${id}l)`} />
      <path transform="translate(0 .75)" d="M10.8 6.3 16.9 17.2M13.2 6.3 9 13.8M7.9 15.8l-.7 1.3M5.3 14.4h7.4M15.6 14.4h3.1" stroke="#0a3fae" strokeOpacity=".38" strokeWidth="2" strokeLinecap="round" fill="none" />
      <path d="M10.8 6.3 16.9 17.2M13.2 6.3 9 13.8M7.9 15.8l-.7 1.3M5.3 14.4h7.4M15.6 14.4h3.1" stroke={`url(#${id}a)`} strokeWidth="1.9" strokeLinecap="round" fill="none" />
      <rect x=".45" y=".45" width="23.1" height="23.1" rx="6.15" fill="none" stroke={`url(#${id}r)`} strokeWidth=".9" />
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
