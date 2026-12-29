import { createElement, useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { skipMotion, whenNear } from '../../lib/reveal';

interface RevealProps {
  children: ReactNode;
  /**
   * How it arrives (MotionCss.tsx, "light comes in"): 'rise' a small fade-up, 'card' up with a slight tilt that straightens,
   * 'lines' headings line by line out of a mask (the block itself does not move), 'light' uncovered behind an edge of light.
   */
  variant?: 'rise' | 'card' | 'lines' | 'light';
  /** Seconds. Capped at 0.36 (a whole staggered group). */
  delay?: number;
  /** Rise in px, capped at 28. */
  y?: number;
  className?: string;
  id?: string;
  as?: 'div' | 'section' | 'article';
}

/**
 * Entrance, once, for content below the first screen. The server (and a visitor without JS) gets plain visible markup:
 * after mount, only elements that are still below the viewport get the `reveal-pending` class (the start state, see
 * MotionCss.tsx) and lose it a little before they scroll into view (shared observer in lib/reveal.ts, with scrollend /
 * 150 ms, back/forward and #hash fallbacks). Anything already on or above the screen, reduced motion, a back/forward
 * restore and a #hash entry are left alone.
 */
export default function Reveal({ children, variant = 'rise', delay = 0, y, className = '', id, as = 'div' }: RevealProps) {
  const ref = useRef<HTMLElement>(null);
  const d = Math.min(delay, 0.36);

  useEffect(() => {
    const el = ref.current;
    if (!el || skipMotion()) return;
    if (el.getBoundingClientRect().top < window.innerHeight) return;
    el.classList.add('reveal-pending');
    let timer: number | undefined;
    const cancel = whenNear(el, () => {
      el.classList.remove('reveal-pending');
      el.classList.add('is-lit');
      // The stagger delay belongs to the entrance only, not to later hover or focus transitions.
      timer = window.setTimeout(() => el.style.removeProperty('--reveal-delay'), (d + 1.1) * 1000);
    });
    return () => {
      cancel();
      window.clearTimeout(timer);
      el.classList.remove('reveal-pending', 'is-lit');
    };
  }, [d]);

  const style = { '--reveal-delay': `${d}s`, ...(y === undefined ? {} : { '--reveal-y': `${Math.min(y, 28)}px` }) } as CSSProperties;
  return createElement(as, { ref, id, className: `reveal reveal-${variant} ${className}`.trim(), style }, children);
}
