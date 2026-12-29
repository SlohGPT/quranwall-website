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
    // short and without commas, the first letter large: "Tue Dec 29", "Di. 29. Dez.", "Mar. 29 déc.";
    // Arabic without the article of the weekday, "ثلاثاء 29 ديسمبر" (seen on iOS 26.5)
    const s = new Date().toLocaleDateString(locale, { weekday: 'short', month: 'short', day: 'numeric' }).replace(/[,،]/g, '').replace(/^ال/, '');
    setToday(s.charAt(0).toLocaleUpperCase(locale) + s.slice(1));
  }, [htmlLang]);
  return today;
}
