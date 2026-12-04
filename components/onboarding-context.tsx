"use client";

import { createContext, useContext } from "react";

export const OnboardingContext = createContext<(() => void) | null>(null);

export function useReplayOnboarding() {
  return useContext(OnboardingContext);
}
