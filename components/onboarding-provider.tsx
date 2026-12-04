"use client";

import { useState, useSyncExternalStore, type ReactNode } from "react";
import { useAppPathname } from "@/components/app-navigation";
import { OnboardingContext } from "@/components/onboarding-context";
import { Onboarding } from "@/components/onboarding";
import { authClient } from "@/lib/auth-client";
import { useStore } from "@/lib/store";
import { useStoreHydrated } from "@/lib/use-store-hydrated";
import {
  completeOnboarding,
  hasCompletedOnboarding,
  subscribeToOnboarding,
} from "@/lib/onboarding";

const serverSnapshot = () => true;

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
  const online = useSyncExternalStore(
    subscribeToConnection,
    () => navigator.onLine,
    serverSnapshot,
  );
  const completed = useSyncExternalStore(
    subscribeToOnboarding,
    () => hasCompletedOnboarding(userId),
    serverSnapshot,
  );
  const [replaying, setReplaying] = useState(false);
  // Initial sync populates the workouts before assigning the store to the account.
  const profileReady =
    !online || (!session.isPending && (!accountId || accountId === savedUserId));
  const showAutomatically =
    hydrated &&
    !completed &&
    !hasTrainingData &&
    (pathname === "/" || pathname === "/offline") &&
    profileReady;

  return (
    <OnboardingContext.Provider value={hydrated ? () => setReplaying(true) : null}>
      {replaying || showAutomatically ? (
        <Onboarding
          key={userId}
          onComplete={() => {
            completeOnboarding(userId);
            setReplaying(false);
          }}
        />
      ) : (
        children
      )}
    </OnboardingContext.Provider>
  );
}
