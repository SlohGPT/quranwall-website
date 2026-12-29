import type { ReactNode } from 'react';
import Reveal from './ui/Reveal';
import SectionHeading from './ui/SectionHeading';
import StarPattern from './ui/StarPattern';
import { glassCardClass } from './ui/GlassCard';
import { PhoneFrame, QuranWidget, Wallpaper } from './mockup';
import { AppStoreScreen } from './mockup/AppScreens';
import AppScreen, { type Page } from './app/AppScreen';
import { LockPicture, LockScreenReal, type Look } from './app/LockWall';
import { appData, type AppLang } from './app/data';
import StepDiagram from './visuals/StepDiagram';
import en from '../data/i18n/en/home.json';
import { fill } from '../i18n/format';
import { useCopy, useLang, useLangSite } from '../i18n/LangContext';
import { useShowcaseVerses } from '../i18n/verses';
import { useRtl } from './copyVars';

export default function HowItWorksAndPreview() {
    const home = useCopy('home', en);
    const t = home.how;
    const app = appData(useLang().code as AppLang);
    const ayah = app.ayah('2:152');
    // The drawn app as a still picture: nothing in it takes a tap or the focus.
    const still = (start: Page) => (
        <div {...{ inert: '' }} className="absolute inset-0">
            <AppScreen d={app} date={home.demo.date} look={18} set={ayah} onSet={() => {}} justSet={false} previewLabel={home.demo.preview} start={start} hint={false} />
        </div>
    );
    const verses = useShowcaseVerses();
    const site = useLangSite();
    const rtl = useRtl();

    // The four beats of the real app flow. Each one is shown as a coded mini screen of the app.
    const screens: ReactNode[] = [
        <AppStoreScreen
            pictures={[['13:28', 18], ['2:152', 29]].map(([key, look]) => (
                <div key={key} className="h-full"><LockPicture ayah={app.ayah(key as string)} look={look as Look} date={home.demo.date} label={home.demo.preview} /></div>
            ))}
        />,
        still({ at: 'choices' }),
        still({ at: 'picked', ayah, from: { at: 'choices' } }),
        <LockScreenReal ayah={ayah} look={18} date={home.demo.date} />,
    ];
    const labelVars = { storeName: site.store.name, reference: ayah.ref, key: ayah.key, language: t.editionLanguage };
    const steps = t.steps.map((step, i) => ({
        number: `0${i + 1}`,
        title: step.title,
        description: step.description,
        label: fill(step.label, labelVars),
        screen: screens[i],
    }));

    return (
        <section id="how-it-works" className="section-space relative overflow-hidden bg-gradient-to-b from-surface via-surface-elevated to-surface">
            <div aria-hidden="true" className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/15 to-transparent" />
            <div aria-hidden="true" className="pointer-events-none absolute -left-40 top-1/3 h-[560px] w-[560px] rounded-full bg-[radial-gradient(closest-side,rgba(217,185,104,0.08),transparent)]" />
            <StarPattern opacity={0.025} fade="right" />

            <div className="container-main relative z-10">
                <SectionHeading eyebrow={t.eyebrow} title={t.title} muted={t.muted}>
                    {t.intro}
                </SectionHeading>

                <StepDiagram className="mx-auto mt-10 w-full max-w-[520px]" />

                {/* Storyboard: four columns from lg, a swipeable row of cards below that (the row bleeds to the screen edge). */}
                <ol
                    className="-mx-4 mt-10 flex snap-x snap-mandatory gap-5 overflow-x-auto px-4 pb-6 [scroll-padding-inline:1rem] [scrollbar-width:none] sm:-mx-6 sm:px-6 sm:[scroll-padding-inline:1.5rem] lg:mx-0 lg:mt-16 lg:grid lg:grid-cols-4 lg:gap-8 lg:overflow-visible lg:px-0 lg:pb-0 [&::-webkit-scrollbar]:hidden"
                    aria-label={t.listLabel}
                >
                    {steps.map((step, i) => (
                        <li key={step.number} className="w-[72vw] max-w-[270px] flex-none snap-center lg:w-auto lg:max-w-none">
                            <Reveal variant="card" delay={i * 0.08}>
                                <div className="flex items-center gap-3">
                                    <span className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full border border-brand/40 bg-surface-elevated text-base font-bold tracking-wide text-brand shadow-[0_0_20px_rgba(217,185,104,0.15)]">
                                        {step.number}
                                    </span>
                                    <span
                                        aria-hidden="true"
                                        className={`m-draw h-px flex-1 ${rtl ? 'bg-gradient-to-l' : 'bg-gradient-to-r'} from-brand/50 to-transparent ${i === steps.length - 1 ? 'opacity-0' : ''}`}
                                    />
                                </div>

                                <div role="img" aria-label={step.label} className="mx-auto mt-6 w-full max-w-[232px]">
                                    <PhoneFrame>{step.screen}</PhoneFrame>
                                </div>

                                <h3 className="mt-7 text-xl font-bold text-white sm:text-[22px]">{step.title}</h3>
                                <p className="mt-2 text-base leading-relaxed text-white/60">{step.description}</p>
                            </Reveal>
                        </li>
                    ))}
                </ol>

                {/* The widget: what can change by itself after setup */}
                <Reveal variant="light" className="mt-10 lg:mt-16">
                    <div className={`${glassCardClass} grid items-center gap-8 overflow-hidden p-6 sm:p-8 md:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] md:gap-12 lg:p-10`}>
                        <div>
                            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-brand">{t.widget.eyebrow}</p>
                            <h3 className="text-2xl font-bold text-white sm:text-3xl">{t.widget.title}</h3>
                            <p className="mt-3 max-w-md text-base leading-relaxed text-white/60 sm:text-lg">{t.widget.text}</p>
                        </div>

                        <div
                            role="img"
                            aria-label={t.widget.label}
                            className="relative mx-auto w-full max-w-[500px] overflow-hidden rounded-[28px] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.12)]"
                        >
                            <Wallpaper variant="emerald" />
                            <div className="relative flex items-stretch gap-[3%] px-[5%] py-[6%]">
                                <div className="w-[64%] flex-none">
                                    <QuranWidget size="medium" verse={verses[1]} />
                                </div>
                                <div className="w-[30%] flex-none">
                                    <QuranWidget size="small" verse={verses[3]} />
                                </div>
                            </div>
                        </div>
                    </div>
                </Reveal>
            </div>
        </section>
    );
}
