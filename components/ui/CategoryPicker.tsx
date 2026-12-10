import { Pressable, StyleSheet, Text, View } from 'react-native';

import { CATEGORY_LABELS, CATEGORY_ORDER } from '@/constants/meals';
import { useLanguage } from '@/contexts/language-context';
import type { MealCategory } from '@/contexts/meal-plan-context';
import { categoryColors, PRESSED, useThemeColors } from './theme';
import { Radius } from '@/constants/theme';

// One tappable chip per meal category, the chosen one filled.
export function CategoryPicker({ value, onChange }: { value: MealCategory; onChange: (category: MealCategory) => void }) {
  const colors = useThemeColors();
  const { t } = useLanguage();
  return (
    <View style={styles.categoryPicker} accessibilityRole="radiogroup">
      {CATEGORY_ORDER.map((category) => {
        const selected = category === value;
        const cat = categoryColors(colors, category);
        return (
          <Pressable
            key={category}
            onPress={() => onChange(category)}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            style={({ pressed }) => [styles.categoryPickerChip, { backgroundColor: selected ? cat.fg : cat.bg }, pressed && PRESSED]}
          >
            <Text style={[styles.categoryPickerText, { color: selected ? colors.cardBackground : cat.fg }]}>
              {t(CATEGORY_LABELS[category])}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  categoryPicker: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  categoryPickerChip: { minHeight: 40, paddingHorizontal: 14, borderRadius: Radius.pill, justifyContent: 'center' },
  categoryPickerText: { fontSize: 13, fontWeight: '700' },
});
