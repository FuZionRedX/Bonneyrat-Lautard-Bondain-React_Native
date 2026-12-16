import Feather from "@expo/vector-icons/Feather";

import { BackHeader, Button, GroupCard, ListRow, Sheet, softShadow, PRESSED } from "@/components/ui";
import { changeEmail, changePassword, deleteAccount, exportMyData, requestCode, saveProfile } from "@/lib/api";
import { Language, LANGUAGES, translate } from "@/lib/translations";
import { Colors, LAST_PROFILE_EMAIL_KEY, THEME_PREF_KEY, Radius } from "@/constants/theme";
import { useMealPlan } from "@/contexts/meal-plan-context";
import { EMAIL_PATTERN, useProfile } from "@/contexts/profile-context";
import { useLanguage } from "@/contexts/language-context";
import { useColorScheme } from "@/hooks/use-color-scheme";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Stack, useRouter } from "expo-router";
import React, { useState } from "react";
import {
  Appearance,
  Platform,
  Share,
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

type ThemePreference = "light" | "dark";

export default function SettingsScreen() {
  const router = useRouter();
  const { logout, profile, updateProfile } = useProfile();
  const { setSelectedByCategory } = useMealPlan();
  // The saved preference is applied app-wide by ThemeSync in app/_layout.tsx.
  const themePreference: ThemePreference = useColorScheme();
  const colors = Colors[themePreference];
  const { language, setLanguage, t } = useLanguage();
  const [isDeleting, setIsDeleting] = useState(false);
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  // Each form asks for a code by email first; its fields show once the code is sent.
  const [passwordCode, setPasswordCode] = useState("");
  const [passwordCodeSent, setPasswordCodeSent] = useState(false);
  const [isSavingPassword, setIsSavingPassword] = useState(false);
  const [showEmailForm, setShowEmailForm] = useState(false);
  const [emailPassword, setEmailPassword] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [emailCode, setEmailCode] = useState("");
  const [emailCodeSent, setEmailCodeSent] = useState(false);
  const [isSavingEmail, setIsSavingEmail] = useState(false);
  const [isSendingCode, setIsSendingCode] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  // A message in a Sheet: Alert.alert does nothing on react-native-web.
  const [notice, setNotice] = useState<{ title: string; message: string } | null>(null);
  // 1 = first warning, 2 = final confirmation.
  const [deleteStep, setDeleteStep] = useState<0 | 1 | 2>(0);

  // Step 1 of both changes: email a code to the account's address, proof the user reads that mailbox.
  const sendCode = async (title: string, onSent: () => void) => {
    setIsSendingCode(true);
    const result = await requestCode();
    setIsSendingCode(false);
    if (result !== "sent") {
      const message =
        result === "mail_failed"
          ? t("Could not send the email. Try again later.")
          : t("Check your connection and try again.");
      setNotice({ title, message });
      return;
    }
    onSent();
    setNotice({ title, message: t("We sent a 6-digit code to {email}. It expires in 10 minutes.", { email: profile.email }) });
  };

  const isCode = (code: string) => /^\d{6}$/.test(code.trim());

  const codeInput = (value: string, onChange: (text: string) => void) => (
    <TextInput
      style={[styles.passwordInput, { borderColor: colors.border, color: colors.text, backgroundColor: colors.inputBackground }]}
      placeholder={t("Code from the email")}
      placeholderTextColor={colors.placeholderText}
      value={value}
      onChangeText={onChange}
      keyboardType="number-pad"
      maxLength={6}
      autoComplete="one-time-code"
      textContentType="oneTimeCode"
      accessibilityLabel={t("Code from the email")}
    />
  );

  // Step 2: the code and the current password.
  const submitPasswordChange = async () => {
    if (!isCode(passwordCode)) {
      setNotice({ title: t("Change password"), message: t("Enter the 6-digit code from the email.") });
      return;
    }
    if (!currentPassword || !newPassword.trim()) {
      setNotice({ title: t("Change password"), message: t("Fill in both fields.") });
      return;
    }
    setIsSavingPassword(true);
    const result = await changePassword(currentPassword, newPassword, passwordCode.trim());
    setIsSavingPassword(false);
    if (result !== "changed") {
      const message =
        result === "wrong_code"
          ? t("Wrong or expired code. Check the email or send a new code.")
          : t("Current password is wrong, or the server is unreachable.");
      setNotice({ title: t("Change password"), message });
      return;
    }
    setCurrentPassword("");
    setNewPassword("");
    setPasswordCode("");
    setPasswordCodeSent(false);
    setShowPasswordForm(false);
    setNotice({ title: t("Change password"), message: t("Your password has been changed.") });
  };

  const submitEmailChange = async () => {
    const email = newEmail.trim();
    if (!isCode(emailCode)) {
      setNotice({ title: t("Change email"), message: t("Enter the 6-digit code from the email.") });
      return;
    }
    if (!emailPassword || !EMAIL_PATTERN.test(email)) {
      setNotice({ title: t("Change email"), message: t("Enter your password and a valid new email.") });
      return;
    }
    setIsSavingEmail(true);
    const result = await changeEmail(emailPassword, email, emailCode.trim());
    setIsSavingEmail(false);
    if (result !== "changed") {
      setNotice({
        title: t("Change email"),
        message:
          result === "email_taken"
            ? t("This email is already used by another account.")
            : result === "wrong_code"
              ? t("Wrong or expired code. Check the email or send a new code.")
              : t("Current password is wrong, or the server is unreachable."),
      });
      return;
    }
    // The session stays valid: the server moved it to the new email.
    updateProfile({ ...profile, email });
    await AsyncStorage.setItem(LAST_PROFILE_EMAIL_KEY, email);
    setEmailPassword("");
    setNewEmail("");
    setEmailCode("");
    setEmailCodeSent(false);
    setShowEmailForm(false);
    setNotice({ title: t("Change email"), message: t("Your email has been changed.") });
  };

  // A copy of everything stored about the user (GDPR access and portability).
  const downloadMyData = async () => {
    setIsExporting(true);
    const json = await exportMyData();
    setIsExporting(false);
    if (!json) {
      setNotice({ title: t("Download my data"), message: t("Could not export your data. Check your connection and try again.") });
      return;
    }
    if (Platform.OS === "web") {
      const url = URL.createObjectURL(new Blob([json], { type: "application/json" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = "vitalsync-data.json";
      link.click();
      URL.revokeObjectURL(url);
    } else {
      // The share sheet lets the user save it to Files, mail it, etc.
      await Share.share({ title: "vitalsync-data.json", message: json });
    }
  };

  const applyThemePreference = async (nextPreference: ThemePreference) => {
    Appearance.setColorScheme?.(nextPreference);
    await AsyncStorage.setItem(THEME_PREF_KEY, nextPreference);

    if (!profile.email) {
      return;
    }

    const nextProfile = {
      ...profile,
      darkMode: nextPreference === "dark",
    };

    updateProfile(nextProfile);

    try {
      if (!(await saveProfile(nextProfile)).success) throw new Error();
    } catch {
      setNotice({ title: t("Sync failed"), message: t("Theme changed locally, but we could not save dark mode to the server.") });
    }
  };

  const applyLanguage = async (next: Language) => {
    setLanguage(next);

    if (!profile.email) {
      return;
    }

    const nextProfile = { ...profile, language: next };
    updateProfile(nextProfile);

    try {
      if (!(await saveProfile(nextProfile)).success) throw new Error();
    } catch {
      // translate() with the new language: t() still holds the previous one here.
      setNotice({ title: translate(next, "Sync failed"), message: translate(next, "Language changed locally, but we could not save it to the server.") });
    }
  };

  const openLegal = (title: string) => {
    router.push({
      pathname: "/legal",
      params: { title },
    } as any);
  };

  const confirmDeleteAccount = () => {
    if (!profile.email) {
      setNotice({ title: t("No account connected"), message: t("Connect an account before deleting it.") });
      return;
    }

    setDeleteStep(1);
  };

  const deleteAccountNow = async () => {
    setDeleteStep(0);
    setIsDeleting(true);
    const ok = await deleteAccount();
    setIsDeleting(false);

    if (!ok) {
      setNotice({
        title: t("Deletion failed"),
        message: t("Could not delete the account. Check your connection and try again."),
      });
      return;
    }

    await AsyncStorage.removeItem(LAST_PROFILE_EMAIL_KEY);
    setSelectedByCategory({});
    logout();
    router.replace("/(tabs)/profile");
  };

  const choice = (selected: boolean) => [
    styles.choice,
    selected ? [{ backgroundColor: colors.cardBackground }, softShadow(colors)] : null,
  ];

  return (
    <>
      <Stack.Screen options={{ headerShown: false, title: t("Settings") }} />
      {/* Lifts the page above the keyboard so the change-password fields stay visible. */}
      <KeyboardAvoidingView style={styles.container} behavior="padding">
      <ScrollView
        style={[styles.container, { backgroundColor: colors.screenBackground }]}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <BackHeader title={t("Settings")} onBack={() => router.back()} backLabel={t("Go back")} />

        <GroupCard title={t("Appearance")}>
          <View style={[styles.segment, { backgroundColor: colors.cardMuted }]} accessibilityRole="radiogroup">
            {(["light", "dark"] as const).map((mode) => {
              const selected = themePreference === mode;
              return (
                <Pressable
                  key={mode}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: selected }}
                  style={({ pressed }) => [choice(selected), pressed && PRESSED]}
                  onPress={() => applyThemePreference(mode)}
                >
                  <Feather name={mode === "light" ? "sun" : "moon"} size={17} color={selected ? colors.primaryText : colors.secondaryText} />
                  <Text style={[styles.choiceText, { color: selected ? colors.text : colors.secondaryText }]}>
                    {mode === "light" ? t("White mode") : t("Dark mode")}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </GroupCard>

        <GroupCard title={t("Language")}>
          <View style={[styles.segment, styles.wrap, { backgroundColor: colors.cardMuted }]} accessibilityRole="radiogroup">
            {LANGUAGES.map((option) => {
              const selected = language === option.code;
              return (
                <Pressable
                  accessibilityRole="radio"
                  accessibilityState={{ checked: selected }}
                  key={option.code}
                  style={({ pressed }) => [choice(selected), styles.languageChoice, pressed && PRESSED]}
                  onPress={() => applyLanguage(option.code)}
                >
                  <Text style={[styles.choiceText, { color: selected ? colors.text : colors.secondaryText }]}>{option.label}</Text>
                </Pressable>
              );
            })}
          </View>
        </GroupCard>

        <GroupCard title={t("Personal Information")}>
          <ListRow
            icon="edit-3"
            label={t("Edit personal information")}
            onPress={() => router.push("/profile-setup")}
            last={!profile.email}
          />
          {profile.email ? (
            <ListRow
              icon="mail"
              label={t("Change email")}
              onPress={() => setShowEmailForm((v) => !v)}
              right={<Feather name={showEmailForm ? "chevron-up" : "chevron-down"} size={18} color={colors.secondaryText} />}
            />
          ) : null}
          {showEmailForm && !emailCodeSent ? (
            <View style={styles.passwordForm}>
              <Button
                label={t("Send code by email")}
                onPress={() => sendCode(t("Change email"), () => setEmailCodeSent(true))}
                loading={isSendingCode}
              />
            </View>
          ) : null}
          {showEmailForm && emailCodeSent ? (
            <View style={styles.passwordForm}>
              {codeInput(emailCode, setEmailCode)}
              <TextInput
                style={[styles.passwordInput, { borderColor: colors.border, color: colors.text, backgroundColor: colors.inputBackground }]}
                placeholder={t("New email")}
                placeholderTextColor={colors.placeholderText}
                value={newEmail}
                onChangeText={setNewEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                accessibilityLabel={t("New email")}
              />
              <TextInput
                style={[styles.passwordInput, { borderColor: colors.border, color: colors.text, backgroundColor: colors.inputBackground }]}
                placeholder={t("Current password")}
                placeholderTextColor={colors.placeholderText}
                value={emailPassword}
                onChangeText={setEmailPassword}
                secureTextEntry
                autoCapitalize="none"
                accessibilityLabel={t("Current password")}
              />
              <Button label={t("Save new email")} onPress={submitEmailChange} loading={isSavingEmail} />
              <Button
                label={t("Send a new code")}
                variant="ghost"
                onPress={() => sendCode(t("Change email"), () => setEmailCode(""))}
                disabled={isSavingEmail || isSendingCode}
              />
            </View>
          ) : null}
          {profile.email ? (
            <ListRow
              icon="lock"
              label={t("Change password")}
              onPress={() => setShowPasswordForm((v) => !v)}
              right={<Feather name={showPasswordForm ? "chevron-up" : "chevron-down"} size={18} color={colors.secondaryText} />}
              last={!showPasswordForm}
            />
          ) : null}
          {showPasswordForm && !passwordCodeSent ? (
            <View style={styles.passwordForm}>
              <Button
                label={t("Send code by email")}
                onPress={() => sendCode(t("Change password"), () => setPasswordCodeSent(true))}
                loading={isSendingCode}
              />
            </View>
          ) : null}
          {showPasswordForm && passwordCodeSent ? (
            <View style={styles.passwordForm}>
              {codeInput(passwordCode, setPasswordCode)}
              <TextInput
                style={[styles.passwordInput, { borderColor: colors.border, color: colors.text, backgroundColor: colors.inputBackground }]}
                placeholder={t("Current password")}
                placeholderTextColor={colors.placeholderText}
                value={currentPassword}
                onChangeText={setCurrentPassword}
                secureTextEntry
                autoCapitalize="none"
                accessibilityLabel={t("Current password")}
              />
              <TextInput
                style={[styles.passwordInput, { borderColor: colors.border, color: colors.text, backgroundColor: colors.inputBackground }]}
                placeholder={t("New password")}
                placeholderTextColor={colors.placeholderText}
                value={newPassword}
                onChangeText={setNewPassword}
                secureTextEntry
                autoCapitalize="none"
                accessibilityLabel={t("New password")}
              />
              <Button
                label={isSavingPassword ? t("Saving...") : t("Save new password")}
                onPress={submitPasswordChange}
                loading={isSavingPassword}
              />
              <Button
                label={t("Send a new code")}
                variant="ghost"
                onPress={() => sendCode(t("Change password"), () => setPasswordCode(""))}
                disabled={isSavingPassword || isSendingCode}
              />
            </View>
          ) : null}
        </GroupCard>

        <GroupCard title={t("Legal")}>
          {["Cookie policy", "Personal data protection policy", "Terms and conditions of use"].map((label, i, all) => (
            <ListRow
              key={label}
              icon={i === 1 ? "shield" : "file-text"}
              label={t(label)}
              onPress={() => openLegal(label)}
              last={i === all.length - 1}
            />
          ))}
        </GroupCard>

        <GroupCard title={t("Account")}>
          {profile.email ? (
            <ListRow
              icon="download"
              label={isExporting ? t("Preparing your data...") : t("Download my data")}
              onPress={isExporting ? undefined : downloadMyData}
            />
          ) : null}
          <ListRow
            icon="trash-2"
            label={isDeleting ? t("Deleting account...") : t("Delete my account")}
            onPress={isDeleting ? undefined : confirmDeleteAccount}
            danger
            last
          />
        </GroupCard>
      </ScrollView>
      </KeyboardAvoidingView>

      <Sheet visible={notice !== null} onClose={() => setNotice(null)} icon="info" tone="info" title={notice?.title ?? ""} message={notice?.message}>
        <Button label={t("OK")} onPress={() => setNotice(null)} style={styles.container} />
      </Sheet>

      <Sheet
        visible={deleteStep !== 0}
        onClose={() => setDeleteStep(0)}
        icon="trash-2"
        tone="danger"
        title={deleteStep === 2 ? t("Final confirmation") : t("Delete my account")}
        message={
          deleteStep === 2
            ? t("Are you absolutely sure? This action cannot be undone.")
            : t("This will permanently remove your account and profile data.")
        }
      >
        <Button label={t("Cancel")} variant="secondary" onPress={() => setDeleteStep(0)} style={styles.container} />
        {deleteStep === 2 ? (
          <Button label={t("Delete account")} variant="danger" onPress={deleteAccountNow} style={styles.container} />
        ) : (
          <Button label={t("Continue")} variant="danger" onPress={() => setDeleteStep(2)} style={styles.container} />
        )}
      </Sheet>
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingBottom: 120 }, // scroll room above the keyboard
  segment: { flexDirection: "row", gap: 4, padding: 4, borderRadius: Radius.md, marginVertical: 8 },
  wrap: { flexWrap: "wrap" },
  choice: {
    flex: 1,
    minHeight: 46,
    borderRadius: Radius.sm,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  languageChoice: { flexBasis: "45%" }, // two per row
  choiceText: { fontSize: 14, fontWeight: "700" },
  passwordForm: { paddingVertical: 12, gap: 10 },
  passwordInput: { minHeight: 50, borderWidth: 1.5, borderRadius: Radius.md, paddingHorizontal: 14, fontSize: 15 },
});
