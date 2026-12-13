import { useLanguage } from "@/contexts/language-context";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import React from "react";
import { ScrollView, StyleSheet, Text } from "react-native";

import { BackHeader, Card, heading, useThemeColors } from "@/components/ui";
import { LEGAL_TEXTS, type LegalPage } from "@/lib/legal";

export default function LegalScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ title?: LegalPage }>();
  const colors = useThemeColors();
  const { t, language } = useLanguage();
  // Settings passes the English title; it is translated here.
  const page: LegalPage = params.title ?? "Terms and conditions of use";
  const title = t(page);

  return (
    <>
      <Stack.Screen options={{ headerShown: false, title: String(title) }} />
      <ScrollView
        style={[styles.container, { backgroundColor: colors.screenBackground }]}
        contentContainerStyle={styles.content}
      >
        <BackHeader title={t("Legal")} onBack={() => router.back()} backLabel={t("Go back")} />
        <Card style={styles.card}>
          <Text style={[heading(24), { color: colors.text, marginBottom: 12 }]} accessibilityRole="header">
            {String(title)}
          </Text>
          <Text style={[styles.body, { color: colors.tertiaryText }]}>{LEGAL_TEXTS[language][page]}</Text>
        </Card>
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingBottom: 32 },
  card: { marginHorizontal: 20, marginTop: 4, padding: 20 },
  body: { fontSize: 14, lineHeight: 22 },
});
