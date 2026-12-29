import { useId } from 'react';

export type WallpaperVariant = 'night' | 'emerald' | 'dusk' | 'photo';

// Deterministic star field (same on server and client, so hydration matches). iOS writes date and clock over the upper part
// and the ayah stands under them: no star there, the sky fills up from `from` down to `to`, faint at first.
function makeStars(seed: number, count: number, from: number, to: number) {
  let s = seed;
  const rand = () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return Array.from({ length: count }, () => {
    const down = rand();
    return {
      x: Math.round(rand() * 3900) / 10,
      y: Math.round((from + down * (to - from)) * 10) / 10,
      r: Math.round((0.3 + rand() ** 3 * 0.8) * 100) / 100,
      o: Math.round((0.2 + rand() * 0.6) * Math.min(1, 0.25 + down * 3) * 100) / 100,
    };
  });
}

const NIGHT_STARS = makeStars(94, 46, 486, 690);
const DUSK_STARS = makeStars(61, 14, 486, 600);

const BASE_PROPS = {
  viewBox: '0 0 390 844',
  preserveAspectRatio: 'xMidYMax slice',
  className: 'absolute inset-0 h-full w-full',
  'aria-hidden': true,
  focusable: false,
} as const;

/** A pointed dome on a low drum, with its finial: `x` its middle, `y` its foot, `r` half its width. */
const dome = (x: number, y: number, r: number) => {
  const p = (dx: number, dy: number) => `${(x + dx * r).toFixed(1)} ${(y - dy * r).toFixed(1)}`;
  return `M${p(-1, 0)}C${p(-1.1, 0.42)} ${p(-0.92, 0.78)} ${p(-0.56, 1.02)}C${p(-0.3, 1.18)} ${p(-0.08, 1.26)} ${p(0, 1.46)}C${p(0.08, 1.26)} ${p(0.3, 1.18)} ${p(0.56, 1.02)}C${p(0.92, 0.78)} ${p(1.1, 0.42)} ${p(1, 0)}Z`;
};

/** A minaret: `x` its middle, `y` the tip of the cap, `w` the width of the shaft. */
const minaret = (x: number, y: number, w: number) => {
  const h = w / 2;
  const cap = w * 2.6;
  return `M${x} ${y}C${x + h * 0.3} ${y + cap * 0.5} ${x + h} ${y + cap * 0.6} ${x + h} ${y + cap}V${y + cap + w * 2.6}H${x + w}V${y + cap + w * 3.1}H${x + h * 1.15}V846H${x - h * 1.15}V${y + cap + w * 3.1}H${x - w}V${y + cap + w * 2.6}H${x - h}V${y + cap}C${x - h} ${y + cap * 0.6} ${x - h * 0.3} ${y + cap * 0.5} ${x} ${y}Z`;
};

const FAR = [dome(108, 792, 44), dome(282, 792, 44), dome(8, 800, 34), dome(382, 800, 34), minaret(150, 700, 5), minaret(240, 700, 5), 'M0 790H390V846H0Z'].join('');
const NEAR = [
  dome(195, 772, 58), 'M133 771H257V800H133Z', dome(98, 794, 30), dome(292, 794, 30), minaret(38, 676, 9), minaret(352, 676, 9),
  'M62 793H328V846H62ZM0 812H390V846H0Z',
].join('');

function Night({ id, moon = true }: { id: string; moon?: boolean }) {
  return (
    <svg {...BASE_PROPS}>
      <defs>
        <linearGradient id={`${id}sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#090731" />
          <stop offset="0.45" stopColor="#16104a" />
          <stop offset="0.8" stopColor="#2a1b68" />
          <stop offset="1" stopColor="#3b2a83" />
        </linearGradient>
        <radialGradient id={`${id}moon`} cx="312" cy="588" r="120" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#f3dfa0" stopOpacity="0.26" />
          <stop offset="0.45" stopColor="#c9a8ff" stopOpacity="0.08" />
          <stop offset="1" stopColor="#c9a8ff" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${id}hor`} cx="195" cy="780" r="330" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#8a66d0" stopOpacity="0.5" />
          <stop offset="1" stopColor="#7a56c0" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}far`} x1="0" y1="700" x2="0" y2="844" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#32236f" />
          <stop offset="1" stopColor="#1d1450" />
        </linearGradient>
        <linearGradient id={`${id}near`} x1="0" y1="676" x2="0" y2="844" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#120d38" />
          <stop offset="1" stopColor="#05041c" />
        </linearGradient>
      </defs>
      <rect width="390" height="844" fill={`url(#${id}sky)`} />
      <rect width="390" height="844" fill={`url(#${id}hor)`} />
      {NIGHT_STARS.map((st, i) => (
        <circle key={i} cx={st.x} cy={st.y} r={st.r} fill="#fff" opacity={st.o} />
      ))}
      {moon && <circle cx="312" cy="588" r="120" fill={`url(#${id}moon)`} />}
      {/* the crescent is one shape, not a disc with a bite of sky */}
      {moon && <path d="M305 570.500A19 19 0 1 0 330.500 594A15.500 15.500 0 0 1 305 570.500Z" fill="#f3e4b0" opacity="0.9" />}
      {/* the skyline: a far row in the haze, then the mosque, each one shape in one colour run, so no edge shows inside */}
      <path d={FAR} fill={`url(#${id}far)`} />
      <path d={NEAR} fill={`url(#${id}near)`} />
      <path d="M195 688V672" stroke="#120d38" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

function Emerald({ id }: { id: string }) {
  return (
    <svg {...BASE_PROPS}>
      <defs>
        <linearGradient id={`${id}bg`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#031f19" />
          <stop offset="0.5" stopColor="#07493a" />
          <stop offset="1" stopColor="#042a22" />
        </linearGradient>
        <radialGradient id={`${id}lit`} cx="195" cy="210" r="380" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#2a9a73" stopOpacity="0.42" />
          <stop offset="1" stopColor="#2a9a73" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${id}vig`} cx="195" cy="420" r="520" gradientUnits="userSpaceOnUse">
          <stop offset="0.55" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.5" />
        </radialGradient>
        <pattern id={`${id}khatam`} width="60" height="60" patternUnits="userSpaceOnUse">
          <g fill="none" stroke="#e8fff4" strokeWidth="0.8" opacity="0.09">
            <rect x="15" y="15" width="30" height="30" />
            <rect x="15" y="15" width="30" height="30" transform="rotate(45 30 30)" />
          </g>
        </pattern>
      </defs>
      <rect width="390" height="844" fill={`url(#${id}bg)`} />
      <rect width="390" height="844" fill={`url(#${id}khatam)`} />
      <rect width="390" height="844" fill={`url(#${id}lit)`} />
      <rect width="390" height="844" fill={`url(#${id}vig)`} />
    </svg>
  );
}

function Dusk({ id }: { id: string }) {
  return (
    <svg {...BASE_PROPS}>
      <defs>
        <linearGradient id={`${id}sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1b0f3b" />
          <stop offset="0.4" stopColor="#3b1c5e" />
          <stop offset="0.64" stopColor="#7c3466" />
          <stop offset="0.8" stopColor="#cf6a50" />
          <stop offset="0.92" stopColor="#f2a54a" />
          <stop offset="1" stopColor="#f6c06a" />
        </linearGradient>
        <radialGradient id={`${id}sun`} cx="250" cy="705" r="220" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#ffd488" stopOpacity="0.75" />
          <stop offset="1" stopColor="#ffd488" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="390" height="844" fill={`url(#${id}sky)`} />
      {DUSK_STARS.map((st, i) => (
        <circle key={i} cx={st.x} cy={st.y} r={st.r} fill="#fff" opacity={st.o * 0.7} />
      ))}
      <rect width="390" height="844" fill={`url(#${id}sun)`} />
      <path d="M0 704 C70 668 150 696 235 670 C300 650 350 674 390 662 L390 844 L0 844 Z" fill="#4a2154" />
      <path d="M0 762 C70 732 150 772 232 746 C312 722 352 748 390 738 L390 844 L0 844 Z" fill="#2b1239" />
      <path d="M0 812 C90 790 172 820 262 802 C322 790 362 802 390 797 L390 844 L0 844 Z" fill="#170a25" />
    </svg>
  );
}

// A sample landscape that stands in for "your own photo" in the customiser demo.
function Photo({ id }: { id: string }) {
  return (
    <svg {...BASE_PROPS}>
      <defs>
        <linearGradient id={`${id}sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0e2a40" />
          <stop offset="0.45" stopColor="#2c5b74" />
          <stop offset="0.72" stopColor="#d7977a" />
          <stop offset="0.8" stopColor="#f0c08a" />
          <stop offset="1" stopColor="#1d3b4a" />
        </linearGradient>
        <linearGradient id={`${id}lake`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#c98b74" stopOpacity="0.9" />
          <stop offset="1" stopColor="#10283a" />
        </linearGradient>
      </defs>
      <rect width="390" height="844" fill={`url(#${id}sky)`} />
      <path d="M0 640 L70 590 L120 626 L190 548 L260 618 L310 580 L390 640 L390 700 L0 700 Z" fill="#35586a" opacity="0.85" />
      <path d="M0 676 L60 640 L140 676 L220 620 L300 670 L390 632 L390 710 L0 710 Z" fill="#1f3d4f" />
      <rect y="700" width="390" height="144" fill={`url(#${id}lake)`} />
      <path d="M0 700 L390 700" stroke="#f3cf9a" strokeOpacity="0.5" strokeWidth="1" />
    </svg>
  );
}

/**
 * Original CSS/SVG phone wallpapers (no photos). Fills its positioned parent and is
 * dark enough for white text in the middle of the frame.
 */
export default function Wallpaper({ variant, className = '', moon = true }: { variant: WallpaperVariant; className?: string; moon?: boolean }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '') + variant;
  return (
    <div className={`absolute inset-0 overflow-hidden ${className}`} aria-hidden="true">
      {variant === 'night' && <Night id={id} moon={moon} />}
      {variant === 'emerald' && <Emerald id={id} />}
      {variant === 'dusk' && <Dusk id={id} />}
      {variant === 'photo' && <Photo id={id} />}
      {/* a breath of grain: a dark colour run over 2,600 screen pixels has only some 80 steps, which show as bands without it */}
      <span className="absolute inset-0" style={{ background: 'url(/assets/phone-grain.png) 0 0/64px' }} />
    </div>
  );
}
