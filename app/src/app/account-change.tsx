import Feather from "@expo/vector-icons/Feather";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import { KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";

import { BackHeader, Button, heading, Sheet, useThemeColors } from "@/components/ui";
import { LAST_PROFILE_EMAIL_KEY, Radius } from "@/constants/theme";
import { useLanguage } from "@/contexts/language-context";
import { EMAIL_PATTERN, useProfile } from "@/contexts/profile-context";
import { changeEmail, changePassword, requestCode, verifyCode } from "@/lib/api";

const MIN_PASSWORD_LENGTH = 8; // same as api/change_password.php
const RESEND_SECONDS = 60; // same as CODE_RESEND_SECONDS in api/auth.php

// "olivier@gmail.com" -> "o•••@gmail.com": shows which mailbox to open without showing the whole address.
function maskEmail(email: string) {
  const at = email.indexOf("@");
  return at > 0 ? `${email[0]}•••${email.slice(at)}` : email;
}

// Change password or email (?kind=email), like most apps: a code is emailed to the account's address,
// the user types it, then the new password (twice) or the new email.
export default function AccountChangeScreen() {
  const router = useRouter();
  const colors = useThemeColors();
  const { t } = useLanguage();
  const { profile, updateProfile } = useProfile();
  const isEmail = useLocalSearchParams<{ kind?: string }>().kind === "email";
  const title = isEmail ? t("Change email") : t("Change password");
  const masked = maskEmail(profile.email);

  const [step, setStep] = useState<"send" | "code" | "form">("send");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [newEmail, setNewEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState("");
  // Resend countdown: now ticks every second, resendAt is when the button comes back.
  const [now, setNow] = useState(0);
  const [resendAt, setResendAt] = useState(0);
  const secondsLeft = Math.max(0, Math.ceil((resendAt - now) / 1000));

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const sendCode = async () => {
    setBusy(true);
    setError("");
    const result = await requestCode();
    setBusy(false);
    if (result === "sent" || result === "too_soon") {
      // too_soon: a code sent less than a minute ago is still valid.
      setStep("code");
      setCode("");
      setNow(Date.now());
      setResendAt(Date.now() + RESEND_SECONDS * 1000);
      if (result === "too_soon") setError(t("Wait a minute before asking for a new code."));
      return;
    }
    setError(result === "mail_failed" ? t("Could not send the email. Try again later.") : t("Check your connection and try again."));
  };

  const checkCode = async () => {
    if (!/^\d{6}$/.test(code)) {
      setError(t("Enter the 6-digit code from the email."));
      return;
    }
    setBusy(true);
    setError("");
    const result = await verifyCode(code);
    setBusy(false);
    if (result === "ok") setStep("form");
    else setError(result === "wrong_code" ? t("Wrong or expired code.") : t("Check your connection and try again."));
  };

  const savePassword = async () => {
    if (newPassword.length < MIN_PASSWORD_LENGTH) {
      setError(t("At least 8 characters."));
      return;
    }
    if (newPassword !== confirmPassword) {
      setError(t("The passwords do not match."));
      return;
    }
    setBusy(true);
    setError("");
    const result = await changePassword(newPassword, code);
    setBusy(false);
    if (result === "changed") setDone(t("Your password has been changed. Your other devices have been logged out."));
    else if (result === "wrong_code") backToCode();
    else setError(result === "weak_password" ? t("At least 8 characters.") : t("Check your connection and try again."));
  };

  const saveEmail = async () => {
    const email = newEmail.trim();
    if (!EMAIL_PATTERN.test(email)) {
      setError(t("Enter a valid email address (e.g. name@example.com)."));
      return;
    }
    setBusy(true);
    setError("");
    const result = await changeEmail(email, code);
    setBusy(false);
    if (result === "changed") {
      // The session stays valid: the server moved it to the new email.
      updateProfile({ ...profile, email });
      await AsyncStorage.setItem(LAST_PROFILE_EMAIL_KEY, email);
      setDone(t("Your email has been changed."));
    } else if (result === "wrong_code") backToCode();
    else if (result === "email_taken") setError(t("This email is already used by another account."));
    else if (result === "invalid_email") setError(t("Enter a valid email address (e.g. name@example.com)."));
    else setError(t("Check your connection and try again."));
  };

  // The code expired while the form was open.
  const backToCode = () => {
    setStep("code");
    setCode("");
    setError(t("Wrong or expired code."));
  };

  const input = [styles.input, { borderColor: colors.border, color: colors.text, backgroundColor: colors.inputBackground }];

  return (
    <>
      <Stack.Screen options={{ headerShown: false, title }} />
      <KeyboardAvoidingView style={styles.flex} behavior="padding">
        <ScrollView
          style={[styles.flex, { backgroundColor: colors.screenBackground }]}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <BackHeader title={title} onBack={() => router.back()} backLabel={t("Go back")} />

          <View style={styles.body}>
            <View style={[styles.icon, { backgroundColor: colors.primaryLight }]}>
              <Feather name={step === "form" ? (isEmail ? "mail" : "lock") : "shield"} size={28} color={colors.text} />
            </View>

            {step === "send" ? (
              <>
                <Text style={[heading(20), styles.center, { color: colors.text }]} accessibilityRole="header">
                  {t("Check it's you")}
                </Text>
                <Text style={[styles.text, { color: colors.secondaryText }]}>
                  {t("We will send a 6-digit code to {email}.", { email: masked })}
                </Text>
                <Button label={t("Send code")} icon="send" onPress={sendCode} loading={busy} />
              </>
            ) : null}

            {step === "code" ? (
              <>
                <Text style={[heading(20), styles.center, { color: colors.text }]} accessibilityRole="header">
                  {t("Enter the code")}
                </Text>
                <Text style={[styles.text, { color: colors.secondaryText }]}>
                  {t("We sent a 6-digit code to {email}. It expires in 10 minutes.", { email: masked })}
                </Text>
                <TextInput
                  style={[input, styles.codeInput]}
                  value={code}
                  onChangeText={(text) => setCode(text.replace(/\D/g, ""))}
                  placeholder="000000"
                  placeholderTextColor={colors.placeholderText}
                  keyboardType="number-pad"
                  maxLength={6}
                  autoFocus
                  autoComplete="one-time-code"
                  textContentType="oneTimeCode"
                  accessibilityLabel={t("Code from the email")}
                />
                <Button label={t("Continue")} onPress={checkCode} loading={busy} disabled={code.length !== 6} />
                <Button
                  label={secondsLeft > 0 ? t("Resend code in {seconds} s", { seconds: secondsLeft }) : t("Resend code")}
                  variant="ghost"
                  onPress={sendCode}
                  disabled={busy || secondsLeft > 0}
                />
              </>
            ) : null}

            {step === "form" && !isEmail ? (
              <>
                <Text style={[heading(20), styles.center, { color: colors.text }]} accessibilityRole="header">
                  {t("New password")}
                </Text>
                <View>
                  <TextInput
                    style={[input, styles.passwordInput]}
                    value={newPassword}
                    onChangeText={setNewPassword}
                    placeholder={t("New password")}
                    placeholderTextColor={colors.placeholderText}
                    secureTextEntry={!showPassword}
                    autoCapitalize="none"
                    autoComplete="new-password"
                    textContentType="newPassword"
                    autoFocus
                    accessibilityLabel={t("New password")}
                  />
                  <Pressable
                    style={styles.eye}
                    onPress={() => setShowPassword((v) => !v)}
                    accessibilityRole="button"
                    accessibilityLabel={showPassword ? t("Hide password") : t("Show password")}
                  >
                    <Feather name={showPassword ? "eye-off" : "eye"} size={20} color={colors.secondaryText} />
                  </Pressable>
                </View>
                <TextInput
                  style={input}
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  placeholder={t("Confirm new password")}
                  placeholderTextColor={colors.placeholderText}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  autoComplete="new-password"
                  textContentType="newPassword"
                  accessibilityLabel={t("Confirm new password")}
                />
                <Text style={[styles.hint, { color: colors.secondaryText }]}>{t("At least 8 characters.")}</Text>
                <Button label={t("Save new password")} onPress={savePassword} loading={busy} />
              </>
            ) : null}

            {step === "form" && isEmail ? (
              <>
                <Text style={[heading(20), styles.center, { color: colors.text }]} accessibilityRole="header">
                  {t("New email")}
                </Text>
                <TextInput
                  style={input}
                  value={newEmail}
                  onChangeText={setNewEmail}
                  placeholder={t("New email")}
                  placeholderTextColor={colors.placeholderText}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoComplete="email"
                  autoFocus
                  accessibilityLabel={t("New email")}
                />
                <Button label={t("Save new email")} onPress={saveEmail} loading={busy} />
              </>
            ) : null}

            {error ? (
              <Text style={[styles.error, { color: colors.dangerText }]} accessibilityRole="alert">
                {error}
              </Text>
            ) : null}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <Sheet visible={done !== ""} onClose={() => router.back()} icon="check" tone="success" title={title} message={done}>
        <Button label={t("OK")} onPress={() => router.back()} style={styles.flex} />
      </Sheet>
    </>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { paddingBottom: 120 }, // scroll room above the keyboard
  body: { paddingHorizontal: 20, gap: 14 },
  icon: { width: 64, height: 64, borderRadius: 32, alignItems: "center", justifyContent: "center", alignSelf: "center", marginTop: 8 },
  center: { textAlign: "center" },
  text: { fontSize: 15, lineHeight: 22, textAlign: "center" },
  input: { minHeight: 50, borderWidth: 1.5, borderRadius: Radius.md, paddingHorizontal: 14, fontSize: 15 },
  codeInput: { fontSize: 28, letterSpacing: 10, textAlign: "center", fontWeight: "700", minHeight: 64 },
  passwordInput: { paddingRight: 48 },
  eye: { position: "absolute", right: 0, top: 0, bottom: 0, width: 48, alignItems: "center", justifyContent: "center" },
  hint: { fontSize: 13, marginTop: -6 },
  error: { fontSize: 14, textAlign: "center", fontWeight: "600" },
});
