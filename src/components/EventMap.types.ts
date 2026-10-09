import type { StyleProp, ViewStyle } from 'react-native';

import type { HyveEvent } from '@/data/events';

export type LatLng = { latitude: number; longitude: number };

export type EventMapProps = {
  events: HyveEvent[];
  selectedId?: string | null;
  onSelectEvent?: (id: string) => void;
  /** Where the bee marker (the user's position) is drawn. */
  userLocation?: LatLng | null;
  center: LatLng;
  zoom?: number;
  /** Bump this number to animate the camera back to `center`. */
  recenterKey?: number;
  interactive?: boolean;
  style?: StyleProp<ViewStyle>;
};

/** Convert a web-map zoom level into a native map region delta. */
export function zoomToDelta(zoom: number) {
  return 360 / Math.pow(2, zoom);
}
