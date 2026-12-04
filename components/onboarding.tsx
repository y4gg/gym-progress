"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  ArrowLeft,
  Check,
  ChevronRight,
  Dumbbell,
  Hand,
  PanelLeft,
  Plus,
  TrendingUp,
  WifiOff,
} from "lucide-react";
import { Launchpad } from "@/components/launchpad";
import { AppLogo } from "@/components/app-logo";
import { Button } from "@/components/ui/button";
import { WeightUnitOptions } from "@/components/weight-unit-options";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import type { WeightUnit } from "@/lib/weight-units";

const steps = [
  {
    title: "Welcome to Gym Ladder",
    description:
      "Start tracking your training without an account.",
  },
  {
    title: "Choose your weight unit",
    description:
      "Pick the unit you use at the gym. You can change it later in Training settings.",
  },
  {
    title: "Open your menu",
    description:
      "Tap Menu to switch between workouts or open Settings. You can also swipe left on your phone.",
  },
  {
    title: "You’re all set",
    description:
      "Create a workout and add an exercise to start logging sets. Sign in any time to sync across devices.",
  },
];

const desktopMenu = {
  title: "Use the sidebar",
  description:
    "Home opens your workouts, Overview shows your progress, and Settings holds your training preferences.",
};

const features = [
  { icon: Plus, label: "Build your workout routine" },
  { icon: Dumbbell, label: "Track weights, sets, and reps" },
  { icon: TrendingUp, label: "See your progress over time" },
];

const desktopQuery = "(min-width: 1024px)";
const primaryActionClassName = "w-full font-semibold";

function subscribeToDesktop(listener: () => void) {
  const media = window.matchMedia(desktopQuery);
  media.addEventListener("change", listener);
  return () => media.removeEventListener("change", listener);
}

export function Onboarding({ onComplete }: { onComplete: () => void }) {
  const [step, setStep] = useState(0);
  const [draftUnit, setDraftUnit] = useState<WeightUnit | null>(null);
  const weightUnit = useStore((state) => state.weightUnit);
  const setWeightUnit = useStore((state) => state.setWeightUnit);
  const selectedUnit = draftUnit ?? weightUnit;
  const heading = useRef<HTMLHeadingElement>(null);
  const desktop = useSyncExternalStore(
    subscribeToDesktop,
    () => window.matchMedia(desktopQuery).matches,
    () => false,
  );
  const menuStep = step === 2;
  const lastStep = step === steps.length - 1;
  const { title, description } = menuStep && desktop ? desktopMenu : steps[step];

  useEffect(() => {
    heading.current?.focus();
  }, [step]);

  function advance() {
    if (!lastStep) {
      setStep(step + 1);
      return;
    }
    if (selectedUnit !== weightUnit) setWeightUnit(selectedUnit);
    onComplete();
  }

  return (
    <main className="gym-page gym-page-narrow flex min-h-svh flex-col gap-4 pt-[max(var(--page-gutter),env(safe-area-inset-top))] pb-[max(var(--page-gutter),env(safe-area-inset-bottom))] sm:my-auto sm:min-h-0 sm:gap-6">
      <div className="flex items-center justify-between gap-4">
        <span className="flex items-center gap-2.5 text-lg font-semibold">
          <span className="gym-icon-tile size-9">
            <AppLogo className="size-6" />
          </span>
          Gym Ladder
        </span>
        <div
          role="progressbar"
          aria-label="Onboarding progress"
          aria-valuemin={1}
          aria-valuemax={steps.length}
          aria-valuenow={step + 1}
          aria-valuetext={`Step ${step + 1} of ${steps.length}`}
          className="flex shrink-0 gap-1.5"
        >
          {steps.map(({ title }, index) => (
            <span
              key={title}
              className={cn(
                "h-1.5 w-5 rounded-full sm:w-6",
                index <= step ? "bg-primary" : "bg-foreground/20",
              )}
            />
          ))}
        </div>
      </div>

      <div className="my-auto grid gap-4">
        <header
          className={cn("gym-panel gym-hero", step === 0 && "gym-hero-with-plate")}
        >
          {step === 0 && (
            <div
              className="gym-hero-plate -right-16 w-[clamp(11.5rem,48%,15rem)] sm:-right-6"
              aria-hidden="true"
            >
              <AppLogo />
            </div>
          )}
          {lastStep && (
            <span className="gym-icon-tile mb-4 size-12" aria-hidden="true">
              <Check className="size-7" />
            </span>
          )}
          {menuStep && desktop && (
            <span className="gym-icon-tile mb-4 size-12" aria-hidden="true">
              <PanelLeft className="size-7" />
            </span>
          )}
          <div className={cn("space-y-2", step === 0 && "max-w-[min(13rem,65%)]")}>
            <h1
              ref={heading}
              tabIndex={-1}
              className="gym-page-title text-balance outline-none"
            >
              {title}
            </h1>
            <p className="max-w-prose text-base leading-6 text-muted-foreground">
              {description}
            </p>
          </div>
        </header>

        {step === 0 && (
          <ul role="list" className="grid gap-2">
            {features.map(({ icon: Icon, label }) => (
              <li
                key={label}
                className="gym-row flex items-center gap-3 p-2 text-base font-semibold"
              >
                <span className="gym-icon-tile size-9">
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                {label}
              </li>
            ))}
          </ul>
        )}
        {step === 1 && (
          <div className="gym-panel p-4">
            <fieldset>
              <legend className="mb-2 text-base font-semibold">Weight unit</legend>
              <WeightUnitOptions value={selectedUnit} onChange={setDraftUnit} />
            </fieldset>
          </div>
        )}
        {menuStep && !desktop && (
          <div
            aria-hidden="true"
            className="gym-well flex min-h-32 items-center justify-center overflow-hidden rounded-xl md:hidden"
          >
            <div className="flex items-center gap-4 motion-safe:animate-[onboarding-swipe_1.8s_ease-in-out_infinite]">
              <ArrowLeft className="size-8 text-muted-foreground" />
              <span className="gym-icon-tile size-14">
                <Hand className="size-8 -rotate-12" />
              </span>
            </div>
          </div>
        )}
        {lastStep && (
          <figure className="gym-panel grid gap-3 p-4">
            <figcaption className="flex items-center gap-3 text-lg font-semibold">
              <span className="gym-icon-tile size-9">
                <WifiOff className="size-5" aria-hidden="true" />
              </span>
              Works offline
            </figcaption>
            <div className="gym-well flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-lg px-3 py-2.5">
              <div>
                <p className="font-semibold">Bench press</p>
                <p className="gym-number text-sm text-muted-foreground">
                  Set 1, {selectedUnit === "kg" ? 60 : 135} {selectedUnit} × 8 reps
                </p>
              </div>
              <span className="flex items-center gap-1.5 text-sm font-medium text-(--success)">
                <Check className="size-4" aria-hidden="true" />
                Logged
              </span>
            </div>
          </figure>
        )}
      </div>

      <footer className="flex flex-col gap-2">
        {menuStep && !desktop ? (
          <Launchpad
            pathname="/"
            session={null}
            isSessionPending={false}
            triggerClassName={primaryActionClassName}
            onTutorialComplete={advance}
          />
        ) : (
          <Button
            size="lg"
            type="button"
            className={primaryActionClassName}
            onClick={advance}
          >
            {lastStep ? "Get started" : "Continue"}
            {!lastStep && <ChevronRight aria-hidden="true" />}
          </Button>
        )}
        <div className="flex justify-between gap-4">
          <Button
            variant="ghost"
            type="button"
            className="h-11"
            disabled={step === 0}
            onClick={() => setStep(step - 1)}
          >
            <ArrowLeft aria-hidden="true" />
            Back
          </Button>
          <Button
            variant="ghost"
            type="button"
            className="h-11"
            onClick={onComplete}
          >
            Skip onboarding
          </Button>
        </div>
      </footer>
    </main>
  );
}
