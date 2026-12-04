"use client";

import { useEffect, useRef, useState } from "react";
import { BarChart3, Check, ChevronRight } from "lucide-react";

import { AppLogo } from "@/components/app-logo";
import { TrackRepsDialog } from "@/components/track-reps-dialog";
import { Button } from "@/components/ui/button";
import { WorkoutIcon } from "@/components/workout-icon";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { formatWeight } from "@/lib/weight-units";

type Screen = "home" | "workout" | "exercise" | "overview";

const workoutName = "Push day";
const exercise = { name: "Bench press", weight: 60, sets: 3 };

const instructions = {
  home: { step: 1, title: "Open a workout", hint: `Select ${workoutName} in the sidebar.` },
  workout: { step: 2, title: workoutName, hint: `Select ${exercise.name} to open the exercise.` },
  exercise: { step: 3, title: exercise.name, hint: "Select Log set and confirm your practice reps." },
  overview: { step: 4, title: "Overview", hint: "Your logged sets contribute to your training volume and exercise progress." },
};

const navButtonClass =
  "gym-nav-item gym-focus flex min-h-12 w-full items-center gap-2.5 rounded-lg px-3 text-left font-semibold disabled:pointer-events-none disabled:opacity-50";
const highlightClass = "ring-2 ring-ring/60";

export function DesktopOnboarding({ onComplete }: { onComplete: () => void }) {
  const [screen, setScreen] = useState<Screen>("home");
  const [logOpen, setLogOpen] = useState(false);
  const [reps, setReps] = useState<number | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const logButton = useRef<HTMLButtonElement>(null);
  const overviewButton = useRef<HTMLButtonElement>(null);
  const unit = useStore((state) => state.weightUnit);
  const weight = `${formatWeight(exercise.weight, unit)} ${unit}`;
  const logged = reps !== null;
  const review = screen === "exercise" && logged;
  const { step, title, hint } = review
    ? { step: 4, title: "Set logged", hint: "Select Overview in the sidebar to see your result." }
    : instructions[screen];

  useEffect(() => {
    if (logOpen) return;
    if (screen === "exercise") {
      (logged ? overviewButton : logButton).current?.focus();
    } else {
      heading.current?.focus();
    }
  }, [screen, logged, logOpen]);

  return (
    <main className="mx-auto my-auto flex w-full max-w-[64rem] flex-col gap-5 px-(--page-gutter) py-8" aria-label="Desktop onboarding">
      <header className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 text-xl font-bold">
          <span className="gym-icon-tile size-10"><AppLogo className="size-7" /></span>
          Gym Ladder
        </div>
        <Button type="button" variant="ghost" onClick={onComplete}>
          Skip onboarding
        </Button>
      </header>

      <div className="gym-panel gym-overlay grid min-h-[25rem] grid-cols-[13rem_minmax(0,1fr)] overflow-hidden">
        <section className="col-start-2 row-start-1 flex min-w-0 flex-col gap-5 p-7" aria-labelledby="desktop-tour-title">
          <header className={cn(screen === "home" && "gym-hero gym-hero-with-plate border border-border")}>
            {screen === "home" && (
              <div className="gym-hero-plate" aria-hidden="true"><AppLogo /></div>
            )}
            <p className="gym-number mb-2 text-sm font-medium text-muted-foreground">Step {step} of 4</p>
            <h1 id="desktop-tour-title" ref={heading} tabIndex={-1} className="gym-page-title outline-none">
              {title}
            </h1>
            <p id="desktop-tour-hint" className="mt-2 max-w-[24rem] text-base leading-6 text-muted-foreground">{hint}</p>
          </header>

          {screen === "workout" && (
            <button
              type="button"
              aria-describedby="desktop-tour-hint"
              className={cn("gym-row gym-row-link gym-focus flex min-h-16 w-full cursor-pointer items-center gap-3 px-3 text-left text-xl font-semibold", highlightClass)}
              onClick={() => setScreen("exercise")}
            >
              <span className="gym-icon-tile size-10"><WorkoutIcon name="chest" className="size-5" /></span>
              <span className="flex-1">{exercise.name}</span>
              <ChevronRight className="size-4 text-muted-foreground" aria-hidden="true" />
            </button>
          )}

          {screen === "exercise" && (
            <div className="gym-well flex flex-wrap items-center justify-between gap-4 rounded-lg p-4">
              <dl className="flex gap-8">
                <div>
                  <dt className="text-sm text-muted-foreground">Weight</dt>
                  <dd className="gym-number text-2xl font-semibold">{weight}</dd>
                </div>
                <div>
                  <dt className="text-sm text-muted-foreground">Current set</dt>
                  <dd className="gym-number text-2xl font-semibold">{logged ? 2 : 1} of {exercise.sets}</dd>
                </div>
              </dl>
              {logged ? (
                <p className="flex items-center gap-1.5 font-semibold text-(--success)">
                  <Check className="size-4" aria-hidden="true" /> {reps} reps logged
                </p>
              ) : (
                <Button ref={logButton} type="button" size="lg" aria-describedby="desktop-tour-hint" onClick={() => setLogOpen(true)}>
                  Log set
                </Button>
              )}
            </div>
          )}

          {screen === "overview" && reps !== null && (
            <>
              <div className="gym-row flex flex-wrap items-center gap-3 p-3">
                <span className="gym-icon-tile size-10"><WorkoutIcon name="chest" className="size-5" /></span>
                <div className="min-w-0 flex-1">
                  <h2 className="text-lg font-semibold">{exercise.name}</h2>
                  <p className="gym-number text-muted-foreground">1 set · {weight} × {reps} reps</p>
                </div>
                <dl className="border-l px-3">
                  <dt className="text-sm text-muted-foreground">Volume</dt>
                  <dd className="gym-number text-lg font-semibold">{formatWeight(exercise.weight * reps, unit)} {unit}</dd>
                </dl>
              </div>
              <Button type="button" size="lg" className="self-end" onClick={onComplete}>Finish onboarding</Button>
            </>
          )}
        </section>

        <nav className="gym-dock col-start-1 row-start-1 flex flex-col gap-2 border-r p-4" aria-label="Practice sidebar">
          <p className="px-3 py-1 text-sm font-semibold text-muted-foreground">Practice workout</p>
          <button
            type="button"
            className={cn(navButtonClass, screen === "home" && highlightClass)}
            aria-current={screen === "workout" || screen === "exercise" ? "page" : undefined}
            aria-describedby={screen === "home" ? "desktop-tour-hint" : undefined}
            onClick={() => setScreen("workout")}
          >
            <WorkoutIcon name="chest" className="size-5" /> {workoutName}
          </button>
          <button
            ref={overviewButton}
            type="button"
            className={cn(navButtonClass, review && highlightClass)}
            aria-current={screen === "overview" ? "page" : undefined}
            aria-describedby={review ? "desktop-tour-hint" : undefined}
            disabled={!logged}
            onClick={() => setScreen("overview")}
          >
            <BarChart3 className="size-5" aria-hidden="true" /> Overview
          </button>
        </nav>
      </div>

      {logOpen && (
        <TrackRepsDialog
          defaultReps={8}
          exercise={exercise}
          open
          onConfirm={(value) => {
            setReps(value);
            setLogOpen(false);
          }}
          onSkip={() => setLogOpen(false)}
        />
      )}
    </main>
  );
}
