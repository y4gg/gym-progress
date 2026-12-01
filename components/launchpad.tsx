"use client";

import { useCallback, useEffect, useState, type SetStateAction } from "react";
import { Dialog } from "radix-ui";
import { Check, Menu, X } from "lucide-react";

import { AppLogo } from "@/components/app-logo";
import { Button } from "@/components/ui/button";
import { useLaunchpadGestures } from "@/components/use-launchpad-gestures";
import {
  NavigationMenu,
  type NavigationMenuProps,
} from "@/components/navigation-menu";

type LaunchpadProps = NavigationMenuProps & {
  triggerClassName?: string;
  onTutorialComplete?: () => void;
};

export function Launchpad({
  pathname,
  session,
  isSessionPending,
  triggerClassName,
  onTutorialComplete,
}: LaunchpadProps) {
  const [open, setOpen] = useState(false);
  const setMenuOpen = useCallback(
    (action: SetStateAction<boolean>) => {
      const nextOpen = typeof action === "function" ? action(open) : action;
      setOpen(nextOpen);
      if (open && !nextOpen) onTutorialComplete?.();
    },
    [open, onTutorialComplete],
  );
  const {
    sheetRef,
    suppressClickUntil,
    dragRef,
    resetDrag,
    prepareClose,
    startDrag,
    moveDrag,
    endDrag,
  } = useLaunchpadGestures(open, setMenuOpen);
  useEffect(() => {
    if (onTutorialComplete) return;
    const desktop = window.matchMedia("(min-width: 1024px)");
    function closeOnDesktop() {
      if (desktop.matches) setOpen(false);
    }
    desktop.addEventListener("change", closeOnDesktop);
    return () => desktop.removeEventListener("change", closeOnDesktop);
  }, [onTutorialComplete]);

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(nextOpen) => {
        if (nextOpen) resetDrag();
        else prepareClose();
        setMenuOpen(nextOpen);
      }}
    >
      {onTutorialComplete ? (
        <Dialog.Trigger asChild>
          <Button className={triggerClassName} size="lg">
            <Menu aria-hidden="true" />
            Open menu
          </Button>
        </Dialog.Trigger>
      ) : (
        <Dialog.Trigger asChild>
          <button type="button" aria-label="Menu" className={triggerClassName}>
            <Menu aria-hidden="true" />
            <span>Menu</span>
          </button>
        </Dialog.Trigger>
      )}
      <Dialog.Portal>
        <Dialog.Overlay className="launchpad-overlay gym-scrim fixed inset-0 z-[60]" />
        <Dialog.Content
          ref={sheetRef}
          aria-describedby={undefined}
          onPointerDown={startDrag}
          onPointerMove={moveDrag}
          onPointerUp={endDrag}
          onPointerCancel={resetDrag}
          onLostPointerCapture={(event) => {
            if (event.target === event.currentTarget && dragRef.current)
              resetDrag();
          }}
          onClickCapture={(event) => {
            if (
              event.detail !== 0 &&
              event.timeStamp < suppressClickUntil.current
            ) {
              event.preventDefault();
              event.stopPropagation();
            }
          }}
          className="launchpad-sheet gym-panel gym-overlay fixed z-[60] top-[max(0.5rem,env(safe-area-inset-top))] right-[max(0.5rem,env(safe-area-inset-right))] bottom-[max(0.5rem,env(safe-area-inset-bottom))] flex w-[calc(100%-1rem)] max-w-md flex-col touch-pan-y overflow-hidden outline-none"
        >
          <div className="flex shrink-0 select-none items-center justify-between gap-3 border-b px-5 py-3">
            <Dialog.Title className="flex min-w-0 items-center gap-2.5 text-lg font-semibold">
              <span className="gym-icon-tile size-9">
                <AppLogo className="size-6" />
              </span>
              <span className="truncate">
                Gym Ladder{" "}
                <span className="font-normal text-muted-foreground">
                  / Menu
                </span>
              </span>
            </Dialog.Title>
            <Dialog.Close asChild>
              <Button
                variant="ghost"
                size="icon"
                className="size-11 rounded-full"
                aria-label="Close menu"
              >
                <X className="size-5" aria-hidden="true" />
              </Button>
            </Dialog.Close>
          </div>
          {onTutorialComplete ? (
            <div className="flex min-h-0 flex-1 flex-col overflow-y-auto p-6">
              <div className="m-auto flex w-full max-w-xs flex-col items-center gap-4 text-center">
                <span className="gym-icon-tile size-12">
                  <Check className="size-7" aria-hidden="true" />
                </span>
                <h2 className="gym-page-title text-balance">
                  You found your launchpad
                </h2>
                <p className="leading-6 text-muted-foreground">
                  Jump between workouts, open settings, and manage your account
                  here. Swipe right or close the menu to continue.
                </p>
                <Dialog.Close asChild>
                  <Button size="lg" className="h-11 px-4 text-base">
                    Continue
                  </Button>
                </Dialog.Close>
              </div>
            </div>
          ) : (
            <NavigationMenu
              pathname={pathname}
              session={session}
              isSessionPending={isSessionPending}
              onNavigate={() => {
                prepareClose();
                setMenuOpen(false);
              }}
            />
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
