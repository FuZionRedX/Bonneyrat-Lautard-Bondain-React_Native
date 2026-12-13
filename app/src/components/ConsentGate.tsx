import AsyncStorage from "@react-native-async-storage/async-storage";
import { usePathname, useRouter } from "expo-router";
import React, { useState } from "react";
import { Pressable, StyleSheet, Text } from "react-native";

import { Button, PRESSED, Sheet, useThemeColors } from "@/components/ui";
import { LAST_PROFILE_EMAIL_KEY } from "@/constants/theme";
import { useLanguage } from "@/contexts/language-context";
import { useMealPlan } from "@/contexts/meal-plan-context";
import { useProfile } from "@/contexts/profile-context";
import { deleteAccount, giveConsent } from "@/lib/api";

// Asks accounts created before the sign-up consent checkbox for their consent (GDPR art. 9).
// It cannot be dismissed: without consent the app may not use the user's height and weight,
// so the only other ways out are deleting the account or logging out.
export function ConsentGate() {
  const { needsConsent, consentGiven, logout } = useProfile();
  const { setSelectedByCategory } = useMealPlan();
  const { t } = useLanguage();
  const colors = useThemeColors();
  const router = useRouter();
  const pathname = usePathname();
  const [refused, setRefused] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // Hidden on the policy page it links to, so that page can be read,
  // and on the profile form, which asks for consent itself (new Google/GitHub accounts).
  if (!needsConsent || pathname === "/legal" || pathname === "/profile-setup") return null;

  const accept = async () => {
    setBusy(true);
    const ok = await giveConsent();
    setBusy(false);
    if (ok) consentGiven();
    else setError(t("Could not save your consent. Check your connection and try again."));
  };

  const leave = (afterDelete: boolean) => {
    if (afterDelete) AsyncStorage.removeItem(LAST_PROFILE_EMAIL_KEY);
    setSelectedByCategory({});
    setRefused(false);
    logout();
  };

  const removeAccount = async () => {
    setBusy(true);
    const ok = await deleteAccount();
    setBusy(false);
    if (ok) leave(true);
    else setError(t("Could not delete the account. Check your connection and try again."));
  };

  return (
    <Sheet
      visible
      onClose={() => {}}
      icon={refused ? "alert-triangle" : "shield"}
      tone={refused ? "danger" : "info"}
      title={refused ? t("Without your consent") : t("Your consent is needed")}
      message={
        (refused
          ? t("Without your consent, VitalSync cannot use your health data. You can delete your account or log out.")
          : t("Your age, height and weight are health data. VitalSync needs your consent to use them to calculate your targets.")) +
        (error ? `\n\n${error}` : "")
      }
    >
      {refused ? (
        <>
          <Button label={t("Delete my account")} variant="danger" onPress={removeAccount} loading={busy} style={styles.full} />
          <Button label={t("Go back")} variant="secondary" onPress={() => { setRefused(false); setError(""); }} style={styles.flex} />
          <Button label={t("Log Out")} variant="secondary" onPress={() => leave(false)} style={styles.flex} />
        </>
      ) : (
        <>
          <Pressable
            accessibilityRole="link"
            onPress={() => router.push({ pathname: "/legal", params: { title: "Personal data protection policy" } })}
            style={({ pressed }) => [styles.full, pressed && PRESSED]}
          >
            <Text style={[styles.link, { color: colors.primaryText }]}>{t("Read the privacy policy")}</Text>
          </Pressable>
          <Button label={t("Refuse")} variant="secondary" onPress={() => { setRefused(true); setError(""); }} style={styles.flex} />
          <Button label={t("Accept")} onPress={accept} loading={busy} style={styles.flex} />
        </>
      )}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  full: { width: "100%" },
  link: { fontSize: 15, fontWeight: "600", textAlign: "center", textDecorationLine: "underline", paddingVertical: 4 },
});
