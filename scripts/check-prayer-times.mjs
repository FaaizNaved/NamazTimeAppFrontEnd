/**
 * Self-check: node --experimental-strip-types scripts/check-prayer-times.mjs [--online]
 * --online also compares every country with api.aladhan.com for today and for a Ramadan day.
 */
import assert from 'node:assert';
import { registerHooks } from 'node:module';

// "@/x" is src/x.ts, as in the app; the phone's file system is not needed for what is checked here.
registerHooks({
  resolve: (name, context, next) =>
    name === 'expo-file-system'
      ? { url: 'data:text/javascript,export const File=null,Paths={}', shortCircuit: true }
      : next(name.startsWith('@/') ? new URL(`../src/${name.slice(2)}.ts`, import.meta.url).href : name, context),
});
const { formatTime, getJumuahTime, getNextPrayer, getPrayerTimes, getQiblaBearing } = await import("../src/services/prayer-times.ts");
const { dayFromNumber, dayNumber, fromHijri, toHijri, upcomingEvents } = await import('../src/services/hijri.ts');
const { PRAYER_KEYS } = await import("../src/constants/prayers.ts");
const { passages } = await import('../src/services/quran.ts');
const { countStreak } = await import('../src/services/journal.ts');

const place = (countryCode, lat, lon, tz) => ({ country: '', state: '', city: '', countryCode, lat, lon, tz });
const settings = { jumuahReminder: true, translation: 'ur', adjust: {} };
const lucknow = place('IN', 26.839, 80.923, 'Asia/Kolkata');

const month = getPrayerTimes(lucknow, settings, 30, new Date('2026-12-24T20:00:00Z'));
assert.equal(month[0].dateKey, '2026-12-25', 'the day is the one at the location, not UTC');
assert.equal(month[29].dateKey, '2027-1-23');
assert.equal(month.filter((d) => d.isFriday).length, 5);
for (const d of month) for (let i = 1; i < 5; i++) assert(d[PRAYER_KEYS[i]] > d[PRAYER_KEYS[i - 1]]);

assert.equal(+getJumuahTime(month[0], settings, lucknow.tz), +month[0].dhuhr);
assert.equal(formatTime(getJumuahTime(month[0], { ...settings, jumuahTime: '13:30' }, lucknow.tz), lucknow.tz).replace(/\s/g, ' '), '1:30 PM');
assert.equal(getNextPrayer(lucknow, settings, new Date(+month[0].isha + 1000)).key, 'fajr', 'after Isha comes Fajr of the next day');
assert(Math.abs(getQiblaBearing({ lat: 28.61, lon: 77.21 }) - 266.6) < 1, 'New Delhi faces almost due west');
assert(getQiblaBearing({ lat: 24.47, lon: 39.61 }) > 170 && getQiblaBearing({ lat: 24.47, lon: 39.61 }) < 185, 'Madinah faces south');

const moved = getPrayerTimes(lucknow, { ...settings, adjust: { asr: 7, fajr: -3 } }, 1, new Date('2026-12-24T20:00:00Z'))[0];
assert.equal(moved.asr - month[0].asr, 7 * 60_000, 'masjid minutes move only their own prayer');
assert.equal(moved.fajr - month[0].fajr, -3 * 60_000);
assert.equal(+moved.dhuhr, +month[0].dhuhr);

// Hijri: every day of the table against the ICU Umm al-Qura calendar.
const icu = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { timeZone: 'UTC', year: 'numeric', month: 'numeric', day: 'numeric' });
for (let d = 19911; toHijri(d); d++) {
  const h = toHijri(d);
  const p = Object.fromEntries(icu.formatToParts(new Date(d * 864e5)).map((x) => [x.type, parseInt(x.value)]));
  assert.deepEqual([h.year, h.month, h.day], [p.year, p.month, p.day]);
  assert.equal(fromHijri(h), d);

}
assert.equal(dayNumber(dayFromNumber(20811)), 20811);
const events = upcomingEvents(dayNumber(new Date(2026, 11, 24)), -1);
assert(events.length >= 11 && events.every((e, i) => !i || e.day >= events[i - 1].day));

// Translation after 1, 5 or all ayahs, never across surahs.
const row = (n, ayah) => ({ surah: surahs[n], ayah });
const surahs = { 1: { n: 1 }, 2: { n: 2 } };
const rows = [row(1, 6), row(1, 7), row(2, 0), ...Array.from({ length: 12 }, (_, i) => row(2, i + 1))];
const sizes = (n) => passages(rows, n).map((g) => g.length);
assert.deepEqual(sizes(1), Array(15).fill(1));
assert.deepEqual(sizes(5), [2, 6, 5, 2]);
assert.deepEqual(sizes(0), [2, 13]);
assert.deepEqual(passages(rows, 5).flat(), rows);
assert.deepEqual(passages([], 5), []);

const all = ['a', 'b', 'c', 'd', 'e'];
const days = ['d4', 'd3', 'd2', 'd1', 'd0'];
const streak = (prayed, excused = []) => countStreak(days, { prayed, excused });
assert.equal(streak({ d4: ['a'], d3: all, d2: all }), 2, 'an unfinished today does not break it');
assert.equal(streak({ d4: all, d2: all }), 1);
assert.equal(streak({ d4: all, d2: all, d1: all }, ['d3']), 3, 'excused days are skipped');
assert.equal(streak({}), 0);
console.log('offline checks passed');

if (process.argv.includes('--online')) {
  const cases = [
    ['Lucknow', lucknow, 1, 1], ['Mumbai', place('IN', 19.073, 72.883, 'Asia/Kolkata'), 1, 1],
    ['Srinagar', place('IN', 34.086, 74.805, 'Asia/Kolkata'), 1, 1], ['Makkah', place('SA', 21.427, 39.826, 'Asia/Riyadh'), 4, 0],
    ['Dubai', place('AE', 25.077, 55.309, 'Asia/Dubai'), 16, 0], ['Doha', place('QA', 25.286, 51.533, 'Asia/Qatar'), 10, 0],
    ['Kuwait', place('KW', 29.37, 47.978, 'Asia/Kuwait'), 9, 0], ['Manama', place('BH', 26.228, 50.586, 'Asia/Bahrain'), 8, 0],
  ];
  for (const day of ['2026-12-24', '2027-02-20']) {
    for (const [name, loc, method, school] of cases) {
      const [y, m, d] = day.split('-');
      const r = await fetch(`https://api.aladhan.com/v1/timings/${d}-${m}-${y}?latitude=${loc.lat}&longitude=${loc.lon}&method=${method}&school=${school}&timezonestring=${loc.tz}`);
      const theirs = (await r.json()).data.timings;
      const ours = getPrayerTimes(loc, settings, 1, new Date(`${day}T09:00:00Z`))[0];
      const diff = PRAYER_KEYS.map((k) => {
        const f = new Intl.DateTimeFormat('en-GB', { timeZone: loc.tz, hour: '2-digit', minute: '2-digit' }).format(ours[k]);
        const min = (s) => +s.slice(0, 2) * 60 + +s.slice(3, 5);
        return `${k} ${f} (${min(f) - min(theirs[k[0].toUpperCase() + k.slice(1)])})`;
      });
      console.log(day, name.padEnd(9), diff.join('  '));
      await new Promise((r2) => setTimeout(r2, 400));
    }
  }
}
