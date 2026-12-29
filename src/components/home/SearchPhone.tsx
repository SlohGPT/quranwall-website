import PhoneFrame from '../mockup/PhoneFrame';
import { C, Glass, Icon, PLAIN, StatusBar, type, u } from '../app/kit';
import { Card } from '../app/AppScreen';
import type { appData } from '../app/data';

const none = () => {};

/** The page "Change your ayah" with a reference typed in and the whole ayah it finds. A still picture (inert). */
export default function SearchPhone({ d, found }: { d: ReturnType<typeof appData>; found: string }) {
  const typed = d.lang === 'ar' ? found.replace(/\d/g, (n) => '٠١٢٣٤٥٦٧٨٩'[Number(n)]) : found;
  return (
    <PhoneFrame>
      <div {...{ inert: '' }} className="absolute inset-0">
        <Glass style={{ background: '#0d0c1e' }}>
          <StatusBar />
          <div className="absolute inset-x-0 bottom-0" style={{ top: u(62), borderRadius: `${u(38)} ${u(38)} 0 0`, background: C.ground, padding: `${u(22)} ${u(18)}` }}>
            <p style={type(34, 800, 41)}>{d.l('Change your ayah')}</p>
            <div className="flex items-center" style={{ marginTop: u(14), minHeight: u(50), padding: `0 ${u(12)}`, gap: u(8), borderRadius: u(14), background: C.surface, color: C.soft }}>
              <Icon name="search" size={20} weight={2.2} />
              <span className="flex items-center" style={{ ...type(19, 500, 24, PLAIN), color: '#fff' }}>
                <bdi>{typed}</bdi>
                <span style={{ width: u(2), height: u(24), marginInlineStart: u(3), background: C.gold }} />
              </span>
            </div>
            <div style={{ marginTop: u(16) }}><Card ayah={d.ayah(found)} onPick={none} /></div>
          </div>
        </Glass>
      </div>
    </PhoneFrame>
  );
}
