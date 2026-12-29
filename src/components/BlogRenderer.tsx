import { Fragment, createElement, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { AyahPhone, Niche, Photo, StepsPhone, type PhonePicture } from './article/scenes';
import { LIGHT, articlePictures } from '../lib/article-pictures';
import AppStoreButton from './AppStoreButton';
import AppNudge from './AppNudge';
import AyatBlock from './AyatBlock';
import { APP_STORE_ID, CAMPAIGNS, appStoreUrl } from '../lib/app-store';
import { headingIds } from '../lib/headings';
import { leadItems } from '../lib/postIcons';
import { bigFlexIndexes, type RhythmItem } from '../lib/visualRhythm';
import { renderMarkdown, type MdComponents } from '../lib/markdown';
import type { BlogSection } from '../types/blog';
import enArticle from '../data/i18n/en/article.json';
import { useAppStoreUrl, useCopy, useIsLocalized, usePagePath } from '../i18n/LangContext';
import { localLinks } from '../i18n/format';

/** Body copy: one size for paragraphs, list items, steps and callout text (from 744 px up: .qa-txt in article/look.ts). */
const BODY = 'qa-txt text-[18px] leading-[1.7]';

const MD: MdComponents = {
  a: ({ href, children }) => {
    const isInternal = href.startsWith('/') || href.startsWith('https://quranwall.com');
    const internalPath = isInternal ? href.replace(/^https:\/\/quranwall\.com/, '') : href;
    if (isInternal) {
      return (
        <Link to={internalPath} className="text-brand hover:text-brand-light underline underline-offset-2">
          {children}
        </Link>
      );
    }
    // An in-body link to this app on the App Store gets the in-body token (qw-web-blog), built in code,
    // whatever query string the post JSON carries.
    const outHref = href.includes('apps.apple.com') && href.includes(`id${APP_STORE_ID}`) ? appStoreUrl(CAMPAIGNS.blog) : href;
    return (
      <a href={outHref} target="_blank" rel="noopener noreferrer" className="text-brand hover:text-brand-light underline underline-offset-2">
        {children}
      </a>
    );
  },
  strong: ({ children }) => <strong className="font-semibold text-white">{children}</strong>,
  p: ({ children }) => <p className="text-white/80">{children}</p>,
  // Elements the posts do not use yet. Styled now so a future table, list or quote renders properly.
  h: ({ level, children }) =>
    level === 3 ? (
      <h3 className="!mt-9 mb-2 text-[21px] font-bold leading-[1.3] text-white min-[1180px]:text-[23px]">{children}</h3>
    ) : (
      createElement(`h${level}`, { className: 'font-bold text-white' }, children)
    ),
  ul: ({ children }) => <ul className="my-3 list-disc space-y-2 pl-6 marker:text-brand">{children}</ul>,
  ol: ({ start, children }) => <ol start={start} className="my-3 list-decimal space-y-2 pl-6 marker:text-brand">{children}</ol>,
  li: ({ children }) => <li className="pl-1 text-inherit [&>ul]:mt-1.5 [&>ol]:mt-1.5 [&>ul]:space-y-1.5 [&>ol]:space-y-1.5">{children}</li>,
  blockquote: ({ children }) => (
    <blockquote className="my-4 border-l-4 border-brand pl-5 font-serif text-[20px] leading-[1.5] text-white min-[1180px]:text-[22px]">{children}</blockquote>
  ),
  code: ({ children }) => <code className="rounded bg-white/[0.08] px-1.5 py-0.5 font-mono text-[15px] text-white min-[744px]:text-[.88em]">{children}</code>,
  // From 640 px up a scrolling table; under 640 px every row is a stacked card (cells carry their column header).
  table: ({ label, children }) => (
    <div className="relative my-4">
      <div
        role="region"
        tabIndex={0}
        aria-label={label}
        className="overflow-x-auto rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
      >
        <table className="min-w-[520px] w-full border-collapse text-left text-[16px] leading-[1.5] max-sm:block max-sm:min-w-0 min-[744px]:text-[18px]">{children}</table>
      </div>
      <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 w-6 bg-gradient-to-l from-surface to-transparent max-sm:hidden" />
    </div>
  ),
  thead: ({ children }) => <thead className="bg-surface-elevated max-sm:sr-only">{children}</thead>,
  tbody: ({ children }) => <tbody className="[&>tr:nth-child(even)]:bg-white/[0.03] max-sm:block">{children}</tbody>,
  tr: ({ children }) => (
    <tr className="max-sm:mb-3 max-sm:block max-sm:rounded-xl max-sm:border max-sm:border-white/10 max-sm:bg-surface-card max-sm:p-3">{children}</tr>
  ),
  th: ({ align, children }) => (
    <th style={align ? { textAlign: align } : undefined} className="sticky left-0 border-b border-white/10 bg-surface-elevated px-[14px] py-3 font-semibold text-white first:z-10">{children}</th>
  ),
  td: ({ align, label, children }) => (
    <td
      data-label={label}
      style={align ? { textAlign: align } : undefined}
      className="border-b border-white/[0.06] px-[14px] py-3 text-white/80 first:sticky first:left-0 first:z-10 first:bg-surface max-sm:static max-sm:flex max-sm:justify-between max-sm:gap-4 max-sm:border-0 max-sm:bg-transparent max-sm:px-1 max-sm:py-1.5 max-sm:text-right max-sm:before:shrink-0 max-sm:before:text-left max-sm:before:font-semibold max-sm:before:text-white max-sm:before:content-[attr(data-label)] max-sm:first:bg-transparent"
    >
      {children}
    </td>
  ),
};

function Markdown({ text }: { text: string }) {
  // Translated pages write links to other pages as [[page-id|text]] (src/i18n/format.ts); English text is used as is.
  const localized = useIsLocalized();
  const pathOf = usePagePath();
  return renderMarkdown(localized ? localLinks(text, pathOf) : text, MD);
}

/** Characters of reader-facing text in a section (links do not count). */
function textLength(section: BlogSection): number {
  switch (section.type) {
    case 'heading':
    case 'paragraph':
      return section.text.length;
    case 'callout':
      return (section.title?.length ?? 0) + section.content.length;
    case 'tip':
    case 'highlight':
    case 'important':
      return section.content.length;
    case 'stat':
      return section.number.length + section.label.length + (section.description?.length ?? 0);
    case 'steps':
    case 'list':
      return section.items.reduce((n, item) => n + item.length, 0);
    case 'verse':
      return section.text.length + section.reference.length;
    case 'ayat':
      return section.title.length + section.rows.reduce((n, row) => n + (row.transliteration?.length ?? 0) + (row.translation?.length ?? 0), 0);
    case 'cta':
      return section.title.length + section.description.length;
    default:
      return 0;
  }
}

/**
 * Where the one mid-article install card goes (the section index it sits in front of), or -1.
 * Candidates are the H2s from the third one on; the card goes before the first candidate s where
 * (a) it is at least 3 sections after the illustration, (b) the section before it is not an image,
 * (c) every 'cta' block is more than 3 sections away, and (d) at least 30 % of the article's text
 * comes before it. QuranWall posts have no illustration blocks; the illustration is the hero photo above the
 * article, which counts as sitting before section 0 (index -1). There is no image block type yet, so (b) only
 * guards a future one.
 */
function midCardIndex(sections: BlogSection[], h2Indexes: number[]): number {
  const illustrationAt = -1;
  const total = sections.reduce((n, sec) => n + textLength(sec), 0);
  const ctaIndexes = sections.flatMap((sec, i) => (sec.type === 'cta' ? [i] : []));
  let before = 0;
  let counted = 0; // sections[0..counted-1] are in `before`
  for (const s of h2Indexes.slice(2)) {
    for (; counted < s; counted++) before += textLength(sections[counted]);
    if (
      s - illustrationAt >= 3 &&
      (sections[s - 1]?.type as string | undefined) !== 'image' &&
      ctaIndexes.every((c) => Math.abs(c - s) > 3) &&
      before >= 0.3 * total
    ) {
      return s;
    }
  }
  return -1;
}

type CalloutSection = Extract<BlogSection, { type: 'callout' }>;

/** The "Quick Answer" callout. Exported so the post page can lift it above the cover. */
export function Callout({ section, className = '' }: { section: CalloutSection; className?: string }) {
  return (
    <div className={`qa-answer ${className}`}>
      {section.title && <p>{section.title}</p>}
      <div className={`text-white/90 ${BODY}`}>
        <Markdown text={section.content} />
      </div>
    </div>
  );
}

type VerseSection = Extract<BlogSection, { type: 'verse' }>;

/** "Quran 13:28 (Sahih International)" -> "Quran 13:28": the Lock Screen shows the short reference, the caption keeps the full one. */
const shortReference = (reference: string) => reference.replace(/\s*\([^)]*\)\s*$/, '');

function VerseFigure({ section, wall }: { section: VerseSection; wall: string }) {
  return (
    <figure>
      <blockquote dir="ltr" className="qa-phone">
        <AyahPhone text={section.text} reference={shortReference(section.reference)} wall={wall} />
      </blockquote>
      <figcaption>{section.reference} on an iPhone Lock Screen</figcaption>
    </figure>
  );
}

function Steps({ items }: { items: string[] }) {
  return (
    <ol className="qa-steps">
      {items.map((item, idx) => (
        <li key={idx}>
          <div className={`min-w-0 ${BODY}`}>
            <Markdown text={item} />
          </div>
        </li>
      ))}
    </ol>
  );
}

/** A phone on a scene with steps or rows beside it. */
function PhoneBeside({ kind, wall, on, children }: { kind: PhonePicture; wall: string; on?: string; children: ReactNode }) {
  return (
    <div className={`qa-wide qa-scene qa-pair ${on ? 'qa-shade' : 'qa-violet'}`}>
      {on && <Photo name={on} />}
      <StepsPhone kind={kind} wall={wall} />
      <div className="qa-side">{children}</div>
    </div>
  );
}

interface Props {
  sections: BlogSection[];
  /** The post page already rendered sections[0] (a callout) above the cover: skip it here, indexes stay the same. */
  skipLead?: boolean;
  /** The post, for its pictures (src/data/article-pictures.json). Guide pages in a language pass their page id. */
  slug?: string;
  /**
   * 'blog' = posts: a mid card and the post's closing CTA as an install card.
   * 'pillar' = guide pages: the closing CTA keeps the plain block, no mid card.
   */
  pageType?: 'blog' | 'pillar';
}

export default function BlogRenderer({ sections, skipLead = false, slug = '', pageType = 'blog' }: Props) {
  const isPost = pageType === 'blog';
  const t = useCopy('article', enArticle);
  const store = useAppStoreUrl();
  const pictures = articlePictures(slug);
  const h2Indexes = sections.flatMap((sec, i) => (sec.type === 'heading' && sec.level === 2 ? [i] : []));
  const midAt = isPost ? midCardIndex(sections, h2Indexes) : -1;
  // Verses and stats draw as a phone or a figure only with enough reading text around them; the rest render quiet
  // (src/lib/visualRhythm.ts). A verse that fits as a Lock Screen phone is the post's own picture, so it takes the
  // place of the wide view; posts with no such verse have the view before the first H2.
  const rhythm = sections.map((sec, i): RhythmItem => ({
    kind: sec.type === 'verse' || sec.type === 'stat' ? 'flex' : sec.type === 'cta' ? 'end' : 'text',
    chars: skipLead && i === 0 ? 0 : textLength(sec),
    rank: sec.type === 'stat' ? 1 : 0,
  }));
  const withoutScene = bigFlexIndexes(rhythm, [midAt]);
  const verseCarries = [...withoutScene].some((i) => sections[i].type === 'verse');
  const sceneAt = isPost && !verseCarries ? (h2Indexes[0] ?? -1) : -1;
  const bigFlex = sceneAt === -1 ? withoutScene : bigFlexIndexes(rhythm, [sceneAt, midAt]);
  const ids = headingIds(sections);

  // A verse on a phone and the steps next to it share one scene: the verse stands before its steps, or right after them.
  const isBigVerse = (i: number) => sections[i]?.type === 'verse' && bigFlex.has(i);
  const stepsFirst = (i: number): boolean => sections[i]?.type === 'steps' && isBigVerse(i + 1) && !phoneFirst(i - 1);
  const phoneFirst = (i: number): boolean => isBigVerse(i) && sections[i + 1]?.type === 'steps' && !stepsFirst(i - 1);

  /** The id of the heading a section stands under: pictures are chosen by it. */
  let under = '';
  let nicheUnder = 'none yet';
  let h2 = 0;

  return (
    <div className="post-prose">
      {sections.map((section, i) => {
        if (section.type === 'heading') under = ids[i] ?? '';
        if (section.type === 'heading' && section.level === 2) h2 += 1;
        const picture = pictures.under[under] ?? (section.type !== 'heading' || section.level === 2 ? pictures.under[`#${h2}`] : undefined) ?? {};
        const beside = { on: picture.on, wall: picture.wall ?? pictures.walls[0] };
        const block = (() => {
          switch (section.type) {
            case 'heading': {
              const Tag = section.level === 2 ? 'h2' : 'h3';
              const size = section.level === 2 ? 'text-[26px] leading-[1.25]' : 'text-[21px] leading-[1.3]';
              return (
                <Tag id={ids[i]} className={`${size} scroll-mt-3 font-bold tracking-tight text-white`}>
                  {section.text}
                </Tag>
              );
            }

            case 'paragraph':
              return (
                <div className={`text-white/80 ${BODY}`}>
                  <Markdown text={section.text} />
                </div>
              );

            case 'callout':
              if (skipLead && i === 0) return null;
              return <Callout section={section} className="qa-again" />;

            case 'tip':
            case 'important':
              return (
                <div className="qa-note">
                  <p>{section.type === 'tip' ? t.tip : t.important}</p>
                  <div className={`text-white/90 ${BODY}`}>
                    <Markdown text={section.content} />
                  </div>
                </div>
              );

            case 'highlight':
              return (
                <div className="qa-keep">
                  <div className={`text-white/90 ${BODY}`}>
                    <Markdown text={section.content} />
                  </div>
                </div>
              );

            case 'stat':
              return (
                <div className={`qa-figure ${section.number.length > 5 ? 'long' : ''}`}>
                  <p>{section.number}</p>
                  <p>{section.label}</p>
                  {section.description && <p>{section.description}</p>}
                </div>
              );

            case 'steps': {
              // Steps right after a verse on a phone stand beside it (case 'verse'); steps right before one take its phone in here.
              if (phoneFirst(i - 1)) return null;
              const after = sections[i + 1];
              if (after?.type === 'verse' && stepsFirst(i)) {
                return (
                  <div className="qa-wide qa-scene qa-pair qa-flip qa-shade">
                    <Photo name={pictures.ground} />
                    <div className="qa-side"><Steps items={section.items} /></div>
                    <VerseFigure section={after} wall={pictures.walls[1]} />
                  </div>
                );
              }
              if (!picture.steps) return <Steps items={section.items} />;
              return <PhoneBeside kind={picture.steps} {...beside}><Steps items={section.items} /></PhoneBeside>;
            }

            case 'list': {
              // Items that start with a bold label ("**Widget:** text") are rows: the label, then its words.
              // post-keylist and font-bold are what scripts/lint-facts.mjs (postListLeads) reads the labels by.
              const rows = leadItems(section.items);
              const list = rows ? (
                <ul className="post-keylist qa-rows">
                  {rows.map((row, idx) => (
                    <li key={idx}>
                      {row.label && <div className={`lab font-bold ${/^[*\d:–-]+$/.test(row.label) ? 'num' : ''}`}><Markdown text={row.label} /></div>}
                      {row.text && <div className="say"><Markdown text={row.text} /></div>}
                    </li>
                  ))}
                </ul>
              ) : (
                <ul className="qa-list">
                  {section.items.map((item, idx) => (
                    <li key={idx} className={BODY}>
                      <Markdown text={item} />
                    </li>
                  ))}
                </ul>
              );
              if (picture.list) return <PhoneBeside kind={picture.list} {...beside}>{list}</PhoneBeside>;
              // One niche under a heading, beside its first list.
              if (!picture.niche || nicheUnder === under) return list;
              nicheUnder = under;
              return <div className="qa-beside">{list}<Niche name={picture.niche} /></div>;
            }

            case 'verse': {
              if (!bigFlex.has(i)) {
                return (
                  <blockquote className="qa-quote">
                    <p dir="auto" className="font-serif text-[20px] leading-[1.55]">{section.text}</p>
                    <cite>{section.reference}</cite>
                  </blockquote>
                );
              }
              const next = sections[i + 1];
              if (stepsFirst(i - 1)) return null;
              const figure = <VerseFigure section={section} wall={pictures.walls[1]} />;
              if (next?.type !== 'steps' || !phoneFirst(i)) {
                const light = LIGHT.includes(pictures.ground) ? 'qa-light' : 'qa-dark';
                return <div className={`qa-wide qa-scene ${pictures.ground === 'arcade' ? 'qa-arch' : 'qa-solo'} ${light}`}><Photo name={pictures.ground} />{figure}</div>;
              }
              return (
                <div className="qa-wide qa-scene qa-pair qa-shade">
                  <Photo name={pictures.ground} />
                  {figure}
                  <div className="qa-side"><Steps items={next.items} /></div>
                </div>
              );
            }

            case 'ayat':
              return <AyatBlock section={section} />;

            case 'cta':
              if (isPost) {
                // The post's own closing copy, as the last scene (no price line: no pricing on the website).
                return <AppNudge placement="end" campaign={CAMPAIGNS.blogEnd} title={section.title} description={section.description} />;
              }
              // Guide pages keep their plain closing words; not an install card, so it hides the sticky bar.
              return (
                <div data-hides-sticky className="qa-wide qa-end">
                  <Photo name="ramadan" />
                  <h3 className="h text-2xl font-bold text-white">{section.title}</h3>
                  <p className="d mx-auto mt-3 mb-6 max-w-xl text-white/90">{section.description}</p>
                  <div className="flex justify-center">
                    <AppStoreButton href={store(CAMPAIGNS.pillar)} theme="light" size="lg" />
                  </div>
                </div>
              );

            default:
              return null;
          }
        })();

        return (
          <Fragment key={i}>
            {i === midAt && <AppNudge placement="mid" campaign={CAMPAIGNS.blogMid} />}
            {(i === sceneAt || (section.type === 'heading' && picture.view)) && (
              <div aria-hidden="true" className="qa-wide qa-view"><Photo name={i === sceneAt ? pictures.ground : picture.view!} /></div>
            )}
            {block}
          </Fragment>
        );
      })}
    </div>
  );
}
