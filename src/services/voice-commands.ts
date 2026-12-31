import type { PrayerKey } from '@/constants/prayers';
import type { Dua } from '@/services/dua-storage';
import { AYAT, FAMOUS_DUAS, KALMAS, LibraryItem } from '@/services/library';
import { getSurahs } from '@/services/quran';

/** Finds what to open from spoken words in Urdu, Hindi or English. Runs on the phone. */

export type VoiceRoute = `/(main)/${string}`;

export interface VoiceMatch {
  title: [english: string, urdu: string];
  route: VoiceRoute;
}

// ---------------------------------------------------------------------------
// Sounds. The phone may write one word as "kholo", "کھولو" or "खोलो". Each is
// reduced to its consonants in Latin letters ("kl"), so they can be compared.
// ---------------------------------------------------------------------------

const URDU_SOUNDS: Record<string, string> = {
  ب: 'b', پ: 'p', ت: 't', ٹ: 't', ث: 's', ج: 'z', چ: 'c', خ: 'k', د: 'd', ڈ: 'd', ذ: 'z', ر: 'r', ڑ: 'r',
  ز: 'z', ژ: 'z', س: 's', ش: 'x', ص: 's', ض: 'z', ط: 't', ظ: 'z', غ: 'g', ف: 'f', ق: 'k', ک: 'k', ك: 'k',
  گ: 'g', ل: 'l', م: 'm', ن: 'n', ں: 'n', و: 'v', ہ: 'h', ه: 'h', ھ: 'h', ح: 'h', ۃ: 't', ی: 'y', ي: 'y',
};
const HINDI_SOUNDS: Record<string, string> = {
  क: 'k', ख: 'k', ग: 'g', घ: 'g', ङ: 'n', च: 'c', छ: 'c', ज: 'z', झ: 'z', ञ: 'n', ट: 't', ठ: 't', ड: 'd',
  ढ: 'd', ण: 'n', त: 't', थ: 't', द: 'd', ध: 'd', न: 'n', प: 'p', फ: 'f', ब: 'b', भ: 'b', म: 'm', य: 'y',
  र: 'r', ल: 'l', व: 'v', श: 'x', ष: 'x', स: 's', ह: 'h', 'ं': 'n', 'ँ': 'n',
};

/** Lower case, without Arabic vowel marks or Hindi dots, so spellings of one word meet. */
function clean(text: string): string {
  return text
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[\u0300-\u036f\u0610-\u061a\u0640\u064b-\u065f\u0670\u06d6-\u06ed\u093c\u2066-\u2069]/g, '')
    .replace(/ٱ/g, 'ا')
    .replace(/[\u06cc\u064a\u0649]/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/[ہهۂ]/g, 'ہ')
    .replace(/['’‘`]/g, '');
}

/** Arabic, Urdu and Hindi digits as 0-9. */
function plainDigits(text: string): string {
  return text.replace(/[٠-٩۰-۹०-९]/g, (d) => {
    const code = d.charCodeAt(0);
    return String(code - (code >= 0x966 ? 0x966 : code >= 0x6f0 ? 0x6f0 : 0x660));
  });
}

const splitWords = (text: string) => clean(plainDigits(text)).split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean);

/** `short` is what every spelling shares; `full` tells apart words like Kahf and Qaf. */
function soundsOf(spelling: string): { short: string; full: string } {
  const word = spelling.replace(/^ال(?=..)/, '');
  let letters: string;
  if (/[a-z]/.test(word)) {
    letters = word
      .replace(/ph/g, 'f')
      .replace(/sh/g, 'x')
      .replace(/ch/g, '1')
      .replace(/c/g, 'k')
      .replace(/1/g, 'c')
      .replace(/([kgtdbjz])h/g, '$1')
      .replace(/q/g, 'k')
      .replace(/w/g, 'v')
      .replace(/j/g, 'z')
      .replace(/[aeiou]/g, '');
  } else {
    letters = [...word].map((c) => URDU_SOUNDS[c] ?? HINDI_SOUNDS[c] ?? '').join('');
  }
  // An opening vowel counts, but not which one: "asani" is not "sona".
  const start = /^[aeiouاآعإأ\u0904-\u0914]/.test(word) ? 'a' : '';
  const end = /(a|ah|ا|ء|ہ|ة|ۃ|\u093e)$/.test(word) ? 'a' : '';
  const once = (sounds: string) => sounds.replace(/(.)\1+/g, '$1');
  return {
    // "h", "v" and "y" are only sure to be heard at the start of a word.
    short: start + once(letters.slice(0, 1) + letters.slice(1).replace(/[hvy]/g, '')),
    full: start + once(/(ah|ہ)$/.test(word) ? letters.replace(/h$/, '') : letters) + end,
  };
}

// ---------------------------------------------------------------------------
// Words with a fixed meaning. Exact spellings, because their sounds are short
// and easy to mix up: "asr" and "surah" are both "sr".
// ---------------------------------------------------------------------------

const wordSet = (list: string) => new Set(splitWords(list));

const PRAYER_WORDS: Record<PrayerKey, Set<string>> = {
  fajr: wordSet('fajr fajar fajir fazr fazar fajer fajar subah فجر فجرکی صبح फजर फ़जर फज्र फ़ज्र फ़ज़र फजिर सुबह'),
  dhuhr: wordSet('dhuhr duhr zuhr zuhar zohar zohr johar juhar juhr zuhur dhuhar ظہر ظہور ज़ुहर जुहर ज़ोहर जोहर ज़ुह्र जुह्र ज़ुहूर दोहर'),
  asr: wordSet('asr asar aser azr عصر اثر असर अस्र असिर अस्त्र'),
  maghrib: wordSet('maghrib magrib maghreb magreb magrip mugrib مغرب मगरिब मग़रिब मग्रिब मगरीब'),
  isha: wordSet('isha esha ishaa eesha isya عشاء عشا عیشا ईशा इशा इशां ईशां'),
};
const PRAYER_LABELS: Record<PrayerKey, [string, string]> = {
  fajr: ['Duas after Fajr', 'فجر کے بعد کی دعائیں'],
  dhuhr: ['Duas after Dhuhr', 'ظہر کے بعد کی دعائیں'],
  asr: ['Duas after Asr', 'عصر کے بعد کی دعائیں'],
  maghrib: ['Duas after Maghrib', 'مغرب کے بعد کی دعائیں'],
  isha: ['Duas after Isha', 'عشاء کے بعد کی دعائیں'],
};

const DUA_WORDS = wordSet('dua duas duaa duaen duain duaye duayen duva duwa dawa doa دعا دعاء دعائے دعائیں دعاؤں दुआ दुआए दुआएं दुआएँ दुआओं दुवा दवा');
const SURAH_WORDS = wordSet('surah sura surat soorah soora surrah surahs sorah سورہ سورۃ سورة سورت سورا سورتیں सूरह सूरा सूरत सुरह सुरा सूरः सूराह');
const PARA_WORDS = wordSet('para paara parah juz sipara siparah پارہ پارا سپارہ पारा सिपारा पारह');
const KALMA_WORDS = wordSet('kalma kalima kalmas kalimas kalmah kalme qalma کلمہ کلمے کلما कलमा कलिमा कलमे');
const NAMAZ_WORDS = wordSet('namaz namaaz namaj salah salat salaah prayer prayers نماز نمازِ नमाज नमाज़ नमाज़ों');
const TIME_WORDS = wordSet('time times timing timings waqt vaqt timetable وقت اوقات ٹائم ٹائمنگ वक्त वक़्त टाइम टाइमिंग समय');
const PLAY_WORDS = wordSet('play chalao chala chalaao sunao suna sunaao bajao listen چلاؤ چلاو چلا سناؤ سناو سنا بجاؤ चलाओ चला सुनाओ सुना बजाओ प्ले');
const LEARN_WORDS = wordSet('learn sikhao sikho seekho seekhna sikhna seekhein tarika tareeqa سیکھو سیکھنا سیکھیں سکھاؤ طریقہ सीखो सीखना सिखाओ तरीका तरीक़ा');

/** Words around the request that say nothing about what to open. */
const FILLER_WORDS = wordSet(
  `open show go to the a an my me i for of in on at from is it this that please app read want when wala wali waali wale vala vali
  kholo khol kholiye kholna kholdo khulo dikhao dikha dikhaiye padho parho padhna parhna do de dijiye karo kar karna jao le ley chalo
  mujhe mera meri mere hamari ka ki ke kay kee ko se mein mai main par pe wo woh vo voh ye yeh jo hai hain ek aur zara
  کھولو کھول کھولیں کھولیے کھولنا کھلو دکھاؤ دکھا دکھائیں دکھاو پڑھو پڑھنا پڑھیں پڑھنی دو دے دیں دیجیے کرو کر کریں جاؤ لے چلو اوپن شو
  مجھے میرا میری میرے کا کی کے کو سے میں پر پہ وہ یہ جو ہے ہیں ایک اور ذرا والا والی والے پلیز ایپ
  खोलो खोल खोलिए खोलें खोलना खुलो दिखाओ दिखा दिखाइए दिखाएं पढ़ो पढ़ना पढ़ें दो दे दीजिए करो कर करें जाओ ले चलो ओपन शो
  मुझे मेरा मेरी मेरे का की के को से में पर पे वो वह ये यह जो है हैं एक और ज़रा वाला वाली वाले प्लीज ऐप
 kholne کھولنے खोलने badlo badal change batao bata sharif shareef بدلو بدلیں بتاؤ شریف बदलो बताओ शरीफ
  liye liya lie e لیے لئے लिए ए
  al ar as an ad az at ash adh ath ul ur us un uz الا अल अर अस उल`
);
/** They tell two duas apart ("before" and "after eating") but are not a request on their own. */
const WEAK_WORDS = wordSet('after before baad bad pehle pahle time when بعد پہلے وقت बाद पहले वक्त');

const NUMBER_WORDS: Set<string>[] = [
  wordSet('first pehla pahla pehli pahli one awwal پہلا پہلی اول पहला पहली'),
  wordSet('second dusra doosra dusri doosri two دوسرا دوسری दूसरा दूसरी'),
  wordSet('third teesra tisra teesri tisri three تیسرا تیسری तीसरा तीसरी'),
  wordSet('fourth chautha chotha chauthi choutha four چوتھا چوتھی चौथा चौथी'),
  wordSet('fifth panchwa panchva paanchwa panchwan panchvi five پانچواں پانچوا پانچویں पांचवा पांचवां पाँचवाँ पाँचवा'),
  wordSet('sixth chhata chata chatha chhatha chhatta six چھٹا چھٹی چھٹے छठा छटा छठवां छठी'),
];

interface Entry extends VoiceMatch {
  /** Every word that points to it, in any of the three scripts. */
  words: string;
}

const PAGES: Entry[] = [
  { title: ['Home', 'ہوم'], route: '/(main)/home', words: 'home ghar main ہوم होम' },
  { title: ['Quran', 'قرآن'], route: '/(main)/quran', words: 'quran koran قرآن कुरान क़ुरआन कुरआन' },
  { title: ['Namaz Tracker', 'نماز ٹریکر'], route: '/(main)/tracker', words: 'tracker qaza kaza ٹریکر قضا ट्रैकर कज़ा' },
  { title: ['Tasbih', 'تسبیح'], route: '/(main)/tasbih', words: 'tasbih tasbeeh zikr dhikr counter تسبیح ذکر तस्बीह तसबीह ज़िक्र' },
  { title: ['Islamic Calendar', 'اسلامی کیلنڈر'], route: '/(main)/calendar', words: 'islamic calendar hijri date tareekh کیلنڈر اسلامی ہجری تاریخ कैलेंडर इस्लामी हिजरी तारीख' },
  { title: ['Qibla', 'قبلہ'], route: '/(main)/qibla', words: 'qibla kibla qiblah direction kaaba قبلہ کعبہ क़िबला किबला काबा' },
  { title: ['Settings', 'ترتیبات'], route: '/(main)/settings', words: 'settings setting ترتیبات سیٹنگ سیٹنگز सेटिंग सेटिंग्स' },
  { title: ['Theme and menu', 'تھیم اور مینو'], route: '/(main)/settings/appearance', words: 'theme colour color rang dark تھیم رنگ ڈارک थीम रंग डार्क' },
  { title: ['Language', 'زبان'], route: '/(main)/settings/language', words: 'language zaban bhasha زبان भाषा ज़बान' },
  { title: ['Adhan and reminders', 'اذان اور یاد دہانی'], route: '/(main)/settings/adhan', words: 'adhan azan azaan reminder اذان अज़ान अजान रिमाइंडर' },
  { title: ['About Us', 'ہمارے بارے میں'], route: '/(main)/about', words: 'about us contact developer رابطہ संपर्क' },
  { title: ['99 Names of Allah', 'اسماء الحسنیٰ'], route: '/(main)/library?tab=names', words: '99 names naam asma husna نام اسماء حسنیٰ नाम अस्मा हुस्ना' },
];

/** Everyday words that are not in the titles. Roman, Urdu and Hindi spellings share a sound, so one is enough. */
const MORE_WORDS: Record<string, string> = {
  'dua-1': 'uthne jagne uthna subah',
  'dua-105': 'sone neend sleep raat',
  'dua-178': 'khana khane food',
  'dua-180': 'khana khane food',
  'dua-16': 'bahar nikalne nikalte outside',
  'dua-18': 'ghar aane dakhil',
  'dua-10': 'toilet bathroom baitul khala hammam jaane enter',
  'dua-11': 'toilet bathroom baitul khala hammam nikalne',
  'dua-13': 'wudu wuzu wazu',
  'dua-20': 'masjid mosque jaane dakhil',
  'dua-21': 'masjid mosque nikalne',
  'dua-25': 'adhan azan azaan',
  'dua-116': 'qunoot kunut witr vitr',
  'dua-121': 'gham pareshani tension sad stress',
  'dua-136': 'qarz karz loan karza',
  'dua-148': 'bimar bimari beemar illness shifa',
  'dua-206': 'safar travel journey sawari gaadi',
  'dua-5': 'kapde kapray libas clothes',
  'dua-176': 'iftar iftari roza fast',
  'dua-172': 'barish baarish rain',
  'dua-74': 'istikhara istekhara',
  'dua-250': 'maafi mafi tauba forgive',
  'dua-17-24': 'maa baap ماں باپ माँ मां बाप walidain parents mother father ammi abbu',
  'dua-25-74': 'biwi bachon aulad family children',
  'ayat-2-255': 'ayatul kursi aayat',
  'ayat-33-56': 'durood darood',
};

const libraryEntry = (item: LibraryItem): Entry => ({
  title: [item.title[0], item.title[1]],
  route: `/(main)/library/${item.id}`,
  words: `${item.title.join(' ')} ${MORE_WORDS[item.id] ?? ''}`,
});

// ---------------------------------------------------------------------------

interface Token {
  word: string;
  sound: string;
  full: string;
  weight: number;
}

const isFixed = (word: string) =>
  [FILLER_WORDS, DUA_WORDS, SURAH_WORDS, PARA_WORDS, KALMA_WORDS, PLAY_WORDS].some((set) => set.has(word));

function tokens(text: string): Token[] {
  return splitWords(text)
    .filter((word) => !isFixed(word))
    .map((word) => ({
      word,
      sound: soundsOf(word).short,
      full: soundsOf(word).full,
      weight: WEAK_WORDS.has(word) ? 0.3 : NAMAZ_WORDS.has(word) ? 0.5 : 1,
    }));
}

/** Whether two sounds differ by one letter at most. */
function nearlySame(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  const [x, y] = [a.slice(i), b.slice(i)];
  return x.slice(1) === y.slice(1) || x === y.slice(1) || x.slice(1) === y;
}

function similarity(said: Token, target: Token): number {
  if (said.word === target.word) return 1;
  // One consonant fits too many words.
  if (said.sound.length < 2) return 0;
  if (said.sound === target.sound) {
    return (said.sound.length > 2 ? 0.95 : 0.85) - (said.full === target.full ? 0 : 0.05);
  }
  return said.sound.length > 3 && target.sound.length > 3 && nearlySame(said.sound, target.sound) ? 0.7 : 0;
}

const MOST_CHOICES = 5;

/**
 * The entries that fit best: one, or a few when they fit equally well.
 * `sure`: when no "dua" or "surah" was said, a short sound alike is not enough ("blah" and "bhalai").
 */
function bestEntries(said: Token[], entries: Entry[], sure = false): VoiceMatch[] {
  const total = said.reduce((sum, token) => sum + token.weight, 0);
  if (!said.some((token) => token.weight >= 0.5)) return [];

  const scored = entries
    .map((entry) => {
      const targets = tokens(entry.words);
      let found = 0;
      let strong = false;
      for (const token of said) {
        const best = Math.max(0, ...targets.map((target) => similarity(token, target)));
        found += best * token.weight;
        if (best && token.weight === 1 && (!sure || best === 1 || token.sound.length > 2)) strong = true;
      }
      return { entry, score: found / total, strong };
    })
    .filter(({ score, strong }) => score >= (sure ? 0.6 : 0.5) && (strong || said.every((token) => token.weight < 1)))
    .sort((a, b) => b.score - a.score);

  return scored
    .filter(({ score }) => score > scored[0].score - 0.03)
    .slice(0, MOST_CHOICES)
    .map(({ entry: { title, route } }) => ({ title, route }));
}

function ownDuaEntry(dua: Dua): Entry {
  const name = dua.title || dua.urdu.split('\n')[0] || dua.text.split('\n')[0] || 'Dua';
  return { title: [name.slice(0, 60), name.slice(0, 60)], route: `/(main)/duas/${dua.id}`, words: name };
}

/** What to open for the words heard. The phone may offer several guesses; the first that fits wins. */
export function understandAny(guesses: string[], duas: Dua[]): VoiceMatch[] {
  for (const guess of guesses) {
    const found = understand(guess, duas);
    if (found.length) return found;
  }
  return [];
}

/** Empty when nothing fits, one to open at once, or a few to choose from. */
export function understand(text: string, duas: Dua[]): VoiceMatch[] {
  const words = splitWords(text);
  const has = (set: Set<string>) => words.some((word) => set.has(word));
  const number = Number(words.find((word) => /^\d+$/.test(word)) ?? NaN);
  const play = has(PLAY_WORDS) ? '&autoplay=1' : '';
  const said = tokens(text);

  if (has(PARA_WORDS) && number >= 1 && number <= 30) {
    return [{ title: [`Para ${number}`, `پارہ ${number}`], route: `/(main)/read?para=${number}${play}` }];
  }

  const surahEntries = () =>
    getSurahs().map((surah): Entry => ({
      title: [`Surah ${surah.en}`, surah.name],
      route: `/(main)/read?surah=${surah.n}${play}`,
      words: `${surah.en} ${surah.name}`,
    }));

  if (has(SURAH_WORDS)) {
    if (number >= 1 && number <= 114) {
      const { title, route } = surahEntries()[number - 1];
      return [{ title, route }];
    }
    if (said.length === 0) return [{ title: ['Quran', 'قرآن'], route: '/(main)/quran' }];
    return bestEntries(said, surahEntries());
  }

  if (has(KALMA_WORDS)) {
    const nth = number >= 1 && number <= 6 ? number - 1 : NUMBER_WORDS.findIndex(has);
    if (nth >= 0) {
      const { title, route } = libraryEntry(KALMAS[nth]);
      return [{ title, route }];
    }
    const named = bestEntries(said, KALMAS.map(libraryEntry));
    return named.length
      ? named
      : [{ title: ['Six Kalmas', 'چھ کلمے'], route: '/(main)/library?tab=kalmas' }];
  }

  const wantsDua = has(DUA_WORDS);

  // "Fajr ki dua": the duas saved for that namaz, if nothing else was named.
  const prayer = (Object.keys(PRAYER_WORDS) as PrayerKey[]).find((key) => has(PRAYER_WORDS[key]));
  if (prayer) {
    const rest = said.filter(
      ({ word, weight }) => weight === 1 && !PRAYER_WORDS[prayer].has(word) && !TIME_WORDS.has(word)
    );
    if (rest.length === 0) {
      if (has(TIME_WORDS) || (!wantsDua && has(NAMAZ_WORDS))) {
        return [{ title: ['Prayer times', 'نماز کے اوقات'], route: '/(main)/home' }];
      }
      const saved = duas.find((dua) => dua.prayers.includes(prayer));
      if (saved) {
        return [{ title: PRAYER_LABELS[prayer], route: `/(main)/duas/${saved.id}?prayer=${prayer}` }];
      }
      // Nothing saved yet: the known duas for after a namaz.
      return FAMOUS_DUAS.filter(({ id }) => id === 'dua-66' || (prayer === 'fajr' && id === 'dua-73'))
        .map(libraryEntry)
        .reverse()
        .slice(0, prayer === 'fajr' ? 1 : undefined)
        .map(({ title, route }) => ({ title, route }));
    }
  }

  const own = duas.map(ownDuaEntry);
  if (wantsDua) {
    if (said.length === 0) return [{ title: ['My Duas', 'میری دعائیں'], route: '/(main)/duas' }];
    const mine = bestEntries(said, own);
    return mine.length ? mine : bestEntries(said, [...FAMOUS_DUAS, ...AYAT].map(libraryEntry));
  }

  if (has(NAMAZ_WORDS)) {
    if (has(LEARN_WORDS)) return [{ title: ['Learn Namaz', 'نماز سیکھیں'], route: '/(main)/learn' }];
    if (has(TIME_WORDS)) return [{ title: ['Prayer times', 'نماز کے اوقات'], route: '/(main)/home' }];
    if (said.every(({ word }) => NAMAZ_WORDS.has(word)) && said.length) {
      return [{ title: ['Learn Namaz', 'نماز سیکھیں'], route: '/(main)/learn' }];
    }
  }

  for (const group of [PAGES, own, surahEntries(), [...AYAT, ...FAMOUS_DUAS].map(libraryEntry)]) {
    const found = bestEntries(said, group, true);
    if (found.length) return found;
  }
  return [];
}
