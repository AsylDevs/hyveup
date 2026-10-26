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
  return mediaPath(userId, 'cover', 'jpg', now, random);
}

/** Side of an uploaded profile picture or logo in pixels: square, shown at most ~120 pt @3x. */
export const PHOTO_SIDE = 512;

/**
 * Storage path of a new profile picture (`avatars` bucket) or organizer logo (`logos` bucket), in
 * the account's folder like `coverPath`. A new name each time, so caches never show the old one.
 */
export function photoPath(userId: string, kind: 'avatar' | 'logo', now = Date.now(), random = Math.random()) {
  return mediaPath(userId, kind, 'jpg', now, random);
}

/**
 * The centred square of a picture and the size to scale it to (at most `side`), for a profile
 * picture or logo. Null when the size is unknown.
 */
export function squareCrop(width: number, height: number, side = PHOTO_SIDE) {
  if (!(width > 0 && height > 0)) return null;
  const edge = Math.min(width, height);
  return {
    crop: { originX: Math.floor((width - edge) / 2), originY: Math.floor((height - edge) / 2), width: edge, height: edge },
    size: Math.min(edge, side),
  };
}

/** Storage path of a new "Feed" picture (`jpg`) or video (`mp4`, `mov`), like `coverPath`. */
export function feedPath(userId: string, extension: 'jpg' | 'mp4' | 'mov', now = Date.now(), random = Math.random()) {
  return mediaPath(userId, 'feed', extension, now, random);
}

function mediaPath(userId: string, kind: string, extension: string, now: number, random: number) {
  const suffix = Math.floor(random * 36 ** 6)
    .toString(36)
    .padStart(6, '0');
  return `${userId}/${kind}-${now.toString(36)}-${suffix}.${extension}`;
}

/**
 * `event_media.position` of the "Feed" item. The cover is 0 and gallery photos follow it, so the feed
 * item sits far behind them and is never taken for the cover.
 */
export const FEED_POSITION = 100;

/** Largest feed video: the `event-media` bucket refuses files over 10 MB. */
export const MAX_VIDEO_BYTES = 10 * 1024 * 1024;

/** Longest feed video in seconds: a short clip, like a Reel. */
export const MAX_VIDEO_SECONDS = 60;

export type VideoMimeType = 'video/mp4' | 'video/quicktime';

/** The upload type of a picked video (from its MIME type or file name), or null when the bucket refuses it. */
export function videoType(mimeType?: string | null, name?: string | null): VideoMimeType | null {
  const type = (mimeType ?? '').toLowerCase();
  if (type === 'video/mp4' || type === 'video/quicktime') return type;
  if (type && type !== 'application/octet-stream' && !type.startsWith('video/')) return null;
  const extension = (name ?? '').toLowerCase().split(/[?#]/)[0].split('.').pop();
  if (extension === 'mp4' || extension === 'm4v') return 'video/mp4';
  if (extension === 'mov' || extension === 'qt') return 'video/quicktime';
  return null;
}

/** Why a picked video can't be used (German), or null when it is fine. Unknown size or length pass. */
export function checkVideo(video: { mimeType?: string | null; fileName?: string | null; fileSize?: number | null; duration?: number | null }) {
  if (!videoType(video.mimeType, video.fileName)) return 'Bitte wähle ein Video im Format MP4 oder MOV.';
  if (video.fileSize && video.fileSize > MAX_VIDEO_BYTES) return 'Das Video ist zu groß (höchstens 10 MB). Bitte kürze es oder wähle ein anderes.';
  // The picker reports the length in milliseconds.
  if (video.duration && video.duration / 1000 > MAX_VIDEO_SECONDS + 0.5) return `Das Video ist zu lang (höchstens ${MAX_VIDEO_SECONDS} Sekunden).`;
  return null;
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
