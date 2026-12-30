/**
 * Builds src/data/quran.json from https://api.alquran.cloud/v1/quran/{quran-uthmani,ur.jalandhry,en.sahih}.
 *   node scripts/build-quran.mjs <folder with the three .json files>
 * The translations match the recorded voices: Shamshad Ali Khan reads Jalandhry, Ibrahim Walk reads Sahih International.
 */
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';

const load = (f) => JSON.parse(fs.readFileSync(path.join(process.argv[2], `${f}.json`), 'utf8')).data.surahs;
const [ar, ur, en] = ['quran-uthmani', 'ur.jalandhry', 'en.sahih'].map(load);
const clean = (s) => s.replace(/\uFEFF/g, '').trim();
const bare = (s) => s.normalize('NFD').replace(/[^\u0621-\u064A\u0671]/g, '');
const bismillah = clean(ar[0].ayahs[0].text);

const surahs = ar.map((s, i) => ({
  n: s.number, name: s.name, en: s.englishName, meaning: s.englishNameTranslation,
  // [Arabic, Urdu, English, para]
  ayahs: s.ayahs.map((a, j) => {
    assert(ur[i].ayahs[j].number === a.number && en[i].ayahs[j].number === a.number);
    let text = clean(a.text);
    if (j === 0 && s.number !== 1 && s.number !== 9) {
      // This edition prefixes ayah 1 with the bismillah; the reader shows and plays it separately.
      const words = text.split(' ');
      assert.equal(bare(words.slice(0, 4).join('')), bare(bismillah.replace(/ /g, '')), `surah ${s.number}`);
      text = words.slice(4).join(' ');
    }
    assert(text);
    return [text, clean(ur[i].ayahs[j].text), clean(en[i].ayahs[j].text), a.juz];
  }),
}));
assert.equal(surahs.flatMap((s) => s.ayahs).length, 6236);
fs.writeFileSync('src/data/quran.json', JSON.stringify(surahs));
