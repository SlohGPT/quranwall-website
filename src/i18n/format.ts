/**
 * Placeholders in the language files: "Last updated {date}".
 *
 * Facts (numbers, iOS version, store name) are passed in from src/data/facts.json or the language's site data,
 * so translators never type them. An unknown placeholder is left as written.
 *
 * `fill` returns one string (attributes, meta tags, JSON-LD).
 * `parts` returns the pieces as separate text children, exactly what the JSX `Last updated {date}` produces,
 * so an English template moved into a language file renders byte for byte as before.
 */
const PLACEHOLDER = /\{(\w+)\}/g;

export function fill(template: string, vars: Record<string, string | number>): string {
  return template.replace(PLACEHOLDER, (m, name: string) => (name in vars ? String(vars[name]) : m));
}

/** The text before and after one placeholder, for templates that wrap the value in their own element. */
export function splitAt(template: string, name: string): [string, string] {
  const token = `{${name}}`;
  const at = template.indexOf(token);
  return at < 0 ? [template, ''] : [template.slice(0, at), template.slice(at + token.length)];
}

export function parts(template: string, vars: Record<string, string | number>): string[] {
  const out: string[] = [];
  let last = 0;
  for (const m of template.matchAll(PLACEHOLDER)) {
    if (!(m[1] in vars)) continue;
    if (m.index > last) out.push(template.slice(last, m.index));
    out.push(String(vars[m[1]]));
    last = m.index + m[0].length;
  }
  if (last < template.length) out.push(template.slice(last));
  return out;
}

/**
 * [[page-id|text]] of the language files as a Markdown link, for bodies rendered by BlogRenderer.
 * A page that is not published in the language keeps its text and loses the link.
 */
export function localLinks(markdown: string, pathOf: (id: string) => string | null): string {
  if (!markdown.includes('[[')) return markdown;
  return markdown.replace(/\[\[([^|\]]+)\|([^\]]+)\]\]/g, (_m, target: string, label: string) => {
    const t = target.trim();
    const to = t.startsWith('/') || /^https?:\/\//.test(t) ? t : pathOf(t);
    return to ? `[${label}](${to})` : label;
  });
}

/** How a language writes a number (site.json `number`). */
export interface NumberFormat {
  group: string;
  decimal: string;
  /** The smallest number that gets grouped; 1000 when not set. */
  groupFrom?: number;
}

/**
 * A number written the way a language writes it: "1.000" in German, "4,6" for a rating.
 * Plain string work, no Intl: the server and every browser must print the same text.
 */
export function localNumber(n: number, decimals: number, f: NumberFormat): string {
  const [int, frac] = n.toFixed(decimals).split('.');
  const grouped = Math.abs(n) >= (f.groupFrom ?? 1000) ? int.replace(/\B(?=(\d{3})+(?!\d))/g, f.group) : int;
  return frac ? grouped + f.decimal + frac : grouped;
}

/** A date of the language files (YYYY-MM-DD) written out in a language. UTC, so server and browser agree. */
export function longDate(iso: string, locale: string): string {
  const d = new Date(iso);
  if (!iso || isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(locale, { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });
}
