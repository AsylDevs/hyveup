import type { HyveEvent } from '@/data/events';
import { eventIcs, icsFileName } from '@/lib/calendar';

/**
 * "In Kalender eintragen" on the web: downloads the event as an .ics file, which the computer's
 * or phone's calendar opens (iPhone Safari offers "Hinzufügen", Android and desktop open the
 * calendar app). Works with the mock backend too, nothing leaves the browser.
 */
export async function addToCalendar(event: HyveEvent): Promise<void> {
  const blob = new Blob([eventIcs(event)], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = icsFileName(event);
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
