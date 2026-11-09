import { describe, expect, it } from '@jest/globals';

import { events } from '@/data/events';
import { MAX_REMINDERS, eventStart, planReminders, reminderText, reminderTime } from '@/lib/reminders';

const at = (s: string) => new Date(s); // local time, like the phone
const hm = (d: Date) => `${d.getDate()}. ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
const sample = events[0];
const event = (id: string, date: string, start: string) => ({ ...sample, id, date, start });

describe('reminders for saved events', () => {
  it('reads the local start time', () => {
    expect(hm(eventStart({ date: '2026-11-08', start: '22:00' })!)).toBe('8. 22:00');
    expect(eventStart({ date: '08.11.2026', start: '22:00' })).toBeNull();
    expect(eventStart({ date: '2026-11-08', start: '' })).toBeNull();
  });

  it('reminds three hours before, never at night', () => {
    expect(hm(reminderTime(at('2026-11-08T22:00')))).toBe('8. 19:00');
    expect(hm(reminderTime(at('2026-11-08T14:00')))).toBe('8. 11:00');
    // 01:00 start: 22:00 the evening before would be late, so 21:00.
    expect(hm(reminderTime(at('2026-11-08T01:00')))).toBe('7. 21:00');
    // 09:00 workshop: 06:00 is too early, so the evening before.
    expect(hm(reminderTime(at('2026-11-08T09:00')))).toBe('7. 19:00');
    expect(hm(reminderTime(at('2026-11-08T12:00')))).toBe('8. 09:00');
  });

  it('says today or tomorrow, with time and place', () => {
    const party = event('p', '2026-11-08', '22:00');
    expect(reminderText(party, at('2026-11-08T19:00'), at('2026-11-08T22:00'))).toEqual({
      title: `Heute: ${sample.title}`,
      body: `22:00 Uhr · ${sample.venue}, ${sample.district}`,
    });
    expect(reminderText(party, at('2026-11-07T19:00'), at('2026-11-08T09:00')).title).toBe(`Morgen: ${sample.title}`);
  });

  it('plans only saved events whose reminder is still ahead, soonest first', () => {
    const list = [
      event('later', '2026-11-10', '20:00'),
      event('soon', '2026-11-08', '22:00'),
      event('past', '2026-11-07', '18:00'),
      event('not-saved', '2026-11-09', '20:00'),
      event('broken', 'tomorrow', '20:00'),
    ];
    const liked = { later: true, soon: true, past: true, broken: true };
    const plan = planReminders(list, liked, at('2026-11-07T16:00'));
    expect(plan.map((r) => r.eventId)).toEqual(['soon', 'later']);
    expect(hm(plan[0].at)).toBe('8. 19:00');
  });

  it('keeps under the phone limit', () => {
    const many = Array.from({ length: 80 }, (_, i) => event(`e${i}`, '2026-12-01', `${String(10 + (i % 10)).padStart(2, '0')}:00`));
    const liked = Object.fromEntries(many.map((e) => [e.id, true]));
    expect(planReminders(many, liked, at('2026-11-07T16:00'))).toHaveLength(MAX_REMINDERS);
  });
});
