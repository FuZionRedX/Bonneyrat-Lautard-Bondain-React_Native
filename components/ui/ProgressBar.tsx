import { View } from 'react-native';

import { useThemeColors } from './theme';

export function ProgressBar({ progress, color, height = 10 }: { progress: number; color?: string; height?: number }) {
  const colors = useThemeColors();
  const pct = `${Math.max(0, Math.min(progress, 1)) * 100}%` as const;
  return (
    <View style={{ height, borderRadius: height / 2, backgroundColor: colors.progressTrack, overflow: 'hidden' }}>
      <View style={{ height, width: pct, borderRadius: height / 2, backgroundColor: color ?? colors.primary }} />
    </View>
  );
}
