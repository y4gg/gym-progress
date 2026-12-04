"use client";

import {
  BarChart3,
  ChevronRight,
  Home,
  Settings,
} from "lucide-react";

import { UserMenu, type UserMenuProps } from "@/components/account/user-menu";
import { AppLink } from "@/components/app-navigation";
import { isOverviewPathname, isSettingsPathname } from "@/lib/app-routes";
import { useStore } from "@/lib/store";
import { WorkoutIcon } from "@/components/workout-icon";

const linkClassName =
  "gym-nav-item gym-focus flex min-h-12 min-w-0 items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold";

export type NavigationMenuProps = UserMenuProps & {
  pathname: string;
};

export function NavigationMenu({
  pathname,
  session,
  isSessionPending,
  onNavigate,
}: NavigationMenuProps) {
  const workouts = useStore((state) => state.workouts);
  const settingsActive = isSettingsPathname(pathname);
  const exerciseId = pathname.match(/^\/e\/([^/]+)/)?.[1];
  const activeWorkoutId = useStore((state) =>
    exerciseId ? state.getExerciseById(exerciseId)?.workoutId : undefined,
  );
  const isOverview = isOverviewPathname(pathname);

  return (
    <>
      <nav
        aria-label="Menu"
        className="min-h-0 flex-1 touch-pan-y overflow-y-auto overscroll-contain px-4 py-3"
      >
        <div className="grid gap-1">
          <AppLink
            onNavigate={onNavigate}
            href="/"
            aria-current={pathname === "/" ? "page" : undefined}
            className={linkClassName}
          >
            <Home className="size-5 shrink-0" aria-hidden="true" />
            <span className="flex-1">Home</span>
            <ChevronRight
              className="size-4 shrink-0 text-muted-foreground"
              aria-hidden="true"
            />
          </AppLink>
          <AppLink
            onNavigate={onNavigate}
            href="/overview"
            aria-current={isOverview ? "page" : undefined}
            className={linkClassName}
          >
            <BarChart3 className="size-5 shrink-0" aria-hidden="true" />
            <span className="flex-1">Overview</span>
            <ChevronRight
              className="size-4 shrink-0 text-muted-foreground"
              aria-hidden="true"
            />
          </AppLink>
          <AppLink
            onNavigate={onNavigate}
            href="/settings"
            aria-current={settingsActive ? "page" : undefined}
            className={linkClassName}
          >
            <Settings className="size-5 shrink-0" aria-hidden="true" />
            <span className="flex-1">Settings</span>
            <ChevronRight
              className="size-4 shrink-0 text-muted-foreground"
              aria-hidden="true"
            />
          </AppLink>
        </div>

        {workouts.length > 0 ? (
          <div className="mt-4">
            <p className="mb-1 px-1 text-xs font-bold tracking-wide text-muted-foreground">
              Workouts
            </p>
            <ul className="space-y-1">
              {workouts.map((workout) => {
                const active =
                  pathname === `/w/${workout.id}` ||
                  pathname === `/w/${workout.id}/create` ||
                  activeWorkoutId === workout.id;
                return (
                  <li key={workout.id}>
                    <AppLink
                      onNavigate={onNavigate}
                      href={`/w/${workout.id}`}
                      aria-current={active ? "page" : undefined}
                      className={linkClassName}
                    >
                      <WorkoutIcon
                        name={workout.icon}
                        className="size-5 shrink-0"
                      />
                      <span className="min-w-0 flex-1 truncate">
                        {workout.name}
                      </span>
                      <ChevronRight
                        className="size-4 shrink-0 text-muted-foreground"
                        aria-hidden="true"
                      />
                    </AppLink>
                  </li>
                );
              })}
            </ul>
          </div>
        ) : null}
      </nav>
      <div className="shrink-0 border-t bg-muted/20 p-4">
        <UserMenu
          session={session}
          isSessionPending={isSessionPending}
          onNavigate={onNavigate}
        />
      </div>
    </>
  );
}
