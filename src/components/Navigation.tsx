import { useCallback, useState, useEffect, useRef } from 'react';
import { ChevronDown } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import MobileMenu, { MenuIcon, type MenuEntry } from './MobileMenu';
import { guideNav, toolNav, type NavLink } from '../data/guideNav';
import { CAMPAIGNS } from '../lib/app-store';
import useStaticChrome from '../lib/useStaticChrome';
import ui from '../data/i18n/en/ui.json';
import { useAppStoreUrl, useCopy, useIsLocalized, usePagePath } from '../i18n/LangContext';
import { useRtl } from './copyVars';

const DESK_LINK = 'whitespace-nowrap font-semibold text-white hover:text-white/70 transition-colors duration-300 px-3 xl:px-4 py-3';

/** Desktop list: opens on hover and focus, CSS only. The panel is always rendered, so its links are in the prerendered HTML. */
function DeskGroup({ label, links, className }: { label: string; links: NavLink[]; className: string }) {
  return (
    <div className="relative group">
      <button type="button" aria-haspopup="true" className={`inline-flex items-center gap-1 ${className}`}>
        {label}
        <ChevronDown className="w-4 h-4 mt-0.5 transition-transform duration-200 group-hover:rotate-180" aria-hidden="true" />
      </button>
      <div className="absolute start-0 top-full min-w-[19rem] pt-3 opacity-0 invisible translate-y-1 transition-all duration-200 group-hover:opacity-100 group-hover:visible group-hover:translate-y-0 group-focus-within:opacity-100 group-focus-within:visible group-focus-within:translate-y-0">
        <ul className="rounded-2xl border border-white/10 bg-surface-elevated p-2 shadow-2xl shadow-black/40">
          {links.map((l) => (
            <li key={l.to}>
              <Link to={l.to} className="block rounded-xl px-4 py-3 text-base font-medium text-white/75 hover:text-white hover:bg-white/5 transition-colors">
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export default function Navigation() {
  const { nav: t, footer } = useCopy('ui', ui);
  const store = useAppStoreUrl();
  const localized = useIsLocalized();
  const pagePath = usePagePath();
  const rtl = useRtl();
  const APP_STORE_URL = store(CAMPAIGNS.nav);
  // One menu for all languages. A translated page lists only what exists in its language: the parts of its own home page, its
  // guides in the fold, its one tool as a plain row (a fold with one entry would hide it) and its questions where English has Help.
  const home = localized ? (pagePath('home') ?? '/') : '/';
  const own = (key: Parameters<typeof pagePath>[0], label: string): NavLink[] => {
    const to = pagePath(key);
    return to ? [{ label, to }] : [];
  };
  const guides = localized ? [...own('quran-wallpaper', footer.quranWallpaper), ...own('ayatul-kursi', t.ayatulKursi)] : guideNav;
  const menu: MenuEntry[] = [
    { label: t.features, to: localized ? `${home}#features` : '/features' },
    { label: t.howItWorks, to: `${home}#how-it-works` },
    ...(guides.length ? [{ id: 'guides' as const, label: t.guides, links: guides }] : []),
    ...(localized
      ? [...own('random-verse', t.randomVerse), { label: t.faq, to: `${home}#faq` }]
      : [{ id: 'tools' as const, label: 'Free tools', links: toolNav }, { label: 'Help', to: '/support' }]),
  ];
  // The words of the language pages are longer (French): their row starts at 1280 px, a step smaller; below that the button opens the list.
  const row = localized ? { flex: 'hidden xl:flex', button: 'hidden xl:inline-flex', phone: 'xl:hidden' } : { flex: 'hidden lg:flex', button: 'hidden lg:inline-flex', phone: 'lg:hidden' };
  const deskLink = `${DESK_LINK} ${localized ? 'text-base !px-3' : 'text-lg'}`;
  const [hasScrolled, setHasScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const locationKey = useLocation().key;
  const [containerSize, setContainerSize] = useState({ width: 0, height: 0 });
  const [isMobileView, setIsMobileView] = useState(false);
  // Pinch-zoomed or a short viewport: the nav stays at the document top (relative, see .chrome-pin) and never shows the floating pill.
  const isStatic = useStaticChrome();
  const containerRef = useRef<HTMLDivElement>(null);
  // Refs for direct DOM mutation of the SVG progress ring. Updating
  // strokeDashoffset via ref every animation frame is dramatically smoother
  // than re-rendering the whole Navigation component (with its SVG, gradient
  // defs, geometry calcs) on every scroll frame.
  const progressRectRef = useRef<SVGRectElement>(null);
  const perimeterRef = useRef(0);

  useEffect(() => {
    let ticking = false;
    let lastHasScrolled = false;
    const handleScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const scrollY = window.scrollY;
        const docHeight = document.documentElement.scrollHeight - window.innerHeight;
        const progress = docHeight > 0 ? scrollY / docHeight : 0;
        // Mutate the SVG ring directly, no React render, no allocation.
        const rect = progressRectRef.current;
        const perimeter = perimeterRef.current;
        if (rect && perimeter > 0) {
          rect.style.strokeDashoffset = String(perimeter * (1 - progress));
        }
        // hasScrolled only flips once (boolean), cheap to keep in state.
        const next = scrollY > 20;
        if (next !== lastHasScrolled) {
          lastHasScrolled = next;
          setHasScrolled(next);
        }
        ticking = false;
      });
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const updateSize = () => {
      if (containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        setContainerSize({ width: rect.width, height: rect.height });
      }
      setIsMobileView(window.innerWidth < 768);
    };
    updateSize();
    const onResize = () => requestAnimationFrame(updateSize);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // The floating pill (background, blur, shadow, progress ring) only exists while the nav is pinned.
  const pill = hasScrolled && !isStatic;
  const showIndicator = pill;
  const borderRadius = isMobileView ? 16 : 40;
  const strokeWidth = 2;
  const { width, height } = containerSize;

  const inset = strokeWidth / 2;
  const innerWidth = width - strokeWidth;
  const innerHeight = height - strokeWidth;
  const r = borderRadius - inset;

  const getPerimeter = () => {
    if (innerWidth <= 0 || innerHeight <= 0) return 0;
    const straightWidth = innerWidth - 2 * r;
    const straightHeight = innerHeight - 2 * r;
    const cornerCircumference = 2 * Math.PI * r;
    return 2 * straightWidth + 2 * straightHeight + cornerCircumference;
  };

  const perimeter = getPerimeter();

  // Keep perimeterRef in sync and snap the ring to the current scroll position
  // whenever the geometry changes (initial mount, window resize, mobile/desktop
  // breakpoint flip).
  useEffect(() => {
    perimeterRef.current = perimeter;
    const rect = progressRectRef.current;
    if (!rect || perimeter <= 0) return;
    const scrollY = window.scrollY;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const progress = docHeight > 0 ? scrollY / docHeight : 0;
    rect.style.strokeDasharray = String(perimeter);
    rect.style.strokeDashoffset = String(perimeter * (1 - progress));
  }, [perimeter]);

  const closeMobileMenu = useCallback(() => setIsMobileMenuOpen(false), []);
  // Going back or forward in the browser with the menu open.
  useEffect(() => setIsMobileMenuOpen(false), [locationKey]);

  return (
    <>
      {/* Zero-height sticky slot, first in the page flow: at the top the bar is part of the page, so an iOS pull-down (rubber
          band) moves it together with everything under it; once scrolled it floats at the top. Its parent must be the whole
          page and no ancestor may clip (overflow). Same as on faithwall.app. */}
      <div className="site-bar chrome-pin sticky top-0 z-50 h-0">
        <nav className="px-4 md:px-6 nav-safe-pt" style={{ willChange: 'transform' }}>
          <div className="relative mx-auto max-w-6xl lg:max-w-[calc(var(--page)+2rem)]">
            <div
              ref={containerRef}
              className="absolute inset-0 rounded-2xl md:rounded-[40px] overflow-visible"
              style={{
                // Mobile Safari composites multiple backdrop-filter layers slowly.
                // Deep violet glass, nearly solid: white words stay readable over the light scenes of the pages.
                background: pill
                  ? (isMobileView ? 'rgba(36, 24, 70, 0.96)' : 'linear-gradient(180deg, rgba(43, 28, 92, 0.96), rgba(25, 15, 56, 0.97))')
                  : 'transparent',
                backdropFilter: pill && !isMobileView ? 'blur(24px)' : 'none',
                WebkitBackdropFilter: pill && !isMobileView ? 'blur(24px)' : 'none',
                boxShadow: pill
                  ? (isMobileView ? '0 8px 32px rgba(0, 0, 0, 0.3), 0 0 0 1px rgba(255, 255, 255, 0.05) inset' : '0 10px 34px rgba(18, 8, 48, 0.34), 0 1px 0 rgba(255, 255, 255, 0.16) inset, 0 0 0 1px rgba(255, 255, 255, 0.07) inset')
                  : 'none',
                transition: 'background 0.6s cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            >
              {width > 0 && height > 0 && (
                <svg
                  className="absolute pointer-events-none"
                  style={{
                    top: 0,
                    left: 0,
                    width: width,
                    height: height,
                    overflow: 'visible',
                    opacity: showIndicator ? 1 : 0,
                    transition: 'opacity 0.4s ease',
                  }}
                  viewBox={`0 0 ${width} ${height}`}
                >
                  <defs>
                    <linearGradient id="borderGradient" gradientUnits="userSpaceOnUse" x1="0" y1={height} x2={width} y2="0">
                      <stop offset="0%" stopColor="rgba(217, 185, 104, 0.15)" />
                      <stop offset="30%" stopColor="rgba(217, 185, 104, 0.6)" />
                      <stop offset="70%" stopColor="rgba(227, 196, 107, 0.9)" />
                      <stop offset="100%" stopColor="rgba(227, 196, 107, 1)" />
                    </linearGradient>
                    <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
                      <feGaussianBlur stdDeviation="2" result="coloredBlur" />
                      <feMerge>
                        <feMergeNode in="coloredBlur" />
                        <feMergeNode in="SourceGraphic" />
                      </feMerge>
                    </filter>
                  </defs>

                  <rect
                    x={inset}
                    y={inset}
                    width={innerWidth}
                    height={innerHeight}
                    rx={r}
                    ry={r}
                    fill="none"
                    stroke="rgba(255, 255, 255, 0.06)"
                    strokeWidth={strokeWidth}
                    shapeRendering="geometricPrecision"
                  />

                  <rect
                    ref={progressRectRef}
                    x={inset}
                    y={inset}
                    width={innerWidth}
                    height={innerHeight}
                    rx={r}
                    ry={r}
                    fill="none"
                    stroke="url(#borderGradient)"
                    strokeWidth={strokeWidth}
                    strokeLinecap="round"
                    // Skip the expensive Gaussian blur glow on mobile Safari.
                    // Keep the gradient stroke; lose only the soft halo.
                    {...(isMobileView ? {} : { filter: 'url(#glow)' })}
                    shapeRendering="geometricPrecision"
                    // strokeDasharray / strokeDashoffset are mutated imperatively
                    // by the scroll handler (and the perimeter effect for resize).
                    // Initial values: full perimeter dash, fully offset (ring empty).
                    style={{
                      strokeDasharray: perimeter,
                      strokeDashoffset: perimeter,
                    }}
                  />
                </svg>
              )}
            </div>

            <div className="relative">
              <div className={`flex items-center justify-between ${rtl ? 'pr-5 pl-2 py-1.5 md:pr-7 md:pl-3 md:py-2 lg:pr-2.5 lg:pl-4' : 'pl-5 pr-2 py-1.5 md:pl-7 md:pr-3 md:py-2 lg:pl-2.5 lg:pr-4'}`}>
                <Link to={home} className={`flex items-center gap-2.5 group ${rtl ? 'pr-1.5' : 'pl-1.5'}`}>
                  <img
                    src="/icon-app-96.webp"
                    alt=""
                    width={96}
                    height={96}
                    className="w-11 h-11 md:w-12 md:h-12 rounded-[22%] ring-1 ring-white/10 shadow-lg shadow-black/30 group-hover:scale-105 transition-transform duration-300"
                    loading="eager"
                  />
                  <span className="text-lg md:text-xl font-black text-white tracking-tight">
                    QuranWall
                  </span>
                </Link>

                <div className={`flex items-center gap-6 ${rtl ? 'mr-auto' : 'ml-auto'}`}>
                  <div className={`${row.flex} items-center gap-1`}>
                    {menu.map((l) => 'links' in l
                      ? <DeskGroup key={l.id} label={l.label} links={l.links} className={deskLink} />
                      : <Link key={l.to} to={l.to} className={deskLink}>{l.label}</Link>)}
                  </div>

                  <a
                    href={APP_STORE_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`${row.button} items-center justify-center px-7 py-3 bg-white text-surface text-xl font-semibold rounded-full hover:bg-white/90 transition-all duration-300`}
                  >
                    {t.download}
                  </a>

                  <button
                    ref={menuButtonRef}
                    type="button"
                    onClick={() => setIsMobileMenuOpen((o) => !o)}
                    className={`${row.phone} -me-1 grid h-11 w-11 flex-none place-items-center text-white transition-colors duration-300 hover:text-white/70`}
                    aria-label={t.toggleMenu}
                    aria-expanded={isMobileMenuOpen}
                    aria-controls="mobile-menu"
                  >
                    <MenuIcon open={isMobileMenuOpen} />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </nav>
      </div>

      <MobileMenu
        open={isMobileMenuOpen}
        onClose={closeMobileMenu}
        entries={menu}
        download={{ label: t.download, href: APP_STORE_URL }}
        toggle={menuButtonRef}
        className={row.phone}
      />
    </>
  );
}
