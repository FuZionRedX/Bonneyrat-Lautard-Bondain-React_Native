import { type StyleProp, StyleSheet, Text, View, type ViewStyle } from 'react-native';

import { useLanguage } from '@/contexts/language-context';
import { Button } from './Button';
import { useThemeColors } from './theme';

// The error state of a network call: what went wrong, and a button to try again.
export function ErrorRetry({ message, onRetry, style }: { message: string; onRetry: () => void; style?: StyleProp<ViewStyle> }) {
  const colors = useThemeColors();
  const { t } = useLanguage();
  return (
    <View style={[styles.box, style]} accessibilityLiveRegion="polite">
      <Text style={[styles.message, { color: colors.dangerText }]}>{message}</Text>
      <Button label={t('Retry')} icon="refresh-cw" variant="secondary" onPress={onRetry} />
    </View>
  );
}

const styles = StyleSheet.create({
  box: { marginHorizontal: 20, marginTop: 16, gap: 12 },
  message: { fontSize: 14, lineHeight: 20, textAlign: 'center' },
});
