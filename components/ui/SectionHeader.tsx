import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { heading, PRESSED, useThemeColors } from './theme';

export function SectionHeader({
  title,
  actionLabel,
  onAction,
  right,
}: {
  title: string;
  actionLabel?: string;
  onAction?: () => void;
  right?: ReactNode;
}) {
  const colors = useThemeColors();
  return (
    <View style={styles.sectionHeader}>
      <Text style={[heading(18, 'bold'), { color: colors.text }]} accessibilityRole="header">
        {title}
      </Text>
      {actionLabel && onAction ? (
        <Pressable onPress={onAction} accessibilityRole="button" hitSlop={10} style={({ pressed }) => [styles.sectionAction, pressed && PRESSED]}>
          <Text style={[styles.actionText, { color: colors.primaryText }]}>{actionLabel}</Text>
        </Pressable>
      ) : (
        right
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginHorizontal: 20,
    marginTop: 22,
    marginBottom: 10,
  },
  sectionAction: { paddingVertical: 8 },
  actionText: { fontSize: 14, fontWeight: '700' },
});
