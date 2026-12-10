import { CALORIE_SPLIT, CATEGORY_ORDER, toLocalDateKey } from "@/constants/meals";
import { useLanguage } from "@/contexts/language-context";
import { useProfile } from "@/contexts/profile-context";
import { fetchRecipes, getMealHistory, MealHistoryEntry, MealsByCategory, saveMealHistory } from "@/lib/api";
import { getNutrition } from "@/lib/nutrition";
import React, {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { AppState } from "react-native";

interface MealIngredient {
  name: string;
  quantity: string;
  calories: number;
}

export interface Meal {
  id: number;
  name: string;
  category: "breakfast" | "lunch" | "dinner" | "snack";
  totalCalories: number;
  // Photo URL of a FatSecret recipe; foods added by the user have none.
  image?: string | null;
  ingredients: MealIngredient[];
}

export type MealCategory = Meal["category"];

// One day's plan, saved as-is in meal_history.meal_ids: FatSecret recipe ids per category,
// plus foods the user typed in themselves (negative ids, no ingredients)
// and the grocery ingredients ticked for that day (lowercase names).
// FatSecret only allows storing recipe ids, so names and calories are fetched again (see `known`).
export interface PlanSelection extends Partial<Record<MealCategory, number[]>> {
  custom?: Meal[];
  checked?: string[];
}

// Recipes loaded so far, keyed "category:id".
type KnownMeals = Record<string, Meal>;
const mealKey = (category: MealCategory, id: number) => `${category}:${id}`;

// Every meal of a plan, recipes and custom foods, in category order.
// Recipes not loaded yet are left out.
export function planMeals(plan: PlanSelection, known: KnownMeals): Meal[] {
  return CATEGORY_ORDER.flatMap((category) => [
    ...(plan[category] ?? []).flatMap((id) => known[mealKey(category, id)] ?? []),
    ...(plan.custom ?? []).filter((meal) => meal.category === category),
  ]);
}

interface MealPlanContextValue {
  selectedByCategory: PlanSelection;
  setSelectedByCategory: React.Dispatch<React.SetStateAction<PlanSelection>>;
  selectedMeals: Meal[];
  // Adds a food the user typed or scanned to the plan of planDate.
  addCustomFood: (name: string, category: MealCategory, kcal: number) => void;
  // Day being planned, "YYYY-MM-DD" (local). Defaults to today.
  planDate: string;
  setPlanDate: (date: string) => void;
  // The plan of planDate could not be loaded: changes are not saved until a load succeeds.
  loadFailed: boolean;
  // The last save of planDate's plan failed; the next change or retry() sends it again.
  saveFailed: boolean;
  // Tries again what failed: loading the day and the catalogue, or saving the day.
  retry: () => void;
  // Saved plans (last 7 days and days ahead) from the last load; null if it failed or none yet.
  history: MealHistoryEntry[] | null;
  // Each category's share of the daily calorie target; null when the profile has no target.
  categoryTargets: Record<MealCategory, number> | null;
  // FatSecret recipes to choose from, under each category's calorie target; null until loaded.
  catalogue: MealsByCategory | null;
  // The last catalogue load failed (XAMPP off, FatSecret keys or allowed IP wrong).
  catalogueFailed: boolean;
  // Every recipe loaded so far, for planMeals.
  known: KnownMeals;
  // Loads the recipes of these plans that are not in `known` yet.
  ensureMeals: (plans: PlanSelection[]) => void;
}

const MealPlanContext = createContext<MealPlanContextValue | undefined>(
  undefined
);

export function MealPlanProvider({ children }: { children: ReactNode }) {
  const [selectedByCategory, setSelectedByCategory] = useState<PlanSelection>({});
  const [planDate, setPlanDate] = useState(() => toLocalDateKey(new Date()));
  // Bumped to retry a failed load.
  const [reloadCount, setReloadCount] = useState(0);
  // Last load result; entries is null when that load failed.
  const [loaded, setLoaded] = useState<{
    email: string;
    date: string;
    entries: MealHistoryEntry[] | null;
  } | null>(null);
  const { profile } = useProfile();
  // "email|date" whose saved plan has been loaded; saving waits for it so an empty
  // in-memory plan never overwrites the one on the server.
  const loadedFor = useRef<string | null>(null);
  const planKey = `${profile.email}|${planDate}`;

  // On login, day change or retry: load that day's plan from the server.
  useEffect(() => {
    loadedFor.current = null;
    if (!profile.email) return;
    let cancelled = false;
    const email = profile.email;
    getMealHistory(email, profile.password).then((entries) => {
      if (cancelled) return;
      setLoaded({ email, date: planDate, entries });
      if (entries === null) {
        // Offline or server down: show an empty day but keep saving off, so a partial
        // edit can't replace the plan stored on the server.
        setSelectedByCategory({});
        return;
      }
      const saved = entries.find((e) => e.saved_at.slice(0, 10) === planDate);
      loadedFor.current = `${email}|${planDate}`;
      setSelectedByCategory(saved?.meal_ids ?? {});
    });
    return () => {
      cancelled = true;
    };
  }, [profile.email, profile.password, planDate, reloadCount]);

  const loadFailed =
    !!profile.email &&
    loaded?.email === profile.email &&
    loaded.date === planDate &&
    loaded.entries === null;
  // Only the logged-in user's history, never the previous user's.
  const history =
    profile.email && loaded?.email === profile.email ? loaded.entries : null;

  const [catalogue, setCatalogue] = useState<MealsByCategory | null>(null);
  const [catalogueFailed, setCatalogueFailed] = useState(false);
  const [known, setKnown] = useState<KnownMeals>({});
  // Recipe names come translated to the app language: a language change reloads them all.
  const { language } = useLanguage();
  // "language|category:id" of recipes loaded or being loaded, so none is fetched twice.
  const requested = useRef(new Set<string>());
  const remember = useCallback((lists: MealsByCategory) => {
    const meals = Object.values(lists).flat();
    for (const meal of meals) requested.current.add(`${language}|${mealKey(meal.category, meal.id)}`);
    setKnown((prev) => {
      const next = { ...prev };
      for (const meal of meals) next[mealKey(meal.category, meal.id)] = meal;
      return next;
    });
  }, [language]);

  const { dailyTarget } = getNutrition(profile);
  const categoryTargets = useMemo(
    () =>
      dailyTarget === null
        ? null
        : (Object.fromEntries(
            CATEGORY_ORDER.map((c) => [c, Math.round(dailyTarget * CALORIE_SPLIT[c])]),
          ) as Record<MealCategory, number>),
    [dailyTarget],
  );

  // Recipes under each category's target (0 = no limit without a target).
  useEffect(() => {
    let cancelled = false;
    const targets = categoryTargets ?? { breakfast: 0, lunch: 0, dinner: 0, snack: 0 };
    fetchRecipes({ targets }, language).then((lists) => {
      if (cancelled) return;
      setCatalogueFailed(lists === null);
      if (lists) {
        setCatalogue(lists);
        remember(lists);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [categoryTargets, reloadCount, remember, language]);

  const ensureMeals = useCallback((plans: PlanSelection[]) => {
    const missing: Partial<Record<MealCategory, number[]>> = {};
    const keys: string[] = [];
    for (const plan of plans) {
      for (const category of CATEGORY_ORDER) {
        for (const id of plan[category] ?? []) {
          const key = `${language}|${mealKey(category, id)}`;
          if (requested.current.has(key)) continue;
          requested.current.add(key);
          keys.push(key);
          (missing[category] ??= []).push(id);
        }
      }
    }
    if (keys.length === 0) return;
    fetchRecipes({ ids: missing }, language).then((lists) => {
      if (lists) remember(lists);
      // Failed: allow the next call to try these ids again.
      else for (const key of keys) requested.current.delete(key);
    });
  }, [remember, language]);

  useEffect(() => {
    ensureMeals([selectedByCategory, ...(history ?? []).map((e) => e.meal_ids)]);
  }, [ensureMeals, selectedByCategory, history]);

  // Back on screen: the app may have slept past midnight, so never keep editing a past
  // day (only today and later can be picked), and retry a load that failed.
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      if (state !== "active") return;
      const today = toLocalDateKey(new Date());
      setPlanDate((date) => (date < today ? today : date));
      if (loadFailed || catalogueFailed) setReloadCount((n) => n + 1);
    });
    return () => subscription.remove();
  }, [loadFailed, catalogueFailed]);

  // Every change to the plan is saved as that day's row (an empty plan deletes it).
  // The date is the device's local day, not the DB server's NOW().
  // shortcut: one request per change, no debounce or ordering; fine for a few taps, queue the saves if they start to race.
  // saveTry is bumped by retry() to send the same plan again after a failed save.
  const [saveTry, setSaveTry] = useState(0);
  const [saveFailed, setSaveFailed] = useState(false);
  useEffect(() => {
    if (!profile.email || loadedFor.current !== planKey) return;
    let latest = true; // only the newest save may set saveFailed
    saveMealHistory(profile.email, profile.password, selectedByCategory, planDate).then((ok) => {
      if (latest) setSaveFailed(!ok);
    });
    return () => {
      latest = false;
    };
  }, [selectedByCategory, profile.email, profile.password, planDate, planKey, saveTry]);

  // Retry button: reload what failed to load, and send again a plan that failed to save.
  const retry = useCallback(() => {
    if (loadFailed || catalogueFailed) setReloadCount((n) => n + 1);
    if (saveFailed) setSaveTry((n) => n + 1);
  }, [loadFailed, catalogueFailed, saveFailed]);

  const selectedMeals = useMemo(() => planMeals(selectedByCategory, known), [selectedByCategory, known]);

  const addCustomFood = useCallback((name: string, category: MealCategory, kcal: number) => {
    // Negative ids never clash with FatSecret's positive ones.
    const food: Meal = { id: -Date.now(), name, category, totalCalories: kcal, ingredients: [] };
    setSelectedByCategory((prev) => ({ ...prev, custom: [...(prev.custom ?? []), food] }));
  }, []);

  const value = useMemo(
    () => ({
      selectedByCategory,
      setSelectedByCategory,
      selectedMeals,
      addCustomFood,
      planDate,
      setPlanDate,
      loadFailed,
      history,
      categoryTargets,
      catalogue,
      catalogueFailed,
      known,
      ensureMeals,
      saveFailed,
      retry,
    }),
    [selectedByCategory, selectedMeals, addCustomFood, planDate, loadFailed, history, categoryTargets, catalogue, catalogueFailed, known, ensureMeals, saveFailed, retry]
  );

  return (
    <MealPlanContext.Provider value={value}>
      {children}
    </MealPlanContext.Provider>
  );
}

export function useMealPlan() {
  const context = useContext(MealPlanContext);
  if (!context) {
    throw new Error("useMealPlan must be used within a MealPlanProvider");
  }
  return context;
}
