import { useState, type ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';
import { Link } from 'react-router-dom';
import AppStoreButton from './AppStoreButton';
import { CAMPAIGNS } from '../lib/app-store';
import { featureNav } from '../data/featureNav';
import { CLUSTER_HEADING, clusterHref, listingsByCluster } from '../lib/clusters';
import ui from '../data/i18n/en/ui.json';
import { useAppStoreUrl, useCopy, useIsLocalized, usePagePath } from '../i18n/LangContext';
import { useRtl } from './copyVars';
import LanguageSwitcher from './LanguageSwitcher';

const guideGroups = listingsByCluster();

// On phones every link is a row of 44 px, from the size on where a mouse is likely they stand closer together.
const LINK = 'flex min-h-[44px] items-center text-sm text-white/65 transition-colors hover:text-white md:inline md:min-h-0';
const GUIDE = 'flex min-h-[44px] items-center text-sm leading-snug text-white/65 transition-colors hover:text-white sm:block sm:min-h-0';

type FooterLink = { name: string; href: string; hrefLang?: string };

/** One topic of guides: a list on wider screens; on phones only its heading, the arrow folds it open (the links stay in the HTML). */
function FooterGroup({ heading, href, long, children }: { heading: string; href: string; /** a topic with many guides: a row of its own from 744 px up */ long?: boolean; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={`border-b border-surface-border sm:border-0 ${long ? 'min-[744px]:col-span-full' : ''}`}>
      <p className="flex items-center justify-between font-semibold text-white sm:mb-4">
        <Link to={href} className="flex-1 py-3.5 transition-colors hover:text-brand sm:py-0">{heading}</Link>
        <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-label={heading} className="-mr-3 grid h-12 w-12 place-items-center text-white/60 sm:hidden">
          <ChevronDown aria-hidden="true" className={`fold-arrow h-5 w-5 ${open ? 'rotate-180' : ''}`} />
        </button>
      </p>
      <div className="fold fold-phone" data-open={open || undefined}>
        <ul className={`pb-3 sm:space-y-3 sm:pb-0 ${long ? 'min-[744px]:columns-3 min-[744px]:gap-x-8 min-[744px]:[&>li]:!mt-0 min-[744px]:[&>li]:break-inside-avoid min-[744px]:[&>li]:pb-3 xl:columns-5' : ''}`}>{children}</ul>
      </div>
    </div>
  );
}

export default function Footer() {
  const t = useCopy('ui', ui).footer;
  const store = useAppStoreUrl();
  const localized = useIsLocalized();
  const pagePath = usePagePath();
  const rtl = useRtl();
  const downloadHref = store(CAMPAIGNS.footer);

  // English pages keep their own links. A translated page links only to pages that exist in its language
  // (the home page anchors and the optional localized pages) plus the legal and support pages, which stay in English.
  const home = pagePath('home') ?? '/';
  const kursi = pagePath('ayatul-kursi');
  const randomVerse = pagePath('random-verse');
  const wallpaper = pagePath('quran-wallpaper');
  const footerLinks: { about: FooterLink[]; resources: FooterLink[]; company: FooterLink[] } = localized
    ? {
        about: [
          { name: t.download, href: downloadHref },
          { name: t.support, href: '/support', hrefLang: 'en' },
        ],
        resources: [
          { name: t.howItWorks, href: `${home}#how-it-works` },
          { name: t.faq, href: `${home}#faq` },
          ...(kursi ? [{ name: t.ayatulKursi, href: kursi }] : []),
          ...(randomVerse ? [{ name: t.randomVerse, href: randomVerse }] : []),
          ...(wallpaper ? [{ name: t.quranWallpaper, href: wallpaper }] : []),
        ],
        company: [
          { name: t.privacy, href: '/privacy-policy', hrefLang: 'en' },
          { name: t.terms, href: '/terms-of-use', hrefLang: 'en' },
          { name: t.eula, href: '/eula', hrefLang: 'en' },
          { name: t.contact, href: 'mailto:iosnotewall@gmail.com' },
        ],
      }
    : {
        about: [
          { name: t.startHere, href: clusterHref('daily-quran-lock-screen') },
          { name: t.features, href: '/features' },
          { name: t.download, href: downloadHref },
          { name: t.support, href: '/support' },
        ],
        resources: [
          { name: t.blog, href: '/blog' },
          { name: t.randomVerse, href: '/random-quran-verse' },
          // English branch only (the translated pages are frozen): the wallpaper library and the embeddable daily ayah.
          { name: 'Quran wallpapers', href: '/wallpapers' },
          { name: 'Ayah of the day', href: '/ayah-of-the-day' },
          { name: 'Daily ayah on your Lock Screen', href: '/daily-ayah-lock-screen' },
          { name: 'Set up QuranWall', href: '/support/set-up' },
          { name: t.howItWorks, href: '/#how-it-works' },
          { name: t.faq, href: '/support#faq' },
        ],
        company: [
          { name: t.aboutKarol, href: '/about/karol-billik' },
          { name: t.privacy, href: '/privacy-policy' },
          { name: t.terms, href: '/terms-of-use' },
          { name: t.eula, href: '/eula' },
          { name: t.contact, href: 'mailto:iosnotewall@gmail.com' },
        ],
      };

  return (
    <footer data-site-footer className="bg-surface border-t border-surface-border relative">
      <div className="container-main py-14 sm:py-16 lg:w-[calc(100%-5rem)] lg:max-w-[var(--page)] lg:!px-0">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 lg:gap-12 mb-12 sm:mb-16">
          <div className="col-span-2 md:col-span-1">
            <div className="flex items-center gap-2.5 mb-4">
              <img
                src="/icon-app-96.webp"
                alt=""
                width={96}
                height={96}
                className="w-12 h-12 rounded-[22%] ring-1 ring-white/10 shadow-lg shadow-black/30"
                loading="lazy"
              />
              <span className="text-xl font-semibold text-white tracking-tight">
                QuranWall
              </span>
            </div>
            <p className="text-white/65 text-sm leading-relaxed max-w-xs">
              {t.tagline}
            </p>

            <div className="mt-6">
              <AppStoreButton href={downloadHref} />
            </div>
          </div>

          <nav aria-label={t.aboutLabel}>
            <p className="font-semibold text-white mb-1 md:mb-4">{t.aboutHeading}</p>
            <ul className="md:space-y-3">
              {footerLinks.about.map((link) => (
                <li key={link.name}>
                  {link.href.startsWith('/') ? (
                    <Link
                      to={link.href}
                      hrefLang={link.hrefLang}
                      className={LINK}
                    >
                      {link.name}
                    </Link>
                  ) : (
                    <a
                      href={link.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={LINK}
                    >
                      {link.name}
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label={t.resourcesLabel}>
            <p className="font-semibold text-white mb-1 md:mb-4">{t.resourcesHeading}</p>
            <ul className="md:space-y-3">
              {footerLinks.resources.map((link) => (
                <li key={link.name}>
                  <Link
                    to={link.href}
                    hrefLang={link.hrefLang}
                    className={LINK}
                  >
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label={t.companyLabel}>
            <p className="font-semibold text-white mb-1 md:mb-4">{t.companyHeading}</p>
            <ul className="md:space-y-3">
              {footerLinks.company.map((link) => (
                <li key={link.name}>
                  {link.href.startsWith('/') ? (
                    <Link
                      to={link.href}
                      hrefLang={link.hrefLang}
                      className={LINK}
                    >
                      {link.name}
                    </Link>
                  ) : (
                    <a
                      href={link.href}
                      className={LINK}
                    >
                      {link.name}
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </nav>
        </div>

        {!localized && (
        <nav aria-label={t.guidesLabel} className="mb-14 border-t border-surface-border pt-4 sm:mb-16 sm:pt-12">
          <div className="grid grid-cols-1 sm:grid-cols-2 min-[744px]:grid-cols-3 xl:grid-cols-5 gap-x-8 sm:gap-y-10">
            {guideGroups.map(({ cluster, posts }) => (
              <FooterGroup key={cluster} heading={CLUSTER_HEADING[cluster]} href={clusterHref(cluster)} long={posts.length > 8}>
                  {posts.map((post) => (
                    <li key={post.slug}>
                      <Link
                        to={`/blog/${post.slug}`}
                        className={GUIDE}
                      >
                        {post.title}
                      </Link>
                    </li>
                  ))}
              </FooterGroup>
            ))}
            {/* The parts of /features: they were in the header menu until 2026-12-29. */}
            <FooterGroup heading="What QuranWall does" href="/features">
              {featureNav.map((f) => (
                <li key={f.id}>
                  <Link to={`/features#${f.id}`} className={GUIDE}>{f.label}</Link>
                </li>
              ))}
            </FooterGroup>
          </div>
        </nav>
        )}

        <div className="w-full overflow-hidden flex items-center justify-center">
          <div className="text-[14vw] sm:text-[12vw] lg:text-[10vw] font-black text-white leading-none tracking-[-0.08em] select-none whitespace-nowrap text-center" style={{ letterSpacing: '-0.04em' }}>
            QURANWALL
          </div>
        </div>

        <LanguageSwitcher className="mt-8 space-y-1" />

        <p className={`mt-8 text-center ${rtl ? 'md:text-right' : 'md:text-left'} text-white/65 text-xs leading-relaxed`}>
          {t.trademark}
        </p>

        <div className="pt-6 border-t border-surface-border mt-6 flex flex-col md:flex-row md:justify-between md:items-center gap-3">
          <p className={`text-white/65 text-sm text-center ${rtl ? 'md:text-right' : 'md:text-left'}`}>
            {t.copyright}
          </p>
          <div className="flex items-baseline justify-center md:justify-end gap-2 sm:gap-3">
            <span className="text-white/65 font-light text-2xl sm:text-3xl lg:text-4xl tracking-tight">{t.builtBy}</span>
            <a
              href="https://www.karchi.xyz/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-white/65 hover:text-white transition-colors duration-300 inline-block py-1 text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-none"
              aria-label="karchi. digital agency"
            >
              karchi.
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
