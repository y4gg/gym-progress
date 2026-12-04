"use client";

import { createContext, useContext } from "react";

export const OnboardingContext = createContext<(() => void) | null>(null);

export function useReplayOnboarding() {
  return useContext(OnboardingContext);
}

export type DesktopOnboardingStep =
  | "create-workout"
  | "open-workout"
  | "create-exercise"
  | "exercise-form"
  | "open-exercise"
  | "track-set";

export const DesktopOnboardingContext = createContext<{
  step: DesktopOnboardingStep;
  workoutId?: string;
  exerciseId?: string;
  onWorkoutCreated: (id: string) => void;
  onExerciseCreated: (id: string) => void;
  finish: () => void;
} | null>(null);

export function useDesktopOnboarding() {
  return useContext(DesktopOnboardingContext);
}
