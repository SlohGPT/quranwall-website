import { useEffect, useState } from 'react';
import { useLang } from '../i18n/LangContext';

/**
 * Today's date as an iPhone writes it on the Lock Screen, in the page's language. The server and the first client render
 * return `first` (default: a space that holds the line), so there is no hydration mismatch and nothing moves.
 */
export function useToday(first = '\u00a0'): string {
  const { htmlLang } = useLang();
  const [today, setToday] = useState(first);
  useEffect(() => {
    const locale = htmlLang === 'en' ? 'en-US' : htmlLang === 'ar' ? 'ar-u-ca-gregory-nu-latn' : htmlLang;
    setToday(new Date().toLocaleDateString(locale, { weekday: 'long', month: 'long', day: 'numeric' }));
  }, [htmlLang]);
  return today;
}
