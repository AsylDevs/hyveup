import { useRef, useState } from 'react';
import { Platform, StyleSheet, View, type GestureResponderEvent } from 'react-native';

import { bigStep, keyTarget, setThumb } from '@/lib/slider';
import { colors } from '@/theme';

type Props = {
  min: number;
  max: number;
  value: [number, number];
  onChange: (value: [number, number]) => void;
  /** Relative heights (0–1) for the histogram drawn above the track. */
  histogram?: number[];
  step?: number;
};

const THUMB = 18;

/** Two-thumb slider with the price histogram from the filter sheet design. */
export function RangeSlider({ min, max, value, onChange, histogram = [], step = 1 }: Props) {
  const [width, setWidth] = useState(0);
  // Value of the thumb being dragged, captured when the drag starts.
  const [dragFrom, setDragFrom] = useState(0);

  const toX = (v: number) => ((v - min) / (max - min)) * width;
  const toValue = (x: number) => {
    const raw = min + (Math.min(Math.max(x, 0), width) / Math.max(width, 1)) * (max - min);
    return Math.round(raw / step) * step;
  };

  const move = (thumb: 0 | 1, dx: number) => {
    const v = toValue(toX(dragFrom) + dx);
    const [lo, hi] = value;
    onChange(thumb === 0 ? [Math.min(v, hi - step), hi] : [lo, Math.max(v, lo + step)]);
  };

  const set = (thumb: 0 | 1, v: number) => onChange(setThumb(value, thumb, v, min, max, step));

  // VoiceOver / TalkBack: swiping up or down moves a thumb by a twentieth of the range.
  const nudge = (thumb: 0 | 1, dir: 1 | -1) => set(thumb, value[thumb] + bigStep(min, max, step) * dir);

  // Keyboard on the web: arrows, Page Up/Down, Home/End. Returns whether the key was used.
  const key = (thumb: 0 | 1, k: string) => {
    const target = keyTarget(k, value[thumb], min, max, step);
    if (target === null) return false;
    set(thumb, target);
    return true;
  };

  const lowX = toX(value[0]);
  const highX = toX(value[1]);

  return (
    <View style={{ paddingHorizontal: THUMB / 2 }}>
      <View style={styles.histogram}>
        {histogram.map((h, i) => {
          const center = ((i + 0.5) / histogram.length) * width;
          const inRange = center >= lowX && center <= highX;
          return (
            <View
              key={i}
              style={[styles.bar, { height: Math.max(6, h * 62), backgroundColor: inRange ? '#EAEAEA' : '#F5F5F5' }]}
            />
          );
        })}
      </View>
      <View style={styles.trackArea} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
        <View style={styles.track} />
        <View style={[styles.active, { left: lowX, width: Math.max(0, highX - lowX) }]} />
        <Thumb
          x={lowX}
          label="Mindestpreis"
          a11y={{ min, max, now: value[0] }}
          onStart={() => setDragFrom(value[0])}
          onMove={(dx) => move(0, dx)}
          onNudge={(dir) => nudge(0, dir)}
          onKey={(k) => key(0, k)}
        />
        <Thumb
          x={highX}
          label="Höchstpreis"
          a11y={{ min, max, now: value[1] }}
          onStart={() => setDragFrom(value[1])}
          onMove={(dx) => move(1, dx)}
          onNudge={(dir) => nudge(1, dir)}
          onKey={(k) => key(1, k)}
        />
      </View>
    </View>
  );
}

function Thumb({
  x,
  label,
  a11y,
  onStart,
  onMove,
  onNudge,
  onKey,
}: {
  x: number;
  label: string;
  a11y: { min: number; max: number; now: number };
  onStart: () => void;
  onMove: (dx: number) => void;
  onNudge: (dir: 1 | -1) => void;
  onKey: (key: string) => boolean;
}) {
  const startX = useRef(0);
  // react-native-web: a focusable thumb (Tab) that takes the arrow keys.
  const web =
    Platform.OS === 'web'
      ? {
          focusable: true,
          onKeyDown: (e: { key: string; preventDefault: () => void }) => {
            if (onKey(e.key)) e.preventDefault();
          },
        }
      : null;
  return (
    <View
      onStartShouldSetResponder={() => true}
      onMoveShouldSetResponder={() => true}
      onResponderTerminationRequest={() => false}
      onResponderGrant={(e: GestureResponderEvent) => {
        startX.current = e.nativeEvent.pageX;
        onStart();
      }}
      onResponderMove={(e: GestureResponderEvent) => onMove(e.nativeEvent.pageX - startX.current)}
      hitSlop={12}
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      // aria-value* reach the web as well (accessibilityValue only reaches iOS/Android).
      aria-valuemin={a11y.min}
      aria-valuemax={a11y.max}
      aria-valuenow={a11y.now}
      aria-valuetext={`${a11y.now} €`}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(e) => onNudge(e.nativeEvent.actionName === 'increment' ? 1 : -1)}
      style={[styles.thumb, { left: x - THUMB / 2 }]}
      {...web}
    />
  );
}

const styles = StyleSheet.create({
  histogram: {
    height: 62,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: '16%',
  },
  bar: { flex: 1, borderTopLeftRadius: 2, borderTopRightRadius: 2 },
  trackArea: { height: 28, justifyContent: 'center' },
  track: { height: 1, backgroundColor: '#C9C9C9' },
  active: { position: 'absolute', height: 5, borderRadius: 3, backgroundColor: colors.primary },
  thumb: {
    position: 'absolute',
    width: THUMB,
    height: THUMB,
    borderRadius: THUMB / 2,
    backgroundColor: colors.primary,
    cursor: 'grab',
  } as never,
});
