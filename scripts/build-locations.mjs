/**
 * Builds src/data/locations.json and src/data/pincodes.json.
 *   node scripts/build-locations.mjs <pincode-kit folder> <GeoNames folder>
 * GeoNames folder (CC BY 4.0, geonames.org): cities5000.txt, admin1.txt (admin1CodesASCII), in/IN.txt (postal codes).
 * State and city names for India come from the pincode kit; GeoNames only supplies coordinates and large towns.
 */
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';

const [kitDir, geoDir] = process.argv.slice(2);
const lines = (f) => fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, '').trim().split(/\r?\n/);
const norm = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z]/g, '');
const title = (s) => s.toLowerCase().replace(/(^|[\s(.-])([a-z])/g, (_, a, b) => a + b.toUpperCase()).replace(/ And /g, ' and ');
const median = (a) => [...a].sort((x, y) => x - y)[a.length >> 1];
const km = (a, b) => Math.hypot(a[0] - b[0], (a[1] - b[1]) * Math.cos((a[0] * Math.PI) / 180)) * 111.2;
const r3 = (n) => Math.round(n * 1000) / 1000;

const towns = lines(path.join(geoDir, 'cities5000.txt')).map((l) => l.split('\t')).map((c) => ({
  name: c[2], names: new Set([c[1], c[2], ...c[3].split(',')].map(norm).filter(Boolean)),
  at: [+c[4], +c[5]], code: c[7], cc: c[8], admin1: c[10], pop: +c[14],
})).filter((t) => (t.code !== 'PPLX' || t.pop >= 1000000) && t.code !== 'PPLH');
const admin1 = Object.fromEntries(lines(path.join(geoDir, 'admin1.txt')).map((l) => l.split('\t')).map((c) => [c[0], c[2]]));

// --- India, from the kit
const pinAt = {};
for (const l of lines(path.join(geoDir, 'in/IN.txt'))) {
  const c = l.split('\t');
  (pinAt[c[1]] ??= []).push([+c[9], +c[10]]);
}
const STATE = { 'THE DADRA AND NAGAR HAVELI AND DAMAN AND DIU': 'Dadra and Nagar Haveli and Daman and Diu' };
const DELHI = { NEWDELHI: 'New Delhi', SHAHDARA: 'Shahdara (Delhi)' };
const groups = new Map();
const pinRows = [];
for (const l of lines(path.join(kitDir, 'india-pincodes.csv')).slice(1)) {
  const [pin, rawCity, rawState] = l.split(',');
  const state = STATE[rawState] ?? title(rawState);
  let city = title(rawCity);
  if (state === 'Delhi') city = DELHI[rawCity.replace(/\W/g, '').toUpperCase()] ?? `${city} Delhi`;
  const key = `${state}|${city}`;
  if (!groups.has(key)) groups.set(key, { state, city, pts: [] });
  groups.get(key).pts.push(...(pinAt[pin] ?? []));
  pinRows.push([pin, key]);
}
const inTowns = towns.filter((t) => t.cc === 'IN');
const india = {};
let byTown = 0;
for (const [key, g] of groups) {
  assert(g.pts.length, `no coordinates for ${key}`);
  const mid = [median(g.pts.map((p) => p[0])), median(g.pts.map((p) => p[1]))];
  const hit = inTowns.filter((t) => t.names.has(norm(g.city)) && km(mid, t.at) < 80).sort((a, b) => b.pop - a.pop)[0];
  if (hit) byTown++;
  (india[g.state] ??= {})[g.city] = hit?.at ?? mid;
}
// Large towns that are not a kit city themselves (Noida, Bhiwandi...). A town is added only when kit PINs around it confirm its state.
const pinState = pinRows.flatMap(([pin, key]) => (pinAt[pin] ?? []).map((at) => ({ at, state: key.split('|')[0] })));
let added = 0;
for (const t of inTowns.filter((x) => x.pop >= 50000)) {
  const near = pinState.filter((p) => Math.abs(p.at[0] - t.at[0]) < 0.3 && Math.abs(p.at[1] - t.at[1]) < 0.3);
  const geoState = norm(admin1[`IN.${t.admin1}`] ?? '');
  const confirmed = near.filter((p) => norm(p.state) === geoState || (p.state.startsWith('Dadra') && geoState.startsWith('dadra')));
  if (confirmed.length < 2) continue; // the kit does not confirm the state: leave the town out
  const state = confirmed[0].state;
  const exists = Object.entries(india[state]).some(([c, at]) => t.names.has(norm(c)) || km(at, t.at) < 1);
  if (exists) continue;
  india[state][t.name] = t.at;
  added++;
}

// Large cities the two sources above miss. Approximate centres; Mohali and Panjim are from GeoNames.
for (const [state, city, at] of [['Goa', 'Panaji (Panjim)', [15.496, 73.826]], ['Punjab', 'Mohali', [30.68, 76.722]], ['Jammu and Kashmir', 'Sopore', [34.287, 74.472]], ['Maharashtra', 'Vasai', [19.391, 72.839]]]) {
  assert(!india[state][city], city);
  india[state][city] = at;
}
// The names people search for, next to the official ones.
const LABEL = {
  Ahmadabad: 'Ahmedabad', Ayodhya: 'Ayodhya (Faizabad)', Ballari: 'Ballari (Bellary)', Belagavi: 'Belagavi (Belgaum)',
  Bengaluru: 'Bengaluru (Bangalore)', Bhayandar: 'Mira Bhayandar', Davangere: 'Davangere (Davanagere)', Dombivali: 'Dombivli (Dombivali)',
  Ernakulam: 'Kochi (Ernakulam)', Ganjam: 'Berhampur (Ganjam)', Gurugram: 'Gurugram (Gurgaon)', Hubballi: 'Hubballi (Hubli)',
  Kalaburagi: 'Kalaburagi (Gulbarga)', Kozhikode: 'Kozhikode (Calicut)', Mangaluru: 'Mangaluru (Mangalore)', Mysuru: 'Mysuru (Mysore)',
  Pondicherry: 'Puducherry (Pondicherry)', Prayagraj: 'Prayagraj (Allahabad)', 'Rae Bareli': 'Raebareli (Rae Bareli)',
  Rajamahendravaram: 'Rajahmundry (Rajamahendravaram)', Shivamogga: 'Shivamogga (Shimoga)', 'South Andamans': 'Port Blair (South Andamans)',
  Thiruvananthapuram: 'Thiruvananthapuram (Trivandrum)', Tiruchirappalli: 'Tiruchirappalli (Trichy)', Tumakuru: 'Tumakuru (Tumkur)',
  Tuticorin: 'Thoothukudi (Tuticorin)',
};
const label = (city) => LABEL[city] ?? city;
for (const city of Object.keys(LABEL)) assert(Object.values(india).some((c) => c[city]), `no city ${city}`);

// --- Gulf, from GeoNames
const GULF = { SA: ['Saudi Arabia', 'Asia/Riyadh'], AE: ['United Arab Emirates', 'Asia/Dubai'], QA: ['Qatar', 'Asia/Qatar'], KW: ['Kuwait', 'Asia/Kuwait'], BH: ['Bahrain', 'Asia/Bahrain'], OM: ['Oman', 'Asia/Muscat'] };
const countries = [{ code: 'IN', name: 'India', tz: 'Asia/Kolkata', states: india }];
for (const [code, [name, tz]] of Object.entries(GULF)) {
  const states = {};
  for (const t of towns.filter((x) => x.cc === code).sort((a, b) => b.pop - a.pop)) {
    const s = (admin1[`${code}.${t.admin1}`] ?? '').replace(/^'/, '');
    if (s) (states[s] ??= {})[t.name] ??= t.at;
  }
  countries.push({ code, name, tz, states });
}

const out = countries.map((c) => ({
  ...c,
  states: Object.entries(c.states).sort(([a], [b]) => a.localeCompare(b)).map(([name, cities]) => ({
    name,
    cities: Object.entries(cities).map(([n, at]) => [label(n), at]).sort(([a], [b]) => a.localeCompare(b)).map(([n, at]) => [n, r3(at[0]), r3(at[1])]),
  })),
}));

const idx = new Map();
out[0].states.forEach((s, si) => s.cities.forEach((c, ci) => idx.set(`${s.name}|${c[0]}`, [si, ci])));
const pins = {};
for (const [pin, key] of pinRows) {
  const [state, city] = key.split('|');
  const [si, ci] = idx.get(`${state}|${label(city)}`);
  (pins[`${si}.${ci}`] ??= []).push(pin);
}
const find = (state, city) => out[0].states.find((s) => s.name === state)?.cities.find((c) => c[0] === label(city));
for (const [s, c, lat, lon] of [['Uttar Pradesh', 'Lucknow', 26.85, 80.95], ['Uttar Pradesh', 'Noida', 28.58, 77.33], ['Telangana', 'Hyderabad', 17.38, 78.46], ['Karnataka', 'Mysuru', 12.3, 76.65], ['Kerala', 'Malappuram', 11.04, 76.08]]) {
  const hit = find(s, c);
  assert(hit && km([hit[1], hit[2]], [lat, lon]) < 15, `${c}, ${s}: ${hit}`);
}
fs.mkdirSync('src/data', { recursive: true });
fs.writeFileSync('src/data/locations.json', JSON.stringify(out));
fs.writeFileSync('src/data/pincodes.json', JSON.stringify(Object.fromEntries(Object.entries(pins).map(([k, v]) => [k, v.join('')]))));
console.log(`${groups.size} kit cities (${byTown} placed on the town itself), ${added} towns added, ${pinRows.length} PINs`);
out.forEach((c) => console.log(c.name, c.states.length, 'states', c.states.reduce((n, s) => n + s.cities.length, 0), 'cities'));
