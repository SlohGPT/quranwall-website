/**
 * seo-lang 1.0.0 - language helpers for the shared SEO engines (dedupe-check, keyword-research,
 * index-governor, page-checks).
 *
 * Shared engine: this file is copied byte-for-byte to every app site. Nothing here is
 * site-specific. The site's language list comes from src/data/i18n/languages.json; a site without
 * that file has one default language and every engine behaves as it did before the language layer.
 *
 * languages.json contract (the fields the engines read; other fields are ignored):
 *   defaultLang                          code of the default language (default: the entry with path '')
 *   translations.maxPerDayPerLanguage    translated posts per language per day (default 1)
 *   translations.maxPerDayAllLanguages   translated posts per day over all languages (default: the
 *                                        number of non-default languages)
 *   languages[].code                     internal id, for example "es" or "zh-hans"
 *   languages[].path                     URL prefix: "" for the default language, "/es" for the others
 *   languages[].hreflang                 the hreflang value of the language (default: code)
 *   languages[].htmlLang                 the <html lang> value (default: hreflang)
 *   languages[].wordSplit                "space", or "segmenter" for languages written without spaces
 *                                        (default: segmenter for zh, ja and th)
 *
 * Exports: VERSION, loadLanguages, noLanguages, langOfPath, stripLangPath, baseLang, stopwords, stem, fold, words,
 * tokens, scriptOf. The English list here is a generic one for new code only: dedupe-check and
 * keyword-research keep their own English lists and stemmers, so English results do not move.
 *
 * No dependencies: Node 24 built-ins only (Intl.Segmenter for zh, ja and th).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const VERSION = '1.0.0';
export const DEFAULT_FILE = 'src/data/i18n/languages.json';

const SEGMENTER_BASES = new Set(['zh', 'ja', 'th']);

// ---------------------------------------------------------------------------
// Language list
// ---------------------------------------------------------------------------
/** zh-hans -> zh, pt-BR -> pt, en_US -> en. */
export function baseLang(code) {
  return String(code ?? '').trim().toLowerCase().split(/[-_]/)[0];
}

/** The language list of a site without languages.json: one default language, en at the root. */
export function noLanguages() {
  return fallbackLanguages();
}

function fallbackLanguages() {
  const en = { code: 'en', path: '', hreflang: 'en', htmlLang: 'en', wordSplit: 'space' };
  return { defaultLang: 'en', languages: [en], translations: { maxPerDayPerLanguage: 1, maxPerDayAllLanguages: 0 }, missing: true, file: null };
}

function cleanPath(p) {
  let s = String(p ?? '').trim();
  if (s === '' || s === '/') return '';
  if (!s.startsWith('/')) s = `/${s}`;
  return s.replace(/\/+$/, '');
}

/**
 * Read the site's language list.
 * A missing file gives one default language (en at the root) and missing: true; it never throws.
 * A file that is present but broken throws: the caller reports "could not run".
 * A relative path is tried under cwd first, then next to the scripts folder this file sits in.
 */
export function loadLanguages(file = DEFAULT_FILE, cwd = process.cwd()) {
  const rel = file || DEFAULT_FILE;
  const candidates = [path.resolve(cwd, rel)];
  if (!path.isAbsolute(rel)) candidates.push(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', rel));
  const found = candidates.find((p) => {
    try {
      return fs.statSync(p).isFile();
    } catch {
      return false;
    }
  });
  if (!found) return fallbackLanguages();
  let raw;
  try {
    raw = JSON.parse(fs.readFileSync(found, 'utf8'));
  } catch (e) {
    throw new Error(`languages file is not valid JSON (${found}): ${e.message}`);
  }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw) || !Array.isArray(raw.languages) || !raw.languages.length) {
    throw new Error(`languages file needs a non-empty "languages" array (${found})`);
  }
  const languages = [];
  const codes = new Set();
  const paths = new Set();
  raw.languages.forEach((l, i) => {
    if (!l || typeof l !== 'object' || typeof l.code !== 'string' || !l.code.trim()) throw new Error(`languages[${i}] needs a code (${found})`);
    const code = l.code.trim();
    const p = cleanPath(l.path);
    if (codes.has(code.toLowerCase())) throw new Error(`languages file lists the code "${code}" twice (${found})`);
    if (paths.has(p.toLowerCase())) throw new Error(`languages file lists the path "${p || '/'}" twice (${found})`);
    codes.add(code.toLowerCase());
    paths.add(p.toLowerCase());
    const hreflang = typeof l.hreflang === 'string' && l.hreflang.trim() ? l.hreflang.trim() : code;
    const htmlLang = typeof l.htmlLang === 'string' && l.htmlLang.trim() ? l.htmlLang.trim() : hreflang;
    const wordSplit = l.wordSplit === 'segmenter' || l.wordSplit === 'space' ? l.wordSplit : SEGMENTER_BASES.has(baseLang(code)) ? 'segmenter' : 'space';
    languages.push({ ...l, code, path: p, hreflang, htmlLang, wordSplit });
  });
  let defaultLang = typeof raw.defaultLang === 'string' ? raw.defaultLang.trim() : '';
  if (defaultLang && !languages.some((l) => l.code === defaultLang)) throw new Error(`defaultLang "${defaultLang}" is not in the languages list (${found})`);
  if (!defaultLang) defaultLang = (languages.find((l) => l.path === '') || languages[0]).code;
  const others = languages.filter((l) => l.code !== defaultLang).length;
  const t = raw.translations && typeof raw.translations === 'object' ? raw.translations : {};
  const cap = (v, d) => (Number.isInteger(v) && v >= 0 ? v : d);
  return {
    defaultLang,
    languages,
    translations: { maxPerDayPerLanguage: cap(t.maxPerDayPerLanguage, 1), maxPerDayAllLanguages: cap(t.maxPerDayAllLanguages, others) },
    missing: false,
    file: found,
  };
}

function listOf(langs) {
  if (Array.isArray(langs)) return langs;
  return langs && Array.isArray(langs.languages) ? langs.languages : [];
}

function defaultOf(langs) {
  const list = listOf(langs);
  const code = langs && !Array.isArray(langs) ? langs.defaultLang : null;
  return list.find((l) => l.code === code) || list.find((l) => (l.path ?? '') === '') || list[0] || fallbackLanguages().languages[0];
}

function pathnameOf(p) {
  let s = String(p ?? '');
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(s)) {
    try {
      s = new URL(s).pathname;
    } catch {
      /* keep the string */
    }
  } else s = s.replace(/[?#].*$/, '');
  if (!s.startsWith('/')) s = `/${s}`;
  return s;
}

function matchLang(pathname, langs) {
  const p = pathnameOf(pathname).toLowerCase();
  let best = null;
  for (const l of listOf(langs)) {
    const lp = String(l.path ?? '').toLowerCase();
    if (!lp) continue;
    if ((p === lp || p.startsWith(`${lp}/`)) && (!best || lp.length > best.path.length)) best = l;
  }
  return best;
}

/**
 * The language entry of a path (or URL): the one whose `path` is a whole leading segment
 * ("/es" matches "/es" and "/es/x", not "/escape"); otherwise the default language.
 * langs: the loadLanguages() result or its languages array.
 */
export function langOfPath(pathname, langs) {
  return matchLang(pathname, langs) || defaultOf(langs);
}

/** The path without its language prefix: "/es/blog/x" -> "/blog/x", "/es" -> "/". */
export function stripLangPath(pathname, langs) {
  const p = pathnameOf(pathname);
  const l = matchLang(p, langs);
  if (!l) return p;
  return p.slice(l.path.length) || '/';
}

// ---------------------------------------------------------------------------
// Scripts
// ---------------------------------------------------------------------------
const SCRIPTS = {
  ru: 'cyrillic', uk: 'cyrillic', bg: 'cyrillic', sr: 'cyrillic', be: 'cyrillic', mk: 'cyrillic', kk: 'cyrillic',
  zh: 'han', ko: 'hangul', ja: 'kana',
  ar: 'arabic', fa: 'arabic', ur: 'arabic', ps: 'arabic',
  hi: 'devanagari', mr: 'devanagari', ne: 'devanagari',
  th: 'thai', he: 'hebrew', el: 'greek', bn: 'bengali',
};

/** 'latin' | 'cyrillic' | 'han' | 'hangul' | 'kana' | 'arabic' | 'devanagari' | 'thai' | 'hebrew' | 'greek' | 'bengali' */
export function scriptOf(code) {
  return SCRIPTS[baseLang(code)] || 'latin';
}

// ---------------------------------------------------------------------------
// Folding: accents off for Latin and Greek, short vowels off for Arabic and Hebrew
// ---------------------------------------------------------------------------
const KEEP_MARKS = new Set(['vi', 'hi', 'bn', 'th', 'ko', 'ja', 'zh', 'mr', 'ne']);

/** One lowercased word in the form the stopword lists and the stemmer compare: accents folded. */
export function fold(word, code) {
  const b = baseLang(code);
  const w = String(word ?? '');
  if (KEEP_MARKS.has(b)) return w;
  const script = scriptOf(b);
  if (script === 'cyrillic') return b === 'ru' ? w.replace(/ё/g, 'е') : w;
  if (script === 'arabic') return w.replace(/[ً-ْٰـ]/g, '');
  if (script === 'hebrew') return w.replace(/[֑-ׇ]/g, '');
  if (!/[^\x00-\x7f]/.test(w)) return w;
  let s = w.normalize('NFD').replace(/\p{Mn}/gu, '').normalize('NFC');
  if (b === 'de') s = s.replace(/ß/g, 'ss');
  return s;
}

// ---------------------------------------------------------------------------
// Stopwords (function words). Written as people write them; the sets also hold the folded forms.
// ---------------------------------------------------------------------------
const LISTS = {
  en:
    'a about above after again against all also am an and any are aren as at be because been before being below between both but by can ' +
    'cannot could couldn did didn do does doesn doing don down during each either every few for from further had hadn has hasn have haven ' +
    'having he her here hers herself him himself his how however i if in into is isn it its itself just ll me might more most must my ' +
    'myself neither no nor not of off on once only or other our ours ourselves out over own re s same shall she should shouldn so some ' +
    'such t than that the their theirs them themselves then there these they this those through to too under until up upon us ve very was ' +
    'wasn we were weren what when where whether which while who whom whose why will with within without won would wouldn yet you your ' +
    'yours yourself yourselves',
  es:
    'a al algo algún alguna algunas alguno algunos ante antes aquel aquella aquellas aquellos aquí así aún aunque bajo bien cada casi como ' +
    'cómo con contra cual cuál cuales cuáles cualquier cuando cuándo cuanto de del desde donde dónde durante e el él ella ellas ello ellos ' +
    'en entonces entre era eran eres es esa esas ese eso esos esta está estaba estaban estado estamos están estar estas estás este esto ' +
    'estos estoy fue fueron fui ha había habían han has hasta hay he hemos la las le les lo los más me mi mí mía mientras mis mismo mucho ' +
    'muy nada ni no nos nosotros nuestra nuestras nuestro nuestros o os otra otras otro otros para pero poco por porque pues que qué quien ' +
    'quién quienes quiénes se sea sean según ser será si sí sido siempre sin sino sobre sois solo sólo somos son soy su sus suya suyo tal ' +
    'también tampoco tan tanto te ti tiene tienen toda todas todo todos tras tu tú tus tuya tuyo un una unas uno unos usted ustedes ' +
    'vosotros y ya yo',
  pt:
    'a à ao aos aquela aquelas aquele aqueles aquilo as às até cada com como contra da das de dela delas dele deles depois desde do dos e ' +
    'é ela elas ele eles em entre era eram essa essas esse esses esta está estamos estão estas estava estavam este estes eu foi foram ' +
    'fosse há isso isto já lhe lhes mais mas me mesmo meu meus minha minhas muito muitos na não nas nem no nos nós nossa nossas nosso ' +
    'nossos num numa o os ou onde para pela pelas pelo pelos pode por porque qual quais quando quanto que quem são se seja sem ser será ' +
    'seu seus só sob sobre somos sou sua suas também te tem têm tendo ter teu teus tinha toda todas todo todos tu tua tuas tudo um uma ' +
    'umas uns você vocês vos ainda apenas assim bem então antes agora aqui lá',
  fr:
    'à a ai ainsi alors au aucun aucune aussi autre autres aux avait avant avec avoir avez avons c ça car ce ceci cela celle celles celui ' +
    'ces cet cette ceux chaque chez comme comment d dans de des depuis donc dont du elle elles en encore entre es est et étaient était ' +
    'étant été êtes être eu eux faire fait fois font il ils j je jusqu l la là le les leur leurs lorsque lui m ma mais me même mes moi ' +
    'moins mon n ne ni nos notre nous on ont or ou où par parce pas peu peut plus pour pourquoi puis qu quand que quel quelle quelles ' +
    'quels qui quoi s sa sans se selon sera ses si sommes son sont sous suis sur t ta tandis te tes toi ton tous tout toute toutes très ' +
    'tu un une vers vos votre vous y après',
  de:
    'aber alle allem allen aller alles als also am an ander andere anderem anderen anderer anderes auch auf aus bei beim bin bis bist da ' +
    'damit dann das dass daß dein deine deinem deinen deiner dem den denn der des dessen dich die dies diese diesem diesen dieser dieses ' +
    'dir doch dort du durch ein eine einem einen einer eines er es etwas euch euer eure für gegen gewesen hab habe haben hast hat hatte ' +
    'hatten her hier hin hinter ich ihm ihn ihnen ihr ihre ihrem ihren ihrer im in ins ist ja jede jedem jeden jeder jedes jetzt kann ' +
    'kannst kein keine keinem keinen keiner können man mehr mein meine meinem meinen meiner mich mir mit muss musst müssen nach nicht ' +
    'nichts noch nun nur ob oder ohne sehr sein seine seinem seinen seiner seit sich sie sind so soll sollen solche über um und uns unser ' +
    'unsere unter viel vom von vor wann war waren wäre warum was weil welche welcher welches wenn wer werden wie wieder will wir wird wo ' +
    'wollen worden wurde wurden würde zu zum zur zwischen',
  it:
    'a ad agli ai al all alla alle allo anche ancora avere aveva c che chi ci come con contro cosa così cui d da dagli dai dal dall dalla ' +
    'dalle dallo degli dei del dell della delle dello di dopo dove due e è ed era erano essere fa fra già gli ha hai hanno ho i il in io ' +
    'l la le lei li lo loro lui ma mai me mentre mi mia mie miei mio molto ne negli nei nel nell nella nelle nello noi non nostra nostre ' +
    'nostri nostro o ogni per perché più po poi prima può qua quale quali quando quanto quella quelle quelli quello questa queste questi ' +
    'questo qui se sei sempre senza si sì sia siamo siete solo sono sopra sotto sta stato su sua sue sugli sui sul sull sulla sulle sullo ' +
    'suo suoi tra tu tua tue tuo tuoi tutta tutte tutti tutto un una uno vi voi vostra vostro',
  ru:
    'а без более будет будут бы был была были было быть в вам вас ваш ваша ваше ваши вдруг ведь весь во вот все всё всего всех вы где да ' +
    'даже для до его ее её ей ему если есть еще ещё же за зачем здесь и из или им их к как какая какие какое какой ко когда которая ' +
    'которое которые который кто ли либо лишь между меня мне мной мое моё может можно мои мой моя мы на над надо нам нас наш не него нее ' +
    'неё ней нет ни ним них но ну нужно о об однако он она они оно от очень перед по под после потому почему поэтому при с сам сама сами ' +
    'свое свои свой своя себе себя со так также такой там те тебе тебя тем то того тоже той только том тот тут ты у уже хотя чего чей ' +
    'чем через что чтобы чье чья эта эти это этого этой этом этот эту я твое твои твой твоя',
  pl:
    'a aby albo ale ani aż bardzo bez bo by być był była było były będą będzie ci cię ciebie co coś czy czyli dla do gdy gdyż gdzie go i ' +
    'ich im innych jak jaka jaki jakie jako je jednak jego jej jest jestem jesteś jesteśmy jeszcze jeśli już ją każdy kiedy kto która ' +
    'które który których którym ku lub ma mają mam mi mną mnie moja moje mój może można mu my na nad nam nami nas nasz nasza nasze nawet ' +
    'nic nich nie niego niej nim nimi niż no o od on ona one oni oraz oto po pod ponieważ przed przez przy się są sam sobie swoją swoje ' +
    'swój ta tak także tam te tego tej ten też to tobie tu twoja twoje twój ty tych tylko tym u w was wasz we więc więcej wszystkie ' +
    'wszystko wy z za zawsze ze że żeby',
  nl:
    'aan al alles als altijd andere ben bij daar dan dat de der deze die dit doch doen door dus een eens en er ge geen geweest haar had ' +
    'heb hebben heeft hem het hier hij hoe hun iemand iets ik in is ja je jij jouw jullie kan kon kunnen maar me meer men met mij mijn ' +
    'moet na naar niet niets nog nu of om omdat onder ons onze ook op over reeds te tegen toch toen tot u uit uw van veel voor waar ' +
    'waarom wanneer want waren was wat we wel welke werd wezen wie wij wil worden wordt zal ze zei zelf zich zij zijn zo zonder zou',
  sv:
    'alla allt att av blev bli blir blivit de dem den denna deras dess dessa det detta dig din dina ditt du där då efter ej eller en er ' +
    'era ert ett från för ha hade han hans har henne hennes hon honom hur här i icke ingen inom inte jag ju kan kunde man med mellan men ' +
    'mig min mina mitt mot mycket ni nu när någon något några och om oss på samma sedan sig sin sina sitt själv skulle som så sådan till ' +
    'under upp ut utan vad var vara varför varit varje vars vart vem vi vid vilka vilken vilket vår våra vårt än är åt över',
  da:
    'af alle alt andre at blev bliver da de dem den denne der deres det dette dig din dine dit du efter eller en end er et for fra ham ' +
    'han hans har havde have hende hendes her hos hun hvad hvem hvis hvor hvordan hvorfor i ikke ind jeg jer jo kan kunne man mange med ' +
    'meget men mig min mine mit mod når ned noget nogle nu og også om op os over på sig sin sine sit skal skulle som sådan til ud under ' +
    'var vi vil ville vor være været',
  no:
    'alle at av bare ble blir da de deg dem den denne der deres det dette din dine ditt du eller en enn er et etter for fra ha hadde han ' +
    'hans har hennes her hun hva hvem hvis hvor hvordan hvorfor i ikke inn jeg kan kunne man mange med meg men min mine mitt mot når noe ' +
    'noen nå og også om opp oss over på seg selv sin sine sitt skal skulle som så til ut under var vi vil ville vår være vært å',
  fi:
    'ei eivät en et ette emme että ja jos joka jotka kanssa koska kuin kun kuka kuten me he hän minä sinä te se ne tämä tuo nämä mikä ' +
    'mitä miksi miten missä milloin myös niin nyt on ole oli olla olen olet ovat olivat sekä tai vaan vai vain mutta jo vielä hyvin ' +
    'kaikki sen sitä tämän hänen minun sinun meidän teidän heidän siitä tässä siinä',
  cs:
    'a aby ale ani až bez by byl byla byli bylo být co či další do i jak jako je jeho její jejich jen ještě jsem jsi jsme jsou jste k ' +
    'kde když kdo která které který ke má mi mě mezi mít můj na nad nám nás náš ne nebo než ní nic o od on ona oni pak po pod podle pro ' +
    'proč proto před při s se si své svůj ta tak také tam te ten to toho tom tu ty u už v ve více však vy z za že',
  sk:
    'a aby aj ako ale alebo ani až bez bol bola boli bolo by byť čo či do ho i ich iba ja je jeho jej k kde keď kto ktorá ktoré ktorý ku ' +
    'ma má mi medzi môj môže my na nad nám nás náš nie než o od on ona oni po pod podľa pre prečo pred pri s sa si som sú svoj ta tak ' +
    'tam ten tento tie to toho tu ty už v vo však vy z za že',
  hr:
    'a ako ali bi bih bila bili bilo bio biti da do ga gdje i iako ih ili im iz ja je jedan jer jesam jesi jesmo jeste jesu još joj kada ' +
    'kako kao koja koje koji kroz li me mi mnogo moj mu na nad nakon nam nas naš ne nego ni nije nisu o od on ona oni ono ova ovaj ovo ' +
    'po pod pri s sa sam samo se si smo ste su sve svi ta taj tako te ti to tu u uz vam vas vi već za zašto što',
  hu:
    'a az és hogy nem is egy ez de van volt már csak még meg el ki mint mi én te ő ti ők vagy ha azt ezt arra erre akkor amely amelyek ' +
    'ami aki ahol amikor mert minden nagyon lesz lehet kell után előtt alatt között által szerint pedig sem így úgy itt ott miért hogyan ' +
    'mikor hol melyik be fel le át rá',
  ro:
    'a ai al ale am ar are as au ca că când care ce cel cea cei cele cine cu cum da dacă dar de deci din doar după e ea ei el ele este eu ' +
    'fără fi fie foarte iar în între la le lor lui mai mă mea meu mi mult ne ni nici noi nostru nu o ori pe pentru până prin sa să sau ' +
    'se si și sunt te tu un una unde unei unui va voi vor vă fost era eram erau încă tot toate toți acest această aceste acești acel acea',
  ca:
    'a al als amb aquest aquesta aquests aquestes aquell aquella això però per perquè que qui què quan com on i o ni si no el la els les ' +
    'un una uns unes de del dels d l en es és són era eren ha han hi he hem ho jo tu ell ella nosaltres vosaltres ells elles meu meva ' +
    'teu teva seu seva nostre vostre més molt també ja encara sense sobre entre fins des tot tots tota totes cada se s m t ens us li',
  tr:
    've ile bir bu şu o da de ki mi mı mu mü için gibi ama fakat ancak veya ya hem ne neden nasıl nerede kim hangi her çok daha en ' +
    'değil var yok ben sen biz siz onlar benim senin onun bizim sizin bunu şunu onu buna ona bunun kadar sonra önce ise diye olan ' +
    'olarak olur oldu olmak bile sadece tüm bazı hiç',
  id:
    'yang dan di ke dari untuk pada dengan ini itu adalah atau juga tidak akan ada dalam oleh saya kami kita anda dia mereka sebagai ' +
    'bisa dapat karena jika saat lebih sudah telah belum hanya serta agar bagi para seperti apa siapa kapan mengapa bagaimana dimana ' +
    'mana tersebut yaitu bahwa namun tetapi tapi lagi masih sangat pun kah lah ya',
  ms:
    'yang dan di ke dari untuk pada dengan ini itu ialah adalah atau juga tidak akan ada dalam oleh saya kami kita anda dia mereka ' +
    'sebagai boleh dapat kerana jika lebih sudah telah belum hanya serta agar bagi para seperti apa siapa bila mengapa bagaimana mana ' +
    'tersebut iaitu bahawa namun tetapi tapi lagi masih sangat pun kah lah',
  tl:
    'ang ng sa na at ay mga si ni kay para kung o pero dahil ito iyan iyon ako ikaw ka siya kami tayo kayo sila ko mo niya namin natin ' +
    'ninyo nila hindi oo may mayroon wala ba po rin din lang lamang pa nang ano sino saan kailan bakit paano alin bawat lahat nito noon ' +
    'doon dito',
  vi:
    'và của là có trong cho không được với các một những này đó để khi đã sẽ cũng như về từ tại hay hoặc nhưng thì mà bạn tôi chúng ta ' +
    'họ nó rất nhiều hơn nhất nào gì sao thế đây kia nếu vì nên trên dưới ra vào lên đến bằng theo sau trước còn chỉ đang bị do ai',
  el:
    'και να το η ο οι τα της του των τον την σε με για από που δεν είναι θα ένα μια ένας αυτό αυτή αυτός αυτά εγώ εσύ εμείς εσείς τι ' +
    'πώς πού γιατί πότε ποιος αλλά ή αν ως στο στη στην στον στα στις στους μου σου μας σας τους κι όπως πολύ πιο μόνο έχει έχουν ήταν ' +
    'όλα κάθε ότι',
  uk:
    'а але без би був була були було бути в вам вас ви він вона вони воно все всі від для до є ж з за і із й його її їх коли лише мене ' +
    'ми мій може на над нам нас наш не немає ні ніж о про та так також там те ти то тому це цей ця ці цього у уже вже хто чи чому що ' +
    'щоб як яка яке який які якщо я де тут або при по під через після перед між дуже ще',
  he:
    'של את על אל עם זה זאת זו הוא היא הם הן אני אתה אנחנו לא כן כי אם או גם רק כל מה מי איך למה מתי איפה יש אין היה היתה היו אבל עוד ' +
    'כמו בין אחרי לפני עד אשר שלי שלך שלו שלה שלנו',
  ar:
    'في من على إلى عن مع هذا هذه ذلك تلك التي الذي الذين هو هي هم أن إن كان كانت لا ما لم لن قد كل أو ثم بل حتى إذا إذ بين عند بعد ' +
    'قبل غير هل كيف لماذا ماذا متى أين نحن أنا أنت و يا أي أيضا فقط لكن لقد منذ حول ليس هناك كما به له لها فيه فيها عليه عليها منه منها',
  fa:
    'و در به از که را با این آن است برای تا هم یا اما اگر هر یک بر بود شد شده می نمی هستند هست نیست ها های من ما تو شما او آنها چه ' +
    'چرا چگونه کجا کی کدام نیز فقط همه خود دیگر پس بین روی زیر پیش بعد قبل باید کرد کند کنند دارد دارند',
  ur:
    'اور کا کی کے کو میں سے ہے ہیں پر یہ وہ اس ان ایک بھی نہیں تو ہی کہ جو تھا تھی تھے ہو کر کرنا کرنے کیا لیے ساتھ یا تک اپنے اپنا ' +
    'اپنی ہم تم آپ جب تب کیسے کیوں کون کہاں بہت کچھ سب لیکن اگر نے گا گی گے رہا رہی رہے گیا گئی گئے والے',
  hi:
    'और का की के को में से है हैं पर यह वह ये वे इस उस एक भी नहीं तो ही कि जो था थी थे हो होता होती होते कर करना करने किया लिए साथ या ' +
    'तक अपने अपना अपनी मैं हम तुम आप उन इन जब तब कैसे क्यों क्या कौन कहाँ बहुत कुछ सब लेकिन अगर जैसे ने हुआ हुई हुए रहा रही रहे गया ' +
    'गई गए वाले वाली',
  bn:
    'এবং ও বা কিন্তু যে এই সেই এটি এটা ওই একটি এক না নয় নেই হয় হয়ে হবে হল ছিল আছে করে করা করতে জন্য থেকে সঙ্গে সাথে দিয়ে পর আগে ' +
    'মধ্যে উপর কি কী কে কেন কীভাবে কখন কোথায় আমি আমরা তুমি আপনি সে তারা তার তাদের আমার আমাদের আপনার তোমার খুব আরও সব কিছু যদি ' +
    'তবে তাই তো',
  th:
    'ที่ และ ใน ของ เป็น การ มี ได้ ไม่ ให้ ว่า จะ กับ นี้ ก็ หรือ แต่ จาก โดย มา ไป อยู่ คือ ความ เพื่อ ซึ่ง นั้น แล้ว อย่าง ถึง ต้อง ด้วย เมื่อ ยัง กัน ' +
    'เรา คุณ ผม ฉัน เขา มัน อะไร ทำไม อย่างไร ไหน ใคร ทุก หนึ่ง ขึ้น ลง อีก มาก กว่า ที่สุด เพราะ ถ้า หาก ครับ ค่ะ นะ บน ตาม ระหว่าง สามารถ ' +
    'ควร อาจ คง เคย',
  zh:
    '的 了 和 是 在 我 有 他 这 也 就 不 人 都 一 一个 上 我们 你 到 说 要 去 会 着 没有 看 好 自己 这个 那 与 及 或 而 被 把 让 给 对 从 向 ' +
    '以 为 之 其 所 于 但 并 很 更 最 还 又 吗 呢 吧 啊 它 她 他们 你们 什么 怎么 如何 为什么 哪 哪些 哪个 谁 可以 能 因为 所以 如果 虽然 ' +
    '但是 而且 或者 以及 等 这些 那些 这样 那样 里 中 后 前 时 个 们 地 得 您 则 即 已 已经 还是 就是 不是 来 将 可 该 每 各 其中 之后 ' +
    '之前 通过 进行 关于 对于 由于 因此 然后 一些 没 只 才 都是 也是 你的 我的 您的 他的 她的',
  ja:
    'の に は を た が で て と し れ さ ある いる も する から な こと として い や れる など なっ ない この ため その あっ よう また もの ' +
    'という あり まで られ なる へ か だ これ によって により おり より による ず なり られる において ば なかっ なく しかし について せ ' +
    'だっ その後 できる それ う ので なお のみ でき き つ における および いう さらに でも ら たり その他 に関する たち ます ん なら ' +
    'に対して 特に せる 及び これら とき では にて ほか ながら うち そして とともに ただし それぞれ または お ほど ものの に対する ' +
    'ほとんど と共に といった です とも ところ ここ ません でし まし ください どう どの なぜ 何 いつ どこ 私 あなた',
  ko:
    '그 이 저 것 수 등 및 또는 그리고 그러나 하지만 그래서 또한 더 가장 매우 잘 못 안 왜 어떻게 무엇 무엇을 어떤 어느 누구 언제 어디 ' +
    '어디서 있는 없는 있다 없다 있습니다 없습니다 합니다 입니다 하는 한 할 하기 위해 위한 대한 대해 통해 때 때문에 중 후 전 내 나 ' +
    '저는 나는 우리 우리는 당신 당신의 이것 그것 저것 이런 그런 저런 여기 거기 모든 각 좀 다 또 이제 바로 같은 같이 처럼 에서 으로 ' +
    '의 를 을 은 는 가 에 와 과 도 만',
};
LISTS.nb = LISTS.no;
LISTS.nn = LISTS.no;

const stopCache = new Map();
const EMPTY = new Set();

/** Function words of a language (by base language). Unknown code: an empty set. */
export function stopwords(code) {
  const b = baseLang(code);
  const list = LISTS[b];
  if (!list) return EMPTY;
  let set = stopCache.get(b);
  if (!set) {
    set = new Set();
    for (const w of list.split(/\s+/)) {
      if (!w) continue;
      set.add(w);
      set.add(fold(w, b));
    }
    stopCache.set(b, set);
  }
  return set;
}

// ---------------------------------------------------------------------------
// Light stemming: plural and common inflection endings, never below 3-4 letters
// ---------------------------------------------------------------------------
const RU_ENDINGS = (
  'иями ями ами иях ием ией ого его ому ему ыми ими ия ие ий ию ии ой ей ый ая яя ое ее ые ов ев ам ям ом ем ах ях а я ы и у ю е о ь й'
).split(' ');
const PL_ENDINGS = 'ami ach owi iem ego emu ymi imi ych ow om em ie ia ii ej ym im y i a e u o'.split(' ');
// No bare -s rule for de, nl and sv: too many roots end in s (Vers, huis, vers).
const SV_ENDINGS = 'arna erna orna ar er or en et a e n'.split(' ');
const DE_ENDINGS = 'ern en er es em e n'.split(' ');

function cut(w, endings, minStem) {
  for (const e of endings) if (w.length - e.length >= minStem && w.endsWith(e)) return w.slice(0, -e.length);
  return w;
}

const dropVowel = (w, vowels, minStem) => (w.length - 1 >= minStem && vowels.includes(w[w.length - 1]) ? w.slice(0, -1) : w);

const STEMMERS = {
  es(w) {
    if (w.length >= 5 && w.endsWith('ces')) w = `${w.slice(0, -3)}z`;
    else if (w.length >= 5 && w.endsWith('es') && !'aeiou'.includes(w[w.length - 3])) w = w.slice(0, -2);
    else if (w.length >= 5 && w.endsWith('s')) w = w.slice(0, -1);
    return dropVowel(w, 'aeo', 4);
  },
  pt(w) {
    if (w.length >= 6 && (w.endsWith('oes') || w.endsWith('aes'))) w = `${w.slice(0, -3)}ao`;
    else if (w.length >= 6 && w.endsWith('ais')) w = `${w.slice(0, -3)}al`;
    else if (w.length >= 6 && w.endsWith('eis')) w = `${w.slice(0, -3)}el`;
    else if (w.length >= 5 && w.endsWith('ns')) w = `${w.slice(0, -2)}m`;
    else if (w.length >= 5 && /[rzs]es$/.test(w)) w = w.slice(0, -2);
    else if (w.length >= 5 && w.endsWith('s')) w = w.slice(0, -1);
    return w.endsWith('ao') ? w : dropVowel(w, 'aeo', 4);
  },
  fr(w) {
    if (w.length >= 6 && w.endsWith('eaux')) w = w.slice(0, -1);
    else if (w.length >= 6 && w.endsWith('aux')) w = `${w.slice(0, -3)}al`;
    else if (w.length >= 5 && (w.endsWith('eux') || w.endsWith('oux'))) w = w.slice(0, -1);
    else if (w.length >= 5 && w.endsWith('s') && !w.endsWith('ss')) w = w.slice(0, -1);
    return dropVowel(w, 'e', 4);
  },
  de: (w) => cut(w, DE_ENDINGS, 4),
  it(w) {
    if (w.length >= 6 && /(ch|gh)[ie]$/.test(w)) return w.slice(0, -2);
    return dropVowel(w, 'aeio', 4);
  },
  ru: (w) => cut(w, RU_ENDINGS, 3),
  pl: (w) => cut(w, PL_ENDINGS, 3),
  nl(w) {
    let s = w;
    if (w.length >= 6 && w.endsWith('en')) s = w.slice(0, -2);
    else if (w.length >= 5 && w.endsWith('e')) s = w.slice(0, -1);
    if (s === w) return w;
    if (s.length >= 4 && s[s.length - 1] === s[s.length - 2] && !'aeiou'.includes(s[s.length - 1])) s = s.slice(0, -1);
    // verzen -> vers, brieven -> brief
    if (s.endsWith('z')) s = `${s.slice(0, -1)}s`;
    else if (s.endsWith('v')) s = `${s.slice(0, -1)}f`;
    return s;
  },
  sv: (w) => cut(w, SV_ENDINGS, 3),
};

/** Light stem of one lowercased word. Languages without rules: the word itself. */
export function stem(word, code) {
  const b = baseLang(code);
  const fn = STEMMERS[b];
  const w = String(word ?? '');
  if (!fn) return w;
  return fn(fold(w, b));
}

// ---------------------------------------------------------------------------
// Words and tokens
// ---------------------------------------------------------------------------
const segmenters = new Map();
function segmenterFor(code) {
  const key = String(code ?? '');
  if (segmenters.has(key)) return segmenters.get(key);
  let seg = null;
  for (const loc of [key, baseLang(key), undefined]) {
    try {
      seg = new Intl.Segmenter(loc || undefined, { granularity: 'word' });
      break;
    } catch {
      /* try the next locale */
    }
  }
  segmenters.set(key, seg);
  return seg;
}

const WORD_RE = /[\p{L}\p{N}\p{M}]+/gu;

function lower(text, code) {
  const s = String(text ?? '').normalize('NFC');
  if (baseLang(code) === 'tr') {
    try {
      return s.toLocaleLowerCase('tr');
    } catch {
      /* fall through */
    }
  }
  return s.toLowerCase().replace(/i̇/g, 'i');
}

/**
 * Lowercased word tokens of a text.
 * wordSplit 'segmenter', or a zh, ja or th code: Intl.Segmenter word segments.
 * Otherwise: runs of letters, digits and combining marks (so hi, bn and ar words stay whole).
 */
export function words(text, code, { wordSplit } = {}) {
  const s = lower(text, code);
  const useSeg = wordSplit === 'segmenter' || (wordSplit !== 'space' && SEGMENTER_BASES.has(baseLang(code)));
  const seg = useSeg ? segmenterFor(code) : null;
  if (seg) {
    const out = [];
    for (const part of seg.segment(s)) if (part.isWordLike) out.push(part.segment);
    return out;
  }
  return s.match(WORD_RE) || [];
}

/** Content tokens: words minus the language's stopwords, folded and stemmed. */
export function tokens(text, code, opts = {}) {
  const stop = stopwords(code);
  const out = [];
  for (const w of words(text, code, opts)) {
    const f = fold(w, code);
    if (stop.has(w) || stop.has(f)) continue;
    out.push(stem(f, code));
  }
  return out;
}
