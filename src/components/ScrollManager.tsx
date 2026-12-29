import { useEffect, useLayoutEffect, useRef } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';

/** Where each page of the browser's history was left (by history entry), for going back and forward inside the site. */
const left = new Map<string, number>();
const useBeforePaint = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/**
 * A new page starts at the top, a #hash goes to its section, back and forward return to where the page was left. The first page of
 * a visit (also a reload) is left to the browser.
 */
export default function ScrollManager() {
  const { pathname, hash, key } = useLocation();
  const type = useNavigationType();
  const entry = useRef(key);
  const path = useRef(pathname);
  const first = useRef(true);

  useEffect(() => {
    // On back and forward WebKit scrolls the old page before the new one is drawn: only note while the history entry is the page's own.
    const note = () => { if ((window.history.state?.key ?? 'default') === entry.current) left.set(entry.current, window.scrollY); };
    // Leaving the site: the browser takes over again, for a reload and for coming back from another site.
    const hand = () => { window.history.scrollRestoration = 'auto'; };
    note();
    window.addEventListener('scroll', note, { passive: true });
    window.addEventListener('pagehide', hand);
    return () => {
      window.removeEventListener('scroll', note);
      window.removeEventListener('pagehide', hand);
    };
  }, []);

  useBeforePaint(() => {
    const initial = first.current;
    const samePage = path.current === pathname;
    first.current = false;
    entry.current = key;
    path.current = pathname;
    if (!initial) {
      window.history.scrollRestoration = 'manual';
      // Coming back: no entrance again (MotionCss.tsx, lib/reveal.ts).
      document.documentElement.classList.toggle('seen', type === 'POP');
    }
    const smooth = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';

    // A plain link to a part of the same page (a table of contents) also arrives as POP, with an entry the router did not make.
    const plainLink = !!hash && !window.history.state?.key;
    if (!initial && type === 'POP' && !plainLink) {
      // The page may still be loading: try until it is long enough, or until the reader takes over.
      const y = left.get(key) ?? 0;
      let frame = 0;
      let tries = 0;
      const go = () => {
        window.scrollTo(0, y);
        if (Math.abs(window.scrollY - y) > 2 && tries++ < 90) frame = requestAnimationFrame(go);
      };
      const stop = () => cancelAnimationFrame(frame);
      go();
      window.addEventListener('touchstart', stop, { passive: true, once: true });
      window.addEventListener('wheel', stop, { passive: true, once: true });
      return () => {
        stop();
        window.removeEventListener('touchstart', stop);
        window.removeEventListener('wheel', stop);
      };
    }

    if (hash) {
      const id = decodeURIComponent(hash.slice(1));
      let attempts = 0;
      let timer: number | undefined;
      const tryScroll = () => {
        const el = document.getElementById(id);
        if (el) el.scrollIntoView({ behavior: smooth, block: 'start' });
        else if (attempts++ < 30) timer = window.setTimeout(tryScroll, 100);
      };
      tryScroll();
      return () => window.clearTimeout(timer);
    }

    // The logo on the page it leads to glides up; a new page starts at the top at once.
    if (!initial) window.scrollTo({ top: 0, left: 0, behavior: samePage ? smooth : 'auto' });
  }, [pathname, hash, key, type]);

  return null;
}
