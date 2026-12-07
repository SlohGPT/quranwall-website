/**
 * Lazy text bundles of the translated pages: src/data/i18n/<lang>/<namespace>.json, one chunk per file.
 * English files are imported statically by the components that use them, so they are left out here.
 * Same Suspense pattern as src/lib/posts.ts: the read throws the loader promise while the chunk loads,
 * so the server render waits and the browser keeps the server HTML until the text is there.
 */
const loaders = import.meta.glob<{ default: unknown }>(['../data/i18n/*/*.json', '!../data/i18n/en/*.json']);

const cache = new Map<string, unknown>();
const pending = new Map<string, Promise<void>>();

const key = (lang: string, namespace: string) => `../data/i18n/${lang}/${namespace}.json`;

/** Starts (once) loading one namespace of one language. A missing file resolves to null. */
export function preloadCopy(lang: string, namespace: string): Promise<void> {
  const k = key(lang, namespace);
  const hit = pending.get(k);
  if (hit) return hit;
  const load = loaders[k];
  const p: Promise<void> = load
    ? load().then(
        (mod) => {
          cache.set(k, (mod as { default?: unknown }).default ?? mod);
        },
        () => {
          cache.set(k, null);
        },
      )
    : Promise.resolve().then(() => {
        cache.set(k, null);
      });
  pending.set(k, p);
  return p;
}

/** Suspense read of several namespaces at once (they load in parallel). Null for a missing file. */
export function readCopy(lang: string, namespaces: string[]): Record<string, unknown> {
  const missing = namespaces.filter((ns) => !cache.has(key(lang, ns)));
  if (missing.length > 0) throw Promise.all(missing.map((ns) => preloadCopy(lang, ns)));
  return Object.fromEntries(namespaces.map((ns) => [ns, cache.get(key(lang, ns))]));
}
