import { ComponentProps } from 'react';
import ui from '../data/i18n/en/ui.json';
import { useCopy } from '../i18n/LangContext';

interface AppStoreButtonProps extends Omit<ComponentProps<'a'>, 'children'> {
    theme?: 'dark' | 'light';
    // 'md' = 44 px (footer, standalone spots). 'lg' = 48 px on phones and 56 px from lg up, the same height as the
    // primary button beside it (hero, final CTA, install cards). Scaled by height only; width follows the aspect ratio.
    // 'xl' = 56 px on phones, 64 px from lg up: the in-post install cards, where the badge is the one action.
    size?: 'md' | 'lg' | 'xl';
}

// Apple's official "Download on the App Store" badge (US-UK, SVG), served unmodified from /public/badges.
// The files' viewBox is 119.66407 x 40; scaled to 44 px tall that is 131.63 px wide (132 here), so the box is
// reserved up front (no layout shift). Apple's rules: never alter or recolor the artwork, keep it at least 40 px
// tall, leave clear space of at least a quarter of its height around it, one badge per card or section.
const BADGE_HEIGHT = 44;
const BADGE_WIDTH = Math.round((119.66407 / 40) * BADGE_HEIGHT); // 132

export default function AppStoreButton({ theme = 'light', size = 'md', className = '', ...props }: AppStoreButtonProps) {
    const t = useCopy('ui', ui).appStoreButton;
    // theme 'light' = the white badge, theme 'dark' = the black badge.
    const src = theme === 'dark' ? '/badges/app-store-black.svg' : '/badges/app-store-white.svg';

    return (
        <a
            target="_blank"
            rel="noopener noreferrer"
            className={`inline-block shrink-0 transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-surface rounded-[10px] ${className}`}
            {...props}
        >
            <img
                src={src}
                alt={t.alt}
                width={size === 'xl' ? Math.round((119.66407 / 40) * 56) : BADGE_WIDTH}
                height={size === 'xl' ? 56 : BADGE_HEIGHT}
                className={size === 'xl' ? 'block h-14 w-auto lg:h-16' : size === 'lg' ? 'block h-12 w-auto lg:h-14' : 'block'}
                decoding="async"
            />
        </a>
    );
}
