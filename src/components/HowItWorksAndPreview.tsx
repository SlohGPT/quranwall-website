import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import Reveal from './ui/Reveal';
import SectionHeading from './ui/SectionHeading';
import StarPattern from './ui/StarPattern';
import { PhoneFrame } from './mockup';
import AppScreen, { type Page } from './app/AppScreen';
import { LockScreenReal } from './app/LockWall';
import { appData, type AppLang } from './app/data';
import en from '../data/i18n/en/home.json';
import { fill } from '../i18n/format';
import { useCopy, useIsLocalized, useLang } from '../i18n/LangContext';
import { useToday } from '../lib/today';
import { Wall } from './PcScenes';

/**
 * Three pictures: pick, look, done. The set-up is the help page's subject; the first step of the HowTo schema (get the
 * app, the one-time shortcut) is told in the second question under "Common questions".
 */
export default function HowItWorksAndPreview() {
    const home = useCopy('home', en);
    const t = home.how;
    const localized = useIsLocalized();
    const app = appData(useLang().code as AppLang);
    const today = useToday(home.demo.date);
    const ayah = app.ayah('97:3');
    // The drawn app as a still picture: nothing in it takes a tap or the focus.
    const still = (start: Page, look: 15 | 18) => (
        <div {...{ inert: '' }} className="absolute inset-0">
            <AppScreen d={app} date={today} look={look} set={ayah} onSet={() => {}} justSet={false} previewLabel={home.demo.preview} start={start} hint={false} size={40} />
        </div>
    );
    const screens: ReactNode[] = [
        still({ at: 'list', feeling: 'strength' }, 15),
        // the wide scene shows the open desert: at that size the words need a calm ground
        <>
            <div className="on-phone">{still({ at: 'picked', ayah, from: { at: 'choices' } }, 15)}</div>
            <div className="on-wide">{still({ at: 'picked', ayah, from: { at: 'choices' } }, 18)}</div>
        </>,
        <>
            <div className="on-phone"><LockScreenReal ayah={ayah} look={15} date={today} size={40} /></div>
            <div className="on-wide"><LockScreenReal ayah={ayah} src="/app/scenes/iw_18.webp" date={today} size={40} /></div>
        </>,
    ];
    const steps = t.steps.slice(1).map((step, i) => ({
        title: step.title,
        description: i === 2 ? t.done : step.description,
        label: fill(step.label, { key: ayah.key, language: t.editionLanguage }),
        screen: screens[i],
    }));

    return (
        <section id="how-it-works" className="s-how wide section-space relative overflow-hidden bg-surface-elevated/60">
            <div aria-hidden="true" className="on-phone pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-surface to-transparent" />
            <div aria-hidden="true" className="on-phone pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-surface to-transparent" />
            <Wall name="carved" n={7} w={844} h={2868} />
            <StarPattern opacity={0.025} className="on-phone" />

            <div className="container-main relative z-10">
                <SectionHeading align="center" eyebrow={t.eyebrow} title={t.title} muted={t.muted} />

                {/* Three columns from md, a swipeable row below that (it bleeds to the screen edge, the next phone shows). */}
                <ol
                    className="-mx-4 mt-10 flex snap-x snap-mandatory gap-4 overflow-x-auto px-[max(11vw,calc(50vw-160px))] pb-2 [scrollbar-width:none] sm:mt-14 md:mx-auto md:grid md:max-w-5xl md:grid-cols-3 md:gap-10 md:overflow-visible md:px-0 [&::-webkit-scrollbar]:hidden"
                    aria-label={t.listLabel}
                >
                    {steps.map((step, i) => (
                        <li key={step.title} className="w-[78vw] max-w-[320px] flex-none snap-center md:w-auto md:max-w-none">
                            <Reveal delay={i * 0.06} className="text-center">
                                <div role="img" aria-label={step.label} className="mx-auto w-full md:max-w-[250px]">
                                    <PhoneFrame>{step.screen}</PhoneFrame>
                                </div>
                                <h3 className="mt-6 text-xl font-bold tracking-tight text-white sm:text-[1.375rem]">
                                    <span className="text-brand">{i + 1}</span><span className="on-phone">{'\u2002'}</span>{step.title}
                                </h3>
                                <p className="mx-auto mt-2 max-w-[18rem] text-[15px] leading-relaxed text-white/60">{step.description}</p>
                            </Reveal>
                        </li>
                    ))}
                </ol>

                {!localized && (
                    <p className="how-link mt-8 text-center sm:mt-12">
                        <Link to="/support/set-up" className="inline-flex min-h-[44px] items-center font-semibold text-brand transition-colors hover:text-brand-light">
                            Set-up and help →
                        </Link>
                    </p>
                )}
            </div>
        </section>
    );
}
