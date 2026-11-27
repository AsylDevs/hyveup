import { File, Paths } from 'expo-file-system';
import { Linking, Platform, Share } from 'react-native';

import type { HyveEvent } from '@/data/events';
import { eventIcs, googleCalendarUrl, icsFileName } from '@/lib/calendar';

/**
 * "In Kalender eintragen" on iOS and Android (the web version is `addToCalendar.web.ts`).
 * Android: Google Calendar's new-event page (the Calendar app opens it). iOS: the .ics file in the
 * share sheet, where Kalender offers to add it.
 */
export async function addToCalendar(event: HyveEvent): Promise<void> {
  if (Platform.OS === 'android') {
    await Linking.openURL(googleCalendarUrl(event));
    return;
  }
  const file = new File(Paths.cache, icsFileName(event));
  if (!file.exists) file.create();
  file.write(eventIcs(event));
  await Share.share({ url: file.uri, title: event.title });
}
