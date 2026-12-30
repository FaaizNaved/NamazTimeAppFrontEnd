import * as Location from 'expo-location';
import locations from '@/data/locations.json';
import { SavedLocation, storageService } from '@/services/storage-service';

type City = [name: string, lat: number, lon: number];
interface Country {
  code: string;
  name: string;
  tz: string;
  states: { name: string; cities: City[] }[];
}

export const COUNTRIES = locations as unknown as Country[];

const NEAR_CITY_KM = 60;
const MOVED_KM = 5;

function distanceKm(aLat: number, aLon: number, bLat: number, bLon: number): number {
  const rad = Math.PI / 180;
  const h =
    Math.sin(((bLat - aLat) * rad) / 2) ** 2 +
    Math.cos(aLat * rad) * Math.cos(bLat * rad) * Math.sin(((bLon - aLon) * rad) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

export function buildLocation(country: string, state: string, city: string): SavedLocation | null {
  const c = COUNTRIES.find((x) => x.name === country);
  const hit = c?.states.find((s) => s.name === state)?.cities.find((x) => x[0] === city);
  if (!c || !hit) return null;
  return { country, state, city, countryCode: c.code, lat: hit[1], lon: hit[2], tz: c.tz };
}

/** India only: PIN code to state and city, from the pincode kit. */
export function findByPincode(pin: string): { state: string; city: string } | null {
  if (!/^\d{6}$/.test(pin)) return null;
  // Loaded on first use so the app start does not pay for it.
  const pincodes = require('@/data/pincodes.json') as Record<string, string>;
  for (const [key, pins] of Object.entries(pincodes)) {
    for (let i = 0; i < pins.length; i += 6) {
      if (pins.startsWith(pin, i)) {
        const [s, c] = key.split('.').map(Number);
        const state = COUNTRIES[0].states[s];
        return { state: state.name, city: state.cities[c][0] };
      }
    }
  }
  return null;
}

export function nearestCity(lat: number, lon: number, countryCode?: string | null) {
  let best: { country: Country; state: string; city: string; km: number } | null = null;
  for (const country of COUNTRIES) {
    if (countryCode && country.code !== countryCode) continue;
    for (const state of country.states) {
      for (const [city, cLat, cLon] of state.cities) {
        const km = distanceKm(lat, lon, cLat, cLon);
        if (!best || km < best.km) best = { country, state: state.name, city, km };
      }
    }
  }
  return best && best.km <= NEAR_CITY_KM ? best : null;
}

function positionWithin(accuracy: Location.Accuracy, ms: number) {
  return Promise.race([
    Location.getCurrentPositionAsync({ accuracy }).catch(() => null),
    new Promise<null>((resolve) => setTimeout(() => resolve(null), ms)),
  ]);
}

async function readPosition(): Promise<SavedLocation | null> {
  const position =
    (await Location.getLastKnownPositionAsync({ maxAge: 10 * 60_000, requiredAccuracy: 5000 })) ??
    // Wi-Fi and cell towers first: fast, and works indoors. The GPS chip when they give nothing.
    (await positionWithin(Location.Accuracy.Balanced, 8_000)) ??
    (await positionWithin(Location.Accuracy.High, 25_000));
  if (!position) return null;

  const { latitude: lat, longitude: lon } = position.coords;
  // Needs internet; without it the bundled city list still gives a name.
  const place = (
    await Location.reverseGeocodeAsync({ latitude: lat, longitude: lon }).catch(() => [])
  )[0];
  const near = nearestCity(lat, lon, place?.isoCountryCode);
  return {
    country: near?.country.name ?? place?.country ?? '',
    state: near?.state ?? place?.region ?? '',
    city: near?.city ?? place?.city ?? place?.region ?? 'My location',
    countryCode: near?.country.code ?? place?.isoCountryCode ?? undefined,
    lat,
    lon,
    tz: Intl.DateTimeFormat().resolvedOptions().timeZone,
    auto: true,
  };
}

/** Asks for permission and saves where the phone is. */
export async function detectLocation(): Promise<'ok' | 'denied' | 'unavailable'> {
  const { granted } = await Location.requestForegroundPermissionsAsync();
  if (!granted) return 'denied';
  const location = await readPosition().catch(() => null);
  if (!location) return 'unavailable';
  await storageService.saveLocation(location);
  return 'ok';
}

/** For users on GPS: saves the new place if the phone has moved. Never prompts. */
export async function followPhone(): Promise<boolean> {
  const saved = await storageService.getLocation();
  if (!saved?.auto) return false;
  const { granted } = await Location.getForegroundPermissionsAsync();
  if (!granted) return false;
  const current = await readPosition().catch(() => null);
  if (!current) return false;
  const moved = distanceKm(saved.lat, saved.lon, current.lat, current.lon) > MOVED_KM;
  if (!moved && saved.tz === current.tz) return false;
  // The user may have picked a city by hand while GPS was working.
  if (!(await storageService.getLocation())?.auto) return false;
  await storageService.saveLocation(current);
  return true;
}
