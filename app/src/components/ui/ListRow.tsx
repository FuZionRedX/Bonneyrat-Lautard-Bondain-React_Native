import Feather from '@expo/vector-icons/Feather';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { type IconName, PRESSED, useThemeColors } from './theme';

// The icon square at the start of a row; only rows use it.
function IconTile({ icon, bg, fg, size = 38 }: { icon: IconName; bg?: string; fg?: string; size?: number }) {
  const colors = useThemeColors();
  return (
    <View style={[styles.iconTile, { width: size, height: size, borderRadius: size / 3, backgroundColor: bg ?? colors.cardMuted }]}>
      <Feather name={icon} size={Math.round(size / 2)} color={fg ?? colors.primaryText} />
    </View>
  );
}

export function ListRow({
  icon,
  label,
  value,
  onPress,
  danger,
  last,
  right,
  accessibilityHint,
}: {
  icon: IconName;
  label: string;
  value?: string;
  onPress?: () => void;
  danger?: boolean;
  last?: boolean;
  right?: ReactNode;
  accessibilityHint?: string;
}) {
  const colors = useThemeColors();
  const content = (
    <>
      <IconTile icon={icon} bg={danger ? colors.dangerLight : undefined} fg={danger ? colors.dangerText : undefined} />
      <Text style={[styles.rowLabel, { color: danger ? colors.dangerText : colors.text }]}>{label}</Text>
      {value ? <Text style={[styles.rowValue, { color: colors.secondaryText }]}>{value}</Text> : null}
      {right ?? (onPress && !danger ? <Feather name="chevron-right" size={18} color={colors.secondaryText} /> : null)}
    </>
  );
  const rowStyle = [styles.row, !last && { borderBottomWidth: 1, borderBottomColor: colors.border }];
  if (!onPress) return <View style={rowStyle}>{content}</View>;
  return (
    <Pressable style={({ pressed }) => [rowStyle, pressed && PRESSED]} onPress={onPress} accessibilityRole="button" accessibilityHint={accessibilityHint}>
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  iconTile: { alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingVertical: 6 },
  rowLabel: { flex: 1, fontSize: 15, fontWeight: '600' },
  rowValue: { fontSize: 14 },
});
