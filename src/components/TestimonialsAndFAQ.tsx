import { useState } from 'react';
import Reveal from './ui/Reveal';
import SectionHeading from './ui/SectionHeading';
import StarPattern from './ui/StarPattern';
import { glassCardClass } from './ui/GlassCard';
import en from '../data/i18n/en/home.json';
import { useCopy } from '../i18n/LangContext';
import { useRtl } from './copyVars';
import { Ground } from './PcScenes';

// The quotes, names and roles are in the language files (testimonials.items), in this order.
// Small on purpose: the files are 100 px wide and only 58 and 67 high, there are no larger ones.
const avatars = ['/assets/avatars/avatar-4.jpg', '/assets/avatars/avatar-5.jpg', '/assets/avatars/avatar-6.jpg'];

export default function TestimonialsAndFAQ() {
    const [openIndex, setOpenIndex] = useState<number | null>(0);
    const t = useCopy('home', en);
    const rtl = useRtl();
    const faqs = t.faq.items;
    const testimonials = t.testimonials.items.map((item, i) => ({ ...item, image: avatars[i] }));

    return (
        <section id="testimonials-faq" className="s-page wide section-space relative overflow-hidden bg-surface">
            <div aria-hidden="true" className="on-phone pointer-events-none absolute -right-40 top-20 h-[520px] w-[520px] rounded-full bg-[radial-gradient(closest-side,rgba(217,185,104,0.07),transparent)]" />
            <StarPattern opacity={0.022} fade="left" className="on-phone" />

            <div className="container-main relative">
                <div className="grid items-start gap-16 sm:gap-20 lg:grid-cols-2 lg:gap-24">

                    {/* LEFT COLUMN: Testimonials */}
                    <div className="s-quotes">
                        <SectionHeading eyebrow={t.testimonials.eyebrow} title={t.testimonials.title} muted={t.testimonials.muted} align="start" className="mb-8 sm:mb-12" />

                        <div className="quotes-list space-y-4">
                            {testimonials.map((testimonial, i) => (
                                <Reveal key={testimonial.author} delay={i * 0.06} className={(i % 2 === 1) !== rtl ? 'lg:ml-8' : 'lg:mr-8'}>
                                    <figure className={`${glassCardClass} overflow-hidden p-6 transition duration-300 hover:border-brand/30 sm:p-7`}>
                                        <blockquote>
                                            <p className="text-[17px] font-medium leading-relaxed text-white/90 sm:text-lg">
                                                {t.testimonials.quoteOpen}{testimonial.quote}{t.testimonials.quoteClose}
                                            </p>
                                        </blockquote>
                                        <figcaption className="mt-4 flex items-center gap-3">
                                            <img
                                                src={testimonial.image}
                                                alt={testimonial.author}
                                                width={28}
                                                height={28}
                                                className="h-7 w-7 flex-shrink-0 rounded-full object-cover"
                                                loading="lazy"
                                            />
                                            <div>
                                                <p className="text-[15px] font-semibold text-white">{testimonial.author}</p>
                                                <p className="text-sm text-white/60">
                                                    {testimonial.role}
                                                </p>
                                            </div>
                                        </figcaption>
                                    </figure>
                                </Reveal>
                            ))}
                        </div>
                    </div>

                    {/* RIGHT COLUMN: FAQ (answers stay in the DOM when collapsed, for SSR and crawlers) */}
                    <div id="faq" className="s-faq">
                        <Ground name="dome" />
                        <SectionHeading align="start" eyebrow={t.faq.eyebrow} title={t.faq.title} className="mb-8 sm:mb-12" />

                        <div className="faq-list space-y-3">
                            {faqs.map((faq, index) => {
                                const open = openIndex === index;
                                return (
                                    <Reveal key={index} delay={index * 0.06}>
                                        <div
                                            className={`faq-item ${glassCardClass} !rounded-[22px] overflow-hidden transition-colors duration-300 ${
                                                open ? '!border-brand/40 !bg-white/[0.05]' : 'hover:border-white/20'
                                            }`}
                                        >
                                            <h3>
                                                <button
                                                    type="button"
                                                    id={`faq-question-${index}`}
                                                    onClick={() => setOpenIndex(open ? null : index)}
                                                    className={`group flex w-full items-center justify-between gap-4 rounded-[22px] p-5 ${rtl ? 'text-right' : 'text-left'} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand sm:px-6`}
                                                    aria-expanded={open}
                                                    aria-controls={`faq-answer-${index}`}
                                                >
                                                    <span className={`font-medium leading-snug transition-colors ${open ? 'text-white' : 'text-white/80 group-hover:text-white'}`}>
                                                        {faq.question}
                                                    </span>
                                                    <span
                                                        aria-hidden="true"
                                                        className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full transition-all duration-[260ms] ease-[cubic-bezier(.22,1,.36,1)] ${
                                                            open ? 'rotate-45 bg-brand text-brand-ink' : 'bg-white/[0.06] text-white/50 group-hover:text-white'
                                                        }`}
                                                    >
                                                        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                                                        </svg>
                                                    </span>
                                                </button>
                                            </h3>
                                            {/* .fold (MotionCss.tsx): the row grows, nothing is measured; the text stays in the DOM */}
                                            <div
                                                id={`faq-answer-${index}`}
                                                role={open ? 'region' : undefined}
                                                aria-labelledby={`faq-question-${index}`}
                                                aria-hidden={!open}
                                                className="fold"
                                                data-open={open || undefined}
                                            >
                                                <div>
                                                    <p className="px-5 pb-6 text-[15px] leading-relaxed text-white/65 sm:px-6 lg:text-base">
                                                        {faq.answer}
                                                    </p>
                                                </div>
                                            </div>
                                        </div>
                                    </Reveal>
                                );
                            })}
                        </div>
                    </div>

                </div>
            </div>
        </section>
    );
}
