import type { ReactNode } from 'react';
import PhoneFrame from '../mockup/PhoneFrame';
import { C, Glass, Icon, PLAIN, StatusBar, type, u } from '../app/kit';
import { Card } from '../app/AppScreen';
import type { appData } from '../app/data';

const none = () => {};
const MARKS = /[\u0610-\u061a\u0640\u064b-\u065f\u0670\u06d6-\u06ed\u08d3-\u08ff]/g;

/** The words searched for in the app's colour, as in CalmVerseBrowse.swift: in Arabic whole words (a part would break the joins). */
const marker = (word: string, arabic: boolean) => (text: string): ReactNode => {
  const gold = (s: string, key?: number) => <span key={key} style={{ color: C.gold }}>{s}</span>;
  if (arabic) return text.split(/( )/).map((w, i) => (w.replace(/\u0670/g, 'ا').replace(/\u0671/g, 'ا').replace(MARKS, '').includes(word) ? gold(w, i) : w));
  const at = text.search(new RegExp(word, 'i')); // not toLowerCase(): a Turkish capital dotted I would shift the place
  return at < 0 ? text : <>{text.slice(0, at)}{gold(text.slice(at, at + word.length))}{text.slice(at + word.length)}</>;
};

/** The page "Change your ayah" with a reference or a word typed in and the whole ayahs it finds. A still picture (inert). */
export default function SearchPhone({ d, found, word }: { d: ReturnType<typeof appData>; found: string[]; word?: string }) {
  const typed = word ?? (d.lang === 'ar' ? found[0].replace(/\d/g, (n) => '٠١٢٣٤٥٦٧٨٩'[Number(n)]) : found[0]);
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
            <div className="flex flex-col" style={{ marginTop: u(16), gap: u(10) }}>
              {found.map((key) => <Card key={key} ayah={d.ayah(key)} onPick={none} mark={word ? marker(word, d.lang === 'ar') : undefined} />)}
            </div>
          </div>
        </Glass>
      </div>
    </PhoneFrame>
  );
}
