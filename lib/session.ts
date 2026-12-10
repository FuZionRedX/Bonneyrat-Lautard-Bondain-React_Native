// Where the login token is kept between launches: the Keychain (iOS) / Keystore (Android)
// through expo-secure-store, localStorage on web (SecureStore does not exist there).
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

const KEY = "session_token";

export async function loadToken(): Promise<string | null> {
  if (Platform.OS === "web") return globalThis.localStorage?.getItem(KEY) ?? null;
  return SecureStore.getItemAsync(KEY);
}

export async function storeToken(token: string | null): Promise<void> {
  if (Platform.OS === "web") {
    if (token) globalThis.localStorage?.setItem(KEY, token);
    else globalThis.localStorage?.removeItem(KEY);
    return;
  }
  if (token) await SecureStore.setItemAsync(KEY, token);
  else await SecureStore.deleteItemAsync(KEY);
}
