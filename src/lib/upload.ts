/**
 * Photos people upload (the cover image in Erstelle): the size they are scaled to, the storage path
 * they get, and turning the base64 the image manipulator returns into bytes for the Storage API.
 */

/** Longest side of an uploaded cover photo in pixels (the feed shows it at most ~430 pt wide @3x). */
export const COVER_MAX_SIDE = 1600;

/** JPEG quality of uploaded photos (0–1). */
export const COVER_QUALITY = 0.8;

/** Upper limit for one uploaded photo after scaling; the bucket allows 10 MB. */
export const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;

/** Target size so the longest side is at most `max`, or null when the photo is small enough. */
export function scaledSize(width: number, height: number, max = COVER_MAX_SIDE): { width: number; height: number } | null {
  if (!(width > 0 && height > 0)) return null;
  const longest = Math.max(width, height);
  if (longest <= max) return null;
  const factor = max / longest;
  return { width: Math.round(width * factor), height: Math.round(height * factor) };
}

/**
 * Storage path of a new cover photo in the `event-media` bucket. It sits directly in the account's
 * folder (the storage policies require that folder, and account deletion empties it).
 */
export function coverPath(userId: string, now = Date.now(), random = Math.random()) {
  const suffix = Math.floor(random * 36 ** 6)
    .toString(36)
    .padStart(6, '0');
  return `${userId}/cover-${now.toString(36)}-${suffix}.jpg`;
}

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const LOOKUP = (() => {
  const table = new Int16Array(256).fill(-1);
  for (let i = 0; i < ALPHABET.length; i++) table[ALPHABET.charCodeAt(i)] = i;
  // URL-safe variants, in case a platform returns them.
  table['-'.charCodeAt(0)] = 62;
  table['_'.charCodeAt(0)] = 63;
  return table;
})();

/** Decodes base64 (with or without a `data:` prefix, padding or line breaks) into bytes. */
export function base64ToBytes(input: string): Uint8Array {
  const comma = input.startsWith('data:') ? input.indexOf(',') : -1;
  const clean = input.slice(comma + 1).replace(/[\s=]/g, '');
  const bytes = new Uint8Array(Math.floor((clean.length * 3) / 4));
  let buffer = 0;
  let bits = 0;
  let out = 0;
  for (let i = 0; i < clean.length; i++) {
    const value = clean.charCodeAt(i) < 256 ? LOOKUP[clean.charCodeAt(i)] : -1;
    if (value < 0) throw new Error('Invalid base64');
    buffer = (buffer << 6) | value;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      bytes[out++] = (buffer >> bits) & 0xff;
    }
  }
  return bytes.subarray(0, out);
}
