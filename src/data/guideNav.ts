/**
 * The two lists of the English header menu that fold open (components/Navigation.tsx). The same menu as on faithwall.app and
 * notewall.info: Features, How it works, Guides, Free tools, Help, then the app button. At most six guides, the last one
 * leads to all of them. The language pages have the same menu with the pages of their language (Navigation.tsx). The blog's topics and the parts of /features are linked in the footer.
 */
export type NavLink = { label: string; to: string };

export const guideNav: NavLink[] = [
  { label: 'Put a verse on your Lock Screen', to: '/blog/quran-verse-iphone-lock-screen' },
  { label: 'Daily ayah on your Lock Screen', to: '/daily-ayah-lock-screen' },
  { label: 'Ramadan 2027', to: '/blog/ramadan-lock-screen-iphone' },
  { label: 'Islamic widgets', to: '/blog/islamic-widgets-iphone' },
  { label: 'Muslim apps compared', to: '/blog/best-muslim-app-for-iphone-2026' },
  { label: 'All guides', to: '/blog' },
];

export const toolNav: NavLink[] = [
  { label: 'Quran wallpapers', to: '/wallpapers' },
  { label: 'Random Quran verse', to: '/random-quran-verse' },
  { label: 'Ayah of the day', to: '/ayah-of-the-day' },
];
