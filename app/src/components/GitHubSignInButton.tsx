import { makeRedirectUri, useAuthRequest } from "expo-auth-session";
import { useRouter } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import { Platform, StyleProp, ViewStyle } from "react-native";

import { Button } from "@/components/ui";
import { useLanguage } from "@/contexts/language-context";
import { useProfile } from "@/contexts/profile-context";

// OAuth App from github.com/settings/developers, set in .env (same value as api/github_keys.php).
const CLIENT_ID = process.env.EXPO_PUBLIC_GITHUB_CLIENT_ID;
const DISCOVERY = {
  authorizationEndpoint: "https://github.com/login/oauth/authorize",
  tokenEndpoint: "https://github.com/login/oauth/access_token",
};
// Must match the OAuth App's callback URL.
const REDIRECT_URI = makeRedirectUri({ scheme: "vitalsync", path: "redirect" });

type Props = { onError: (message: string) => void; style?: StyleProp<ViewStyle> };

// "Continue with GitHub" on the login screen: logs in, or creates the account on first use.
// Hidden until the client ID is set.
// shortcut: hidden on web, as a GitHub OAuth App has one callback URL (the app's); add a second OAuth App for web if needed.
// Needs a development build on a phone (npx expo run:android): Expo Go cannot receive GitHub's redirect.
export function GitHubSignInButton(props: Props) {
  return CLIENT_ID && Platform.OS !== "web" ? <GitHubButton clientId={CLIENT_ID} {...props} /> : null;
}

function GitHubButton({ clientId, onError, style }: Props & { clientId: string }) {
  const { t } = useLanguage();
  const { connectWithProvider } = useProfile();
  const router = useRouter();
  // PKCE is on by default: the server sends request.codeVerifier with the code to GitHub.
  const [request, response, promptAsync] = useAuthRequest(
    { clientId, scopes: ["read:user", "user:email"], redirectUri: REDIRECT_URI },
    DISCOVERY,
  );
  // The last GitHub answer the server has finished with: until then the button spins.
  const [finished, setFinished] = useState<typeof response>(null);
  const loading = response?.type === "success" && finished !== response;
  // The effect also re-runs when the context changes: each GitHub answer is used once.
  const handled = useRef<typeof response>(null);

  useEffect(() => {
    if (!response || response === handled.current) return;
    handled.current = response;
    if (response.type === "error") onError(t("GitHub sign-in failed. Try again."));
    if (response.type !== "success" || !request?.codeVerifier) return; // "cancel" / "dismiss": the user closed the window

    connectWithProvider({
      file: "github_login.php",
      body: { code: response.params.code ?? "", codeVerifier: request.codeVerifier, redirectUri: REDIRECT_URI },
    })
      .then((result) => {
        if (!result) onError(t("GitHub sign-in failed. Try again."));
        // New account: the form opens with GitHub's name and email, the user fills in the rest.
        else if (result === "needs_setup") router.push("/profile-setup");
      })
      .catch(() => onError(t("Connection failed. Check your connection and try again.")))
      .finally(() => setFinished(response));
  }, [response, request, connectWithProvider, onError, t, router]);

  return (
    <Button
      label={t("Continue with GitHub")}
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
