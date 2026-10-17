import type { StyleProp, ViewStyle } from 'react-native';

export type DateTimeFieldProps = {
  /** "date" holds "YYYY-MM-DD", "time" holds "HH:MM". */
  mode: 'date' | 'time';
  value: string | null;
  onChange: (value: string | null) => void;
  placeholder: string;
  accessibilityLabel: string;
  /** Earliest and latest selectable day ("YYYY-MM-DD"), date mode only. */
  minimumDate?: string;
  maximumDate?: string;
  /** Without its own box, for two times side by side in one field. */
  bare?: boolean;
  style?: StyleProp<ViewStyle>;
};
