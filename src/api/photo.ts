import type { ImageSourcePropType } from 'react-native';

import { eventImages, organizers as sampleOrganizers } from '@/data/events';

/**
 * Images that ship with the app, by the name stored as `bundled:<name>` (sample data in the
 * database, demo accounts in the mock).
 */
export const bundledImages: Record<string, ImageSourcePropType | undefined> = {
  ...eventImages,
  'club-n': sampleOrganizers.find((o) => o.logo)?.logo,
  'avatar-emma': require('../../assets/images/events/avatar-emma.jpg'),
};

/**
 * The image source of a profile picture or logo (`Profile.photo`): `bundled:<name>`, a full URL
 * (storage) or a `data:` URI (the mock). Nothing for an empty value or an unknown bundled name.
 */
export function photoSource(photo: string | null | undefined): ImageSourcePropType | undefined {
  if (!photo) return undefined;
  if (photo.startsWith('bundled:')) return bundledImages[photo.slice('bundled:'.length)];
  return { uri: photo };
}
