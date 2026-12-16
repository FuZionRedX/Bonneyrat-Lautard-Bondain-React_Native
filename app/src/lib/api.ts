import type { Meal, MealCategory, PlanSelection } from "@/contexts/meal-plan-context";
import type { Language } from "@/lib/translations";
import { ProfileData } from "@/contexts/profile-context";
import Constants from "expo-constants";
import { Platform } from "react-native";

// shortcut: plain http, fine for a local XAMPP demo; add HTTPS before any real deploy (the token and password travel in clear).
const NATIVE_DEFAULT_API_BASE = "http://10.0.2.2/health_app";

// On web, the PHP backend runs on the same host but a different port than Expo's dev server.
// EXPO_PUBLIC_WEB_API_BASE_URL overrides this for staging/production deployments.
function resolveWebApiBase() {
  const envWebBase = process.env.EXPO_PUBLIC_WEB_API_BASE_URL;
  if (envWebBase && envWebBase.trim().length > 0) {
    return envWebBase;
  }

  if (typeof window !== "undefined" && window.location?.hostname) {
    // Expo web runs on a different port than Apache/PHP; use same host on default web port.
    return `${window.location.protocol}//${window.location.hostname}/health_app`;
  }

  return "/health_app";
}

// In dev, hostUri is "<PC IP>:8081" (the Metro server the phone already reached), and XAMPP runs on that same PC.
const devHost = Constants.expoConfig?.hostUri?.split(":")[0];

const API_BASE =
  Platform.OS === "web"
    ? resolveWebApiBase()
    : process.env.EXPO_PUBLIC_API_BASE_URL ||
      (devHost ? `http://${devHost}/health_app` : NATIVE_DEFAULT_API_BASE);

// consentAt: when the user agreed to the use of their health data; null = never asked (older accounts).
type GetProfileResponse = Omit<ProfileData, "password"> & { consentAt: string | null };

type LoginProfileResponse =
  | { status: "connected"; profile: GetProfileResponse; token: string }
  | { status: "not_found" }
  | { status: "wrong_password" };

// The session token sent with every request; set at login, sign-up and app launch (ProfileProvider).
let authToken: string | null = null;
export function setAuthToken(token: string | null) {
  authToken = token;
}

function headers() {
  return {
    "Content-Type": "application/json",
    ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
  };
}

// Sign-up (no session yet: returns a token) or update of the logged-in account.
// consent: the sign-up checkbox for health data; the server refuses a new account without it.
export async function saveProfile(
  profile: ProfileData,
  consent = false,
): Promise<{ success: boolean; error?: string; token?: string | null }> {
  const res = await fetch(`${API_BASE}/save_profile.php`, {
    method: "POST",
    headers: headers(),
    body: JSON.stringify({ ...profile, consent }),
  });
  // 409 carries { error: "email_taken" } for the form to show.
  if (!res.ok && res.status !== 409) throw new Error(`save_profile.php: HTTP ${res.status}`);
  return res.json();
}

// The profile of the saved session (app launch). null = the session expired or was ended;
// throws when the server cannot be reached, so a network error does not log the user out.
export async function restoreProfile(): Promise<GetProfileResponse | null> {
  const res = await fetch(`${API_BASE}/get_profile.php`, { method: "POST", headers: headers(), body: "{}" });
  if (res.status === 401) return null;
  if (!res.ok) throw new Error(`get_profile.php: HTTP ${res.status}`);
  const data = await res.json();
  if (data.error === "not_found") return null;
  if (data.error) throw new Error(data.error);
  const { token: _token, ...profile } = data;
  return profile as GetProfileResponse;
}

// Forgets the token now and ends its session on the server. Errors are ignored.
export async function logoutSession(): Promise<void> {
  const token = authToken;
  authToken = null;
  if (!token) return;
  try {
    await fetch(`${API_BASE}/logout.php`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: "{}",
    });
  } catch {
    // Offline: the session expires on its own after 30 days without use.
  }
}

export async function loginProfile(
  email: string,
  password: string,
): Promise<LoginProfileResponse> {
  const res = await fetch(`${API_BASE}/get_profile.php`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok) throw new Error(`get_profile.php: HTTP ${res.status}`);

  const data = await res.json();

  if (data.error === "not_found") {
    return { status: "not_found" };
  }

  if (data.error === "wrong_password") {
    return { status: "wrong_password" };
  }

  if (data.error) {
    throw new Error(data.error);
  }

  const { token, ...profile } = data;
  return { status: "connected", profile: profile as GetProfileResponse, token };
}

// Sign-in endpoints of the providers; each takes what its provider gave the app.
export type ProviderLogin =
  | { file: "google_login.php"; body: { idToken: string } }
  | { file: "github_login.php"; body: { code: string; codeVerifier: string; redirectUri: string } };

// Exchanges what Google or GitHub gave the app for a session token; null when the server rejects it.
// Throws when the server cannot be reached.
export async function providerLogin({ file, body }: ProviderLogin): Promise<string | null> {
  const res = await fetch(`${API_BASE}/${file}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (res.status === 401) return null;
  if (!res.ok) throw new Error(`${file}: HTTP ${res.status}`);
  const data = await res.json();
  return data.success ? data.token : null;
}

// POSTs JSON to a PHP file; null when the server can't be reached or answers with an error status.
async function postJson<T>(file: string, body: unknown): Promise<T | null> {
  try {
    const res = await fetch(`${API_BASE}/${file}`, {
      method: "POST",
      headers: headers(),
      body: JSON.stringify(body),
    });
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  }
}

export type MealsByCategory = Record<MealCategory, Meal[]>;

// FatSecret recipes through api/recipes.php: under each category's kcal target (0 = no limit),
// or the recipes of saved plans by id. Names come machine-translated to `lang`.
// null = PHP or FatSecret could not be reached.
export function fetchRecipes(
  query: { targets: Record<MealCategory, number> } | { ids: Partial<Record<MealCategory, number[]>> },
  lang: Language,
): Promise<MealsByCategory | null> {
  return postJson("recipes.php", { ...query, lang });
}

// A favourite recipe: a FatSecret recipe that belongs to no meal category.
export type FavoriteRecipe = Omit<Meal, "category">;

// The user's favourite recipe ids, newest first. null = could not load.
export function getFavoriteIds(): Promise<number[] | null> {
  return postJson("get_favorites.php", {});
}

// The user's favourite recipes with name, kcal and photo, newest first. null = could not load.
export function getFavoriteRecipes(lang: Language): Promise<FavoriteRecipe[] | null> {
  return postJson("get_favorites.php", { details: true, lang });
}

export async function saveFavorite(recipeId: number, favorite: boolean): Promise<boolean> {
  const data = await postJson<{ success: boolean }>("save_favorite.php", { recipe_id: recipeId, favorite });
  return !!data?.success;
}

// One FatSecret recipe with how to cook it (the recipe page).
export interface RecipeDetail extends Omit<Meal, "category"> {
  directions: string[];
  prepMinutes: number | null;
  cookMinutes: number | null;
  servings: number | null;
}

// null = PHP or FatSecret could not be reached, or no such recipe.
// Text (name, ingredients, steps) comes machine-translated to `lang`, units in metric.
export function fetchRecipeDetail(id: number, lang: Language): Promise<RecipeDetail | null> {
  return postJson("recipes.php", { detail: id, lang });
}

export interface MealHistoryEntry {
  meal_ids: PlanSelection;
  saved_at: string;
}

// savedAt: the plan's local day, "YYYY-MM-DD".
export async function saveMealHistory(mealIds: PlanSelection, savedAt: string): Promise<boolean> {
  const data = await postJson<{ success: boolean }>("save_meal_history.php", { meal_ids: mealIds, saved_at: savedAt });
  return !!data?.success;
}

// null = could not load (offline, server error, session expired). Never [] on failure:
// callers must not mistake a failed load for "no saved plans".
export async function getMealHistory(): Promise<MealHistoryEntry[] | null> {
  const data = await postJson<MealHistoryEntry[]>("get_meal_history.php", {});
  return Array.isArray(data) ? data : null;
}

export async function deleteAccount(): Promise<boolean> {
  const data = await postJson<{ success: boolean }>("delete_account.php", {});
  return !!data?.success;
}

// Emails a 6-digit code to the account's address; changePassword and changeEmail need it.
// too_soon: the last code was sent less than a minute ago. null = the server could not be reached.
export async function requestCode(): Promise<"sent" | "mail_failed" | "too_soon" | null> {
  return accountRequest("send_code.php", {}, "sent", ["mail_failed", "too_soon"]);
}

// Checks the emailed code without using it up, before the form is shown.
export async function verifyCode(code: string): Promise<"ok" | "wrong_code" | null> {
  return accountRequest("verify_code.php", { code }, "ok", ["wrong_code"]);
}

// code: the one from the email; it replaces the current password. Other devices are logged out.
export async function changePassword(
  newPassword: string,
  code: string,
): Promise<"changed" | "weak_password" | "wrong_code" | null> {
  return accountRequest("change_password.php", { new_password: newPassword, code }, "changed", [
    "weak_password",
    "wrong_code",
  ]);
}

// For account changes whose error responses (401, 409...) carry an error the form shows.
async function accountRequest<S extends string, E extends string>(
  file: string,
  body: unknown,
  success: S,
  errors: E[],
): Promise<S | E | null> {
  try {
    const res = await fetch(`${API_BASE}/${file}`, { method: "POST", headers: headers(), body: JSON.stringify(body) });
    const data = await res.json();
    if (data.success) return success;
    return errors.includes(data.error) ? data.error : null;
  } catch {
    return null;
  }
}

// Everything stored about the user, as pretty JSON text (GDPR access and portability). null = could not load.
export async function exportMyData(): Promise<string | null> {
  try {
    const res = await fetch(`${API_BASE}/export.php`, { method: "POST", headers: headers(), body: "{}" });
    return res.ok ? await res.text() : null;
  } catch {
    return null;
  }
}

// code: the one emailed to the current address. null = the server could not be reached.
export async function changeEmail(
  newEmail: string,
  code: string,
): Promise<"changed" | "email_taken" | "invalid_email" | "wrong_code" | null> {
  return accountRequest("change_email.php", { new_email: newEmail, code }, "changed", [
    "email_taken",
    "invalid_email",
    "wrong_code",
  ]);
}

// Records the consent of a logged-in user who signed up before the consent checkbox existed.
export async function giveConsent(): Promise<boolean> {
  const data = await postJson<{ success: boolean }>("consent.php", {});
  return !!data?.success;
}
