import type { Reminder } from '@/lib/reminders';

/** The web version has no reminders (see `notifications.ts`); browsers would need a push server. */
export async function remindersAllowed(_ask: boolean): Promise<boolean> {
  return false;
}

export async function syncReminders(_plan: Reminder[]): Promise<void> {}

export function onReminderOpened(_open: (eventId: string) => void): () => void {
  return () => {};
}
