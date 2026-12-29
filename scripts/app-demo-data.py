#!/usr/bin/env python3
"""Data of the drawn app (src/components/app): ayahs, surah names and labels, read from the app's own files, never typed by hand.

    python3 scripts/app-demo-data.py <path to the app's QuranWall folder>

Writes src/data/appDemo.json. The Arabic is the app's own text, code point for code point. An ayah is left out when its
Arabic has a gap inside a word (docs/app-knowledge/app-map.md), and 94:6 is always left out. Afterwards rebuild the font:
see the @font-face "Amiri Quran App" in src/index.css.
"""
import json, re, sqlite3, sys, unicodedata
from pathlib import Path

APP = Path(sys.argv[1])
OUT = Path(__file__).resolve().parent.parent / 'src/data/appDemo.json'
# Site language -> the app's edition for it. The Arabic app shows the Arabic edition alone.
DB = {'en': 'QuranSaheeh', 'de': 'QuranGerman', 'fr': 'QuranFrench', 'id': 'QuranIndonesian', 'tr': 'QuranTurkish', 'ar': 'QuranUthmani'}
LABELS = ["Change your ayah", "Tap an ayah, or search the whole Qur’an.", "Well-loved", "How are you today?", "%@, or a word",
          "Twin Minarets", "All surahs", "Write my own", "When I'm anxious", "A hard season", "God is near", "Strength", "Make It Mine", "Text Style",
          "Edit Ayah Text", "It is set. Swipe down from the top and look.", "Home", "Settings", "Back", "Close", "Pick your look"]
GAP = re.compile('[\u08f0\u08f1\u08f2] +[\u0627\u0649]')

def refs(text):
    return [(int(a), int(b)) for a, b in re.findall(r'\((\d+), (\d+)\)', text)]

data = (APP / 'CalmVerseData.swift').read_text()
feelings = {}
body = data[data.index('var refs:'):]
for key in ['anxious', 'hard', 'near', 'strength']:
    line = re.search(r'case \.%s: return \[(.*)\]' % key, body).group(1)
    feelings[key] = refs(line)
quick = (APP / 'VerseSelectionComponents.swift').read_text()
loved = refs(quick[quick.index('enum QuickPickAyat'):].split('static func resolve')[0])

def table(name):
    db = sqlite3.connect(APP / f'{name}.db')
    return lambda s, a: db.execute(f'select b.name, v.text from {name}_verses v join {name}_books b on b.id=v.book_id where v.book_id=? and v.verse=?', (s, a)).fetchone()

arabic = table('QuranUthmani')
def usable(r):
    return r != (94, 6) and not GAP.search(arabic(*r)[1])
skipped = [f'{s}:{a}' for r in [loved, *feelings.values()] for s, a in r if not usable((s, a))]
loved = [r for r in loved if usable(r)][:2]
feelings = {k: [r for r in v if usable(r)] for k, v in feelings.items()}
# Shown on the drawn Lock Screens of the home page only (Features.tsx, RamadanCard.tsx), never in the drawn app's lists.
# 2:183 is the first day of the app's own Ramadan 2027 list (RamadanPackList.json).
WALL = [(2, 183), (97, 3)]
assert all(usable(r) for r in WALL)
used = sorted({r for v in [loved, *feelings.values(), WALL] for r in v})
# The search shown on the home page from 744 px up (PcScenes.tsx): a word and the first ayahs the app finds with it, in its order
# (BibleDatabaseService.versesAsTyped; Arabic by letters as in ArabicSearch.swift, a small alef counts as one). The word and the
# number are chosen so that the list fills the phone and every ayah stands whole.
SEARCH = {'en': ('worship', 3), 'de': ('barmherzig', 3), 'fr': ('secours', 3), 'id': ('syukur', 3), 'tr': ('alemler', 3), 'ar': ('العالمين', 4)}
def letters(t):
    t = unicodedata.normalize('NFD', t.replace('ٰ', 'ا').replace('ٱ', 'ا'))
    return ''.join(c for c in t if not unicodedata.combining(c) and c not in 'ـۥۦ')
def search(lang, word, limit):
    name = DB[lang]
    rows = sqlite3.connect(APP / f'{name}.db').execute(f'select book_id, verse, text from {name}_verses order by book_id, chapter, verse')
    return [(s, a) for s, a, t in rows if (letters(word) in letters(t) if lang == 'ar' else word.lower() in t.lower())][:limit]
found = {lang: search(lang, *v) for lang, v in SEARCH.items()}
assert all(len(v) == SEARCH[k][1] and all(usable(r) for r in v) for k, v in found.items()), found

def label(lang, key):
    strings = (APP / f'{lang}.lproj/Localizable.strings').read_text()
    m = re.search('^"%s" = "(.*)";' % re.escape(key), strings, re.M)
    if not m: raise SystemExit(f'{lang}: no "{key}" in the app')
    return m.group(1)

out = {'$note': 'Made by scripts/app-demo-data.py from the app. Do not edit by hand.',
       'loved': ['%d:%d' % r for r in loved], 'feelings': {k: ['%d:%d' % r for r in v] for k, v in feelings.items()},
       'arabic': {'%d:%d' % r: arabic(*r)[1] for r in sorted({*used, *(r for v in found.values() for r in v)})}, 'langs': {}}
for lang, db in DB.items():
    get = table(db)
    out['langs'][lang] = {
        'labels': {k: label(lang, k) for k in LABELS},
        'ayahs': {'%d:%d' % r: {'ref': f'{get(*r)[0]} {r[1]}', **({} if lang == 'ar' else {'text': get(*r)[1]})} for r in sorted({*used, *found[lang]})},
        'search': {'word': SEARCH[lang][0], 'found': ['%d:%d' % r for r in found[lang]]},
    }
OUT.write_text(json.dumps(out, ensure_ascii=False, indent=1) + '\n')
# The app's surah names for the home page's own mockups (src/i18n/verses.ts), so that one surah has one spelling on the page.
root = OUT.parent
keys = re.findall(r'key: "(\d+):', (root / 'showcaseVerses.ts').read_text())
for lang in DB:
    keys += re.findall(r'"\$v": "(\d+):', (root / f'i18n/{lang}/home.json').read_text())
names = {lang: {str(s): table(db)(s, 1)[0] for s in sorted({int(k) for k in keys})} for lang, db in DB.items()}
latin = names['en']
assert all(names[l] == latin for l in DB if l != 'ar'), 'the surah names differ between the editions: keep one list per language'
(root / 'appSurahs.json').write_text(json.dumps({'$note': out['$note'], 'latin': latin, 'arabic': names['ar']}, ensure_ascii=False, indent=1) + '\n')
print('left out:', skipped, '| kept:', len(used), {k: len(v) for k, v in feelings.items()}, loved)
