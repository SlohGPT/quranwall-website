import { createElement, useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { skipMotion, whenSeen } from '../../lib/reveal';

interface RevealProps {
  children: ReactNode;
  /** Seconds, 0.06 from one card to the next. Capped at 0.24. */
  delay?: number;
  className?: string;
  id?: string;
  as?: 'div' | 'section' | 'article';
}

/**
 * The one entrance for everything below the first screen: fades in and glides up 14 px, once (values in MotionCss.tsx). The
 * server (and a visitor without JS) gets plain visible markup: after mount, only what is still below the viewport gets
 * `reveal-pending` and loses it when it comes into view (lib/reveal.ts). What a quick scroll has already brought to the middle of
 * the screen is simply there. Reduced motion, a #hash entry and coming back in the browser are left alone.
 */
export default function Reveal({ children, delay = 0, className = '', id, as = 'div' }: RevealProps) {
  const ref = useRef<HTMLElement>(null);
  const d = Math.min(delay, 0.24);

  useEffect(() => {
    const el = ref.current;
    if (!el || skipMotion()) return;
    if (el.getBoundingClientRect().top < window.innerHeight) return;
    el.classList.add('reveal-pending');
    let timer: number | undefined;
    const cancel = whenSeen(el, (atOnce) => {
      if (!atOnce) {
        el.classList.add('reveal-run');
        timer = window.setTimeout(() => el.classList.remove('reveal-run'), (d + 0.75) * 1000);
      }
      el.classList.remove('reveal-pending');
    });
    return () => {
      cancel();
      window.clearTimeout(timer);
      el.classList.remove('reveal-pending', 'reveal-run');
    };
  }, [d]);

  return createElement(as, { ref, id, className, style: d ? ({ '--d': `${d}s` } as CSSProperties) : undefined }, children);
}
