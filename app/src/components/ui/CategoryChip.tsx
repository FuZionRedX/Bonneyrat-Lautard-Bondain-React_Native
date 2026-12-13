import type { StyleProp, ViewStyle } from 'react-native';

import { CATEGORY_LABELS } from '@/constants/meals';
import { useLanguage } from '@/contexts/language-context';
import type { MealCategory } from '@/contexts/meal-plan-context';
import { Pill } from './Pill';
import { categoryColors, useThemeColors } from './theme';

export function CategoryChip({ category, style }: { category: MealCategory; style?: StyleProp<ViewStyle> }) {
  const colors = useThemeColors();
  const { t } = useLanguage();
  const c = categoryColors(colors, category);
  return <Pill label={t(CATEGORY_LABELS[category])} bg={c.bg} fg={c.fg} style={style} />;
}
