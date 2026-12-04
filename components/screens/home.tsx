"use client";
import { useStore } from "@/lib/store";
import { Workout } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { EditWorkoutDialog } from "@/components/edit-workout-dialog";
import { CreateWorkoutDialog } from "@/components/create-workout-dialog";
import { EmptyState } from "@/components/empty-state";
import { AppLink as Link } from "@/components/app-navigation";
import { useStoreHydrated } from "@/lib/use-store-hydrated";
import { ChevronRight, Dumbbell, Edit, Plus } from "lucide-react";
import { WorkoutIcon } from "@/components/workout-icon";

export default function Home() {
  const workouts = useStore((state) => state.workouts);
  const hydrated = useStoreHydrated();

  return (
    <main className="gym-page flex flex-col gap-4">
      <header className="flex min-h-11 flex-wrap items-center justify-between gap-3">
        <h1 className="gym-page-title">Workouts</h1>
        {hydrated && (
          <CreateWorkoutDialog
            trigger={
              <Button type="button">
                <Plus aria-hidden="true" />
                Create workout
              </Button>
            }
          />
        )}
      </header>
      {hydrated && workouts.length === 0 && (
        <div className="gym-panel">
          <EmptyState
            icon={<Dumbbell className="size-6" />}
            title="No workouts yet"
          />
        </div>
      )}
      {workouts.length > 0 && (
        <ul className="grid gap-3 sm:grid-cols-2" aria-label="Workouts">
          {workouts.map((workout: Workout) => (
            <li className="gym-row flex items-center gap-1 p-1.5" key={workout.id}>
              <Link
                aria-label={workout.name}
                className="gym-row-link gym-focus flex min-h-12 min-w-0 flex-1 items-center gap-2.5 rounded-md px-2"
                href={`/w/${workout.id}`}
              >
                <span className="gym-icon-tile size-8">
                  <WorkoutIcon name={workout.icon} className="size-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-base leading-tight font-semibold">{workout.name}</span>
                  <span aria-hidden="true" className="text-sm text-muted-foreground">
                    {workout.exercises.length} {workout.exercises.length === 1 ? "exercise" : "exercises"}
                  </span>
                </span>
                <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
              </Link>
              <EditWorkoutDialog
                id={workout.id}
                trigger={
                  <Button
                    aria-label={`Edit ${workout.name}`}
                    className="size-11"
                    size="icon"
                    variant="outline"
                  >
                    <Edit aria-hidden="true" />
                  </Button>
                }
              />
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
