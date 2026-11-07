import { router } from 'expo-router';
import { useEffect } from 'react';

import { onReminderOpened, remindersAllowed, syncReminders } from '@/lib/notifications';
import { planReminders } from '@/lib/reminders';
import { withoutHidden } from '@/lib/reports';
import { useApp } from '@/store/app';

/** Whether this phone shows reminders; unknown until first checked. */
let allowed: boolean | null = null;

function sync() {
  const s = useApp.getState();
  const plan = s.profile ? planReminders(withoutHidden(s.events, s.hidden, s.blocked), s.liked, new Date()) : [];
  return syncReminders(plan);
}

/**
 * Asks for permission to show reminders (once; the first time someone saves an event), then plans
 * them. Does nothing on the web.
 */
export async function askForReminders() {
  try {
    allowed = await remindersAllowed(true);
    if (allowed) await sync();
  } catch {
    // Reminders are a bonus; never let them break saving an event.
  }
}

/**
 * Keeps the phone's reminders in line with the saved events (saving, unsaving, an event moved or
 * removed, hiding, logout), and opens the event when a reminder is tapped. Call once, in the root
 * layout; `ready` once the screens are mounted.
 */
export function useReminders(ready: boolean) {
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const schedule = () => {
      clearTimeout(timer);
      timer = setTimeout(async () => {
        try {
          allowed ??= await remindersAllowed(false);
          if (allowed) await sync();
        } catch {
          // Try again with the next change.
        }
      }, 1000);
    };
    schedule();
    const unsubscribe = useApp.subscribe((s, prev) => {
      if (s.liked !== prev.liked || s.events !== prev.events || s.hidden !== prev.hidden || s.blocked !== prev.blocked || s.profile !== prev.profile) {
        schedule();
      }
    });
    return () => {
      clearTimeout(timer);
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!ready) return;
    return onReminderOpened((id) => router.push({ pathname: '/event/[id]', params: { id } }));
  }, [ready]);
}
