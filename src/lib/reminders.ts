import type { HyveEvent } from '@/data/events';

/**
 * Reminders for saved events ("Gespeichert"), planned on the phone itself (local notifications,
 * no push server). Pure logic; `src/lib/notifications.ts` hands the plan to the operating system.
 *
 * When (decided 2026-11-07): three hours before the start, so there is time to get ready and go.
 * Never at night: a reminder that would fall after 21:00 comes at 21:00, one before 09:00 the
 * evening before at 19:00 (a 09:00 workshop is announced the evening before).
 */
export const REMINDER_LEAD_HOURS = 3;
/** iOS keeps at most 64 scheduled notifications per app; leave room. */
export const MAX_REMINDERS = 50;

export type Reminder = { eventId: string; at: Date; title: string; body: string };

/** Local start time of an event ("2026-11-08" + "22:00"); null when the data is incomplete. */
export function eventStart(event: Pick<HyveEvent, 'date' | 'start'>): Date | null {
  const d = /^(\d{4})-(\d{2})-(\d{2})$/.exec(event.date);
  const t = /^(\d{1,2}):(\d{2})$/.exec(event.start);
  if (!d || !t) return null;
  return new Date(+d[1], +d[2] - 1, +d[3], +t[1], +t[2]);
}

/** When to remind about an event that starts at `start`. */
export function reminderTime(start: Date): Date {
  const at = new Date(start.getTime() - REMINDER_LEAD_HOURS * 3600_000);
  if (at.getHours() >= 21) {
    at.setHours(21, 0, 0, 0);
  } else if (at.getHours() < 9) {
    at.setDate(at.getDate() - 1);
    at.setHours(19, 0, 0, 0);
  }
  return at;
}

const sameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

/** The notification text: "Heute: The Party" / "22:00 Uhr · Club N!, Schwabing". */
export function reminderText(event: HyveEvent, at: Date, start: Date): { title: string; body: string } {
  const tomorrow = new Date(at);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const when = sameDay(at, start) ? 'Heute' : sameDay(tomorrow, start) ? 'Morgen' : null;
  const place = [event.venue || event.organizer.name, event.district].filter(Boolean).join(', ');
  return {
    title: when ? `${when}: ${event.title}` : event.title,
    body: `${event.start} Uhr · ${place}`,
  };
}

/**
 * Every reminder the phone should have: one per saved event whose reminder time is still ahead,
 * soonest first, at most `MAX_REMINDERS`. Pass the events without hidden ones and blocked organizers.
 */
export function planReminders(events: HyveEvent[], liked: Record<string, boolean>, now: Date): Reminder[] {
  const out: Reminder[] = [];
  for (const event of events) {
    if (!liked[event.id]) continue;
    const start = eventStart(event);
    if (!start) continue;
    const at = reminderTime(start);
    if (at.getTime() <= now.getTime() + 60_000) continue;
    out.push({ eventId: event.id, at, ...reminderText(event, at, start) });
  }
  return out.sort((a, b) => a.at.getTime() - b.at.getTime()).slice(0, MAX_REMINDERS);
}
