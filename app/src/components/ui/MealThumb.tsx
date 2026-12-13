import { Image } from 'react-native';

import type { Meal } from '@/contexts/meal-plan-context';
import { getMealImage } from '@/lib/meal-images';

export function MealThumb({ meal, size = 56, radius = 16 }: { meal: Pick<Meal, 'name' | 'category' | 'image'>; size?: number; radius?: number }) {
  return (
    <Image
      source={meal.image ? { uri: meal.image } : getMealImage(meal)}
      style={{ width: size, height: size, borderRadius: radius }}
      accessibilityIgnoresInvertColors
      accessible={false}
    />
  );
}
