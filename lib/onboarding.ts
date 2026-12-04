const completedThisVisit = new Set<string>();
const listeners = new Set<() => void>();

export type OnboardingTour = "desktop" | "pwa";

export function getOnboardingStorageKey(userId: string, tour: OnboardingTour) {
  const version = tour === "desktop" ? 2 : 1;
  return `gym-ladder-${tour}-onboarding-${version}:${userId}`;
}

export function hasCompletedOnboarding(userId: string, tour: OnboardingTour) {
  const key = getOnboardingStorageKey(userId, tour);
  if (completedThisVisit.has(key)) return true;
  try {
    return localStorage.getItem(key) === "complete";
  } catch {
    return false;
  }
}

export function completeOnboarding(userId: string, tour: OnboardingTour) {
  const key = getOnboardingStorageKey(userId, tour);
  completedThisVisit.add(key);
  try {
    localStorage.setItem(key, "complete");
  } catch {
    // Keep completion for this visit when storage is unavailable.
  }
  listeners.forEach((listener) => listener());
}

export function subscribeToOnboarding(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}
