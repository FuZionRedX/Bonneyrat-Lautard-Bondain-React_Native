import Feather from '@expo/vector-icons/Feather';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { heading, PRESSED, softShadow, useThemeColors } from './theme';
import { Radius } from '@/constants/theme';

export function BackHeader({ title, onBack, backLabel }: { title: string; onBack: () => void; backLabel: string }) {
  const colors = useThemeColors();
  return (
    <View style={styles.backHeader}>
      <Pressable
        onPress={onBack}
        accessibilityRole="button"
        accessibilityLabel={backLabel}
        style={({ pressed }) => [styles.backButton, { backgroundColor: colors.cardBackground }, softShadow(colors), pressed && PRESSED]}
      >
        <Feather name="chevron-left" size={22} color={colors.text} />
      </Pressable>
      <Text style={[heading(19, 'bold'), styles.backTitle, { color: colors.text }]} accessibilityRole="header" numberOfLines={1}>
        {title}
      </Text>
      <View style={styles.backSpacer} />
    </View>
  );
}

const styles = StyleSheet.create({
  backHeader: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingTop: 56, paddingBottom: 12 },
  backButton: { width: 44, height: 44, borderRadius: Radius.sm, alignItems: 'center', justifyContent: 'center' },
  backTitle: { flex: 1, textAlign: 'center' },
  backSpacer: { width: 44 },
});
