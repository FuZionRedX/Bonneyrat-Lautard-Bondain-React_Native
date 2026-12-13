import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { heading, useThemeColors } from './theme';

export function ScreenTitle({ title, subtitle, right }: { title: string; subtitle?: string; right?: ReactNode }) {
  const colors = useThemeColors();
  return (
    <View style={styles.screenTitle}>
      <View style={styles.flex}>
        <Text style={[heading(28), { color: colors.text }]} accessibilityRole="header">
          {title}
        </Text>
        {subtitle ? <Text style={[styles.subtitle, { color: colors.tertiaryText }]}>{subtitle}</Text> : null}
      </View>
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  screenTitle: { flexDirection: 'row', alignItems: 'flex-end', paddingHorizontal: 20, paddingTop: 60, gap: 12 },
  subtitle: { fontSize: 14, marginTop: 2 },
});
