import { ApiError, messageOf } from '@/api/types';

/** Events of a weekly copy that were already created, by date, so a retry never posts one twice. */
export type CreatedByDate = Map<string, string>;

/**
 * Creates one event per date ("Wöchentlich wiederholen"), one after the other, and returns their
 * ids in date order. Dates in `created` were saved by an earlier try and are skipped. When one
 * fails after others were saved, the error says how many exist and that trying again creates only
 * the rest.
 */
export async function createWeekly(
  dates: string[],
  created: CreatedByDate,
  create: (date: string) => Promise<{ id: string }>,
  formal = false,
): Promise<string[]> {
  const ids: string[] = [];
  for (const date of dates) {
    const existing = created.get(date);
    if (existing) {
      ids.push(existing);
      continue;
    }
    try {
      const event = await create(date);
      created.set(date, event.id);
      ids.push(event.id);
    } catch (error) {
      if (!ids.length) throw error;
      const again = formal
        ? 'Tippen Sie noch einmal, um die übrigen zu erstellen.'
        : 'Tipp noch einmal, um die übrigen zu erstellen.';
      throw new ApiError(`Erstellt: ${ids.length} von ${dates.length} Events. ${messageOf(error)} ${again}`);
    }
  }
  return ids;
}
