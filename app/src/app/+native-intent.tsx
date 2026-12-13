// GitHub's OAuth redirect (vitalsync:///redirect?code=...) is read by expo-auth-session, not a screen:
// keep the router on the profile tab, where the GitHub button waits for it.
export function redirectSystemPath({ path }: { path: string; initial: boolean }) {
  return /^(?:vitalsync:)?\/*redirect(?:[?#]|$)/.test(path) ? "/profile" : path;
}
