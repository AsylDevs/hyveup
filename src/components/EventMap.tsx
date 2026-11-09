import { useEffect, useMemo, useRef, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE, type MapStyleElement, type Region } from 'react-native-maps';

import { Text } from '@/components/Text';
import { zoomToDelta, type EventMapProps } from '@/components/EventMap.types';
import { HyveLogo } from '@/components/ui';
import { clusterItems, clusterZoom, zoomForRegion, zoomIntoCluster } from '@/lib/cluster';
import { colors, fonts } from '@/theme';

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
  const region = useRef<Region>({ ...center, latitudeDelta: delta, longitudeDelta: delta });
  const [width, setWidth] = useState(0);
  const [regionDelta, setRegionDelta] = useState(delta);
  // The same pixel scale as the web map, so dots merge at the same distance on screen.
  const mapZoom = clusterZoom(zoomForRegion(regionDelta, width));
  const clusters = useMemo(() => (width > 0 ? clusterItems(events, mapZoom) : []), [events, mapZoom, width]);

  const onRegionChangeComplete = (r: Region) => {
    region.current = r;
    setRegionDelta(r.longitudeDelta);
  };

  const pressCluster = (c: (typeof clusters)[number]) => {
    const current = zoomForRegion(region.current.longitudeDelta, width);
    const target = zoomIntoCluster(c, current);
    if (!target) {
      onSelectEvent?.(c.items[0].id);
      return;
    }
    const scale = Math.pow(2, current - target.zoom);
    ref.current?.animateToRegion(
      {
        ...target.center,
        latitudeDelta: region.current.latitudeDelta * scale,
        longitudeDelta: region.current.longitudeDelta * scale,
      },
      400,
    );
  };

  useEffect(() => {
    if (recenterKey === undefined) return;
    ref.current?.animateToRegion({ ...center, latitudeDelta: delta, longitudeDelta: delta }, 400);
  }, [recenterKey]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <MapView
      ref={ref}
      style={[StyleSheet.absoluteFill, style]}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      onRegionChangeComplete={onRegionChangeComplete}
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
      {clusters.map((c) => {
        const selected = c.items.some((e) => e.id === selectedId);
        if (c.items.length === 1) {
          return (
            <Marker
              key={`${c.key}:${selected}`}
              coordinate={c.coordinate}
              onPress={() => onSelectEvent?.(c.items[0].id)}
              accessibilityLabel={`Event anzeigen: ${c.items[0].title}`}
              tracksViewChanges={false}
              anchor={{ x: 0.5, y: 0.5 }}>
              <View style={[styles.dot, selected && styles.dotSelected]} />
            </Marker>
          );
        }
        const big = c.items.length > 9;
        return (
          <Marker
            key={`${c.key}:${c.items.length}:${selected}`}
            coordinate={c.coordinate}
            onPress={() => pressCluster(c)}
            tracksViewChanges={false}
            anchor={{ x: 0.5, y: 0.5 }}
            accessibilityLabel={`${c.items.length} Events hier, hineinzoomen`}>
            <View style={[styles.cluster, big && styles.clusterBig, selected && styles.clusterSelected]}>
              <Text style={styles.clusterText}>{c.items.length}</Text>
            </View>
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
  cluster: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.primary,
    borderWidth: 2,
    borderColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clusterBig: { width: 42, height: 42, borderRadius: 21 },
  clusterSelected: { borderWidth: 4 },
  clusterText: { color: colors.white, fontFamily: fonts.semibold, fontSize: 14 },
});
