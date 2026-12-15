import 'maplibre-gl/dist/maplibre-gl.css';

import type { ErrorEvent as MlErrorEvent, Map as MlMap, Marker as MlMarker, StyleSpecification } from 'maplibre-gl';
import { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { EventMapProps } from '@/components/EventMap.types';
import { Text } from '@/components/Text';
import { hyveLogoSvg } from '@/components/svg-sources';
import { clusterItems, clusterZoom, zoomIntoCluster } from '@/lib/cluster';
import { colors, fonts } from '@/theme';

/** Free vector tiles (no API key) with a light style close to the Figma map. */
const STYLE_URL = 'https://tiles.openfreemap.org/styles/positron';

/** Used when the tile server can't be reached, so pins still render on a calm background. */
const FALLBACK_STYLE: StyleSpecification = {
  version: 8,
  sources: {},
  layers: [{ id: 'bg', type: 'background', paint: { 'background-color': colors.mapBase } }],
};

type MapLib = typeof import('maplibre-gl');

let mapLib: Promise<MapLib> | null = null;

/** MapLibre is large, so it loads as its own chunk the first time a map is shown. */
function loadMapLib() {
  // The UMD build arrives as the module's default export.
  mapLib ??= import('maplibre-gl')
    .then((mod) => (mod as { default?: MapLib }).default ?? mod)
    .catch((error: unknown) => {
      mapLib = null; // a failed chunk download is tried again next time
      throw error;
    });
  return mapLib;
}

function dotElement(title: string, selected: boolean, onClick?: () => void) {
  const el = document.createElement('button');
  el.setAttribute('aria-label', `Event anzeigen: ${title}`);
  el.setAttribute('aria-pressed', String(selected));
  const size = selected ? 26 : 19;
  Object.assign(el.style, {
    width: `${size}px`,
    height: `${size}px`,
    borderRadius: '50%',
    background: colors.primary,
    border: selected ? `4px solid ${colors.white}` : 'none',
    boxShadow: selected ? '0 2px 8px rgba(98,12,246,0.45)' : 'none',
    padding: '0',
    cursor: 'pointer',
    // Not `all`: the keyboard focus ring should appear at once.
    transition: 'width 150ms ease, height 150ms ease, border-width 150ms ease',
  });
  if (onClick) {
    el.addEventListener('click', (ev) => {
      ev.stopPropagation();
      onClick();
    });
  }
  return el;
}

/** A bubble for several events that would overlap: purple, with the number in white. */
function clusterElement(count: number, selected: boolean, onClick: () => void) {
  const el = document.createElement('button');
  el.setAttribute('aria-label', `${count} Events hier, hineinzoomen`);
  el.textContent = String(count);
  const size = count > 9 ? 38 : 32;
  Object.assign(el.style, {
    width: `${size}px`,
    height: `${size}px`,
    borderRadius: '50%',
    background: colors.primary,
    color: colors.white,
    fontFamily: fonts.semibold,
    fontSize: '14px',
    lineHeight: `${size}px`,
    textAlign: 'center',
    border: `${selected ? 4 : 2}px solid ${colors.white}`,
    boxShadow: '0 2px 8px rgba(98,12,246,0.35)',
    padding: '0',
    cursor: 'pointer',
    boxSizing: 'content-box',
  });
  el.addEventListener('click', (ev) => {
    ev.stopPropagation();
    onClick();
  });
  return el;
}

function beeElement() {
  const el = document.createElement('div');
  el.innerHTML = hyveLogoSvg(colors.primary).replace('width="80"', 'width="56"').replace('height="80"', 'height="56"');
  el.style.pointerEvents = 'none';
  return el;
}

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
  const host = useRef<View>(null);
  const lib = useRef<MapLib | null>(null);
  const map = useRef<MlMap | null>(null);
  const markers = useRef<MlMarker[]>([]);
  const [ready, setReady] = useState(false);
  /** No WebGL (some in-app browsers, old phones, switched off) or the map code didn't load. */
  const [failed, setFailed] = useState(false);
  const [mapZoom, setMapZoom] = useState(clusterZoom(zoom));
  const clusters = useMemo(() => clusterItems(events, mapZoom), [events, mapZoom]);
  const onSelect = useRef(onSelectEvent);
  useEffect(() => {
    onSelect.current = onSelectEvent;
  });

  // Create the map once, after MapLibre has loaded.
  useEffect(() => {
    let cancelled = false;
    let created: MlMap | null = null;
    loadMapLib()
      .then((maplibregl) => {
        const container = host.current as unknown as HTMLElement | null;
        if (cancelled || !container) return;
        // Throws "Failed to initialize WebGL" where the browser has none; the map then stays empty
        // and shows a note instead (the events stay in the cards and the list).
        const m = new maplibregl.Map({
          container,
          style: STYLE_URL,
          center: [center.longitude, center.latitude],
          zoom,
          attributionControl: false,
          interactive,
          dragRotate: false,
          pitchWithRotate: false,
        });
        m.on('error', (e: MlErrorEvent) => {
          // Tile server unreachable: keep the map usable with a plain background.
          if (!m.isStyleLoaded() && String(e.error?.message ?? '').match(/fetch|Failed|style/i)) {
            m.setStyle(FALLBACK_STYLE);
          }
        });
        m.addControl(new maplibregl.AttributionControl({ compact: true }), 'bottom-left');
        // Clusters follow the zoom in half steps, once a zoom gesture has ended.
        m.on('zoomend', () => setMapZoom(clusterZoom(m.getZoom())));
        created = m;
        lib.current = maplibregl;
        map.current = m;
        setReady(true);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
      created?.remove();
      map.current = null;
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // (Re)draw markers when the events or the selection change.
  useEffect(() => {
    const m = map.current;
    const maplibregl = lib.current;
    if (!ready || !m || !maplibregl) return;
    // Markers are rebuilt below; a keyboard user keeps the focus on the same dot or bubble.
    const focused = markers.current.find((mk) => mk.getElement() === document.activeElement)?.getElement().getAttribute('aria-label');
    markers.current.forEach((mk) => mk.remove());
    markers.current = clusters.map((c) => {
      const selected = c.items.some((e) => e.id === selectedId);
      const element =
        c.items.length === 1
          ? dotElement(c.items[0].title, selected, () => onSelect.current?.(c.items[0].id))
          : clusterElement(c.items.length, selected, () => {
              const target = zoomIntoCluster(c, m.getZoom());
              if (target) m.flyTo({ center: [target.center.longitude, target.center.latitude], zoom: target.zoom, duration: 450 });
              else onSelect.current?.(c.items[0].id);
            });
      return new maplibregl.Marker({ element }).setLngLat([c.coordinate.longitude, c.coordinate.latitude]).addTo(m);
    });
    if (userLocation) {
      markers.current.push(
        new maplibregl.Marker({ element: beeElement(), anchor: 'bottom' })
          .setLngLat([userLocation.longitude, userLocation.latitude])
          .addTo(m),
      );
    }
    if (focused) {
      markers.current.find((mk) => mk.getElement().getAttribute('aria-label') === focused)?.getElement().focus({ preventScroll: true });
    }
  }, [ready, clusters, selectedId, userLocation]);

  useEffect(() => {
    if (recenterKey === undefined || !map.current) return;
    map.current.flyTo({ center: [center.longitude, center.latitude], zoom, duration: 500 });
  }, [recenterKey]); // eslint-disable-line react-hooks/exhaustive-deps

  // maplibre adds `position: relative` to its container, so the map gets its own inner box.
  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.mapBase }, style]}>
      <View ref={host} style={{ width: '100%', height: '100%' }} />
      {failed && interactive ? (
        <View style={styles.note} pointerEvents="none">
          <Text style={styles.noteText}>
            Die Karte lässt sich in diesem Browser nicht anzeigen. Die Events findest du unten und in der Listenansicht.
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  note: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 40 },
  noteText: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 21, color: colors.textMuted, textAlign: 'center', maxWidth: 320 },
});
