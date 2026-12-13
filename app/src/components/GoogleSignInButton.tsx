import { GoogleSignin, isErrorWithCode, statusCodes } from "@react-native-google-signin/google-signin";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import { Platform, StyleProp, ViewStyle } from "react-native";

import { Button } from "@/components/ui";
import { useLanguage } from "@/contexts/language-context";
import { useProfile } from "@/contexts/profile-context";

// The Web OAuth client ID from Google Cloud Console, set in .env (also in api/google_login.php).
// Native sign-in asks Google for an ID token issued to this client: that is what the server checks.
// The Android client (package name + SHA-1) must exist too, but the app never sends its ID.
const WEB_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
if (WEB_CLIENT_ID && Platform.OS !== "web") GoogleSignin.configure({ webClientId: WEB_CLIENT_ID });

type Props = { onError: (message: string) => void; style?: StyleProp<ViewStyle> };

// "Continue with Google" on the login screen: logs in, or creates the account on first use.
// Uses the phone's Google account picker: Google blocks browser redirects to the app for new Android clients.
// shortcut: hidden on web, which would need Google's web sign-in; add it if the web app needs Google.
// Needs a native build (npx expo run:android): not available in Expo Go.
export function GoogleSignInButton(props: Props) {
  return WEB_CLIENT_ID && Platform.OS !== "web" ? <GoogleButton {...props} /> : null;
}

function GoogleButton({ onError, style }: Props) {
  const { t } = useLanguage();
  const { connectWithProvider } = useProfile();
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const signIn = async () => {
    onError("");
    setLoading(true);
    try {
      await GoogleSignin.hasPlayServices();
      // Forget the last pick so the account chooser shows every time (shared phones, switching accounts).
      await GoogleSignin.signOut();
      const response = await GoogleSignin.signIn();
      if (response.type !== "success") return; // the user closed the account chooser
      const idToken = response.data.idToken;
      if (!idToken) {
        onError(t("Google sign-in failed. Try again."));
        return;
      }
      const result = await connectWithProvider({ file: "google_login.php", body: { idToken } });
      if (!result) onError(t("Google sign-in failed. Try again."));
      // New account: the form opens with Google's name and email, the user fills in the rest.
      else if (result === "needs_setup") router.push("/profile-setup");
    } catch (error) {
      // A second tap while the chooser is open is not an error worth showing.
      if (isErrorWithCode(error) && error.code === statusCodes.IN_PROGRESS) return;
      onError(
        isErrorWithCode(error)
          ? t("Google sign-in failed. Try again.")
          : t("Connection failed. Check your connection and try again."),
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button
      label={t("Continue with Google")}
      variant="secondary"
      onPress={signIn}
      loading={loading}
      style={style}
    />
  );
}
