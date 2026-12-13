import type { ReactNode } from 'react';
import { type StyleProp, StyleSheet, Text, type TextStyle } from 'react-native';

import { useThemeColors } from './theme';

export function CapsLabel({ children, color, style }: { children: ReactNode; color?: string; style?: StyleProp<TextStyle> }) {
  const colors = useThemeColors();
  return <Text style={[styles.caps, { color: color ?? colors.secondaryText }, style]}>{children}</Text>;
}

const styles = StyleSheet.create({
  caps: { fontSize: 11, fontWeight: '700', letterSpacing: 0.9, textTransform: 'uppercase' },
});
