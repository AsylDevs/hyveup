import { describe, expect, it } from '@jest/globals';

import { bigStep, keyTarget, setThumb } from '@/lib/slider';

describe('price slider', () => {
  it('moves by keys like a native slider', () => {
    expect(keyTarget('ArrowRight', 10, 0, 40, 1)).toBe(11);
    expect(keyTarget('ArrowDown', 10, 0, 40, 1)).toBe(9);
    expect(keyTarget('PageUp', 10, 0, 40, 1)).toBe(12);
    expect(keyTarget('Home', 10, 0, 40, 1)).toBe(0);
    expect(keyTarget('End', 10, 0, 40, 1)).toBe(40);
    expect(keyTarget('Tab', 10, 0, 40, 1)).toBeNull();
  });

  it('big steps are a twentieth of the range, at least one step', () => {
    expect(bigStep(0, 200, 1)).toBe(10);
    expect(bigStep(0, 10, 1)).toBe(1);
    expect(bigStep(0, 100, 5)).toBe(5);
  });

  it('keeps thumbs inside the range and apart', () => {
    expect(setThumb([5, 20], 0, -3, 0, 40, 1)).toEqual([0, 20]);
    expect(setThumb([5, 20], 0, 25, 0, 40, 1)).toEqual([19, 20]);
    expect(setThumb([5, 20], 1, 99, 0, 40, 1)).toEqual([5, 40]);
    expect(setThumb([5, 20], 1, 0, 0, 40, 1)).toEqual([5, 6]);
  });
});
