import { describe, expect, it } from '@jest/globals';

import { ageOn, checkBirthday } from '@/lib/birthday';

const today = new Date(2026, 11, 20); // 20 Dec 2026, local time

describe('ageOn', () => {
  it('counts full years, the birthday itself included', () => {
    expect(ageOn('2010-12-20', today)).toBe(16);
    expect(ageOn('2010-12-21', today)).toBe(15);
    expect(ageOn('1999-02-01', today)).toBe(27);
  });
});

describe('checkBirthday', () => {
  it('waits silently until the date is complete', () => {
    expect(checkBirthday('', today)).toEqual({ ok: false });
    expect(checkBirthday('01.02.19', today)).toEqual({ ok: false });
  });

  it('accepts people from 16 on', () => {
    expect(checkBirthday('01.02.1999', today)).toEqual({ ok: true });
    expect(checkBirthday('20.12.2010', today)).toEqual({ ok: true });
  });

  it('explains why someone under 16 cannot sign up', () => {
    expect(checkBirthday('21.12.2010', today)).toEqual({ ok: false, message: expect.stringContaining('ab 16') });
  });

  it('flags dates that do not exist, the future and a typo in the year', () => {
    expect(checkBirthday('31.02.2000', today).message).toMatch(/gibt es nicht/);
    expect(checkBirthday('01.01.2030', today).message).toMatch(/Jahr/);
    expect(checkBirthday('01.01.1850', today).message).toMatch(/Jahr/);
  });
});
