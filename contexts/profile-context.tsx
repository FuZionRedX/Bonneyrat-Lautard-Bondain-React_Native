import { loginProfile, logoutSession, restoreProfile, setAuthToken } from "@/lib/api";
import { loadToken, storeToken } from "@/lib/session";
import type { Language } from "@/lib/translations";
import React, {
    createContext,
    ReactNode,
    useContext,
    useEffect,
    useMemo,
    useState,
} from "react";

export interface ProfileData {
  email: string;
  // Only filled in the sign-up form: once logged in, requests carry the session token instead.
  password: string;
  fullName: string;
  age: string;
  gender: string;
  height: string;
  weight: string;
  goal: string;
  darkMode: boolean;
  // null until the user picks one: the app then keeps the device language.
  language: Language | null;
}

const defaultProfile: ProfileData = {
  email: "",
  password: "",
  fullName: "",
  age: "",
  gender: "",
  height: "",
  weight: "",
  goal: "",
  darkMode: false,
  language: null,
};

interface ProfileContextValue {
  profile: ProfileData;
  hasProcessedInput: boolean;
  // True while the saved session is checked at launch: neither logged in nor out yet.
  restoring: boolean;
  updateProfile: (nextProfile: ProfileData) => void;
  // After sign-up: keep the new account's session.
  startSession: (token: string, profile: ProfileData) => void;
  connectProfileByEmail: (
    email: string,
    password: string,
  ) => Promise<"connected" | "not_found" | "wrong_password">;
  logout: () => void;
}

const ProfileContext = createContext<ProfileContextValue | undefined>(
  undefined,
);

export function ProfileProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<ProfileData>(defaultProfile);
  const [hasProcessedInput, setHasProcessedInput] = useState(false);
  const [restoring, setRestoring] = useState(true);

  // Stay logged in across launches: the token saved at login opens the same session again.
  useEffect(() => {
    (async () => {
      try {
        const token = await loadToken();
        if (!token) return;
        setAuthToken(token);
        const restored = await restoreProfile();
        if (restored) {
          setProfile({ ...restored, password: "" });
          setHasProcessedInput(true);
        } else {
          // Expired or ended elsewhere: back to the login form.
          setAuthToken(null);
          await storeToken(null);
        }
      } catch {
        // Server unreachable: the token stays saved, so the next launch tries again.
      } finally {
        setRestoring(false);
      }
    })();
  }, []);

  const value = useMemo(
    () => ({
      profile,
      hasProcessedInput,
      restoring,
      updateProfile: (nextProfile: ProfileData) => {
        setProfile(nextProfile);
        setHasProcessedInput(true);
      },
      startSession: (token: string, nextProfile: ProfileData) => {
        setAuthToken(token);
        storeToken(token);
        setProfile({ ...nextProfile, password: "" });
        setHasProcessedInput(true);
      },
      connectProfileByEmail: async (email: string, password: string) => {
        const result = await loginProfile(email, password);

        if (result.status !== "connected") {
          return result.status;
        }

        setAuthToken(result.token);
        await storeToken(result.token);
        setProfile({ ...result.profile, password: "" });
        setHasProcessedInput(true);
        return "connected" as const;
      },
      logout: () => {
        logoutSession();
        storeToken(null);
        setProfile(defaultProfile);
        setHasProcessedInput(false);
      },
    }),
    [hasProcessedInput, profile, restoring],
  );

  return (
    <ProfileContext.Provider value={value}>{children}</ProfileContext.Provider>
  );
}

export function useProfile() {
  const context = useContext(ProfileContext);

  if (!context) {
    throw new Error("useProfile must be used within a ProfileProvider");
  }

  return context;
}

// Same check on login and sign-up.
export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function getProfileInitials(fullName: string) {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);

  // "NA" (Not Available) is the placeholder shown in the avatar when no name is set
  if (parts.length === 0) {
    return "NA";
  }

  return parts
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function maskPassword(password: string) {
  if (!password) {
    return "Not set";
  }

  return "•".repeat(password.length);
}
