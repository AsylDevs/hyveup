// Tests for the Instagram posting script, and a check of the real queue. Run: npm run test:social
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';

import {
  annotation,
  countHashtags,
  createApi,
  isLive,
  isQuietHour,
  localHour,
  loadQueue,
  mediaUrl,
  normalizeCaption,
  plan,
  queueIdFor,
  statsLine,
  recentlyMissed,
  testUpload,
  validateEntry,
  validateQueue,
} from './instagram.mjs';

function fixture() {
  const dir = mkdtempSync(path.join(tmpdir(), 'social-'));
  const media = path.join(dir, 'media');
  mkdirSync(media);
  writeFileSync(path.join(media, 'promo.mp4'), 'video');
  writeFileSync(path.join(media, 'cover.jpg'), 'jpeg');
  return { dir, media };
}

const good = {
  caption: 'Was geht am Wochenende? 👇 #münchen #hyveup',
  video: 'promo.mp4',
  cover: 'cover.jpg',
  publishAt: '2026-11-05T18:00:00+01:00',
};

test('the real queue is valid', () => {
  assert.deepEqual(validateQueue(loadQueue()), []);
});

test('a good entry has no problems', () => {
  const { media } = fixture();
  assert.deepEqual(validateEntry('2026-11-05-wochenende', good, { mediaDir: media }), []);
});

test('problems are reported in plain words', () => {
  const { media } = fixture();
  const errors = validateEntry(
    'Wochenende',
    { ...good, video: 'missing.mp4', cover: 'cover.png', publishAt: '2026-11-05 18:00', publish_at: 'x', shareToFeed: 'yes' },
    { mediaDir: media },
  );
  assert.equal(errors.length, 6);
  assert.match(errors.join('\n'), /file name/);
  assert.match(errors.join('\n'), /unknown field "publish_at"/);
  assert.match(errors.join('\n'), /missing\.mp4 does not exist/);
  assert.match(errors.join('\n'), /JPEG/);
  assert.match(errors.join('\n'), /offset/);
  assert.match(errors.join('\n'), /shareToFeed/);
});

test('a video path outside public/social is refused', () => {
  const { media } = fixture();
  assert.match(validateEntry('2026-11-05-x', { ...good, video: '../secret.mp4' }, { mediaDir: media }).join(), /plain file name/);
});

test('caption limits', () => {
  const { media } = fixture();
  const tags = Array.from({ length: 31 }, (_, i) => `#tag${i}`).join(' ');
  assert.equal(countHashtags(tags), 31);
  assert.match(validateEntry('2026-11-05-x', { ...good, caption: tags }, { mediaDir: media }).join(), /30 hashtags/);
  assert.match(validateEntry('2026-11-05-x', { ...good, caption: 'a'.repeat(2201) }, { mediaDir: media }).join(), /2201/);
  assert.equal(countHashtags('#münchen #wochenendeinmünchen'), 2);
});

test('the same caption twice is refused', () => {
  const { media } = fixture();
  const items = [
    { id: '2026-11-05-a', entry: good },
    { id: '2026-11-06-b', entry: { ...good, caption: `  ${good.caption}\n` } },
  ];
  assert.match(validateQueue(items, { mediaDir: media }).join(), /same caption as 2026-11-05-a/);
});

test('plan sorts posts into due, held, late, upcoming and posted', () => {
  const now = new Date('2026-11-05T17:30:00Z');
  const item = (id, entry) => ({ id, entry: { ...good, ...entry } });
  const items = [
    item('2026-11-05-due-later', { caption: 'b', publishAt: '2026-11-05T17:00:00Z' }),
    item('2026-11-05-due-first', { caption: 'a', publishAt: '2026-11-05T09:00:00Z' }),
    item('2026-11-05-held', { caption: 'c', publishAt: '2026-11-05T09:00:00Z', hold: 'Fotolizenzen prüfen' }),
    item('2026-11-01-late', { caption: 'd', publishAt: '2026-11-01T17:00:00Z' }),
    item('2026-11-06-upcoming', { caption: 'e', publishAt: '2026-11-06T17:00:00Z' }),
    item('2026-11-04-posted', { caption: 'f  g', publishAt: '2026-11-04T17:00:00Z' }),
  ];
  const result = plan(items, { now, posted: new Set([normalizeCaption('f g')]) });
  assert.deepEqual(result.due.map((i) => i.id), ['2026-11-05-due-first', '2026-11-05-due-later']);
  assert.deepEqual(result.held.map((i) => i.id), ['2026-11-05-held']);
  assert.deepEqual(result.late.map((i) => i.id), ['2026-11-01-late']);
  assert.deepEqual(result.upcoming.map((i) => i.id), ['2026-11-06-upcoming']);
  assert.deepEqual(result.posted.map((i) => i.id), ['2026-11-04-posted']);
});

test('quiet hours: no posting from 23:00 to 10:00 in München, summer and winter time', () => {
  assert.equal(localHour(new Date('2026-11-05T20:16:00Z')), 21); // winter: UTC+1
  assert.equal(localHour(new Date('2026-07-02T20:16:00Z')), 22); // summer: UTC+2
  assert.equal(isQuietHour(new Date('2026-11-05T21:59:00Z')), false); // 22:59
  assert.equal(isQuietHour(new Date('2026-11-05T22:00:00Z')), true); // 23:00
  assert.equal(isQuietHour(new Date('2026-11-06T08:59:00Z')), true); // 09:59
  assert.equal(isQuietHour(new Date('2026-11-06T09:00:00Z')), false); // 10:00
  assert.equal(isQuietHour(new Date('2026-07-02T21:30:00Z')), true); // 23:30 summer time
});

test('a post that is due at night waits for the next daytime run', () => {
  const items = [{ id: '2026-11-05-roundup', entry: { ...good, publishAt: '2026-11-05T17:00:00Z' } }];
  const night = plan(items, { now: new Date('2026-11-05T23:40:00Z') }); // 00:40 in München
  assert.deepEqual(night.due, []);
  assert.deepEqual(night.waiting.map((i) => i.id), ['2026-11-05-roundup']);
  const afternoon = plan(items, { now: new Date('2026-11-06T13:30:00Z') }); // 14:30 next day
  assert.deepEqual(afternoon.due.map((i) => i.id), ['2026-11-05-roundup']);
  assert.deepEqual(plan(items, { now: new Date('2026-11-05T23:40:00Z'), quiet: null }).due.length, 1);
});

test('media URLs point at hyveup.de/social', () => {
  assert.equal(mediaUrl('promo-B.mp4'), 'https://hyveup.de/social/promo-B.mp4');
  assert.equal(mediaUrl('a b.mp4', 'https://example.org/x'), 'https://example.org/x/a%20b.mp4');
});

test('isLive needs a video, not the app HTML', async () => {
  const respond = (type, ok = true) => async () => ({ ok, headers: new Headers({ 'content-type': type }) });
  assert.equal(await isLive('https://x/a.mp4', respond('video/mp4')), true);
  assert.equal(await isLive('https://x/a.mp4', respond('text/html')), false);
  assert.equal(await isLive('https://x/a.mp4', respond('video/mp4', false)), false);
  assert.equal(await isLive('https://x/a.mp4', async () => { throw new Error('offline'); }), false);
});

function fakeInstagram(statuses) {
  const calls = [];
  const fetchImpl = async (url, { method, body }) => {
    const params = Object.fromEntries(method === 'GET' ? url.searchParams : body);
    calls.push({ method, path: url.pathname, params });
    const json = (data, status = 200) => ({ ok: status < 400, status, json: async () => data });
    if (url.pathname.endsWith('/42/media') && method === 'POST') return json({ id: 'container-1' });
    if (url.pathname.endsWith('/container-1')) return json({ status_code: statuses.shift() });
    if (url.pathname.endsWith('/media_publish')) return json({ id: 'media-9' });
    if (url.pathname.endsWith('/media-9')) return json({ permalink: 'https://www.instagram.com/reel/abc/' });
    if (url.pathname.endsWith('/42/media')) return json({ data: [{ caption: 'Hallo  München' }, {}] });
    return json({ error: { message: 'Invalid OAuth access token', code: 190 } }, 400);
  };
  return { calls, fetchImpl };
}

test('publishReel creates a container, waits for it and publishes', async () => {
  const { calls, fetchImpl } = fakeInstagram(['IN_PROGRESS', 'FINISHED']);
  const api = createApi({ token: 'T', userId: '42', fetchImpl, sleep: async () => {} });
  const result = await api.publishReel({
    videoUrl: 'https://hyveup.de/social/promo.mp4',
    coverUrl: 'https://hyveup.de/social/cover.jpg',
    caption: 'Hallo',
  });
  assert.deepEqual(result, { id: 'media-9', permalink: 'https://www.instagram.com/reel/abc/' });
  assert.deepEqual(calls[0].params, {
    media_type: 'REELS',
    video_url: 'https://hyveup.de/social/promo.mp4',
    caption: 'Hallo',
    share_to_feed: 'true',
    cover_url: 'https://hyveup.de/social/cover.jpg',
    access_token: 'T',
  });
  assert.deepEqual(calls[3].params, { creation_id: 'container-1', access_token: 'T' });
  assert.match(calls[0].path, /^\/v\d+\.\d+\/42\/media$/);
});

test('a failed video stops before publishing', async () => {
  const { calls, fetchImpl } = fakeInstagram(['ERROR']);
  const api = createApi({ token: 'T', userId: '42', fetchImpl, sleep: async () => {} });
  await assert.rejects(api.publishReel({ videoUrl: 'u', caption: 'c' }), /could not process/);
  assert.ok(!calls.some((call) => call.path.endsWith('media_publish')));
});

test('an expired token says what to do', async () => {
  const { fetchImpl } = fakeInstagram([]);
  const api = createApi({ token: 'T', userId: '42', fetchImpl });
  await assert.rejects(api.me(), /INSTAGRAM_ACCESS_TOKEN/);
});

test('recentCaptions returns normalized captions', async () => {
  const { fetchImpl } = fakeInstagram([]);
  const api = createApi({ token: 'T', userId: '42', fetchImpl });
  assert.deepEqual([...(await api.recentCaptions())], ['Hallo München']);
});

test('uploadReel waits for Instagram and never publishes', async () => {
  const { calls, fetchImpl } = fakeInstagram(['IN_PROGRESS', 'FINISHED']);
  const api = createApi({ token: 'T', userId: '42', fetchImpl, sleep: async () => {} });
  assert.deepEqual(await api.uploadReel({ videoUrl: 'u', caption: 'c' }), { containerId: 'container-1' });
  assert.equal(calls.length, 3);
  assert.ok(!calls.some((call) => call.path.endsWith('media_publish')));
});

test('testUpload uploads every Reel not posted yet, held ones too, and posts nothing', async () => {
  const { media } = fixture();
  const item = (id, entry) => ({ id, entry: { ...good, ...entry } });
  const items = [
    item('2026-11-01-posted', { caption: 'schon online' }),
    item('2026-11-05-held', { caption: 'gehalten', hold: 'Events prüfen' }),
    item('2026-11-12-broken', { caption: 'kaputt' }),
    item('2026-11-19-unmerged', { caption: 'neu', video: 'neu.mp4' }),
  ];
  writeFileSync(path.join(media, 'neu.mp4'), 'video');
  const uploaded = [];
  const api = {
    recentCaptions: async () => new Set([normalizeCaption('schon  online')]),
    uploadReel: async (reel) => {
      uploaded.push(reel);
      if (reel.caption === 'kaputt') throw new Error('Instagram could not process the video (ERROR): 2207026');
      return { containerId: 'c' };
    },
  };
  const results = await testUpload([], {
    api,
    items,
    mediaDir: media,
    isLiveImpl: async (url) => !url.endsWith('neu.mp4'),
  });
  assert.deepEqual(
    results.map(({ id, outcome }) => [id, outcome]),
    [
      ['2026-11-05-held', 'ok'],
      ['2026-11-12-broken', 'failed'],
      ['2026-11-19-unmerged', 'not-live'],
    ],
  );
  assert.match(results[1].message, /2207026/);
  assert.deepEqual(uploaded[0], {
    videoUrl: 'https://hyveup.de/social/promo.mp4',
    coverUrl: 'https://hyveup.de/social/cover.jpg',
    caption: 'gehalten',
    shareToFeed: true,
  });

  // Named ids test exactly those, posted or not; unknown ids are refused.
  assert.deepEqual((await testUpload(['2026-11-01-posted'], { api, items, mediaDir: media, isLiveImpl: async () => true })).map((r) => r.outcome), ['ok']);
  await assert.rejects(testUpload(['2026-12-24-x'], { api, items, mediaDir: media }), /Not in the queue/);
});

test('a Reel that missed its slot is reported for a week, then no longer', () => {
  const item = (id, publishAt) => ({ id, entry: { caption: id, video: 'a.mp4', publishAt } });
  const late = [item('2026-12-10-missed', '2026-12-10T17:00:00Z'), item('2026-11-05-old', '2026-11-05T17:00:00Z')];
  const now = new Date('2026-12-16T12:00:00Z');
  assert.deepEqual(recentlyMissed(late, { now }).map((i) => i.id), ['2026-12-10-missed']);
});

test('annotations are escaped for GitHub', () => {
  assert.equal(annotation('error', 'Upload test: a, b', '50% done\nnext'), '::error title=Upload test%3A a%2C b::50%25 done%0Anext');
});

test('recentMedia asks for likes and comments; insights without permission report what is missing', async () => {
  const calls = [];
  const fetchImpl = async (url) => {
    calls.push({ path: url.pathname, params: Object.fromEntries(url.searchParams) });
    const json = (data, status = 200) => ({ ok: status < 400, status, json: async () => data });
    if (url.pathname.endsWith('/42/media')) return json({ data: [{ id: 'm1', like_count: 7, comments_count: 1 }] });
    if (url.pathname.endsWith('/m1/insights')) return json({ error: { message: 'Application does not have permission', code: 10 } }, 403);
    if (url.pathname.endsWith('/m2/insights')) return json({ data: [{ name: 'views', values: [{ value: 850 }] }, { name: 'saved', total_value: { value: 4 } }] });
    return json({ error: { message: 'Invalid OAuth access token', code: 190 } }, 400);
  };
  const api = createApi({ token: 'T', userId: '42', fetchImpl });
  assert.deepEqual(await api.recentMedia(), [{ id: 'm1', like_count: 7, comments_count: 1 }]);
  assert.match(calls[0].params.fields, /like_count,comments_count/);
  assert.match((await api.insights('m1')).missing, /permission/);
  assert.deepEqual(await api.insights('m2'), { views: 850, saved: 4 });
  await assert.rejects(api.insights('m3'), /INSTAGRAM_ACCESS_TOKEN/);
});

test('statsLine matches a post to its queue file and lists the numbers', () => {
  const items = [{ id: '2026-12-17-roundup-7', entry: { caption: 'Letzte Chance  vor Weihnachten' } }];
  const media = { caption: 'Letzte Chance vor Weihnachten', timestamp: '2026-12-17T19:21:00+0000', like_count: 12, comments_count: 2, permalink: 'https://www.instagram.com/reel/x/' };
  const id = queueIdFor(media.caption, items);
  assert.equal(id, '2026-12-17-roundup-7');
  assert.equal(queueIdFor('Von Hand gepostet', items), null);
  assert.equal(
    statsLine({ id, media, insights: { views: 900, reach: 700, saved: 3, shares: null } }),
    '2026-12-17-roundup-7 · posted 2026-12-17 · 12 likes · 2 comments · 900 views · 700 reach · 3 saved · https://www.instagram.com/reel/x/',
  );
  assert.match(statsLine({ id: null, media, insights: { missing: 'no' } }), /^not in the queue .* 12 likes · 2 comments · https/);
});
