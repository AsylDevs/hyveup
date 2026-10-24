import { describe, expect, it } from '@jest/globals';

import { base64ToBytes, checkVideo, COVER_MAX_SIDE, coverPath, feedPath, MAX_VIDEO_BYTES, PHOTO_SIDE, photoPath, scaledSize, squareCrop, videoType } from '@/lib/upload';

describe('scaling photos for upload', () => {
  it('scales the longest side down to the cover size', () => {
    expect(scaledSize(4032, 3024)).toEqual({ width: COVER_MAX_SIDE, height: 1200 });
    expect(scaledSize(3024, 4032)).toEqual({ width: 1200, height: COVER_MAX_SIDE });
    expect(scaledSize(1080, 1920, 960)).toEqual({ width: 540, height: 960 });
  });

  it('leaves small photos and unknown sizes alone', () => {
    expect(scaledSize(1080, 1080)).toBeNull();
    expect(scaledSize(1600, 900)).toBeNull();
    expect(scaledSize(0, 0)).toBeNull();
    expect(scaledSize(NaN, 100)).toBeNull();
  });
});

describe('storage path of a cover', () => {
  it('sits directly in the account folder with a unique name', () => {
    expect(coverPath('u1', 1_700_000_000_000, 0.5)).toBe(`u1/cover-${(1_700_000_000_000).toString(36)}-i00000.jpg`);
    expect(coverPath('u1', 0, 0)).toBe('u1/cover-0-000000.jpg');
    expect(coverPath('u1')).toMatch(/^u1\/cover-[0-9a-z]+-[0-9a-z]{6}\.jpg$/);
  });
});

describe('feed pictures and videos', () => {
  it('get their own name in the account folder', () => {
    expect(feedPath('u1', 'mp4', 0, 0)).toBe('u1/feed-0-000000.mp4');
    expect(feedPath('u1', 'jpg')).toMatch(/^u1\/feed-[0-9a-z]+-[0-9a-z]{6}\.jpg$/);
  });

  it('accept MP4 and MOV, by type or by file name', () => {
    expect(videoType('video/mp4')).toBe('video/mp4');
    expect(videoType('video/quicktime', 'x.mp4')).toBe('video/quicktime');
    expect(videoType(null, 'IMG_0001.MOV')).toBe('video/quicktime');
    expect(videoType('application/octet-stream', 'clip.m4v')).toBe('video/mp4');
    expect(videoType(undefined, 'file:///a/clip.mp4?x=1')).toBe('video/mp4');
    expect(videoType('video/webm', 'clip.webm')).toBeNull();
    expect(videoType('image/gif', 'clip.mp4')).toBeNull();
    expect(videoType(null, 'blob:https://hyveup.de/123')).toBeNull();
  });

  it('explain in German why a video does not fit', () => {
    expect(checkVideo({ mimeType: 'video/mp4', fileSize: 5_000_000, duration: 30_000 })).toBeNull();
    expect(checkVideo({ mimeType: 'video/mp4' })).toBeNull();
    expect(checkVideo({ mimeType: 'video/webm' })).toMatch(/MP4 oder MOV/);
    expect(checkVideo({ mimeType: 'video/mp4', fileSize: MAX_VIDEO_BYTES + 1 })).toMatch(/zu groß/);
    expect(checkVideo({ mimeType: 'video/mp4', duration: 61_000 })).toMatch(/zu lang/);
  });
});

describe('base64 to bytes', () => {
  const text = (bytes: Uint8Array) => Buffer.from(bytes).toString('utf8');

  it('decodes with and without padding, line breaks and data: prefix', () => {
    expect(text(base64ToBytes('aGFsbG8='))).toBe('hallo');
    expect(text(base64ToBytes('aGFsbG8'))).toBe('hallo');
    expect(text(base64ToBytes('aGF\nsbG8='))).toBe('hallo');
    expect(text(base64ToBytes('data:image/jpeg;base64,aGFsbG8='))).toBe('hallo');
    expect(Array.from(base64ToBytes(''))).toEqual([]);
  });

  it('matches Node for binary data', () => {
    const bytes = Uint8Array.from({ length: 1000 }, (_, i) => (i * 37 + 11) % 256);
    expect(Array.from(base64ToBytes(Buffer.from(bytes).toString('base64')))).toEqual(Array.from(bytes));
    expect(Array.from(base64ToBytes(Buffer.from(bytes).toString('base64url')))).toEqual(Array.from(bytes));
  });

  it('rejects characters outside base64', () => {
    expect(() => base64ToBytes('a$b=')).toThrow();
  });
});

describe('profile pictures and logos', () => {
  it('get their own name in the account folder', () => {
    expect(photoPath('u1', 'avatar', 36 ** 3, 0)).toBe('u1/avatar-1000-000000.jpg');
    expect(photoPath('u1', 'logo')).toMatch(/^u1\/logo-[0-9a-z]+-[0-9a-z]{6}\.jpg$/);
  });

  it('are cut to the centred square and scaled to at most 512 px', () => {
    expect(squareCrop(4000, 3000)).toEqual({ crop: { originX: 500, originY: 0, width: 3000, height: 3000 }, size: PHOTO_SIDE });
    expect(squareCrop(301, 600)).toEqual({ crop: { originX: 0, originY: 149, width: 301, height: 301 }, size: 301 });
    expect(squareCrop(0, 100)).toBeNull();
  });
});
