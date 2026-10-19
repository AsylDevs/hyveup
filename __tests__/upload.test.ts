import { describe, expect, it } from '@jest/globals';

import { base64ToBytes, COVER_MAX_SIDE, coverPath, scaledSize } from '@/lib/upload';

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
