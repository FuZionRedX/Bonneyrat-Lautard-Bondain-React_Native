import { Stack, useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, Linking, Pressable, StyleSheet, Text, View } from 'react-native';

import Feather from '@expo/vector-icons/Feather';

import { BackHeader, Card, ErrorRetry, MealThumb, useThemeColors, PRESSED } from '@/components/ui';
import { useLanguage } from '@/contexts/language-context';
import { useProfile } from '@/contexts/profile-context';
import { FavoriteRecipe, getFavoriteRecipes } from '@/lib/api';
import { Radius } from '@/constants/theme';

// The recipes the user marked as favourite on the recipe page. Opened from the Recipes tab.
export default function FavoritesScreen() {
  const router = useRouter();
  const { profile } = useProfile();
  const colors = useThemeColors();
  const { t, language } = useLanguage();
  // undefined = loading, null = could not load.
  const [recipes, setRecipes] = useState<FavoriteRecipe[] | null | undefined>(undefined);

  // Reloaded each time the page is shown, so a recipe removed on its page is gone on return.
  const load = useCallback(() => {
    if (!profile.email) return;
    let cancelled = false;
    getFavoriteRecipes(profile.email, profile.password, language).then((list) => {
      if (!cancelled) setRecipes(list);
    });
    return () => {
      cancelled = true;
    };
  }, [profile.email, profile.password, language]);
  useFocusEffect(load);

  return (
    <FlatList
      style={[styles.flex, { backgroundColor: colors.screenBackground }]}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      data={recipes ?? []}
      keyExtractor={(recipe) => String(recipe.id)}
      ListHeaderComponent={
        <>
          <Stack.Screen options={{ headerShown: false }} />
          <BackHeader title={t("Favourite recipes")} onBack={() => router.back()} backLabel={t("Go back")} />

          {recipes === undefined && <ActivityIndicator size="large" color={colors.primary} style={styles.loader} />}

          {recipes === null && (
            <ErrorRetry
              message={t("Could not load your favourites. Check your connection and try again.")}
              onRetry={() => {
                setRecipes(undefined);
                load();
              }}
            />
          )}
        </>
      }
      ListEmptyComponent={
        recipes ? (
          <Card style={styles.row}>
            <Text style={[styles.message, styles.flex, { color: colors.tertiaryText }]}>
              {t("No favourite recipes yet. Open a recipe and add it to your favourites.")}
            </Text>
          </Card>
        ) : undefined
      }
      renderItem={({ item: recipe }) => (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${recipe.name}, ${recipe.totalCalories} kcal`}
          onPress={() => router.push({ pathname: '/recipe/[id]', params: { id: recipe.id } })}
          style={({ pressed }) => [styles.row, { backgroundColor: colors.cardBackground }, { borderWidth: 1, borderColor: colors.border }, pressed && PRESSED]}
        >
          {/* The category only picks a fallback picture when FatSecret has no photo. */}
          <MealThumb meal={{ ...recipe, category: 'lunch' }} size={64} />
          <View style={styles.flex}>
            <Text style={[styles.name, { color: colors.text }]}>{recipe.name}</Text>
            <Text style={[styles.meta, { color: colors.secondaryText }]}>{recipe.totalCalories} kcal</Text>
          </View>
          <Feather name="chevron-right" size={20} color={colors.secondaryText} />
        </Pressable>
      )}
      ListFooterComponent={
        recipes?.length ? (
          // Required by the FatSecret free plan.
          <Pressable accessibilityRole="link" onPress={() => Linking.openURL('https://www.fatsecret.com')} style={({ pressed }) => [styles.attribution, pressed && PRESSED]}>
            <Text style={[styles.attributionText, { color: colors.secondaryText }]}>Powered by fatsecret</Text>
          </Pressable>
        ) : undefined
      }
    />
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { paddingBottom: 32 },
  loader: { marginTop: 40 },
  message: { fontSize: 14, lineHeight: 20, textAlign: 'center' },

  row: { flexDirection: 'row', alignItems: 'center', gap: 12, marginHorizontal: 20, marginTop: 10, padding: 10, borderRadius: Radius.lg },
  name: { fontSize: 15, fontWeight: '700' },
  meta: { fontSize: 12, marginTop: 3 },

  attribution: { alignSelf: 'center', marginTop: 16, padding: 8 },
  attributionText: { fontSize: 12, textDecorationLine: 'underline' },
});
