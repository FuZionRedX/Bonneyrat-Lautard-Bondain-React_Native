import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';

import { heading, useThemeColors } from './theme';

export function ProgressRing({
  progress,
  size = 128,
  stroke = 13,
  label,
  sublabel,
  color,
  accessibilityLabel,
}: {
  progress: number;
  size?: number;
  stroke?: number;
  label: string;
  sublabel?: string;
  // Solid color instead of the brand gradient (used for the over-limit state).
  color?: string;
  accessibilityLabel?: string;
}) {
  const colors = useThemeColors();
  const r = (size - stroke) / 2;
  const circumference = 2 * Math.PI * r;
  const clamped = Math.max(0, Math.min(progress, 1));
  const gradientId = `ring-${size}`;
  return (
    <View
      style={{ width: size, height: size }}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(clamped * 100) }}
    >
      <Svg width={size} height={size}>
        <Defs>
          <LinearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={colors.brandLime} />
            <Stop offset="1" stopColor={colors.brandTeal} />
          </LinearGradient>
        </Defs>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={colors.progressTrack} strokeWidth={stroke} fill="none" />
        {clamped > 0 ? (
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            stroke={color ?? `url(#${gradientId})`}
            strokeWidth={stroke}
            fill="none"
            strokeLinecap="round"
            strokeDasharray={`${circumference} ${circumference}`}
            strokeDashoffset={circumference * (1 - clamped)}
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
          />
        ) : null}
      </Svg>
      <View style={styles.ringCenter} pointerEvents="none">
        <Text style={[heading(size > 110 ? 28 : 22), { color: colors.text }]}>{label}</Text>
        {sublabel ? <Text style={[styles.ringSub, { color: colors.secondaryText }]}>{sublabel}</Text> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  ringCenter: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  ringSub: { fontSize: 11, fontWeight: '600', marginTop: 2 },
});
