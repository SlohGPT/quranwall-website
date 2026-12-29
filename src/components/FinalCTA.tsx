import AppStoreButton from './AppStoreButton';
import Reveal from './ui/Reveal';
import StarPattern from './ui/StarPattern';
import { CAMPAIGNS } from '../lib/app-store';
import en from '../data/i18n/en/home.json';
import { useAppStoreUrl, useCopy, useLang } from '../i18n/LangContext';
import { appData, type AppLang } from './app/data';
import PhotoPhone from './home/PhotoPhone';
import BelieversText from './BelieversText';
import { EndLamp, EndPhone, Ground } from './PcScenes';

// The closing card: words and the button, and the person's Lock Screen on one of the app's photographs, cropped by the card.
export default function FinalCTA() {
  const t = useCopy('home', en).finalCta;
  const store = useAppStoreUrl();
  const d = appData(useLang().code as AppLang);
  return (
    <section data-hides-sticky className="wide bg-surface pb-20 sm:pb-28 lg:pb-36">
      <div className="container-main">
        <Reveal className="scene">
          <div className="s-end relative overflow-hidden rounded-[28px] border border-brand/25 bg-surface-elevated">
            <Ground name="dusk" />
            <EndLamp />
            <StarPattern opacity={0.04} className="on-phone" />
            <div className="end-in relative grid items-center gap-10 px-6 pt-12 text-center sm:px-12 sm:pt-16 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:px-20 lg:pt-0 lg:text-start">
              <div className="end-text move lg:py-24">
                <h2 className="text-[2rem] font-bold leading-[1.08] tracking-tight text-white min-[400px]:text-4xl sm:text-5xl">
                  <span className="block">{t.titleLine1}</span>{' '}
                  <span className="block text-white/40">{t.titleLine2}</span>
                </h2>
                <p className="lead mx-auto mt-5 max-w-md text-base leading-relaxed text-white/65 sm:text-lg lg:mx-0">{t.sub}</p>
                <div className="mt-7 flex justify-center lg:justify-start">
                  <AppStoreButton href={store(CAMPAIGNS.home)} size="lg" />
                </div>
                <p className="mt-5 text-sm text-white/65">
                  <BelieversText text={t.join} />
                </p>
              </div>
              <div aria-hidden="true" className="end-phone move mx-auto h-[23.5rem] w-[15.5rem] sm:h-[25.5rem] sm:w-[17rem] lg:mt-16 lg:h-[28rem]">
                <EndPhone />
                <div className="on-phone"><PhotoPhone photo="05" ayah={d.ayah(['fr', 'de', 'id'].includes(d.lang) ? '94:5' : '93:5')} size={36} /></div>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
