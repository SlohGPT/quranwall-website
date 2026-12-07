import { useEffect, useState } from 'react';
import useStaticChrome from '../lib/useStaticChrome';
import { X } from 'lucide-react';
import { CAMPAIGNS } from '../lib/app-store';
import { useAppStoreUrl, useCopy, useIsLocalized } from '../i18n/LangContext';
import enUi from '../data/i18n/en/ui.json';
import { useBadgeArt } from './AppStoreButton';
import { useIsAndroid } from '../hooks/useIsAndroid';

export type InstallBarKind = 'blog' | 'pillar' | 'compare';

/** One App Store campaign token per page type, so installs can be attributed in App Store Connect. */
const CAMPAIGN: Record<InstallBarKind, string> = {
  blog: CAMPAIGNS.blogSticky,
  pillar: CAMPAIGNS.pillar,
  compare: CAMPAIGNS.compare,
};

const DISMISS_KEY = 'qw-install-bar-dismissed';
const MOBILE_QUERY = '(max-width: 767px)';

/** Bar height (one row) plus the iOS home-indicator inset. Shared with the in-flow spacer and --install-bar-h. */
const BAR_HEIGHT = 'calc(88px + env(safe-area-inset-bottom, 0px))';

/**
 * Mobile-only sticky install bar for the content pages.
 *
 * Client-only on purpose: the first render returns null (same as the server), and every
 * decision (viewport, sessionStorage, scroll position) happens in effects after hydration.
 * The prerendered HTML Google reads is therefore unchanged. It is a slim bottom banner that
 * appears after the first screen of scrolling, not an interstitial, and the reader can dismiss it.
 * It slides out of the way while an install card ([data-install-card]), any other install CTA marked
 * [data-hides-sticky] (closing CTAs that are not install cards: pillar, compare, home) or the site footer (footer[data-site-footer]; not
 * the citation <footer> inside a blockquote) is on screen,
 * so the page never shows two install prompts at once, and it is not shown on Android.
 * Since 2026-11-18 (Karol) it is a floating card in the iOS style with Apple's official "Download on the App Store" badge at 40 px, its minimum, with a quarter of its height as clear space.
 *
 * On a translated page the three texts come from the language's `ui.json` (`installBar`) and the link is the
 * page's own App Store link (storefront and token of that language); English is unchanged.
 *
 * Place it once per page, after the footer. It renders an in-flow spacer of the same height so
 * it never covers the last content, and publishes --install-bar-h and an `install-bar-on` class on <html> so other fixed UI can clear it.
 */
export default function StickyInstallBar({ kind }: { kind: InstallBarKind }) {
  const [mounted, setMounted] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [entered, setEntered] = useState(false);
  const [covered, setCovered] = useState(false);
  const isAndroid = useIsAndroid();
  // No fixed bar while pinch-zoomed or on a short viewport (landscape): it would cover the page.
  const isStatic = useStaticChrome();
  const ui = useCopy('ui', enUi);
  const localized = useIsLocalized();
  const storeUrl = useAppStoreUrl();
  const badge = useBadgeArt();
  // A translated page uses its own token from routes.json; English keeps one token per page type.
  const href = localized ? storeUrl() : storeUrl(CAMPAIGN[kind]);

  useEffect(() => {
    setMounted(true);
    try {
      if (window.sessionStorage.getItem(DISMISS_KEY) === '1') setDismissed(true);
    } catch {
      /* storage blocked (private mode, cookies off): the bar just shows again next page */
    }
    const mq = window.matchMedia(MOBILE_QUERY);
    const onChange = () => setIsMobile(mq.matches);
    onChange();
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const enabled = mounted && isMobile && !dismissed && !isAndroid && !isStatic;

  useEffect(() => {
    if (!enabled) return;
    const check = () => {
      if (window.scrollY >= window.innerHeight) setScrolled(true);
    };
    check();
    window.addEventListener('scroll', check, { passive: true });
    return () => window.removeEventListener('scroll', check);
  }, [enabled]);

  const active = enabled && scrolled;

  // Hide (slide out, spacer stays) while an install card, a [data-hides-sticky] CTA or the site footer intersects the viewport.
  // Cards can mount later (after hydration), so new ones are picked up through a MutationObserver.
  useEffect(() => {
    if (!active || typeof IntersectionObserver === 'undefined') return;
    const visible = new Set<Element>();
    const watched = new Set<Element>();
    const io = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting && entry.target.isConnected) visible.add(entry.target);
        else visible.delete(entry.target);
      }
      setCovered(visible.size > 0);
    });
    const scan = () => {
      document.querySelectorAll('[data-install-card], [data-hides-sticky], footer[data-site-footer]').forEach((el) => {
        if (!watched.has(el)) {
          watched.add(el);
          io.observe(el);
        }
      });
      watched.forEach((el) => {
        if (!el.isConnected) {
          watched.delete(el);
          io.unobserve(el);
          visible.delete(el);
        }
      });
      setCovered(visible.size > 0);
    };
    scan();
    let raf = 0;
    const mo = new MutationObserver(() => {
      if (raf) return;
      raf = window.requestAnimationFrame(() => {
        raf = 0;
        scan();
      });
    });
    mo.observe(document.body, { childList: true, subtree: true });
    return () => {
      window.cancelAnimationFrame(raf);
      mo.disconnect();
      io.disconnect();
      setCovered(false);
    };
  }, [active]);

  const shown = active && !covered;

  useEffect(() => {
    if (!active) {
      setEntered(false);
      return;
    }
    const raf = window.requestAnimationFrame(() => setEntered(true));
    return () => window.cancelAnimationFrame(raf);
  }, [active]);

  // Other fixed UI can clear the bar only while the bar is on screen.
  useEffect(() => {
    if (!shown) return;
    const root = document.documentElement;
    root.style.setProperty('--install-bar-h', BAR_HEIGHT);
    root.classList.add('install-bar-on');
    return () => {
      root.style.removeProperty('--install-bar-h');
      root.classList.remove('install-bar-on');
    };
  }, [shown]);

  if (!active) return null;

  function dismiss() {
    setDismissed(true);
    try {
      window.sessionStorage.setItem(DISMISS_KEY, '1');
    } catch {
      /* ignore */
    }
  }

  return (
    <>
      {/* In-flow spacer: keeps the last content (footer) clear of the fixed bar. */}
      <div aria-hidden="true" style={{ height: BAR_HEIGHT }} />
      <div
        role="complementary"
        aria-label={ui.installBar.label}
        aria-hidden={covered ? true : undefined}
        className={`fixed inset-x-2 z-30 md:hidden transition-[transform,opacity,visibility] duration-300 ease-out ${
          entered && !covered ? 'visible translate-y-0 opacity-100' : 'invisible translate-y-[calc(100%+16px)] opacity-0'
        }`}
        style={{ bottom: 'calc(8px + env(safe-area-inset-bottom, 0px))' }}
      >
        {/* An iOS-style card: close at the start of the row (left, as in iOS; right in Arabic), the app, then Apple's official badge. */}
        <div className="flex h-[72px] items-center rounded-[22px] border border-white/[0.12] bg-[#1c1c1e]/90 pe-3 shadow-[0_12px_40px_rgba(0,0,0,0.55)] backdrop-blur-xl backdrop-saturate-150">
          <button
            type="button"
            onClick={dismiss}
            aria-label={ui.installBar.dismiss}
            className="flex h-11 w-9 shrink-0 items-center justify-center rounded-full text-white/45 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            <X className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />
          </button>
          {/* the app's name and icon also open the App Store (same link; the badge is the one in the tab order) */}
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            tabIndex={-1}
            aria-hidden="true"
            className="flex min-w-0 flex-1 items-center gap-2.5"
          >
            <img
              src="/icon-app-180.png"
              alt=""
              width={48}
              height={48}
              className="h-12 w-12 shrink-0 rounded-[11px] ring-1 ring-white/10"
              decoding="async"
            />
            <span className="min-w-0">
              <span className="block truncate text-[15px] font-semibold leading-tight text-white">QuranWall</span>
              <span className="mt-0.5 line-clamp-2 text-[12.5px] leading-snug text-white/60">{ui.installBar.tagline}</span>
            </span>
          </a>
          {/* Apple's badge, unaltered: 40 px tall (the minimum on screen), at least 10 px (a quarter of its height) clear on every side */}
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="ms-3 shrink-0 rounded-[8px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <img
              src={badge.src}
              alt={ui.appStoreButton.alt}
              width={Math.round(badge.width)}
              height={40}
              className="block h-10 w-auto max-w-none"
              decoding="async"
            />
          </a>
        </div>
      </div>
    </>
  );
}
