/**
 * Marker clustering for the event map, shared by the native and the web map.
 *
 * Dots that would overlap on screen (closer than `radius` pixels at the current zoom) are drawn as
 * one purple bubble with the number of events. Tapping a bubble zooms in until it splits; events at
 * (nearly) the same place never split, so tapping those selects the first one instead.
 */

export type Point = { latitude: number; longitude: number };

export type Cluster<T> = {
  /** Stable key: the first member's id, prefixed so it never equals a single event's key. */
  key: string;
  coordinate: Point;
  items: T[];
};

/** Dots closer than this many screen pixels are merged (a dot is 19 px wide). */
export const CLUSTER_RADIUS = 24;
/** Above this zoom nothing is merged any more, so a crowded block can still be picked apart. */
export const MAX_CLUSTER_ZOOM = 17;

const TILE = 256;

/** Web-Mercator position in pixels at the given zoom (the same scale MapLibre uses). */
export function project(p: Point, zoom: number) {
  const scale = TILE * Math.pow(2, zoom);
  const lat = Math.max(-85, Math.min(85, p.latitude));
  const sin = Math.sin((lat * Math.PI) / 180);
  return {
    x: ((p.longitude + 180) / 360) * scale,
    y: (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * scale,
  };
}

/** Equivalent zoom for a native map region, from its longitude span and width in screen points. */
export function zoomForRegion(longitudeDelta: number, widthPx: number) {
  if (!(longitudeDelta > 0) || !(widthPx > 0)) return 12;
  return Math.log2((widthPx * 360) / (longitudeDelta * TILE));
}

/** Round the zoom to half steps so clusters don't flicker on every frame of a pinch. */
export function clusterZoom(zoom: number) {
  return Math.round(zoom * 2) / 2;
}

/**
 * Group items whose dots would overlap. Order is kept: a cluster takes the place of its first
 * member, and its members stay in input order. Single items come back as clusters of one.
 */
export function clusterItems<T extends { id: string; coordinate: Point }>(
  items: T[],
  zoom: number,
  radius = CLUSTER_RADIUS,
): Cluster<T>[] {
  const z = clusterZoom(zoom);
  const pts = items.map((item) => project(item.coordinate, z));
  const taken = new Array<boolean>(items.length).fill(false);
  const merge = z < MAX_CLUSTER_ZOOM;
  const result: Cluster<T>[] = [];

  for (let i = 0; i < items.length; i++) {
    if (taken[i]) continue;
    taken[i] = true;
    const members = [i];
    if (merge) {
      for (let j = i + 1; j < items.length; j++) {
        if (taken[j]) continue;
        if (Math.hypot(pts[j].x - pts[i].x, pts[j].y - pts[i].y) <= radius) {
          taken[j] = true;
          members.push(j);
        }
      }
    }
    const group = members.map((m) => items[m]);
    result.push({
      key: group.length > 1 ? `cluster:${group[0].id}` : group[0].id,
      coordinate:
        group.length > 1
          ? {
              latitude: group.reduce((s, e) => s + e.coordinate.latitude, 0) / group.length,
              longitude: group.reduce((s, e) => s + e.coordinate.longitude, 0) / group.length,
            }
          : group[0].coordinate,
      items: group,
    });
  }
  return result;
}

/**
 * Where a tap on a bubble should go: the zoom at which its members are far enough apart to show
 * as separate dots (at least one step closer), centred on the bubble. `null` means they are at
 * the same spot and can't be split, so the caller selects the first event instead.
 */
export function zoomIntoCluster(
  cluster: { coordinate: Point; items: { coordinate: Point }[] },
  zoom: number,
  radius = CLUSTER_RADIUS,
): { center: Point; zoom: number } | null {
  const pts = cluster.items.map((e) => project(e.coordinate, zoom));
  let spread = 0;
  for (let i = 0; i < pts.length; i++) {
    for (let j = i + 1; j < pts.length; j++) {
      spread = Math.max(spread, Math.hypot(pts[j].x - pts[i].x, pts[j].y - pts[i].y));
    }
  }
  // Members split once their spread is well beyond the merge radius; from MAX_CLUSTER_ZOOM on
  // nothing merges, but dots a few metres apart would still sit on top of each other there.
  const needed = spread > 0 ? zoom + Math.log2((radius * 2) / spread) : Infinity;
  if (needed > MAX_CLUSTER_ZOOM + 1 || zoom >= MAX_CLUSTER_ZOOM) return null;
  const target = Math.min(MAX_CLUSTER_ZOOM, Math.max(zoom + 1, Math.ceil(needed * 2) / 2));
  return { center: cluster.coordinate, zoom: target };
}
