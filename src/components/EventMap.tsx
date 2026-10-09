import { useEffect, useRef } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE, type MapStyleElement } from 'react-native-maps';

import { zoomToDelta, type EventMapProps } from '@/components/EventMap.types';
import { HyveLogo } from '@/components/ui';
import { colors } from '@/theme';

/** Light, lavender-tinted map style matching the Figma map background (Android / Google Maps). */
const lightStyle: MapStyleElement[] = [
  { elementType: 'geometry', stylers: [{ color: '#f3f1f8' }] },
  { elementType: 'labels.icon', stylers: [{ visibility: 'off' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#8e8aa3' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#f8f7fb' }] },
  { featureType: 'poi', stylers: [{ visibility: 'off' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#ffffff' }] },
  { featureType: 'road.arterial', elementType: 'labels', stylers: [{ visibility: 'off' }] },
  { featureType: 'transit', stylers: [{ visibility: 'off' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#d9e6f5' }] },
  { featureType: 'landscape.natural', elementType: 'geometry', stylers: [{ color: '#eceaf3' }] },
];

export function EventMap({
  events,
  selectedId,
  onSelectEvent,
  userLocation,
  center,
  zoom = 12,
  recenterKey,
  interactive = true,
  style,
}: EventMapProps) {
  const ref = useRef<MapView>(null);
  const delta = zoomToDelta(zoom);

  useEffect(() => {
    if (recenterKey === undefined) return;
    ref.current?.animateToRegion({ ...center, latitudeDelta: delta, longitudeDelta: delta }, 400);
  }, [recenterKey]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <MapView
      ref={ref}
      style={[StyleSheet.absoluteFill, style]}
      provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
      customMapStyle={lightStyle}
      mapType={Platform.OS === 'ios' ? 'mutedStandard' : 'standard'}
      initialRegion={{ ...center, latitudeDelta: delta, longitudeDelta: delta }}
      scrollEnabled={interactive}
      zoomEnabled={interactive}
      rotateEnabled={false}
      pitchEnabled={false}
      toolbarEnabled={false}
      showsPointsOfInterests={false}>
      {events.map((e) => {
        const selected = e.id === selectedId;
        return (
          <Marker
            key={e.id}
            coordinate={e.coordinate}
            onPress={() => onSelectEvent?.(e.id)}
            tracksViewChanges={false}
            anchor={{ x: 0.5, y: 0.5 }}>
            <View style={[styles.dot, selected && styles.dotSelected]} />
          </Marker>
        );
      })}
      {userLocation ? (
        <Marker coordinate={userLocation} anchor={{ x: 0.5, y: 0.85 }} tracksViewChanges={false}>
          <HyveLogo size={56} color={colors.primary} />
        </Marker>
      ) : null}
    </MapView>
  );
}

const styles = StyleSheet.create({
  dot: { width: 19, height: 19, borderRadius: 10, backgroundColor: colors.primary },
  dotSelected: { width: 26, height: 26, borderRadius: 13, borderWidth: 4, borderColor: colors.white },
});
