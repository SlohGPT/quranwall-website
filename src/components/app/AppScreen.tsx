import { useState, type ReactNode } from 'react';
import { ARABIC, C, Glass, GoldButton, HomeBar, Icon, PLAIN, Speaker, StatusBar, type, u } from './kit';
import { FEELINGS, type appData, type DemoAyah, type Feeling } from './data';
import { LockPicture, type Look } from './LockWall';

type Data = ReturnType<typeof appData>;
/** Kept here and not in index.css: the shared stylesheet is inlined only up to 16 KB (scripts/prerender.mjs).
 * A pressed button gives way like in the app; the hint ring stops by itself and for reduced motion. */
const APP_CSS = `.app-press { transition: transform .15s ease-out; -webkit-tap-highlight-color: transparent; }
.app-press:active { transform: scale(.98); }
.app-page { animation: appIn .2s ease-in-out; }
.app-hint { animation: appHint 1.8s ease-out 1.2s 5 both; }
.app-scroll { overflow-y: auto; overscroll-behavior: contain; scrollbar-width: none; }
.app-scroll::-webkit-scrollbar { display: none; }
.app-lines { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 3; overflow: hidden; }
@keyframes appIn { from { opacity: 0 } }
@keyframes appHint { 0% { box-shadow: 0 0 0 0 rgba(217,185,104,.7) } 100% { box-shadow: 0 0 0 calc(var(--u) * 14) rgba(217,185,104,0) } }
@media (prefers-reduced-motion: reduce) { .app-page, .app-hint { animation: none } .app-press { transition: none } }`;

/** The app sets the four feelings two beside each other only where the widest name fits half a line (CalmVersePage.swift:
 * name + 28 > 180 points = one per line). Measured in SF semibold 16: ar 100, tr 133, id 153, en 161, fr 179, de 186. */
const TWO_BESIDE = ['ar', 'tr'];

export type Page = { at: 'choices' } | { at: 'list'; feeling: Feeling } | { at: 'picked'; ayah: DemoAyah; from: Page };

function Row({ emoji, title, value, last }: { emoji: string; title: string; value?: string; last?: boolean }) {
  return (
    <div className="relative flex items-center" style={{ minHeight: u(56), padding: `${u(8)} ${u(14)}`, gap: u(12) }}>
      <span aria-hidden="true" className="text-center" style={{ fontSize: u(23), lineHeight: 1, width: u(30) }}>{emoji}</span>
      <span className="flex-1" style={type(17, 600)}>{title}</span>
      {value && <span style={{ ...type(16, 400, 21, PLAIN), color: C.soft }}>{value}</span>}
      <Icon name="chevron" size={14} weight={3.4} style={{ color: C.faint }} />
      {!last && <span aria-hidden="true" className="absolute" style={{ insetInlineStart: u(56), insetInlineEnd: 0, bottom: 0, height: 1, background: C.hair }} />}
    </div>
  );
}

export function Card({ ayah, onPick, mark = (text) => text }: { ayah: DemoAyah; onPick: () => void; /** colours the words searched for */ mark?: (text: string) => ReactNode }) {
  return (
    <button type="button" onClick={onPick} className="app-press block w-full text-start" style={{ padding: u(14), borderRadius: u(16), background: C.surface }}>
      <span className="block" style={{ ...type(15, 700, 20), color: C.gold }}>{ayah.ref}</span>
      <span lang="ar" dir="rtl" className="block text-start" style={{ marginTop: u(6), fontFamily: ARABIC, fontSize: u(22), lineHeight: 2.449 }}>{mark(ayah.arabic)}</span>
      {ayah.text && <span className="app-lines" style={{ ...type(15, 400, 20, PLAIN), marginTop: u(6), color: C.soft }}>{mark(ayah.text)}</span>}
    </button>
  );
}

function Bar({ title, d, onBack, onClose }: { title?: string; d: Data; onBack: () => void; onClose: () => void }) {
  const b = { width: u(44), height: u(44), color: C.gold };
  return (
    <div className="flex flex-none items-center" style={{ padding: `${u(16)} ${u(8)} ${u(8)}`, gap: u(4) }}>
      <button type="button" aria-label={d.l('Back')} onClick={onBack} className="app-press relative after:absolute after:-inset-1.5 after:content-[''] grid place-items-center rtl:-scale-x-100" style={b}><Icon name="back" size={22} weight={3} /></button>
      <span className="flex-1 text-center" style={type(17, 600)}>{title}</span>
      <button type="button" aria-label={d.l('Close')} onClick={onClose} className="app-press relative after:absolute after:-inset-1.5 after:content-[''] grid place-items-center" style={b}><Icon name="close" size={18} weight={3.4} /></button>
    </div>
  );
}

function Header({ children }: { children: string }) {
  return <p style={{ ...type(15, 700, 20), color: C.soft, paddingInlineStart: u(8), paddingTop: u(4) }}>{children}</p>;
}

/** Home, and over it the sheet "Change your ayah". */
export default function AppScreen({ d, date, look, set, onSet, justSet, previewLabel, start = { at: 'choices' }, hint = true, size }: { d: Data; date: string; look: Look | 20; set: DemoAyah; onSet: (a: DemoAyah) => void; justSet: boolean; previewLabel: string; start?: Page | null; hint?: boolean; /** The app's text size for the Lock Screen picture (points of a 402 wide screen). */ size?: number }) {
  const [page, setPage] = useState<Page | null>(start);
  const close = () => setPage(null);

  return (
    <Glass style={{ background: C.ground }}>
      <style>{APP_CSS}</style>
      <StatusBar />
      {/* Home */}
      <div className="absolute inset-0 flex flex-col" aria-hidden={page ? true : undefined} style={{ paddingTop: u(114), visibility: page ? 'hidden' : undefined }}>
        <p style={{ ...type(34, 700, 41), padding: `${u(3)} ${u(16)} ${u(8)}` }}>QuranWall</p>
        <div className="relative" style={{ padding: `${u(20)} ${u(20)} ${u(16)}` }}>
          {set.text ? <p style={type(17, 400, 22, PLAIN)}>{set.text}</p> : <p lang="ar" style={type(17, 400, 30, PLAIN)}>{set.arabic}</p>}
          <p className="flex items-center" style={{ ...type(13, 400, 18, PLAIN), color: C.soft, marginTop: u(8), gap: u(12) }}>{set.ref}<Speaker /></p>
          <span aria-hidden="true" className="absolute inset-x-0 bottom-0" style={{ height: 1, background: 'rgba(255,255,255,.12)' }} />
        </div>
        <p className="flex items-center justify-center text-center" style={{ ...type(15, 600, 20), color: C.soft, minHeight: u(44), marginTop: u(16), gap: u(9), padding: `0 ${u(20)}` }}>
          {justSet ? d.l('It is set. Swipe down from the top and look.') : null}
          {justSet && <span className="grid flex-none place-items-center" style={{ ...type(12, 800, 12), width: u(24), height: u(24), borderRadius: '50%', background: 'rgba(217,185,104,.14)', color: C.gold }}>?</span>}
        </p>
        <div className="mt-auto" style={{ padding: `0 ${u(16)} ${u(20)}` }}>
          <button type="button" onClick={() => setPage({ at: 'choices' })} className="app-press flex w-full items-center text-start" style={{ gap: u(10), padding: `${u(17)} ${u(20)}`, borderRadius: u(18), background: C.gold, color: C.ink }}>
            <Icon name="book" size={25} />
            <span className="flex-1" style={type(20, 700, 24)}>{d.l('Change your ayah')}</span>
            <Icon name="chevron" size={17} weight={3} style={{ opacity: 0.6 }} />
          </button>
        </div>
        <div className="flex justify-around" style={{ borderTop: '1px solid rgba(255,255,255,.08)', padding: `${u(8)} ${u(40)} ${u(36)}` }}>
          {([['house', 'Home', C.gold], ['gear', 'Settings', C.tabOff]] as const).map(([icon, name, color]) => (
            <span key={name} className="flex flex-col items-center" style={{ ...type(12, 400, 16, PLAIN), color, gap: u(4) }}><Icon name={icon} size={26} weight={1.7} />{d.l(name)}</span>
          ))}
        </div>
      </div>

      {/* the sheet */}
      {page && (
        <div className="absolute inset-0 bg-black/40">
          <div className="absolute inset-x-0 bottom-0 overflow-hidden" style={{ top: u(62), borderRadius: `${u(38)} ${u(38)} 0 0`, background: C.ground }}>
            <div key={page.at} className="app-page absolute inset-0 flex flex-col">
              {page.at === 'choices' && (
                <>
                  <div className="flex-none" style={{ padding: `${u(20)} ${u(18)} ${u(10)}` }}>
                    <div className="flex items-start" style={{ gap: u(8) }}>
                      <div className="flex-1">
                        <p style={type(34, 800, 41)}>{d.l('Change your ayah')}</p>
                        <p style={{ ...type(16, 400, 21), color: C.soft, marginTop: u(4) }}>{d.l('Tap an ayah, or search the whole Qur’an.')}</p>
                      </div>
                      <button type="button" aria-label={d.l('Close')} onClick={close} className="app-press relative after:absolute after:-inset-1.5 after:content-[''] grid flex-none place-items-center" style={{ width: u(44), height: u(44) }}><Icon name="close" size={17} weight={3.4} /></button>
                    </div>
                    <div className="flex items-center" style={{ marginTop: u(10), minHeight: u(48), padding: `0 ${u(12)}`, gap: u(8), borderRadius: u(14), background: C.surface, color: C.soft }}>
                      <Icon name="search" size={20} weight={2.2} />
                      <span style={{ ...type(17, 400, 22, PLAIN), color: C.faint }}>{d.l('%@, or a word').replace('%@', d.lang === 'ar' ? '٢:٢٥٥' : '2:255')}</span>
                    </div>
                  </div>
                  <div className="app-scroll flex min-h-0 flex-1 flex-col" style={{ gap: u(10), padding: `${u(2)} ${u(18)} ${u(30)}` }}>
                    <Header>{d.l('Well-loved')}</Header>
                    {d.loved.map((a) => <Card key={a.key} ayah={a} onPick={() => setPage({ at: 'picked', ayah: a, from: { at: 'choices' } })} />)}
                    <Header>{d.l('How are you today?')}</Header>
                    <div data-moods className="grid flex-none" style={{ gap: u(6), gridTemplateColumns: TWO_BESIDE.includes(d.lang) ? '1fr 1fr' : '1fr' }}>
                      {FEELINGS.map((f, i) => (
                        <button key={f.id} type="button" onClick={() => setPage({ at: 'list', feeling: f.id })} className={`app-press truncate ${hint && i === 0 ? 'app-hint' : ''}`} style={{ ...type(16, 600, 21), minHeight: `max(${u(46)}, 44px)`, padding: `0 ${u(5)}`, borderRadius: u(14), background: C.surface }}>
                          {f.emoji} {d.l(f.label)}
                        </button>
                      ))}
                    </div>
                    <div className="flex-none overflow-hidden" style={{ marginTop: u(4), borderRadius: u(18), background: C.surface }}>
                      <Row emoji="📚" title={d.l('All surahs')} />
                      <Row emoji="✏️" title={d.l('Write my own')} last />
                    </div>
                  </div>
                </>
              )}
              {page.at === 'list' && (
                <>
                  <Bar d={d} title={d.l(FEELINGS.find((f) => f.id === page.feeling)!.label)} onBack={() => setPage({ at: 'choices' })} onClose={close} />
                  <div className="app-scroll flex min-h-0 flex-1 flex-col" style={{ gap: u(10), padding: `0 ${u(18)} ${u(30)}` }}>
                    {d.list(page.feeling).map((a) => <div key={a.key} className="flex-none"><Card ayah={a} onPick={() => setPage({ at: 'picked', ayah: a, from: page })} /></div>)}
                  </div>
                </>
              )}
              {page.at === 'picked' && (
                <>
                  <Bar d={d} onBack={() => setPage(page.from)} onClose={close} />
                  <div className="flex min-h-0 flex-1 flex-col" style={{ gap: u(12), padding: `0 ${u(18)} ${u(12)}` }}>
                    <div className="min-h-0 flex-1"><LockPicture ayah={page.ayah} look={look} date={date} label={previewLabel} size={size} /></div>
                    <div className="flex-none overflow-hidden" style={{ borderRadius: u(18), background: C.surface }}>
                      <Row emoji="✍️" title={d.l('Text Style')} value="Classic" />
                      <Row emoji="✏️" title={d.l('Edit Ayah Text')} last />
                    </div>
                  </div>
                  <div className="flex-none" style={{ padding: `0 ${u(18)} ${u(46)}` }}>
                    <GoldButton onClick={() => { onSet(page.ayah); close(); }}>{d.l('Make It Mine')}</GoldButton>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
      <HomeBar />
    </Glass>
  );
}
