import { useLocation } from 'react-router-dom';
import en from '../data/i18n/en/ui.json';
import { useCopy, useLang, useLanguageTwins } from '../i18n/LangContext';
import { liveTwins, pageOfPath, pageType } from '../i18n/routes';

/**
 * The language links in the footer, as plain <a href> links: a language change is a full page load, so the
 * next page comes with its own <html lang>, head and text files.
 *
 * Row 1, "this page": the page in every language it is published in. A translated page gets its twins from the
 * language context; an English page looks itself up in routes.json by its path. A page with no published twin
 * (most blog posts, the legal pages) has no such row.
 * Row 2, "QuranWall": the home page in every language, on every page that is not itself a home page (there row 1
 * already is that list). This is what links the language home pages from the whole site, also from pages with no twin.
 *
 * With no live language the component renders nothing, so the English HTML does not change while languages are held.
 */
type Twin = ReturnType<typeof liveTwins>[number];

function Row({ prefix, twins, currentCode }: { prefix?: string; twins: Twin[]; currentCode?: string }) {
  return (
    <ul className="flex flex-wrap items-center justify-center gap-x-3 md:gap-x-5 md:gap-y-1">
      {prefix && (
        <li>
          <span className="inline-block py-1 text-sm text-white/65">{prefix}</span>
        </li>
      )}
      {twins.map(({ lang, path }) => {
        const active = lang.code === currentCode;
        return (
          <li key={lang.code}>
            <a
              href={path}
              hrefLang={lang.hreflang}
              lang={lang.htmlLang}
              aria-current={active ? 'page' : undefined}
              className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center text-sm transition-colors md:min-h-[28px] md:min-w-0 ${active ? 'font-semibold text-white' : 'text-white/65 hover:text-white'}`}
            >
              {lang.name}
            </a>
          </li>
        );
      })}
    </ul>
  );
}

export default function LanguageSwitcher({ className = '' }: { className?: string }) {
  const t = useCopy('ui', en).footer;
  const current = useLang();
  const fromContext = useLanguageTwins();
  const { pathname } = useLocation();
  const page = pageOfPath(pathname);
  const twins = fromContext.length ? fromContext : page ? liveTwins(page.id) : [];
  const pageRow = twins.length >= 2 ? twins : [];
  const isHome = page ? pageType(page.id) === 'home' : false;
  const homes = isHome ? [] : liveTwins('home');
  if (!pageRow.length && homes.length < 2) return null;
  return (
    <nav aria-label={t.language} data-language-links className={className}>
      {pageRow.length > 0 && <Row twins={pageRow} currentCode={current.code} />}
      {homes.length >= 2 && <Row prefix="QuranWall:" twins={homes} />}
    </nav>
  );
}
