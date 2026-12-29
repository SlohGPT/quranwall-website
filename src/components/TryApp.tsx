import AppDemo from './app/AppDemo';
import SectionHeading from './ui/SectionHeading';
import Reveal from './ui/Reveal';
import { Ground } from './PcScenes';
import en from '../data/i18n/en/home.json';
import { useCopy } from '../i18n/LangContext';

/** QuranWall to try on the page (src/components/app): one heading, one line, the phone. */
export default function TryApp() {
  const t = useCopy('home', en).demo;
  return (
    <section id="try" className="s-try wide relative overflow-hidden bg-surface pb-20 sm:pb-28 lg:pb-36">
      <Ground name="dawn" />
      <div className="container-main relative">
        <SectionHeading className="try-head" align="center" eyebrow={t.eyebrow} title={t.title} muted={t.muted}>{t.intro}</SectionHeading>
        <Reveal className="try-demo mt-10 sm:mt-14"><AppDemo copy={t} /></Reveal>
      </div>
    </section>
  );
}
