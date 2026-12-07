import { lazy, type ComponentType } from 'react';

// What the site does when a chunk (a page's code or a post's data) cannot be fetched in the browser: there is no
// network, or a deploy replaced the file while this tab was open. Left alone, the failed import throws inside React
// and, with no error boundary on the site, the whole page goes blank.

/** Never settles. React waits on it, so what is on screen stays. */
const NEVER = new Promise<never>(() => {});

const trimSlash = (path: string) => path.replace(/\/+$/, '');

/** The path this document was loaded as (client-side route changes do not alter it), or null if the browser cannot say. */
function documentPath(): string | null {
  const nav = performance.getEntriesByType?.('navigation')[0] as PerformanceNavigationTiming | undefined;
  if (!nav) return null;
  try {
    return trimSlash(new URL(nav.name).pathname);
  } catch {
    return null;
  }
}

/**
 * Call in the browser when a chunk for the page at `path` failed to load. Returns a promise that never settles.
 *
 * After a client-side route change the browser loads `path` as a full page: the prerendered page shows its content
 * without any chunk, and a fresh page asks for the files of the current deploy. If this document was itself loaded as
 * `path`, nothing happens and its server HTML stays on screen, so a chunk that keeps failing cannot cause a reload loop.
 */
export function failedChunkFallback(path: string = window.location.pathname): Promise<never> {
  const loadedAs = documentPath();
  if (loadedAs !== null && loadedAs !== trimSlash(path)) {
    // reload() keeps the query and the #fragment. assign() to the current URL with a #fragment would load nothing.
    if (trimSlash(path) === trimSlash(window.location.pathname)) window.location.reload();
    else window.location.assign(path);
  }
  return NEVER;
}

/** React.lazy for a route's page, with the fallback above when its chunk cannot be fetched. */
export function lazyPage(load: () => Promise<{ default: ComponentType }>) {
  return lazy(() =>
    load().catch((error: unknown) => {
      // On the server a missing page chunk is a broken build: fail the prerender loudly.
      if (typeof window === 'undefined') throw error;
      // The router has already put the new route in the address bar, so the current path is the page to load.
      return failedChunkFallback();
    }),
  );
}
