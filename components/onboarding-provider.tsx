"use client";

import { useState, useSyncExternalStore, type ReactNode } from "react";
import { useAppPathname } from "@/components/app-navigation";
import { DesktopOnboarding } from "@/components/desktop-onboarding";
import { OnboardingContext } from "@/components/onboarding-context";
import { useStandalonePwa } from "@/components/pwa-install-button";
import { PwaOnboarding } from "@/components/pwa-onboarding";
import { authClient } from "@/lib/auth-client";
import { useStore } from "@/lib/store";
import { useStoreHydrated } from "@/lib/use-store-hydrated";
import {
  completeOnboarding,
  hasCompletedOnboarding,
  subscribeToOnboarding,
  type OnboardingTour,
} from "@/lib/onboarding";

const serverSnapshot = () => true;
const desktopQuery = "(min-width: 64rem)";

function subscribeToDesktop(listener: () => void) {
  const media = window.matchMedia(desktopQuery);
  media.addEventListener("change", listener);
  return () => media.removeEventListener("change", listener);
}

function subscribeToConnection(listener: () => void) {
  window.addEventListener("online", listener);
  window.addEventListener("offline", listener);
  return () => {
    window.removeEventListener("online", listener);
    window.removeEventListener("offline", listener);
  };
}

export function OnboardingProvider({ children }: { children: ReactNode }) {
  const pathname = useAppPathname();
  const session = authClient.useSession();
  const hydrated = useStoreHydrated();
  const savedUserId = useStore((state) => state.syncUserId);
  const hasTrainingData = useStore(
    (state) => state.workouts.length > 0 || state.exerciseLogs.length > 0,
  );
  const accountId = session.data?.user.id;
  const userId = accountId ?? savedUserId ?? "guest";
  const desktop = useSyncExternalStore(
    subscribeToDesktop,
    () => window.matchMedia(desktopQuery).matches,
    () => false,
  );
  const standalone = useStandalonePwa();
  const tour = desktop ? "desktop" : standalone ? "pwa" : null;
  const online = useSyncExternalStore(
    subscribeToConnection,
    () => navigator.onLine,
    serverSnapshot,
  );
  const completed = useSyncExternalStore(
    subscribeToOnboarding,
    () => !tour || hasCompletedOnboarding(userId, tour),
    serverSnapshot,
  );
  const [replayTour, setReplayTour] = useState<OnboardingTour | null>(null);
  const isHome = pathname === "/" || pathname === "/offline";
  const sessionReady = !online || !session.isPending;
  // Initial sync populates the workouts before assigning the store to the account.
  const profileReady = !online || !accountId || accountId === savedUserId;
  const showAutomatically =
    hydrated &&
    !completed &&
    sessionReady &&
    (desktop
      ? isHome && profileReady && !hasTrainingData
      : isHome || /^\/(w|e)\//.test(pathname));
  const Tour = desktop ? DesktopOnboarding : PwaOnboarding;

  return (
    <OnboardingContext.Provider value={hydrated && tour ? () => setReplayTour(tour) : null}>
      {tour && (replayTour === tour || showAutomatically) ? (
        <Tour
          key={userId}
          onComplete={() => {
            completeOnboarding(userId, tour);
            setReplayTour(null);
          }}
        />
      ) : (
        children
      )}
    </OnboardingContext.Provider>
  );
}
