import { Stack, useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { ActivityIndicator, Linking, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import Feather from '@expo/vector-icons/Feather';

import { BackHeader, Card, MealThumb, softShadow } from '@/components/ui/kit';
import { Colors } from '@/constants/theme';
import { useLanguage } from '@/contexts/language-context';
import { useProfile } from '@/contexts/profile-context';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { FavoriteRecipe, getFavoriteRecipes } from '@/lib/api';

// The recipes the user marked as favourite on the recipe page. Opened from the Recipes tab.
export default function FavoritesScreen() {
  const router = useRouter();
  const { profile } = useProfile();
  const colorScheme = useColorScheme() ?? 'light';
  const colors = Colors[colorScheme];
  const { t, language } = useLanguage();
  // undefined = loading, null = could not load.
  const [recipes, setRecipes] = useState<FavoriteRecipe[] | null | undefined>(undefined);

  // Reloaded each time the page is shown, so a recipe removed on its page is gone on return.
  useFocusEffect(
    useCallback(() => {
      if (!profile.email) return;
      let cancelled = false;
      getFavoriteRecipes(profile.email, profile.password, language).then((list) => {
        if (!cancelled) setRecipes(list);
      });
      return () => {
        cancelled = true;
      };
    }, [profile.email, profile.password, language]),
  );

  return (
    <ScrollView
      style={[styles.flex, { backgroundColor: colors.screenBackground }]}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <Stack.Screen options={{ headerShown: false }} />
      <BackHeader title={t("Favourite recipes")} onBack={() => router.back()} backLabel={t("Go back")} />

      {recipes === undefined && <ActivityIndicator size="large" color={colors.primary} style={styles.loader} />}

      {recipes === null && (
        <Text style={[styles.message, { color: colors.dangerText }]}>
          {t("Could not load your favourites. Check that XAMPP is running and try again.")}
        </Text>
      )}

      {recipes?.length === 0 && (
        <Card style={styles.row}>
          <Text style={[styles.message, styles.flex, { color: colors.tertiaryText, marginTop: 0 }]}>
            {t("No favourite recipes yet. Open a recipe and add it to your favourites.")}
          </Text>
        </Card>
      )}

      {recipes?.map((recipe) => (
        <TouchableOpacity
          key={recipe.id}
          accessibilityRole="button"
          accessibilityLabel={`${recipe.name}, ${recipe.totalCalories} kcal`}
          activeOpacity={0.8}
          onPress={() => router.push({ pathname: '/recipe', params: { id: recipe.id } })}
          style={[styles.row, { backgroundColor: colors.cardBackground }, softShadow(colors)]}
        >
          {/* The category only picks a fallback picture when FatSecret has no photo. */}
          <MealThumb meal={{ ...recipe, category: 'lunch' }} size={64} />
          <View style={styles.flex}>
            <Text style={[styles.name, { color: colors.text }]}>{recipe.name}</Text>
            <Text style={[styles.meta, { color: colors.secondaryText }]}>{recipe.totalCalories} kcal</Text>
          </View>
          <Feather name="chevron-right" size={20} color={colors.secondaryText} />
        </TouchableOpacity>
      ))}

      {recipes?.length ? (
        // Required by the FatSecret free plan.
        <TouchableOpacity accessibilityRole="link" onPress={() => Linking.openURL('https://www.fatsecret.com')} style={styles.attribution}>
          <Text style={[styles.attributionText, { color: colors.secondaryText }]}>Powered by fatsecret</Text>
        </TouchableOpacity>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { paddingBottom: 32 },
  loader: { marginTop: 40 },
  message: { marginHorizontal: 20, marginTop: 24, fontSize: 14, lineHeight: 20, textAlign: 'center' },

  row: { flexDirection: 'row', alignItems: 'center', gap: 12, marginHorizontal: 20, marginTop: 10, padding: 10, borderRadius: 20 },
  name: { fontSize: 15, fontWeight: '700' },
  meta: { fontSize: 12, marginTop: 3 },

  attribution: { alignSelf: 'center', marginTop: 16, padding: 8 },
  attributionText: { fontSize: 12, fontWeight: '600', textDecorationLine: 'underline' },
});
