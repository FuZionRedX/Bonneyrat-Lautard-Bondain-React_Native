import type { Meal, MealCategory, PlanSelection } from "@/contexts/meal-plan-context";
import type { Language } from "@/lib/translations";
import { ProfileData } from "@/contexts/profile-context";
import Constants from "expo-constants";
import { Platform } from "react-native";

// shortcut: plain http and the password sent with every request, fine for a local XAMPP demo; add HTTPS + a login token before any real deploy.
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

export const API_BASE =
  Platform.OS === "web"
    ? resolveWebApiBase()
    : process.env.EXPO_PUBLIC_API_BASE_URL ||
      (devHost ? `http://${devHost}/health_app` : NATIVE_DEFAULT_API_BASE);

export type GetProfileResponse = Omit<ProfileData, "password">;

export type LoginProfileResponse =
  | { status: "connected"; profile: GetProfileResponse }
  | { status: "not_found" }
  | { status: "wrong_password" };

export async function saveProfile(
  profile: ProfileData,
): Promise<{ success: boolean; error?: string }> {
  const res = await fetch(`${API_BASE}/save_profile.php`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(profile),
  });
  return res.json();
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

  return { status: "connected", profile: data as GetProfileResponse };
}

// POSTs JSON to a PHP file; null when the server can't be reached or answers with an error status.
async function postJson<T>(file: string, body: unknown): Promise<T | null> {
  try {
    const res = await fetch(`${API_BASE}/${file}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  }
}

export type MealsByCategory = Record<MealCategory, Meal[]>;

// FatSecret recipes through PHP/recipes.php: under each category's kcal target (0 = no limit),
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
export function getFavoriteIds(email: string, password: string): Promise<number[] | null> {
  return postJson("get_favorites.php", { email, password });
}

// The user's favourite recipes with name, kcal and photo, newest first. null = could not load.
export function getFavoriteRecipes(email: string, password: string, lang: Language): Promise<FavoriteRecipe[] | null> {
  return postJson("get_favorites.php", { email, password, details: true, lang });
}

export async function saveFavorite(email: string, password: string, recipeId: number, favorite: boolean): Promise<boolean> {
  const data = await postJson<{ success: boolean }>("save_favorite.php", { email, password, recipe_id: recipeId, favorite });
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

export async function saveMealHistory(
  email: string,
  password: string,
  mealIds: PlanSelection,
  savedAt?: string,
): Promise<boolean> {
  try {
    const payload: Record<string, unknown> = {
      email,
      password,
      meal_ids: mealIds,
    };
    if (savedAt) payload.saved_at = savedAt;
    const res = await fetch(`${API_BASE}/save_meal_history.php`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    return !!data.success;
  } catch {
    return false;
  }
}

// null = could not load (offline, server error, wrong password). Never [] on failure:
// callers must not mistake a failed load for "no saved plans".
export async function getMealHistory(
  email: string,
  password: string,
): Promise<MealHistoryEntry[] | null> {
  try {
    const res = await fetch(`${API_BASE}/get_meal_history.php`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json();
    return Array.isArray(data) ? (data as MealHistoryEntry[]) : null;
  } catch {
    return null;
  }
}

export async function deleteAccount(
  email: string,
  password: string,
): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE}/delete_account.php`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });

    const data = await res.json();
    return !!data.success;
  } catch {
    return false;
  }
}

export async function changePassword(
  email: string,
  password: string,
  newPassword: string,
): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE}/change_password.php`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password, new_password: newPassword }),
    });

    const data = await res.json();
    return !!data.success;
  } catch {
    return false;
  }
}
