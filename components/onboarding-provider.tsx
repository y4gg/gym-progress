"use client";

import { useState, useSyncExternalStore, type ReactNode } from "react";
import { useAppPathname, useAppRouter } from "@/components/app-navigation";
import { DesktopOnboarding } from "@/components/desktop-onboarding";
import {
  DesktopOnboardingContext,
  OnboardingContext,
  type DesktopOnboardingStep,
} from "@/components/onboarding-context";
import { useStandalonePwa } from "@/components/pwa-install-button";
import { PwaOnboarding } from "@/components/pwa-onboarding";
import { authClient } from "@/lib/auth-client";
import { useStore } from "@/lib/store";
import { useStoreHydrated } from "@/lib/use-store-hydrated";
import {
  completeOnboarding,
  hasCompletedOnboarding,
  subscribeToOnboarding,
} from "@/lib/onboarding";

const serverSnapshot = () => true;
const desktopQuery = "(min-width: 64rem)";

type DesktopRun = { userId: string; workoutId?: string; exerciseId?: string };

function getDesktopStep(
  pathname: string,
  workoutId?: string,
  exerciseId?: string,
): DesktopOnboardingStep | null {
  if (pathname === "/" || pathname === "/offline") {
    return workoutId ? "open-workout" : "create-workout";
  }
  if (!workoutId) return null;
  if (pathname === `/w/${workoutId}`) return exerciseId ? "open-exercise" : "create-exercise";
  if (pathname === `/w/${workoutId}/create`) return "exercise-form";
  if (exerciseId && pathname === `/e/${exerciseId}`) return "track-set";
  return null;
}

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
  const router = useAppRouter();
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
  const [replayPwa, setReplayPwa] = useState(false);
  const [desktopRun, setDesktopRun] = useState<DesktopRun | null>(null);
  const currentRun = desktopRun?.userId === userId ? desktopRun : null;
  const workout = useStore((state) =>
    currentRun?.workoutId ? state.getWorkoutById(currentRun.workoutId) : undefined,
  );
  const exercise = workout?.exercises.find(({ id }) => id === currentRun?.exerciseId);
  const isHome = pathname === "/" || pathname === "/offline";
  const sessionReady = !online || !session.isPending;
  // Initial sync populates the workouts before assigning the store to the account.
  const profileReady = !online || !accountId || accountId === savedUserId;
  const showAutomatically = hydrated && !completed && sessionReady;
  const startDesktop = showAutomatically && isHome && profileReady && !hasTrainingData;
  const step = desktop && (currentRun || startDesktop)
    ? getDesktopStep(pathname, workout?.id, exercise?.id)
    : null;
  const showPwa = tour === "pwa" &&
    (replayPwa || (showAutomatically && (isHome || /^\/(w|e)\//.test(pathname))));

  function replay() {
    if (desktop) {
      setDesktopRun({ userId });
      if (!isHome) router.push("/");
    } else {
      setReplayPwa(true);
    }
  }

  function finishDesktop() {
    completeOnboarding(userId, "desktop");
    setDesktopRun(null);
  }

  const desktopGuide = step ? {
    step,
    workoutId: workout?.id,
    exerciseId: exercise?.id,
    onWorkoutCreated: (id: string) => setDesktopRun({ userId, workoutId: id }),
    onExerciseCreated: (id: string) => setDesktopRun({ userId, workoutId: workout?.id, exerciseId: id }),
    finish: finishDesktop,
  } : null;

  return (
    <OnboardingContext.Provider value={hydrated && tour ? replay : null}>
      {showPwa ? (
        <PwaOnboarding
          key={userId}
          onComplete={() => {
            completeOnboarding(userId, "pwa");
            setReplayPwa(false);
          }}
        />
      ) : (
        <DesktopOnboardingContext.Provider value={desktopGuide}>
          {children}
          {step && (
            <DesktopOnboarding
              key={step}
              step={step}
              loggingEnabled={exercise?.logging ?? true}
              onComplete={finishDesktop}
            />
          )}
        </DesktopOnboardingContext.Provider>
      )}
    </OnboardingContext.Provider>
  );
}
