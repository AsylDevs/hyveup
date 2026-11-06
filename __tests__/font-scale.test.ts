import { describe, expect, it } from '@jest/globals';
import { StyleSheet } from 'react-native';

import { defaultFontScale, maxFontScale, scaleTextStyle } from '@/components/Text';

const flat = (style: Parameters<typeof scaleTextStyle>[0]) => StyleSheet.flatten(style);

describe('large system text', () => {
  it('leaves styles alone at the normal text size', () => {
    const style = { fontSize: 14, lineHeight: 20 };
    expect(scaleTextStyle(style, maxFontScale.normal, 1)).toBe(style);
  });

  it('scales font size and line height like the phones, up to the cap', () => {
    expect(flat(scaleTextStyle({ fontSize: 14, lineHeight: 20 }, maxFontScale.normal, 2))).toMatchObject({ fontSize: 28, lineHeight: 40 });
    expect(flat(scaleTextStyle({ fontSize: 10 }, maxFontScale.tight, 2)).fontSize).toBeCloseTo(13);
    expect(flat(scaleTextStyle([{ fontSize: 10 }, { fontSize: 20 }], maxFontScale.normal, 1.5)).fontSize).toBe(30);
  });

  it('treats 0 or null as no cap, like React Native', () => {
    expect(flat(scaleTextStyle({ fontSize: 10 }, 0, 3)).fontSize).toBe(30);
    expect(flat(scaleTextStyle({ fontSize: 10 }, null, 3)).fontSize).toBe(30);
  });

  it('keeps nested text without its own size inheriting', () => {
    expect(flat(scaleTextStyle({ color: 'red' }, maxFontScale.normal, 2))).toEqual({ color: 'red' });
  });

  it('lets headings grow less than running text', () => {
    expect(defaultFontScale({ fontSize: 14 })).toBe(maxFontScale.normal);
    expect(defaultFontScale(undefined)).toBe(maxFontScale.normal);
    expect(defaultFontScale([{ fontSize: 14 }, { fontSize: 30 }])).toBe(maxFontScale.heading);
    expect(maxFontScale.tight).toBeLessThan(maxFontScale.heading);
    expect(maxFontScale.heading).toBeLessThan(maxFontScale.normal);
  });
});
