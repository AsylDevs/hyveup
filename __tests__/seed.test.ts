import { describe, expect, it } from '@jest/globals';
import { readFileSync, writeFileSync } from 'fs';
import { join } from 'path';

import { buildSeedSql, seedUuid } from '../scripts/seed-sql';

const SEED_FILE = join(__dirname, '..', 'supabase', 'seed.sql');

describe('supabase/seed.sql', () => {
  it('matches the sample data (refresh with UPDATE_SEED=1)', () => {
    const expected = buildSeedSql();
    if (process.env.UPDATE_SEED) writeFileSync(SEED_FILE, expected);
    expect(readFileSync(SEED_FILE, 'utf8')).toBe(expected);
  });

  it('uses stable ids', () => {
    expect(seedUuid('event', 'the-party')).toBe(seedUuid('event', 'the-party'));
    expect(seedUuid('event', 'the-party')).not.toBe(seedUuid('organizer', 'the-party'));
    expect(seedUuid('event', 'the-party')).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);
  });

  it('refers to the photos by name, never by bundler id', () => {
    const seed = buildSeedSql();
    expect(seed).toContain("'bundled:party'");
    expect(seed).toContain("'bundled:club-n'");
    expect(seed).not.toMatch(/'bundled:null'|, null, 0\)/);
  });
});
