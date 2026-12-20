import { toIsoDate } from './format';

/** hyve up is for people from 16 on (Nutzungsbedingungen section 2, Datenschutz section 13). */
export const MIN_AGE = 16;

/** Full years between an ISO birthday ("2009-12-20") and `today` (local calendar day). */
export function ageOn(iso: string, today: Date) {
  const [y, m, d] = iso.split('-').map(Number);
  const age = today.getFullYear() - y;
  const hadBirthday = today.getMonth() + 1 > m || (today.getMonth() + 1 === m && today.getDate() >= d);
  return hadBirthday ? age : age - 1;
}

/**
 * The birthday on "Persönliche Daten" ("TT.MM.JJJJ", typed through `formatBirthday`). `ok` lets the
 * step continue; `message` is shown under the field once the date is complete and something is wrong.
 */
export function checkBirthday(text: string, today = new Date()): { ok: boolean; message?: string } {
  const value = text.trim();
  if (value.length < 10) return { ok: false };
  const iso = toIsoDate(value);
  if (!iso) return { ok: false, message: 'Dieses Datum gibt es nicht. Bitte so: TT.MM.JJJJ' };
  const age = ageOn(iso, today);
  if (age < 0 || Number(iso.slice(0, 4)) < 1900) return { ok: false, message: 'Bitte prüf das Jahr.' };
  if (age < MIN_AGE) return { ok: false, message: `hyve up ist erst ab ${MIN_AGE} Jahren. Komm gern wieder, wenn du ${MIN_AGE} bist!` };
  return { ok: true };
}
