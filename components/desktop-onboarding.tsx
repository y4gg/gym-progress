"use client";

import { useId, useLayoutEffect, useRef } from "react";
import { createPortal } from "react-dom";

import type { DesktopOnboardingStep } from "@/components/onboarding-context";
import { Button } from "@/components/ui/button";

const instructions = {
  "create-workout": {
    title: "Create a workout",
    text: "Select Create workout to start a routine, such as Push day or Full body.",
  },
  "open-workout": {
    title: "Open your workout",
    text: "Select the workout you just created to add exercises to it.",
  },
  "create-exercise": {
    title: "Add an exercise",
    text: "Select Create exercise to add the first movement to this workout.",
  },
  "exercise-form": {
    title: "Set up your exercise",
    text: "Enter an exercise name, starting weight, and number of sets. Select Create Exercise when you’re ready.",
  },
  "open-exercise": {
    title: "Open your exercise",
    text: "Select the exercise you just added to see its tracking controls.",
  },
  "track-set": {
    title: "Track your sets",
    text: "When you finish a set, select Log set to record your reps.",
  },
} satisfies Record<DesktopOnboardingStep, { title: string; text: string }>;

const padding = 6;
const gap = 18;
const margin = 12;

function placeCallout(target: DOMRect, panel: DOMRect, width: number, height: number) {
  const fitsRight = target.right + gap + panel.width <= width - margin;
  const fitsLeft = target.left - gap - panel.width >= margin;
  const fitsBelow = target.bottom + gap + panel.height <= height - margin;
  const x = fitsRight ? target.right + gap : fitsLeft ? target.left - gap - panel.width : target.left;
  const y = fitsRight || fitsLeft ? target.top : fitsBelow ? target.bottom + gap : target.top - gap - panel.height;
  return [
    Math.max(margin, Math.min(x, width - panel.width - margin)),
    Math.max(margin, Math.min(y, height - panel.height - margin)),
  ];
}

export function DesktopOnboarding({
  step,
  loggingEnabled,
  onComplete,
}: {
  step: DesktopOnboardingStep;
  loggingEnabled: boolean;
  onComplete: () => void;
}) {
  const spotlight = useRef<HTMLDivElement>(null);
  const callout = useRef<HTMLElement>(null);
  const descriptionId = useId();
  const finished = step === "track-set";
  const { title, text } = instructions[step];
  const hint = finished && !loggingEnabled
    ? "Select Next set as you train. You can turn on rep logging in the exercise settings."
    : text;

  useLayoutEffect(() => {
    const ring = spotlight.current;
    const panel = callout.current;
    if (!ring || !panel) return;

    let animationFrame: number | null = null;
    let target: HTMLElement | null = null;
    let restoreDescription = () => {};
    let previousPosition = "";

    const schedule = () => {
      animationFrame ??= window.requestAnimationFrame(update);
    };
    const resize = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(schedule);
    const changes = new MutationObserver(schedule);

    const update = () => {
      animationFrame = null;
      const dialogOpen = document.querySelector('[data-slot="dialog-content"]');
      const anchor = target?.isConnected
        ? target
        : document.querySelector<HTMLElement>(`[data-onboarding-target="${step}"]`);
      if (dialogOpen || !anchor) {
        ring.hidden = true;
        panel.hidden = true;
        previousPosition = "";
        return;
      }

      if (anchor !== target) {
        restoreDescription();
        if (target) resize?.unobserve(target);
        target = anchor;
        resize?.observe(anchor);
        const control = anchor.querySelector("input") ?? anchor;
        const original = control.getAttribute("aria-describedby");
        const description = original ? `${original} ${descriptionId}` : descriptionId;
        control.setAttribute("aria-describedby", description);
        restoreDescription = () => {
          if (control.getAttribute("aria-describedby") !== description) return;
          if (original) control.setAttribute("aria-describedby", original);
          else control.removeAttribute("aria-describedby");
        };
        panel.hidden = false;
        control.focus({ preventScroll: true });
        control.scrollIntoView({ block: "nearest", inline: "nearest" });
      }

      const bounds = anchor.getBoundingClientRect();
      const width = document.documentElement.clientWidth || window.innerWidth;
      const height = document.documentElement.clientHeight || window.innerHeight;
      ring.hidden = bounds.bottom <= 0 || bounds.top >= height;
      panel.hidden = false;
      const [x, y] = placeCallout(bounds, panel.getBoundingClientRect(), width, height);
      const position = `${bounds.left},${bounds.top},${bounds.width},${bounds.height},${x},${y}`;
      if (position !== previousPosition) {
        previousPosition = position;
        ring.style.transform = `translate(${bounds.left - padding}px, ${bounds.top - padding}px)`;
        ring.style.width = `${bounds.width + padding * 2}px`;
        ring.style.height = `${bounds.height + padding * 2}px`;
        panel.style.transform = `translate(${x}px, ${y}px)`;
      }

      // Route transitions can move the anchor without resizing it.
      const moving = document.getAnimations?.().some(({ effect, playState }) =>
        playState === "running" && effect && "target" in effect &&
        effect.target instanceof Element && effect.target.contains(anchor),
      );
      if (moving) schedule();
    };

    changes.observe(document.body, { childList: true, subtree: true });
    resize?.observe(document.body);
    resize?.observe(panel);
    window.addEventListener("resize", schedule);
    window.addEventListener("scroll", schedule, true);
    update();
    schedule();
    return () => {
      if (animationFrame !== null) window.cancelAnimationFrame(animationFrame);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("scroll", schedule, true);
      changes.disconnect();
      resize?.disconnect();
      restoreDescription();
    };
  }, [descriptionId, step]);

  return createPortal(
    <>
      <div
        ref={spotlight}
        hidden
        aria-hidden="true"
        className="pointer-events-none fixed top-0 left-0 z-[45] rounded-xl outline-2 outline-ring shadow-[0_0_0_200vmax_rgba(0,0,0,0.65)]"
      />
      <aside
        ref={callout}
        hidden
        aria-label="Desktop onboarding"
        className="gym-panel gym-overlay fixed top-0 left-0 z-[46] w-[min(18rem,calc(100vw-1.5rem))] p-4"
      >
        <div role="status">
          <h2 className="text-lg leading-tight font-semibold">{title}</h2>
          <p id={descriptionId} className="mt-1 text-sm leading-5 text-muted-foreground">{hint}</p>
        </div>
        <Button
          type="button"
          variant={finished ? "default" : "ghost"}
          className="mt-3"
          onClick={onComplete}
        >
          {finished ? "Finish onboarding" : "Skip onboarding"}
        </Button>
      </aside>
    </>,
    document.body,
  );
}
