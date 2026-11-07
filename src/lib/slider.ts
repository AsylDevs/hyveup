/** Pure helpers for the two-thumb price slider (`src/components/RangeSlider.tsx`). */

export type Range = [number, number];

/** Puts one thumb on a value, kept inside [min, max] and at least one step from the other thumb. */
export function setThumb(value: Range, thumb: 0 | 1, v: number, min: number, max: number, step: number): Range {
  const [lo, hi] = value;
  return thumb === 0 ? [Math.min(Math.max(v, min), hi - step), hi] : [lo, Math.max(Math.min(v, max), lo + step)];
}

/** The bigger move (Page Up/Down, screen-reader swipes): a twentieth of the range, at least one step. */
export function bigStep(min: number, max: number, step: number) {
  return Math.max(step, Math.round((max - min) / 20 / step) * step);
}

/**
 * Where a key moves a thumb, as for a native slider: arrows by one step, Page Up/Down by
 * `bigStep`, Home/End to the ends. `null` for keys the slider doesn't use.
 */
export function keyTarget(key: string, now: number, min: number, max: number, step: number): number | null {
  switch (key) {
    case 'ArrowRight':
    case 'ArrowUp':
      return now + step;
    case 'ArrowLeft':
    case 'ArrowDown':
      return now - step;
    case 'PageUp':
      return now + bigStep(min, max, step);
    case 'PageDown':
      return now - bigStep(min, max, step);
    case 'Home':
      return min;
    case 'End':
      return max;
    default:
      return null;
  }
}
