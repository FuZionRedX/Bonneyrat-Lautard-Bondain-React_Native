import * as Google from "expo-auth-session/providers/google";
import * as WebBrowser from "expo-web-browser";
import React, { useEffect, useRef, useState } from "react";
import { Platform, StyleProp, ViewStyle } from "react-native";

import { Button } from "@/components/ui";
import { useLanguage } from "@/contexts/language-context";
import { useProfile } from "@/contexts/profile-context";

// On web, closes the Google popup and hands its result back to this page.
WebBrowser.maybeCompleteAuthSession();

// OAuth client IDs from Google Cloud Console, set in .env (same values as PHP/google_login.php).
const CLIENT_IDS = {
  webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
  androidClientId: process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID,
  iosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID,
};
const PLATFORM_CLIENT_ID = Platform.select({
  android: CLIENT_IDS.androidClientId,
  ios: CLIENT_IDS.iosClientId,
  default: CLIENT_IDS.webClientId,
});

type Props = { onError: (message: string) => void; style?: StyleProp<ViewStyle> };

// "Continue with Google" on the login screen: logs in, or creates the account on first use.
// Hidden until this platform's client ID is set: the Google hook throws without it.
// Needs a development build on a phone (npx expo run:android): Expo Go cannot receive Google's redirect.
export function GoogleSignInButton(props: Props) {
  return PLATFORM_CLIENT_ID ? <GoogleButton {...props} /> : null;
}

function GoogleButton({ onError, style }: Props) {
  const { t } = useLanguage();
  const { connectWithProvider } = useProfile();
  const [request, response, promptAsync] = Google.useIdTokenAuthRequest(CLIENT_IDS);
  // The last Google answer the server has finished with: until then the button spins.
  const [finished, setFinished] = useState<typeof response>(null);
  const loading = response?.type === "success" && finished !== response;
  // The effect also re-runs when the context changes: each Google answer is used once.
  const handled = useRef<typeof response>(null);

  useEffect(() => {
    if (!response || response === handled.current) return;
    handled.current = response;
    if (response.type === "error") onError(t("Google sign-in failed. Try again."));
    if (response.type !== "success") return; // "cancel" / "dismiss": the user closed the window

    connectWithProvider({ file: "google_login.php", body: { idToken: response.params.id_token ?? "" } })
      .then((ok) => {
        if (!ok) onError(t("Google sign-in failed. Try again."));
      })
      .catch(() => onError(t("Connection failed. Check your connection and try again.")))
      .finally(() => setFinished(response));
  }, [response, connectWithProvider, onError, t]);

  return (
    <Button
      label={t("Continue with Google")}
      variant="secondary"
      onPress={() => {
        onError("");
        promptAsync();
      }}
      disabled={!request}
      loading={loading}
      style={style}
    />
  );
}
