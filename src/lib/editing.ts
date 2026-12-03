import type { Profile } from '@/api/types';
import type { HyveEvent } from '@/data/events';

/**
 * Whether the signed-in person may change, copy and delete an event: whoever created it, and every
 * member of the hyve up team for the events of the team's organizers without an account
 * (Verwaltung → Veranstalter). The backend checks the same.
 */
export function canEditEvent(
  event: Pick<HyveEvent, 'createdBy' | 'organizer'> | null | undefined,
  profile: Pick<Profile, 'id' | 'admin'> | null | undefined,
): boolean {
  if (!event?.createdBy || !profile) return false;
  return event.createdBy === profile.id || (!!profile.admin && !!event.organizer.teamManaged);
}
