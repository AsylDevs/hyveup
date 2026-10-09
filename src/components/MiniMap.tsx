import { MapPin } from 'lucide-react-native';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { EventMap } from '@/components/EventMap';
import type { LatLng } from '@/components/EventMap.types';
import { colors } from '@/theme';

/** Small, non-interactive map preview with a pin in the middle (event location / address field). */
export function MiniMap({ coordinate, style }: { coordinate: LatLng; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.box, style]}>
      <EventMap events={[]} center={coordinate} zoom={14.5} interactive={false} />
      <View style={styles.pin} pointerEvents="none">
        <MapPin size={34} color={colors.white} fill={colors.primary} strokeWidth={1.5} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { height: 112, borderRadius: 10, overflow: 'hidden', backgroundColor: colors.mapBase },
  pin: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', paddingBottom: 16 },
});
