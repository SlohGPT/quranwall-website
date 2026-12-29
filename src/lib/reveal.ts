/**
 * The one shared observer behind every entrance below the fold (Reveal). An element is shown when 12 % of it is visible. Fallbacks,
 * so nothing is ever left blank: when scrolling stops (`scrollend`, or 150 ms after the last scroll event) everything whose top is
 * above the viewport bottom is shown; a back/forward restore (`pageshow` persisted) and a #hash change show all.
 */
/** `atOnce`: without an entrance, because a quick scroll has already carried it past or to the middle of the screen. */
type Callback = (atOnce: boolean) => void;

const VISIBLE = 0.12;
/** Pixels per millisecond: faster than this nobody watches an entrance, it would only make the page look empty. */
const QUICK = 1.8;
const pending = new Map<Element, Callback>();
let io: IntersectionObserver | null = null;
let wired = false;
let timer = 0;
let speed = 0;
let lastY = 0;
let lastTime = 0;

function fire(el: Element) {
  const cb = pending.get(el);
  if (!cb) return;
  pending.delete(el);
  io?.unobserve(el);
  cb(speed > QUICK || el.getBoundingClientRect().top < window.innerHeight / 2);
}

function flush(onlyVisible: boolean) {
  for (const el of Array.from(pending.keys())) {
    if (!onlyVisible || el.getBoundingClientRect().top < window.innerHeight) fire(el);
  }
}

function wire() {
  if (wired) return;
  wired = true;
  const settle = () => flush(true);
  window.addEventListener('scrollend', settle, { passive: true });
  window.addEventListener(
    'scroll',
    () => {
      const now = performance.now();
      speed = now - lastTime < 100 ? Math.abs(window.scrollY - lastY) / Math.max(now - lastTime, 1) : 0;
      lastY = window.scrollY;
      lastTime = now;
      window.clearTimeout(timer);
      timer = window.setTimeout(settle, 150);
    },
    { passive: true },
  );
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) flush(false);
  });
  window.addEventListener('hashchange', () => flush(false));
}

/** Watches `el`; calls `cb` once, when it is 12 % visible (or the fallbacks fire). Returns a cancel function. */
export function whenSeen(el: Element, cb: Callback): () => void {
  if (typeof IntersectionObserver === 'undefined') {
    cb(true);
    return () => {};
  }
  if (!io) {
    io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting && e.intersectionRatio >= VISIBLE - 0.01) fire(e.target);
      },
      { threshold: VISIBLE },
    );
  }
  wire();
  pending.set(el, cb);
  io.observe(el);
  return () => {
    pending.delete(el);
    io?.unobserve(el);
  };
}

/** True when the page should show everything at once: reduced motion, a #hash entry, or a back/forward restore. */
export function skipMotion(): boolean {
  if (typeof window === 'undefined') return true;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return true;
  if (window.location.hash || document.documentElement.classList.contains('seen')) return true;
  const nav = performance.getEntriesByType?.('navigation')?.[0] as PerformanceNavigationTiming | undefined;
  return nav?.type === 'back_forward';
}
