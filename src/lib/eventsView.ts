import type { LoadStatus } from '@/store/app';

/**
 * What an event screen (map, list, feed) should show:
 * - `list`: the events,
 * - `loading`: nothing yet, still loading,
 * - `error`: nothing yet, loading failed,
 * - `empty`: loaded, but there are no events at all,
 * - `filtered`: there are events, but none match the filters.
 * Events already on screen are kept when a reload fails, so an error only shows when there is nothing to show.
 */
export type EventsView = 'list' | 'loading' | 'error' | 'empty' | 'filtered';

export function eventsView(status: LoadStatus, total: number, matching: number): EventsView {
  if (matching > 0) return 'list';
  if (total > 0) return 'filtered';
  if (status === 'error') return 'error';
  if (status === 'ready') return 'empty';
  return 'loading';
}
