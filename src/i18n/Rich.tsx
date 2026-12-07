/**
 * Inline text from the language files with a tiny markup, so translators never touch JSX:
 *
 *   [[page-id|link text]]   link to a page of routes.json in the current language. When that page is not
 *                           published in this language (held or not translated) the text stays, without a link.
 *   [[/path|link text]]     link to a fixed site path (kept as written; used for pages that exist in English only).
 *   [[https://…|text]]      external link (opens in a new tab).
 *   **bold**                <strong>
 *   *italic*                <em>
 *
 * Returns fragments only, so the caller chooses the wrapping element and its classes.
 */
import { Fragment, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { usePagePath } from './LangContext';

const TOKEN = /\[\[([^|\]]+)\|([^\]]+)\]\]|\*\*([^*]+)\*\*|\*([^*]+)\*/g;

export function useRich(linkClassName?: string): (text: string) => ReactNode {
  const pathOf = usePagePath();
  return (text) => {
    if (!text.includes('[[') && !text.includes('*')) return text;
    const out: ReactNode[] = [];
    let last = 0;
    let i = 0;
    for (const m of text.matchAll(TOKEN)) {
      if (m.index > last) out.push(text.slice(last, m.index));
      const k = i++;
      if (m[1] !== undefined) {
        const target = m[1].trim();
        const label = m[2];
        if (/^https?:\/\//.test(target)) {
          out.push(
            <a key={k} href={target} target="_blank" rel="noopener noreferrer" className={linkClassName}>
              {label}
            </a>,
          );
        } else {
          const to = target.startsWith('/') ? target : pathOf(target);
          out.push(
            to ? (
              <Link key={k} to={to} className={linkClassName}>
                {label}
              </Link>
            ) : (
              <Fragment key={k}>{label}</Fragment>
            ),
          );
        }
      } else if (m[3] !== undefined) {
        out.push(<strong key={k}>{m[3]}</strong>);
      } else {
        out.push(<em key={k}>{m[4]}</em>);
      }
      last = m.index + m[0].length;
    }
    if (last < text.length) out.push(text.slice(last));
    return out;
  };
}

/** Plain text of a marked-up string (for meta tags and JSON-LD). */
export function plain(text: string): string {
  return text.replace(TOKEN, (_m, _target, label, bold, italic) => label ?? bold ?? italic ?? '');
}

export default function Rich({ text, linkClassName }: { text: string; linkClassName?: string }) {
  const rich = useRich(linkClassName);
  return <>{rich(text)}</>;
}
