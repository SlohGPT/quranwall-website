// Single FAQ source. The visible FAQ (components/FAQ.tsx, components/TestimonialsAndFAQ.tsx)
// and every FAQPage JSON-LD (pages/Home.tsx, pages/Support.tsx) are generated from this array,
// so they can never drift. Facts follow the app code (docs/app-knowledge/, 2026-11-20), then the live App Store listing. No pricing on the website at all
// (Karol, 2026-11-16): no price, plan names, "free" or subscription wording; the App Store shows it.
// The English text lives in src/data/i18n/en/home.json (`faq.items`) with the rest of the home page; a translated
// page reads the same keys from its own language file and builds its schema with faqPageSchemaOf.
import en from './i18n/en/home.json';

export type Faq = { question: string; answer: string };

export const faqs: Faq[] = en.faq.items;

/** FAQPage structured data for a list of questions (English or a language's own). */
export function faqPageSchemaOf(items: Faq[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((f) => ({
      '@type': 'Question',
      name: f.question,
      acceptedAnswer: { '@type': 'Answer', text: f.answer },
    })),
  };
}

/** FAQPage structured data built from the same array as the visible FAQ. */
export const faqPageSchema = faqPageSchemaOf(faqs);
