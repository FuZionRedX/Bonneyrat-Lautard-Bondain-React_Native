import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Image, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { BackHeader, Button, Card, ErrorRetry, heading, Pill, Sheet, useThemeColors, PRESSED } from '@/components/ui';
import { useLanguage } from '@/contexts/language-context';
import { useProfile } from '@/contexts/profile-context';
import { fetchRecipeDetail, getFavoriteIds, RecipeDetail, saveFavorite } from '@/lib/api';
import { Radius } from '@/constants/theme';

// How to cook one FatSecret recipe. Opened from the book button of a recipe on the Recipes tab.
export default function RecipeScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const colors = useThemeColors();
  const { t, language } = useLanguage();
  // undefined = loading, null = could not load.
  const [recipe, setRecipe] = useState<RecipeDetail | null | undefined>(undefined);
  const [reloadCount, setReloadCount] = useState(0);

  useEffect(() => {
    let cancelled = false;
    fetchRecipeDetail(Number(id), language).then((r) => {
      if (!cancelled) setRecipe(r);
    });
    return () => {
      cancelled = true;
    };
  }, [id, language, reloadCount]);

  // Whether this recipe is one of the user's favourites; null = unknown (logged out or not loaded).
  const { profile } = useProfile();
  const [favorite, setFavorite] = useState<boolean | null>(null);
  const [favoriteFailed, setFavoriteFailed] = useState(false);
  useEffect(() => {
    if (!profile.email) return;
    let cancelled = false;
    getFavoriteIds(profile.email, profile.password).then((ids) => {
      if (!cancelled && ids) setFavorite(ids.includes(Number(id)));
    });
    return () => {
      cancelled = true;
    };
  }, [profile.email, profile.password, id]);

  async function toggleFavorite() {
    const next = !favorite;
    setFavorite(next);
    if (!(await saveFavorite(profile.email, profile.password, Number(id), next))) {
      setFavorite(!next);
      setFavoriteFailed(true);
    }
  }

  const pill = (label: string) => <Pill label={label} bg={colors.cardMuted} fg={colors.tertiaryText} />;

  return (
    <>
    <ScrollView
      style={[styles.flex, { backgroundColor: colors.screenBackground }]}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <Stack.Screen options={{ headerShown: false }} />
      <BackHeader title={t("Recipe")} onBack={() => router.back()} backLabel={t("Go back")} />

      {recipe === undefined && <ActivityIndicator size="large" color={colors.primary} style={styles.loader} />}

      {recipe === null && (
        <ErrorRetry
          message={t("Could not load this recipe. Check your connection and try again.")}
          onRetry={() => {
            setRecipe(undefined);
            setReloadCount((n) => n + 1);
          }}
        />
      )}

      {recipe ? (
        <>
          {recipe.image ? <Image source={{ uri: recipe.image }} style={styles.image} accessible={false} /> : null}
          <Text style={[heading(24), styles.title, { color: colors.text }]} accessibilityRole="header">
            {recipe.name}
          </Text>
          <View style={styles.pills}>
            <Pill label={t("{kcal} kcal per serving", { kcal: recipe.totalCalories })} bg={colors.primaryLight} fg={colors.primaryText} />
            {recipe.prepMinutes ? pill(t("{n} min prep", { n: recipe.prepMinutes })) : null}
            {recipe.cookMinutes ? pill(t("{n} min cook", { n: recipe.cookMinutes })) : null}
            {recipe.servings ? pill(t("{n} servings", { n: recipe.servings })) : null}
          </View>

          {favorite !== null ? (
            <Button
              label={favorite ? t("Remove from favourites") : t("Add to favourites")}
              icon="heart"
              variant={favorite ? 'secondary' : 'primary'}
              onPress={toggleFavorite}
              style={styles.block}
            />
          ) : null}

          <Card style={styles.block}>
            <Text style={[heading(17), styles.blockTitle, { color: colors.text }]} accessibilityRole="header">
              {t("Ingredients")}
            </Text>
            {recipe.ingredients.map((ing, i) => (
              <Text key={i} style={[styles.line, { color: colors.tertiaryText }]}>
                • {ing.quantity || ing.name}
              </Text>
            ))}
          </Card>

          <Card style={styles.block}>
            <Text style={[heading(17), styles.blockTitle, { color: colors.text }]} accessibilityRole="header">
              {t("Instructions")}
            </Text>
            {recipe.directions.length === 0 ? (
              <Text style={[styles.line, { color: colors.secondaryText }]}>{t("No instructions for this recipe.")}</Text>
            ) : (
              recipe.directions.map((step, i) => (
                <View key={i} style={styles.step}>
                  <View style={[styles.stepNumber, { backgroundColor: colors.primary }]}>
                    <Text style={[styles.stepNumberText, { color: colors.onPrimary }]}>{i + 1}</Text>
                  </View>
                  <Text style={[styles.line, styles.flex, { color: colors.text }]}>{step}</Text>
                </View>
              ))
            )}
          </Card>

          {/* Required by the FatSecret free plan. */}
          <Pressable accessibilityRole="link" onPress={() => Linking.openURL('https://www.fatsecret.com')} style={({ pressed }) => [styles.attribution, pressed && PRESSED]}>
            <Text style={[styles.attributionText, { color: colors.secondaryText }]}>Powered by fatsecret</Text>
          </Pressable>
        </>
      ) : null}
    </ScrollView>

    <Sheet
      visible={favoriteFailed}
      onClose={() => setFavoriteFailed(false)}
      icon="alert-triangle"
      tone="danger"
      title={t("Favourites not saved")}
      message={t("Check your connection and try again.")}
    >
      <Button label={t("OK")} onPress={() => setFavoriteFailed(false)} style={styles.flex} />
    </Sheet>
    </>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { paddingBottom: 32 },
  loader: { marginTop: 40 },

  image: { marginHorizontal: 20, marginTop: 12, height: 220, borderRadius: Radius.lg },
  title: { marginHorizontal: 20, marginTop: 16 },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginHorizontal: 20, marginTop: 10 },

  block: { marginHorizontal: 20, marginTop: 16 },
  blockTitle: { marginBottom: 8 },
  line: { fontSize: 14, lineHeight: 21 },
  step: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginTop: 8 },
  stepNumber: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginTop: 1 },
  stepNumberText: { fontSize: 12, fontWeight: '800' },

  attribution: { alignSelf: 'center', marginTop: 16, padding: 8 },
  attributionText: { fontSize: 12, textDecorationLine: 'underline' },
});
