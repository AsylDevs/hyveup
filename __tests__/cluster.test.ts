import { describe, expect, it } from '@jest/globals';

import { MAX_CLUSTER_ZOOM, clusterItems, project, zoomForRegion, zoomIntoCluster } from '@/lib/cluster';

const at = (id: string, latitude: number, longitude: number) => ({ id, coordinate: { latitude, longitude } });

// Schwabing and Maxvorstadt sample venues, about 300 m apart, and one in Pasing (~7 km away).
const a = at('a', 48.1597, 11.5858);
const b = at('b', 48.1622, 11.5868);
const far = at('far', 48.1495, 11.4612);

describe('marker clustering', () => {
  it('projects like MapLibre (one 256 px world at zoom 0)', () => {
    expect(project({ latitude: 0, longitude: 0 }, 0)).toEqual({ x: 128, y: 128 });
    expect(project({ latitude: 0, longitude: 180 }, 1).x).toBeCloseTo(512);
  });

  it('merges dots that would overlap and keeps distant ones apart', () => {
    const clusters = clusterItems([a, far, b], 11.6);
    expect(clusters.map((c) => c.items.map((e) => e.id))).toEqual([['a', 'b'], ['far']]);
    expect(clusters[0].key).toBe('cluster:a');
    expect(clusters[1].key).toBe('far');
    expect(clusters[0].coordinate.latitude).toBeCloseTo((a.coordinate.latitude + b.coordinate.latitude) / 2);
  });

  it('splits the dots again when zoomed in', () => {
    expect(clusterItems([a, b], 16).map((c) => c.items.length)).toEqual([1, 1]);
  });

  it('never merges above the maximum cluster zoom, even at the same spot', () => {
    expect(clusterItems([a, { ...a, id: 'a2' }], MAX_CLUSTER_ZOOM)).toHaveLength(2);
    expect(clusterItems([a, { ...a, id: 'a2' }], 14)).toHaveLength(1);
  });

  it('a bubble tap zooms in far enough for its dots to split', () => {
    const [cluster] = clusterItems([a, b], 11.6);
    const target = zoomIntoCluster(cluster, 11.6);
    expect(target).not.toBeNull();
    expect(target!.zoom).toBeGreaterThanOrEqual(12.6);
    expect(clusterItems([a, b], target!.zoom)).toHaveLength(2);
    expect(target!.center).toEqual(cluster.coordinate);
  });

  it('a bubble of events at the same place selects instead of zooming', () => {
    const [cluster] = clusterItems([a, { ...a, id: 'a2' }], 12);
    expect(zoomIntoCluster(cluster, 12)).toBeNull();
  });

  it('turns a native region into the same zoom scale', () => {
    // 390 pt wide showing 360 / 2^12 degrees: 390 / 256 times more pixels than one tile.
    expect(zoomForRegion(360 / Math.pow(2, 12), 390)).toBeCloseTo(12 + Math.log2(390 / 256));
    expect(zoomForRegion(0, 390)).toBe(12);
  });
});
