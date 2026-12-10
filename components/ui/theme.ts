// Theme helpers shared by the UI components and the screens (not components themselves).
import Feather from '@expo/vector-icons/Feather';
import type { ComponentProps } from 'react';
import { StyleSheet, type TextStyle, type ViewStyle } from 'react-native';

import { Colors, Fonts, type ThemeColors } from '@/constants/theme';
import type { MealCategory } from '@/contexts/meal-plan-context';
import { useColorScheme } from '@/hooks/use-color-scheme';

export type IconName = ComponentProps<typeof Feather>['name'];

export function useThemeColors(): ThemeColors {
  return Colors[useColorScheme()];
}

// Soft drop shadow shared by cards (iOS shadow* + Android elevation).
export function softShadow(colors: ThemeColors): ViewStyle {
  return {
    shadowColor: colors.shadow,
    shadowOpacity: 0.07,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 2,
  };
}

export function heading(size: number, weight: 'black' | 'bold' = 'black'): TextStyle {
  return { fontFamily: weight === 'black' ? Fonts.heading : Fonts.headingBold, fontSize: size };
}

export function categoryColors(colors: ThemeColors, category: MealCategory) {
  return {
    breakfast: { bg: colors.breakfastBg, fg: colors.breakfastText },
    lunch: { bg: colors.lunchBg, fg: colors.lunchText },
    dinner: { bg: colors.dinnerBg, fg: colors.dinnerText },
    snack: { bg: colors.snackBg, fg: colors.snackText },
  }[category];
}

// Touch feedback for every Pressable: style={({ pressed }) => [styles.x, pressed && PRESSED]}.
export const PRESSED = StyleSheet.create({ dim: { opacity: 0.7 } }).dim;
