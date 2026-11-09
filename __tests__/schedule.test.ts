import { describe, expect, it } from '@jest/globals';

import { checkSchedule, endsNextDay, germanDay, hhmmOf, isoDay, nextWeekSameDay, suggestEnd, toDate } from '@/lib/schedule';

// Saturday, 17 October 2026, 15:20 local time.
const now = new Date(2026, 9, 17, 15, 20);

describe('conversions', () => {
  it('round-trips local days and times', () => {
    expect(isoDay(now)).toBe('2026-10-17');
    expect(hhmmOf(now)).toBe('15:20');
    expect(isoDay(toDate('2027-04-01'))).toBe('2027-04-01');
    expect(hhmmOf(toDate('2027-04-01', '09:05'))).toBe('09:05');
    expect(germanDay('2027-04-01')).toBe('01.04.2027');
  });
});

describe('suggestEnd and endsNextDay', () => {
  it('suggests three hours later and wraps past midnight', () => {
    expect(suggestEnd('18:00')).toBe('21:00');
    expect(suggestEnd('22:30')).toBe('01:30');
  });
  it('detects events that end after midnight', () => {
    expect(endsNextDay('22:00', '03:00')).toBe(true);
    expect(endsNextDay('18:00', '22:00')).toBe(false);
    expect(endsNextDay(null, '03:00')).toBe(false);
  });
});

describe('nextWeekSameDay', () => {
  it('suggests the same weekday a week later, never a day in the past', () => {
    // Thursday 22 Oct (future) → Thursday 29 Oct.
    expect(nextWeekSameDay('2026-10-22', now)).toBe('2026-10-29');
    // Saturday 10 Oct (a week ago) → today, Saturday 17 Oct.
    expect(nextWeekSameDay('2026-10-10', now)).toBe('2026-10-17');
    // Thursday 1 Oct (long past) → the next Thursday, 22 Oct.
    expect(nextWeekSameDay('2026-10-01', now)).toBe('2026-10-22');
    // Across the change from summer to winter time and the year's end.
    expect(nextWeekSameDay('2026-10-24', now)).toBe('2026-10-31');
    expect(nextWeekSameDay('2026-12-31', now)).toBe('2027-01-07');
  });
});

describe('checkSchedule', () => {
  const ok = { date: '2026-10-20', start: '18:00', end: '22:00' };

  it('accepts a normal and an overnight event', () => {
    expect(checkSchedule(ok, now)).toBeNull();
    expect(checkSchedule({ ...ok, start: '23:00', end: '04:00' }, now)).toBeNull();
    expect(checkSchedule({ date: '2026-10-17', start: '20:00', end: '23:00' }, now)).toBeNull();
  });

  it('asks for missing parts in order', () => {
    expect(checkSchedule({ date: null, start: null, end: null }, now)).toBe('Bitte wähle ein Datum.');
    expect(checkSchedule({ ...ok, start: null }, now)).toBe('Bitte wähle, wann das Event beginnt.');
    expect(checkSchedule({ ...ok, end: null }, now)).toBe('Bitte wähle, wann das Event endet.');
  });

  it('rejects the past, far future and empty time spans', () => {
    expect(checkSchedule({ ...ok, date: '2026-10-16' }, now)).toMatch(/Vergangenheit/);
    expect(checkSchedule({ ...ok, date: '2026-10-17', start: '14:00' }, now)).toBe('Die Startzeit ist heute schon vorbei.');
    expect(checkSchedule({ ...ok, date: '2028-10-17' }, now)).toBeNull();
    expect(checkSchedule({ ...ok, date: '2028-10-18' }, now)).toMatch(/zwei Jahre/);
    expect(checkSchedule({ ...ok, end: '18:00' }, now)).toBe('Beginn und Ende dürfen nicht gleich sein.');
  });
});
