import { useCallback, useEffect, useRef, useState, type CSSProperties, type RefObject } from 'react';
import { ChevronDown } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { NavLink } from '../data/guideNav';

export type MenuGroup = { id: 'guides' | 'tools'; label: string; links: NavLink[] };
export type MenuEntry = NavLink | MenuGroup;

const EASE = 'cubic-bezier(.22,1,.36,1)';
const CLOSE_MS = 200;

/*
 * One motion for the phone menu, the same on faithwall.app, quranwall.com and notewall.info: open 320 ms, close 200 ms, groups 260 ms.
 * CSS transitions only, so a tap in the middle turns it round from where it is. transform, opacity, clip-path and the grid row of
 * the groups, never blur or height. Reduced motion: a short fade (the !important beats the global rule in index.css).
 */
const CSS = `
.mm{visibility:hidden;transition:visibility 0s ${CLOSE_MS}ms}
.mm[data-open]{visibility:visible;transition-delay:0s}
.mm-shade{opacity:0;transition:opacity ${CLOSE_MS}ms ease-out}
.mm[data-open] .mm-shade{opacity:1;transition-duration:320ms}
.mm-card{opacity:0;transform:translateY(-10px);clip-path:inset(0 0 100% 0 round 1rem);transition:opacity ${CLOSE_MS}ms ease-out,transform ${CLOSE_MS}ms ${EASE},clip-path ${CLOSE_MS}ms ${EASE}}
.mm[data-open] .mm-card{opacity:1;transform:none;clip-path:inset(0 0 0 0 round 1rem);transition-duration:80ms,320ms,320ms}
.mm-item{opacity:0;transform:translateY(8px);transition:opacity ${CLOSE_MS}ms ease-out,transform 0s ${CLOSE_MS}ms}
.mm[data-open] .mm-item{opacity:1;transform:none;transition:opacity 220ms ease-out,transform 240ms ${EASE};transition-delay:calc(50ms + var(--i)*28ms)}
.mm-fold{display:grid;grid-template-rows:0fr;opacity:0;visibility:hidden;transition:grid-template-rows 260ms ${EASE},opacity 200ms ease-out,visibility 0s 260ms}
.mm-fold[data-open]{grid-template-rows:1fr;opacity:1;visibility:inherit;transition-delay:0s}
.mm-arrow{transition:transform 260ms ${EASE}}
.mm-icon path{transform-box:view-box;transform-origin:12px 12px;transform:rotate(0deg) translateY(0);transition:transform ${CLOSE_MS}ms ${EASE},opacity ${CLOSE_MS}ms}
.mm-icon[data-open] path{transition-duration:320ms}
.mm-icon[data-open] path:nth-child(1){transform:rotate(45deg) translateY(6px)}
.mm-icon[data-open] path:nth-child(2){opacity:0;transition-duration:120ms}
.mm-icon[data-open] path:nth-child(3){transform:rotate(-45deg) translateY(-6px)}
@media (prefers-reduced-motion:reduce){
.mm-card,.mm[data-open] .mm-card{transform:none;clip-path:none;transition:opacity 120ms!important}
.mm-item,.mm[data-open] .mm-item{opacity:1;transform:none;transition:none!important}
.mm-shade,.mm[data-open] .mm-shade{transition:opacity 120ms!important}
.mm{transition:visibility 0s 120ms!important}.mm[data-open]{transition:none!important}
}`.replace(/\n/g, '');

const ROW = 'flex min-h-[52px] w-full items-center rounded-lg px-4 text-xl font-semibold text-white/85 transition-colors hover:bg-white/5 hover:text-white';

/** The three lines that turn into the X: one drawing. */
export function MenuIcon({ open }: { open: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className="mm-icon h-5 w-5" data-open={open || undefined} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden="true">
      <path d="M4 6h16" /><path d="M4 12h16" /><path d="M4 18h16" />
    </svg>
  );
}

type Props = {
  open: boolean;
  onClose: () => void;
  entries: MenuEntry[];
  download: { label: string; href: string };
  /** The button in the bar: the focus goes back to it. */
  toggle: RefObject<HTMLButtonElement>;
  /** Hides the menu from the width on where the bar shows the row (lg:hidden or xl:hidden). */
  className: string;
};

export default function MobileMenu({ open, onClose, entries, download, toggle, className }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const [group, setGroup] = useState<MenuGroup['id'] | null>(null);

  // An open group stays as it is while the menu closes and is folded once nobody sees it.
  useEffect(() => {
    if (open) return;
    const timer = window.setTimeout(() => setGroup(null), CLOSE_MS + 20);
    return () => window.clearTimeout(timer);
  }, [open]);

  const dismiss = useCallback(() => {
    onClose();
    toggle.current?.focus({ preventScroll: true });
  }, [onClose, toggle]);

  // While it is open the page behind stays where it is. Blocked at the source: no overflow on the page, so no scrollbar comes or
  // goes and the scroll position is never touched.
  useEffect(() => {
    if (!open) return;
    const scrolls = (target: EventTarget | null) => {
      const el = list.current;
      return !!el && target instanceof Node && el.contains(target) && el.scrollHeight > el.clientHeight;
    };
    const hold = (e: Event) => {
      if (e instanceof WheelEvent ? e.ctrlKey : 'touches' in e && (e as TouchEvent).touches.length > 1) return; // pinch zoom
      if (e.cancelable && !scrolls(e.target)) e.preventDefault();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); dismiss(); return; }
      if (e.key === 'Tab') {
        const stops = [toggle.current, ...Array.from(root.current?.querySelectorAll<HTMLElement>('a,button') ?? [])]
          .filter((el): el is HTMLElement => !!el && getComputedStyle(el).visibility !== 'hidden');
        const at = stops.indexOf(document.activeElement as HTMLElement);
        const next = e.shiftKey ? (at <= 0 ? stops.length - 1 : at - 1) : (at + 1) % stops.length;
        e.preventDefault();
        stops[next]?.focus({ preventScroll: next === 0 });
        return;
      }
      if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End'].includes(e.key) && !scrolls(e.target)) e.preventDefault();
    };
    // Turned or widened until the bar shows the row: the menu is not visible any more, so it must not hold the page.
    const onResize = () => { if (!toggle.current?.offsetParent) onClose(); };
    document.addEventListener('touchmove', hold, { passive: false });
    document.addEventListener('wheel', hold, { passive: false });
    document.addEventListener('keydown', onKey);
    window.addEventListener('resize', onResize);
    return () => {
      document.removeEventListener('touchmove', hold);
      document.removeEventListener('wheel', hold);
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onResize);
    };
  }, [open, dismiss, onClose, toggle]);

  const nth = (i: number) => ({ '--i': i }) as CSSProperties;
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <div ref={root} id="mobile-menu" data-open={open || undefined} {...(open ? {} : { inert: '' })} className={`mm fixed inset-0 z-40 ${className}`}>
        <div className="mm-shade absolute inset-0 bg-black/75" onClick={dismiss} />
        <div className="mm-card absolute inset-x-4 rounded-2xl bg-surface-elevated" style={{ top: 'calc(5rem + env(safe-area-inset-top, 0px))' }}>
          <div ref={list} className="flex max-h-[calc(100dvh-6.5rem)] flex-col gap-1 overflow-y-auto overscroll-contain p-3">
            {entries.map((entry, i) => (
              <div key={entry.label} className="mm-item flex-none" style={nth(i)}>
                {'links' in entry ? (
                  <>
                    <button type="button" onClick={() => setGroup((g) => (g === entry.id ? null : entry.id))} className={`${ROW} justify-between`} aria-expanded={group === entry.id} aria-controls={`mobile-${entry.id}`}>
                      {entry.label}
                      <ChevronDown className={`mm-arrow h-5 w-5 text-white/60 ${group === entry.id ? 'rotate-180' : ''}`} aria-hidden="true" />
                    </button>
                    <div id={`mobile-${entry.id}`} className="mm-fold" data-open={group === entry.id || undefined}>
                      <div className="min-h-0 overflow-hidden">
                        <ul className="mb-2 ms-4 border-s border-white/10 ps-2">
                          {entry.links.map((l) => (
                            <li key={l.to}>
                              <Link to={l.to} onClick={onClose} className="flex min-h-[44px] items-center rounded-lg px-3 text-[17px] font-medium text-white/70 transition-colors hover:bg-white/5 hover:text-white">
                                {l.label}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </>
                ) : (
                  <Link to={entry.to} onClick={onClose} className={ROW}>{entry.label}</Link>
                )}
              </div>
            ))}
            <div className="mm-item mt-2 flex-none border-t border-surface-border pt-3" style={nth(entries.length)}>
              <a href={download.href} target="_blank" rel="noopener noreferrer" onClick={onClose} className="flex min-h-[52px] w-full items-center justify-center rounded-full bg-white px-8 text-lg font-semibold text-surface transition-colors">
                {download.label}
              </a>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
