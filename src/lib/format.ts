/** Formats typed digits as a German date while typing: "01021999" → "01.02.1999". */
export function formatBirthday(input: string) {
  const digits = input.replace(/\D/g, '').slice(0, 8);
  return [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4, 8)].filter(Boolean).join('.');
}

/** "29.1.2025" → "2025-01-29"; null when the text is not a complete, valid date. */
export function toIsoDate(input: string) {
  const match = input.trim().match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);
  if (!match) return null;
  const [, d, m, y] = match;
  const day = Number(d);
  const month = Number(m);
  const date = new Date(Date.UTC(Number(y), month - 1, day));
  if (date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
  return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
}

/** "18:00 Uhr - 22:00 Uhr" → ["18:00", "22:00"]; missing parts fall back to the defaults. */
export function parseTimeRange(input: string, fallback: [string, string] = ['18:00', '22:00']): [string, string] {
  const times = input
    .replace(/Uhr/gi, '')
    .split(/[-–]/)
    .map((t) => normalizeTime(t.trim()))
    .filter((t): t is string => !!t);
  return [times[0] ?? fallback[0], times[1] ?? fallback[1]];
}

/** "9" → "09:00", "9:5" → null, "18.30" → "18:30". */
export function normalizeTime(input: string) {
  const match = input.match(/^(\d{1,2})(?:[:.](\d{2}))?$/);
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2] ?? 0);
  if (hours > 23 || minutes > 59) return null;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

/** "5 €", "7,50", "12.5€" → number of euros; 0 when there is no number. */
export function parsePrice(input: string) {
  const value = Number(input.replace(/[^\d.,]/g, '').replace(',', '.'));
  return Number.isFinite(value) ? value : 0;
}

/** URL-friendly id part: "Jazz im Keller!" → "jazz-im-keller". */
export function slug(input: string) {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9äöüß]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 32)
    .replace(/-$/, '');
}

/**
 * The time line of an event: "20:30 - 23:00 Uhr", or "20:30 Uhr" when it has no end time (the
 * partners' events often name none; before, the app showed "20:30 - Uhr").
 */
export function timeRange(start: string, end?: string | null) {
  return end ? `${start} - ${end} Uhr` : `${start} Uhr`;
}

/** Rubik Bold's widest-case average letter width, as a share of the font size (measured on "Glockenbachwerkstatt"). */
const BOLD_LETTER = 0.6;

/**
 * Font size for a heading that may only break between words, such as an organizer's name next to
 * its logo: as large as `max`, but small enough that the longest word fits on one line of `width`
 * pixels, and never below `min` (a longer word may then still break). "Glockenbachwerkstatt" in
 * 30 px broke as "Glockenbachwe / rkstatt" on the organizer page.
 */
export function fittingFontSize(text: string, width: number, max: number, min: number) {
  const longest = Math.max(1, ...text.split(/[\s-]+/).map((w) => w.length));
  return Math.max(min, Math.min(max, Math.floor(width / (longest * BOLD_LETTER))));
}
