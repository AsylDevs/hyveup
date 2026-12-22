#!/usr/bin/env node
// Publishes queued Instagram Reels through the Instagram API with Instagram Login.
//
// The queue lives in marketing/social/queue/<id>.json, the videos in public/social/ (served by
// Vercel at https://hyveup.de/social/). Only what is on `main` is posted: the scheduled workflow
// (.github/workflows/instagram-post.yml) runs on the default branch, so merging "Nightly work" is
// the owner's approval. See marketing/social/README.md.
//
//   node scripts/social/instagram.mjs validate          # check every queue file (CI does this)
//   node scripts/social/instagram.mjs publish [--dry-run]
//   node scripts/social/instagram.mjs test-upload [id…] # Instagram processes the videos, nothing is posted
//   node scripts/social/instagram.mjs check-token
//   node scripts/social/instagram.mjs refresh-token     # prints the new token to stdout
//   node scripts/social/instagram.mjs stats [days]      # likes, comments (and views, reach, saves,
//                                                       # shares if allowed) of the Reels of the last days
//
// Env: INSTAGRAM_ACCESS_TOKEN, INSTAGRAM_USER_ID, optional SOCIAL_BASE_URL (default
// https://hyveup.de/social/) and INSTAGRAM_API_VERSION.
//
// In GitHub Actions the results are also written as annotations, because the cloud workspace of the
// nightly runs can't read job logs but can read `gh api repos/AsylDevs/hyveup/check-runs/<job id>/annotations`.
//
// Plain ESM without dependencies, so the workflow needs no `npm ci`. Tests: instagram.test.mjs.

import { appendFileSync, existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const QUEUE_DIR = path.join(ROOT, 'marketing/social/queue');
export const MEDIA_DIR = path.join(ROOT, 'public/social');
export const DEFAULT_BASE_URL = 'https://hyveup.de/social/';
export const API_HOST = 'https://graph.instagram.com';
export const API_VERSION = 'v23.0';

/** A post that is more than this late is not published (a Thursday roundup must not go out on Sunday). */
export const MAX_LATE_HOURS = 48;

/**
 * No posting between 23:00 and 10:00 in München. GitHub starts scheduled runs hours late (or not at
 * all), so a delayed run must not post a Reel in the middle of the night; it waits for the next
 * daytime run instead.
 */
export const QUIET_HOURS = { from: 23, to: 10, timeZone: 'Europe/Berlin' };

/** The hour (0–23) of `date` in München. */
export function localHour(date, timeZone = QUIET_HOURS.timeZone) {
  const hour = new Intl.DateTimeFormat('en-GB', { hour: 'numeric', hourCycle: 'h23', timeZone }).format(date);
  return Number(hour);
}

/** True between QUIET_HOURS.from and QUIET_HOURS.to (München time). */
export function isQuietHour(date, quiet = QUIET_HOURS) {
  const hour = localHour(date, quiet.timeZone);
  return quiet.from > quiet.to ? hour >= quiet.from || hour < quiet.to : hour >= quiet.from && hour < quiet.to;
}

const KEYS = new Set(['caption', 'video', 'cover', 'publishAt', 'shareToFeed', 'hold', 'note']);
const ID_PATTERN = /^\d{4}-\d{2}-\d{2}-[a-z0-9-]+$/;
const TIME_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?(Z|[+-]\d{2}:\d{2})$/;
const MAX_VIDEO_BYTES = 300 * 1024 * 1024;

// ---------------------------------------------------------------------------------------------
// Queue

/** Reads every queue file. Returns [{ id, file, entry, parseError }]. */
export function loadQueue(dir = QUEUE_DIR) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((name) => name.endsWith('.json'))
    .sort()
    .map((name) => {
      const file = path.join(dir, name);
      const id = name.slice(0, -'.json'.length);
      try {
        return { id, file, entry: JSON.parse(readFileSync(file, 'utf8')) };
      } catch (error) {
        return { id, file, entry: null, parseError: String(error.message ?? error) };
      }
    });
}

export function countHashtags(caption) {
  return (caption.match(/(^|\s)#[\p{L}\p{N}_]+/gu) ?? []).length;
}

export function countMentions(caption) {
  return (caption.match(/(^|\s)@[\w.]+/g) ?? []).length;
}

/** Returns a list of problems with one queue entry (empty when it is fine). */
export function validateEntry(id, entry, { mediaDir = MEDIA_DIR } = {}) {
  const errors = [];
  if (!ID_PATTERN.test(id)) errors.push('file name must look like 2026-11-05-wochenende.json');
  if (entry === null || typeof entry !== 'object' || Array.isArray(entry)) {
    return [...errors, 'must be a JSON object'];
  }
  for (const key of Object.keys(entry)) {
    if (!KEYS.has(key)) errors.push(`unknown field "${key}" (allowed: ${[...KEYS].join(', ')})`);
  }

  const { caption, video, cover, publishAt, shareToFeed, hold, note } = entry;
  if (typeof caption !== 'string' || caption.trim() === '') errors.push('caption is missing');
  else {
    if (caption.length > 2200) errors.push(`caption has ${caption.length} characters (max 2200)`);
    if (countHashtags(caption) > 30) errors.push('caption has more than 30 hashtags');
    if (countMentions(caption) > 20) errors.push('caption has more than 20 @mentions');
  }

  if (typeof video !== 'string' || !video.endsWith('.mp4')) {
    errors.push('video must be an .mp4 file name in public/social/');
  } else if (video.includes('/') || video.includes('\\')) {
    errors.push('video must be a plain file name in public/social/');
  } else {
    const file = path.join(mediaDir, video);
    if (!existsSync(file)) errors.push(`video public/social/${video} does not exist`);
    else if (statSync(file).size > MAX_VIDEO_BYTES) errors.push('video is larger than 300 MB');
  }

  if (cover !== undefined) {
    if (typeof cover !== 'string' || !/\.jpe?g$/i.test(cover) || cover.includes('/')) {
      errors.push('cover must be a .jpg file name in public/social/ (Instagram only takes JPEG)');
    } else if (!existsSync(path.join(mediaDir, cover))) {
      errors.push(`cover public/social/${cover} does not exist`);
    }
  }

  if (typeof publishAt !== 'string' || !TIME_PATTERN.test(publishAt) || Number.isNaN(Date.parse(publishAt))) {
    errors.push('publishAt must be a time with offset, e.g. 2026-11-05T18:00:00+01:00');
  }
  if (shareToFeed !== undefined && typeof shareToFeed !== 'boolean') errors.push('shareToFeed must be true or false');
  if (hold !== undefined && (typeof hold !== 'string' || hold.trim() === '')) {
    errors.push('hold must be a short reason (remove the field to allow posting)');
  }
  if (note !== undefined && typeof note !== 'string') errors.push('note must be text');
  return errors;
}

/** Validates the whole queue, including captions that appear twice (they are used to spot posted Reels). */
export function validateQueue(items, options) {
  const problems = [];
  const captions = new Map();
  for (const { id, entry, parseError } of items) {
    if (parseError) {
      problems.push(`${id}: not valid JSON (${parseError})`);
      continue;
    }
    for (const error of validateEntry(id, entry, options)) problems.push(`${id}: ${error}`);
    if (typeof entry?.caption === 'string') {
      const key = normalizeCaption(entry.caption);
      if (captions.has(key)) problems.push(`${id}: same caption as ${captions.get(key)}`);
      else captions.set(key, id);
    }
  }
  return problems;
}

export function normalizeCaption(caption) {
  return String(caption ?? '').normalize('NFC').replace(/\s+/g, ' ').trim();
}

/**
 * Sorts valid entries into due (oldest first), held, late, upcoming and waiting (due, but it is
 * night in München, see QUIET_HOURS). `posted` is a Set of normalized captions already on the account.
 */
export function plan(items, { now = new Date(), posted = new Set(), maxLateHours = MAX_LATE_HOURS, quiet = QUIET_HOURS } = {}) {
  const result = { due: [], held: [], late: [], upcoming: [], posted: [], waiting: [] };
  const night = quiet ? isQuietHour(now, quiet) : false;
  for (const item of items) {
    const at = Date.parse(item.entry.publishAt);
    if (posted.has(normalizeCaption(item.entry.caption))) result.posted.push(item);
    else if (item.entry.hold) result.held.push(item);
    else if (at > now.getTime()) result.upcoming.push(item);
    else if (now.getTime() - at > maxLateHours * 3600_000) result.late.push(item);
    else if (night) result.waiting.push(item);
    else result.due.push(item);
  }
  const byTime = (a, b) => Date.parse(a.entry.publishAt) - Date.parse(b.entry.publishAt);
  for (const list of Object.values(result)) list.sort(byTime);
  return result;
}

/** Reels whose slot passed unposted within the last `days`, so a missed one is reported and not just skipped. */
export function recentlyMissed(late, { now = new Date(), days = 7 } = {}) {
  return late.filter(({ entry }) => now.getTime() - Date.parse(entry.publishAt) <= days * 86_400_000);
}

// ---------------------------------------------------------------------------------------------
// Instagram API

export class InstagramError extends Error {
  constructor(message, { code, status } = {}) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

export function createApi({
  token,
  userId,
  fetchImpl = globalThis.fetch,
  version = API_VERSION,
  host = API_HOST,
  sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
  pollIntervalMs = 10_000,
  pollAttempts = 60,
}) {
  if (!token) throw new InstagramError('INSTAGRAM_ACCESS_TOKEN is not set');

  async function call(method, pathname, params = {}) {
    const url = new URL(`${host}/${version}/${pathname}`);
    const body = new URLSearchParams({ ...params, access_token: token });
    let response;
    if (method === 'GET') {
      url.search = body.toString();
      response = await fetchImpl(url, { method });
    } else {
      response = await fetchImpl(url, { method, body });
    }
    let data = {};
    try {
      data = await response.json();
    } catch {
      // keep the empty object; the status below tells what happened
    }
    if (!response.ok || data.error) {
      const error = data.error ?? {};
      const hint =
        error.code === 190
          ? ' The access token is invalid or expired: create a new one (marketing/social/README.md) and update the GitHub secret INSTAGRAM_ACCESS_TOKEN.'
          : '';
      throw new InstagramError(
        `Instagram ${method} ${pathname.split('?')[0]} failed (${response.status}): ${error.message ?? 'no details'}${hint}`,
        { code: error.code, status: response.status },
      );
    }
    return data;
  }

  /**
   * Uploads a Reel: Instagram fetches the video and processes it. Nothing is posted; an upload that
   * is never published expires after 24 hours. Returns the container id once Instagram is done.
   */
  async function uploadReel({ videoUrl, coverUrl, caption, shareToFeed = true }) {
    if (!userId) throw new InstagramError('INSTAGRAM_USER_ID is not set');
    const params = { media_type: 'REELS', video_url: videoUrl, caption, share_to_feed: String(shareToFeed) };
    if (coverUrl) params.cover_url = coverUrl;
    const container = await call('POST', `${userId}/media`, params);

    for (let attempt = 0; ; attempt++) {
      const { status_code: status, status: detail } = await call('GET', container.id, { fields: 'status_code,status' });
      if (status === 'FINISHED') return { containerId: container.id };
      if (status === 'ERROR' || status === 'EXPIRED') {
        throw new InstagramError(`Instagram could not process the video (${status}): ${detail ?? 'no details'}`);
      }
      if (attempt >= pollAttempts) throw new InstagramError('Instagram is still processing the video after 10 minutes');
      await sleep(pollIntervalMs);
    }
  }

  return {
    me: () => call('GET', 'me', { fields: 'user_id,username,account_type' }),

    async recentCaptions(limit = 50) {
      const data = await call('GET', `${userId}/media`, { fields: 'caption,timestamp,permalink', limit: String(limit) });
      return new Set((data.data ?? []).map((media) => normalizeCaption(media.caption)).filter(Boolean));
    },

    uploadReel,

    /** The account's newest posts with likes and comments (needs no extra permission). */
    async recentMedia(limit = 50) {
      const fields = 'id,caption,timestamp,permalink,media_product_type,like_count,comments_count';
      const data = await call('GET', `${userId}/media`, { fields, limit: String(limit) });
      return data.data ?? [];
    },

    /**
     * Views, reach, saves and shares of one Reel. Needs the permission instagram_business_manage_insights;
     * without it Instagram answers with an error, and this returns { missing: <Meta's message> }.
     */
    async insights(mediaId) {
      try {
        const data = await call('GET', `${mediaId}/insights`, { metric: INSIGHT_METRICS.join(',') });
        const values = {};
        for (const metric of data.data ?? []) values[metric.name] = metric.values?.[0]?.value ?? metric.total_value?.value ?? null;
        return values;
      } catch (error) {
        if (error.code === 190) throw error;
        return { missing: error.message };
      }
    },

    async publishReel(reel) {
      const { containerId } = await uploadReel(reel);
      const published = await call('POST', `${userId}/media_publish`, { creation_id: containerId });
      let permalink = null;
      try {
        ({ permalink } = await call('GET', published.id, { fields: 'permalink' }));
      } catch {
        // the Reel is live; the link is only for the summary
      }
      return { id: published.id, permalink };
    },

    async refreshToken() {
      const url = new URL(`${host}/refresh_access_token`);
      url.search = new URLSearchParams({ grant_type: 'ig_refresh_token', access_token: token }).toString();
      const response = await fetchImpl(url, { method: 'GET' });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.access_token) {
        throw new InstagramError(`Token refresh failed (${response.status}): ${data.error?.message ?? 'no details'}`);
      }
      return { token: data.access_token, expiresInDays: Math.round((data.expires_in ?? 0) / 86400) };
    },
  };
}

// ---------------------------------------------------------------------------------------------
// Results (the content experiment in marketing/social/experiments.md)

export const INSIGHT_METRICS = ['views', 'reach', 'saved', 'shares'];

/** The queue id a posted caption belongs to, or null (posted by hand, or the caption was edited). */
export function queueIdFor(caption, items) {
  const text = normalizeCaption(caption);
  if (!text) return null;
  const match = items.find(({ entry }) => entry && normalizeCaption(entry.caption) === text);
  return match ? match.id : null;
}

/** One line per post: "<id> · posted <date> · 12 likes · 3 comments · 850 views …". */
export function statsLine({ id, media, insights }) {
  const parts = [id ?? `not in the queue (${(normalizeCaption(media.caption) ?? '').slice(0, 40)}…)`];
  parts.push(`posted ${String(media.timestamp ?? '').slice(0, 10)}`);
  parts.push(`${media.like_count ?? '?'} likes`, `${media.comments_count ?? '?'} comments`);
  if (insights && !insights.missing) {
    for (const metric of INSIGHT_METRICS) if (insights[metric] != null) parts.push(`${insights[metric]} ${metric}`);
  }
  if (media.permalink) parts.push(media.permalink);
  return parts.join(' · ');
}

async function stats({ days }) {
  const api = createApi({ token: process.env.INSTAGRAM_ACCESS_TOKEN, userId: process.env.INSTAGRAM_USER_ID });
  const items = loadQueue();
  const since = Date.now() - days * 86_400_000;
  const media = (await api.recentMedia()).filter((post) => Date.parse(post.timestamp) >= since);
  const lines = [`## Instagram results, last ${days} days (${media.length} posts)`, ''];
  let missing = null;
  const found = [];
  for (const post of media.sort((a, b) => Date.parse(a.timestamp) - Date.parse(b.timestamp))) {
    const insights = missing ? null : await api.insights(post.id);
    if (insights?.missing) missing = insights.missing;
    const line = statsLine({ id: queueIdFor(post.caption, items), media: post, insights });
    lines.push(`- ${line}`);
    found.push(line);
  }
  // One annotation, one line per post: GitHub keeps at most 10 annotations of a level per step.
  if (found.length) annotate('notice', `Stats (${found.length} posts)`, found.join('\n'));
  if (missing) {
    const message = `Only likes and comments: views, reach, saves and shares need the permission instagram_business_manage_insights (allow it when renewing the token). Instagram said: ${missing}`;
    lines.push('', message);
    annotate('warning', 'Insights not allowed', message);
  }
  summary(lines);
}

/** True when the URL serves a video (a missing file would get the app's HTML through the SPA rewrite). */
export async function isLive(url, fetchImpl = globalThis.fetch) {
  try {
    const response = await fetchImpl(url, { method: 'HEAD' });
    return response.ok && (response.headers.get('content-type') ?? '').startsWith('video/');
  } catch {
    return false;
  }
}

export function mediaUrl(name, baseUrl = DEFAULT_BASE_URL) {
  return new URL(encodeURIComponent(name), baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`).toString();
}

// ---------------------------------------------------------------------------------------------
// Command line

function summary(lines) {
  const text = lines.join('\n');
  console.log(text);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${text}\n`);
}

/** A GitHub Actions workflow command for an annotation (level: notice, warning or error). */
export function annotation(level, title, message) {
  const data = (text) => String(text).replace(/%/g, '%25').replace(/\r/g, '%0D').replace(/\n/g, '%0A');
  const property = (text) => data(text).replace(/:/g, '%3A').replace(/,/g, '%2C');
  return `::${level} title=${property(title)}::${data(message)}`;
}

function annotate(level, title, message) {
  if (process.env.GITHUB_ACTIONS === 'true') console.log(annotation(level, title, message));
}

const describe = ({ id, entry }) => `\`${id}\` (${entry.publishAt}${entry.hold ? `, on hold: ${entry.hold}` : ''})`;

async function publish({ dryRun }) {
  const items = loadQueue();
  const problems = validateQueue(items);
  if (problems.length) throw new InstagramError(`The queue has problems:\n- ${problems.join('\n- ')}`);

  const baseUrl = process.env.SOCIAL_BASE_URL || DEFAULT_BASE_URL;
  const api = createApi({ token: process.env.INSTAGRAM_ACCESS_TOKEN, userId: process.env.INSTAGRAM_USER_ID });
  const posted = await api.recentCaptions();
  const { due, held, late, upcoming, waiting, posted: done } = plan(items, { posted });

  const lines = ['## Instagram queue', ''];
  for (const [label, list] of [
    ['Already posted', done],
    ['On hold', held],
    ['Too late, skipped', late],
    ['Due, but night in München (posted by the next run after 10:00)', waiting],
    ['Upcoming', upcoming],
  ]) {
    if (list.length) lines.push(`**${label}:** ${list.map(describe).join(', ')}`, '');
  }

  for (const { id, entry } of recentlyMissed(late)) {
    annotate('warning', `Missed: ${id}`, `Was due ${entry.publishAt}; no daytime run started within ${MAX_LATE_HOURS} hours, so it was never posted.`);
  }

  // One Reel per run, so a mistake can't flood the account.
  const next = due[0];
  if (!next) {
    lines.push('Nothing due right now.');
    summary(lines);
    return;
  }
  const videoUrl = mediaUrl(next.entry.video, baseUrl);
  const coverUrl = next.entry.cover ? mediaUrl(next.entry.cover, baseUrl) : undefined;
  if (!(await isLive(videoUrl))) {
    lines.push(`Due: ${describe(next)}, but ${videoUrl} is not live yet (Vercel still deploying?). Trying again next run.`);
    annotate('warning', `Not posted: ${next.id}`, `${videoUrl} is not live yet. Trying again next run.`);
    summary(lines);
    return;
  }
  if (dryRun) {
    lines.push(`Dry run: would post ${describe(next)} with ${videoUrl}.`);
    summary(lines);
    return;
  }
  const result = await api.publishReel({
    videoUrl,
    coverUrl,
    caption: next.entry.caption,
    shareToFeed: next.entry.shareToFeed ?? true,
  });
  lines.push(`Posted ${describe(next)}: ${result.permalink ?? `media ${result.id}`}`);
  annotate('notice', `Posted: ${next.id}`, result.permalink ?? `media ${result.id}`);
  if (due.length > 1) lines.push('', `Still due: ${due.slice(1).map(describe).join(', ')} (next run).`);
  summary(lines);
}

/**
 * Uploads queued Reels without posting them, to find out whether Instagram accepts the videos.
 * Without ids it tests every queued Reel that isn't posted yet (held ones too). Returns one result
 * per Reel: { id, outcome: 'ok' | 'failed' | 'not-live', message }.
 */
export async function testUpload(
  ids,
  { api, items = loadQueue(), baseUrl = DEFAULT_BASE_URL, mediaDir = MEDIA_DIR, isLiveImpl = isLive } = {},
) {
  const problems = validateQueue(items, { mediaDir });
  if (problems.length) throw new InstagramError(`The queue has problems:\n- ${problems.join('\n- ')}`);
  const unknown = ids.filter((id) => !items.some((item) => item.id === id));
  if (unknown.length) throw new InstagramError(`Not in the queue: ${unknown.join(', ')}`);

  const posted = await api.recentCaptions();
  const chosen = items.filter(({ id, entry }) =>
    ids.length ? ids.includes(id) : !posted.has(normalizeCaption(entry.caption)),
  );

  // All at once, so Instagram processes the videos in parallel.
  return Promise.all(
    chosen.map(async ({ id, entry }) => {
      const videoUrl = mediaUrl(entry.video, baseUrl);
      if (!(await isLiveImpl(videoUrl))) {
        return { id, outcome: 'not-live', message: `${videoUrl} is not live (only what is merged into main is on hyveup.de)` };
      }
      try {
        await api.uploadReel({
          videoUrl,
          coverUrl: entry.cover ? mediaUrl(entry.cover, baseUrl) : undefined,
          caption: entry.caption,
          shareToFeed: entry.shareToFeed ?? true,
        });
        return { id, outcome: 'ok', message: `Instagram accepted and processed ${entry.video}. Nothing was posted.` };
      } catch (error) {
        return { id, outcome: 'failed', message: String(error.message ?? error) };
      }
    }),
  );
}

const UPLOAD_TEST_LABELS = { ok: ['OK', 'notice'], failed: ['FAILED', 'error'], 'not-live': ['Skipped', 'warning'] };

function reportUploadTest(results) {
  const lines = [
    '## Instagram upload test',
    '',
    'Nothing is posted: Instagram fetches and processes each video, and the upload is never published (it expires after 24 hours).',
    '',
  ];
  if (!results.length) lines.push('Nothing to test: every queued Reel is already posted.');
  for (const { id, outcome, message } of results) {
    const [label, level] = UPLOAD_TEST_LABELS[outcome];
    lines.push(`- \`${id}\`: **${label}**, ${message}`);
    annotate(level, `Upload test ${label}: ${id}`, message);
  }
  summary(lines);
}

async function main(argv) {
  const [command, ...flags] = argv;
  if (command === 'validate') {
    const items = loadQueue();
    const problems = validateQueue(items);
    if (problems.length) {
      console.error(`Queue problems:\n- ${problems.join('\n- ')}`);
      return 1;
    }
    console.log(`Queue OK (${items.length} post${items.length === 1 ? '' : 's'}).`);
    return 0;
  }
  if (command === 'publish') {
    await publish({ dryRun: flags.includes('--dry-run') });
    return 0;
  }
  if (command === 'test-upload') {
    const api = createApi({ token: process.env.INSTAGRAM_ACCESS_TOKEN, userId: process.env.INSTAGRAM_USER_ID });
    const results = await testUpload(flags, { api, baseUrl: process.env.SOCIAL_BASE_URL || DEFAULT_BASE_URL });
    reportUploadTest(results);
    return results.some((result) => result.outcome === 'failed') ? 1 : 0;
  }
  if (command === 'check-token') {
    const api = createApi({ token: process.env.INSTAGRAM_ACCESS_TOKEN, userId: process.env.INSTAGRAM_USER_ID });
    const me = await api.me();
    console.log(`Token works for @${me.username} (${me.account_type}, user id ${me.user_id}).`);
    if (process.env.INSTAGRAM_USER_ID && String(me.user_id) !== String(process.env.INSTAGRAM_USER_ID)) {
      throw new InstagramError(`INSTAGRAM_USER_ID is ${process.env.INSTAGRAM_USER_ID}, but the token belongs to ${me.user_id}.`);
    }
    return 0;
  }
  if (command === 'refresh-token') {
    const api = createApi({ token: process.env.INSTAGRAM_ACCESS_TOKEN });
    const { token, expiresInDays } = await api.refreshToken();
    console.error(`New token, valid for ${expiresInDays} days.`);
    process.stdout.write(token);
    return 0;
  }
  if (command === 'stats') {
    const days = Number(flags[0] ?? 60);
    await stats({ days: Number.isFinite(days) && days > 0 ? days : 60 });
    return 0;
  }
  console.error('Usage: instagram.mjs validate | publish [--dry-run] | test-upload [id…] | check-token | refresh-token | stats [days]');
  return 2;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).then(
    (code) => process.exit(code),
    (error) => {
      console.error(error.message ?? error);
      annotate('error', 'Instagram', error.message ?? error);
      process.exit(1);
    },
  );
}
