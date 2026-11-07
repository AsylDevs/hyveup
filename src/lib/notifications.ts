import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import type { Reminder } from '@/lib/reminders';

/**
 * Reminders for saved events as local notifications: the phone schedules them itself, nothing goes
 * to a push server. The web version (`notifications.web.ts`) does nothing.
 */

const KIND = 'event-reminder';
const CHANNEL = 'reminders';

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
});

/** Whether reminders may be shown; asks once (the first time someone saves an event) when `ask`. */
export async function remindersAllowed(ask: boolean): Promise<boolean> {
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!ask || !current.canAskAgain || current.status !== 'undetermined') return false;
  const asked = await Notifications.requestPermissionsAsync();
  return asked.granted;
}

let channelReady: Promise<unknown> | null = null;

/** Replaces the scheduled reminders with `plan` (only the ones that changed are touched). */
export async function syncReminders(plan: Reminder[]): Promise<void> {
  if (Platform.OS === 'android') {
    channelReady ??= Notifications.setNotificationChannelAsync(CHANNEL, {
      name: 'Erinnerungen',
      description: 'Erinnert dich an Events, die du gespeichert hast.',
      importance: Notifications.AndroidImportance.DEFAULT,
    });
    await channelReady;
  }
  const want = new Map(plan.map((r) => [`${KIND}:${r.eventId}:${r.at.getTime()}:${r.title}|${r.body}`, r]));
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  const have = new Set<string>();
  for (const n of scheduled) {
    if (n.content.data?.kind !== KIND) continue;
    if (want.has(n.identifier)) have.add(n.identifier);
    else await Notifications.cancelScheduledNotificationAsync(n.identifier);
  }
  for (const [identifier, r] of want) {
    if (have.has(identifier)) continue;
    await Notifications.scheduleNotificationAsync({
      identifier,
      content: { title: r.title, body: r.body, data: { kind: KIND, eventId: r.eventId } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: r.at, channelId: CHANNEL },
    });
  }
}

/** Calls `open` with the event of a tapped reminder, also for the tap that started the app. */
export function onReminderOpened(open: (eventId: string) => void): () => void {
  const handle = (response: Notifications.NotificationResponse | null) => {
    const data = response?.notification.request.content.data;
    if (data?.kind === KIND && typeof data.eventId === 'string') open(data.eventId);
  };
  handle(Notifications.getLastNotificationResponse());
  const sub = Notifications.addNotificationResponseReceivedListener(handle);
  return () => sub.remove();
}
