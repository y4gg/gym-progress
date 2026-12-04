import { afterEach, beforeEach, expect, mock, spyOn, test } from "bun:test";
import { Window } from "happy-dom";
import { useState, useSyncExternalStore, type ComponentProps, type ReactNode } from "react";

const browser = new Window({ url: "http://localhost:3000" });
for (const name of [
  "window",
  "document",
  "navigator",
  "localStorage",
  "HTMLElement",
  "HTMLInputElement",
  "Element",
  "Node",
  "NodeFilter",
  "DocumentFragment",
  "MutationObserver",
  "CustomEvent",
  "Event",
  "PointerEvent",
  "getComputedStyle",
] as const) {
  Object.defineProperty(globalThis, name, {
    configurable: true,
    value: name === "window" ? browser : browser[name],
  });
}

let standalone = false;
let desktop = false;
let pathname = "/";
let userId: string | null = null;
let sessionPending = false;
let hydrated = true;
let testId = 0;
const displayMode = browser.matchMedia("(display-mode: standalone)");
Object.defineProperty(displayMode, "matches", { get: () => standalone });
const desktopMode = browser.matchMedia("(min-width: 64rem)");
Object.defineProperty(desktopMode, "matches", { get: () => desktop });
const mobile = browser.matchMedia("(max-width: 767px)");
Object.defineProperty(mobile, "matches", { value: true });
const originalMatchMedia = browser.matchMedia.bind(browser);
browser.matchMedia = (query: string) =>
  query === "(display-mode: standalone)"
    ? displayMode
    : query === "(min-width: 64rem)"
      ? desktopMode
      : query === "(max-width: 767px)"
        ? mobile
        : originalMatchMedia(query);

const pathListeners = new Set<() => void>();
function subscribeToPath(listener: () => void) {
  pathListeners.add(listener);
  return () => pathListeners.delete(listener);
}
function navigate(to: string) {
  pathname = to;
  pathListeners.forEach((listener) => listener());
}

mock.module("@/components/app-navigation", () => ({
  useAppPathname: () => useSyncExternalStore(subscribeToPath, () => pathname),
  useAppRouter: () => ({ push: navigate, refresh: mock() }),
  useAppSearchParams: () => new URLSearchParams(),
  AppLink: ({ href, onNavigate, ...props }: ComponentProps<"a"> & { onNavigate?: () => void }) => (
    <a
      href={href}
      {...props}
      onClick={(event) => {
        event.preventDefault();
        onNavigate?.();
        if (href) navigate(href);
      }}
    />
  ),
}));
mock.module("@/lib/auth-client", () => ({
  authClient: {
    useSession: () => ({
      data: userId ? { user: { id: userId } } : null,
      isPending: sessionPending,
    }),
  },
}));
mock.module("@/lib/use-store-hydrated", () => ({
  useStoreHydrated: () => hydrated,
}));
mock.module("next-themes", () => ({
  useTheme: () => ({ resolvedTheme: "dark", setTheme: mock() }),
}));

const { act, cleanup, fireEvent, render, waitFor, within } =
  await import("@testing-library/react");
const { OnboardingProvider } = await import("./onboarding-provider");
const { NavigationMenu } = await import("./navigation-menu");
const { AppScreen } = await import("./offline-app");
const { default: Settings } = await import("./screens/settings");
const { PwaInstallProvider, PwaInstallButton } =
  await import("./pwa-install-button");
const { getOnboardingStorageKey } = await import("@/lib/onboarding");
const { useStore } = await import("@/lib/store");

function App({ children }: { children?: ReactNode }) {
  return (
    <PwaInstallProvider>
      <OnboardingProvider>{children ?? <AppScreen>{null}</AppScreen>}</OnboardingProvider>
    </PwaInstallProvider>
  );
}

function swipeLeft(target: HTMLElement) {
  fireEvent.touchStart(target, {
    touches: [{ identifier: 1, clientX: 300, clientY: 200 }],
  });
  fireEvent.touchMove(target, {
    touches: [{ identifier: 1, clientX: 180, clientY: 200 }],
  });
  fireEvent.touchEnd(target, {
    touches: [],
    changedTouches: [{ identifier: 1, clientX: 180, clientY: 200 }],
  });
}

beforeEach(() => {
  standalone = false;
  desktop = false;
  pathname = "/";
  userId = `user-${++testId}`;
  sessionPending = false;
  hydrated = true;
  browser.localStorage.clear();
  useStore.setState({ ...useStore.getInitialState(), syncUserId: userId }, true);
  Object.defineProperty(browser.navigator, "onLine", {
    configurable: true,
    value: true,
  });
  Object.defineProperty(browser.navigator, "standalone", {
    configurable: true,
    value: false,
  });
  Object.defineProperty(browser.navigator, "userAgent", {
    configurable: true,
    value: "Android",
  });
});
afterEach(cleanup);

test("the desktop tour guides real workout and exercise creation, advancing after successful actions", async () => {
  desktop = true;
  const view = render(<App />);
  expect(view.getByRole("heading", { name: "Workouts" })).toBeTruthy();
  const createWorkout = view.getByRole("button", { name: "Create workout" });
  expect(createWorkout.getAttribute("aria-describedby")).toBeTruthy();
  fireEvent.click(createWorkout);
  const dialog = within(view.getByRole("dialog", { name: "New workout" }));
  expect(dialog.getByText("Give your workout a name, choose an icon, then select Create.")).toBeTruthy();
  fireEvent.click(dialog.getByRole("button", { name: "Create" }));
  expect(useStore.getState().workouts).toHaveLength(0);
  expect(dialog.getByRole("textbox", { name: "Workout name" })).toBeTruthy();

  fireEvent.change(dialog.getByRole("textbox", { name: "Workout name" }), {
    target: { value: "Push day" },
  });
  fireEvent.click(dialog.getByRole("button", { name: "Create" }));
  await waitFor(() => expect(view.getByRole("heading", { name: "Open your workout" })).toBeTruthy());
  const workout = useStore.getState().workouts[0];
  expect(workout.name).toBe("Push day");
  fireEvent.click(view.getByRole("link", { name: "Push day" }));
  expect(pathname).toBe(`/w/${workout.id}`);
  expect(view.getByRole("heading", { name: "Add an exercise" })).toBeTruthy();

  fireEvent.click(view.getByRole("link", { name: "Create exercise" }));
  expect(view.getByRole("heading", { name: "Set up your exercise" })).toBeTruthy();
  fireEvent.click(view.getByRole("button", { name: "Create Exercise" }));
  expect(useStore.getState().getWorkoutById(workout.id)?.exercises).toHaveLength(0);
  expect(view.getByRole("heading", { name: "Set up your exercise" })).toBeTruthy();
  fireEvent.change(view.getByRole("textbox", { name: "Exercise name" }), {
    target: { value: "Bench press" },
  });
  fireEvent.click(view.getByRole("button", { name: "Create Exercise" }));
  expect(view.getByRole("heading", { name: "Open your exercise" })).toBeTruthy();
  fireEvent.click(view.getByRole("link", { name: "Bench press" }));
  expect(view.getByRole("heading", { name: "Bench press" })).toBeTruthy();
  expect(view.getByRole("heading", { name: "Track your sets" })).toBeTruthy();
  expect(useStore.getState().pendingSyncOperations.map(({ type }) => type)).toEqual(["addWorkout", "addExercise"]);
  expect(useStore.getState().exerciseLogs).toHaveLength(0);

  fireEvent.click(view.getByRole("button", { name: "Finish onboarding" }));
  expect(view.getByRole("heading", { name: "Bench press" })).toBeTruthy();
  expect(view.queryByRole("complementary", { name: "Desktop onboarding" })).toBeNull();
  expect(browser.localStorage.getItem(getOnboardingStorageKey(userId!, "desktop"))).toBe("complete");
  expect(browser.localStorage.getItem(getOnboardingStorageKey(userId!, "pwa"))).toBeNull();
});

test("canceling the workout dialog brings back the same onboarding step", async () => {
  desktop = true;
  const view = render(<App />);
  fireEvent.click(view.getByRole("button", { name: "Create workout" }));
  fireEvent.click(view.getByRole("button", { name: "Cancel" }));
  await waitFor(() => expect(view.getByRole("heading", { name: "Create a workout" })).toBeTruthy());
  expect(useStore.getState().workouts).toHaveLength(0);
  expect(browser.localStorage.getItem(getOnboardingStorageKey(userId!, "desktop"))).toBeNull();
});

test("the spotlight and callout follow the workout button as it moves", async () => {
  desktop = true;
  let top = 220;
  const original = HTMLElement.prototype.getBoundingClientRect;
  const bounds = spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
    return this.dataset.onboardingTarget === "create-workout"
      ? new browser.DOMRect(400, top, 120, 44)
      : original.call(this);
  });
  try {
    const view = render(<App />);
    const spotlight = view.baseElement.querySelector<HTMLElement>('.fixed.pointer-events-none[aria-hidden="true"]')!;
    const callout = view.getByRole("complementary", { name: "Desktop onboarding" });
    expect(spotlight.hidden).toBe(false);
    expect(spotlight.style.transform).toBe("translate(394px, 214px)");
    expect(callout.style.transform).toBe("translate(538px, 220px)");

    top = 174;
    fireEvent.scroll(window);
    await waitFor(() => expect(spotlight.style.transform).toBe("translate(394px, 168px)"));
    expect(callout.style.transform).toBe("translate(538px, 174px)");
  } finally {
    bounds.mockRestore();
  }
});

test("regular mobile browsers do not start a tour or show replay", () => {
  const view = render(<App />);
  expect(view.getByRole("heading", { name: "Workouts" })).toBeTruthy();
  pathname = "/settings";
  view.rerender(<App><Settings /></App>);
  expect(view.queryByRole("button", { name: "Replay onboarding" })).toBeNull();
});

test("the menu does not offer a duplicate replay control", () => {
  pathname = "/account";
  const view = render(
    <App>
      <NavigationMenu pathname={pathname} session={null} isSessionPending={false} />
    </App>,
  );
  expect(view.queryByRole("button", { name: "Replay onboarding" })).toBeNull();
  expect(view.queryByRole("heading")).toBeNull();
});

test("the installed app runs the swipe tutorial and remembers completion", () => {
  standalone = true;
  const view = render(<App />);
  fireEvent.click(view.getByRole("button", { name: "Continue" }));
  swipeLeft(view.getByRole("heading", { name: "Open your menu" }));
  expect(view.getByRole("heading", { name: "You found your launchpad" })).toBeTruthy();
  fireEvent.click(view.getByRole("button", { name: "Close menu" }));
  expect(view.getByRole("heading", { name: "Keep climbing, even offline" })).toBeTruthy();
  fireEvent.click(view.getByRole("button", { name: "Continue" }));
  expect(view.getByRole("heading", { name: "You’re all set" })).toBeTruthy();
  fireEvent.click(view.getByRole("button", { name: "Get started" }));
  expect(browser.localStorage.getItem(getOnboardingStorageKey(userId!, "pwa"))).toBe("complete");
  view.unmount();
  expect(render(<App />).getByRole("heading", { name: "Workouts" })).toBeTruthy();
});

test("the mobile menu tutorial works without a touch gesture", () => {
  standalone = true;
  const view = render(<App />);
  fireEvent.click(view.getByRole("button", { name: "Continue" }));
  fireEvent.click(view.getByRole("button", { name: "Open menu" }));
  expect(view.getByRole("heading", { name: "You found your launchpad" })).toBeTruthy();
  fireEvent.click(view.getByRole("button", { name: "Continue" }));
  expect(view.getByRole("heading", { name: "Keep climbing, even offline" })).toBeTruthy();
});

test("guests can skip and replay the desktop tour from Settings", () => {
  desktop = true;
  userId = null;
  useStore.getState().setSyncUser(null);
  const view = render(<App />);
  fireEvent.click(view.getByRole("button", { name: "Skip onboarding" }));
  expect(browser.localStorage.getItem(getOnboardingStorageKey("guest", "desktop"))).toBe("complete");

  pathname = "/settings";
  view.rerender(<App />);
  fireEvent.click(view.getByRole("button", { name: "Replay onboarding" }));
  expect(pathname).toBe("/");
  expect(view.getByRole("heading", { name: "Create a workout" })).toBeTruthy();
  fireEvent.click(view.getByRole("button", { name: "Skip onboarding" }));
  expect(view.getByRole("heading", { name: "Workouts" })).toBeTruthy();
});

test("completion from the original installed tour is still scoped to the current account", () => {
  standalone = true;
  browser.localStorage.setItem(`gym-ladder-pwa-onboarding-1:${userId}`, "complete");
  const view = render(<App />);
  expect(view.getByRole("heading", { name: "Workouts" })).toBeTruthy();
  act(() => {
    desktop = true;
    desktopMode.dispatchEvent(new browser.Event("change"));
  });
  expect(view.getByRole("heading", { name: "Create a workout" })).toBeTruthy();
  act(() => {
    desktop = false;
    desktopMode.dispatchEvent(new browser.Event("change"));
  });

  userId = `other-${testId}`;
  act(() => useStore.getState().setSyncUser(userId));
  expect(view.getByRole("heading", { name: "Welcome to Gym Ladder" })).toBeTruthy();
});

test("returning desktop users with workouts keep their normal Home screen", () => {
  desktop = true;
  useStore.getState().addWorkout({ id: "workout-1", name: "Push day", exercises: [] });
  const view = render(<App />);
  expect(view.getByRole("heading", { name: "Workouts" })).toBeTruthy();
});

test("desktop onboarding waits for local store hydration and initial sync", () => {
  desktop = true;
  hydrated = false;
  useStore.getState().setSyncUser(null);
  const view = render(<App />);
  expect(view.queryByRole("heading", { name: "Create a workout" })).toBeNull();

  hydrated = true;
  view.rerender(<App />);
  expect(view.getByRole("heading", { name: "Workouts" })).toBeTruthy();

  act(() => useStore.getState().setSyncUser(userId));
  expect(view.getByRole("heading", { name: "Create a workout" })).toBeTruthy();
});

test.each(["/login", "/w/push-day", "/e/bench-press", "/settings"])(
  "desktop onboarding leaves %s available on first visit",
  (route) => {
    desktop = true;
    pathname = route;
    const view = render(<App />);
    expect(view.queryByRole("heading", { name: "Create a workout" })).toBeNull();
  },
);

test("going offline starts the tour for the saved account while the session is pending", () => {
  standalone = true;
  const savedUserId = userId!;
  userId = null;
  sessionPending = true;
  const view = render(<App />);
  expect(view.getByRole("heading", { name: "Workouts" })).toBeTruthy();

  act(() => {
    Object.defineProperty(browser.navigator, "onLine", {
      configurable: true,
      value: false,
    });
    browser.dispatchEvent(new browser.Event("offline"));
  });
  fireEvent.click(view.getByRole("button", { name: "Skip onboarding" }));
  expect(browser.localStorage.getItem(getOnboardingStorageKey(savedUserId, "pwa"))).toBe("complete");
});

test("storage failures still allow completion for the rest of the visit", () => {
  desktop = true;
  const storage = Object.getOwnPropertyDescriptor(globalThis, "localStorage")!;
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    get() {
      throw new Error("Storage blocked");
    },
  });
  try {
    const view = render(<App />);
    fireEvent.click(view.getByRole("button", { name: "Skip onboarding" }));
    expect(view.getByRole("heading", { name: "Workouts" })).toBeTruthy();
    view.unmount();
    expect(render(<App />).getByRole("heading", { name: "Workouts" })).toBeTruthy();
  } finally {
    Object.defineProperty(globalThis, "localStorage", storage);
  }
});

test("iOS home-screen mode hides installation without the display-mode media query", () => {
  Object.defineProperty(browser.navigator, "standalone", {
    configurable: true,
    value: true,
  });
  const view = render(
    <PwaInstallProvider>
      <PwaInstallButton />
    </PwaInstallProvider>,
  );
  expect(view.queryByRole("button", { name: "Install Gym Ladder" })).toBeNull();
});

function InstallHarness() {
  const [show, setShow] = useState(false);
  return (
    <PwaInstallProvider>
      <button onClick={() => setShow(true)}>Show install</button>
      {show && <PwaInstallButton />}
    </PwaInstallProvider>
  );
}

test("captures a native prompt before the menu mounts and consumes it once", async () => {
  const view = render(<InstallHarness />);
  const prompt = mock(async () => {});
  const event = Object.assign(
    new browser.Event("beforeinstallprompt", { cancelable: true }),
    {
      prompt,
      userChoice: Promise.resolve({ outcome: "dismissed" }),
    },
  );
  await act(async () => {
    browser.dispatchEvent(event);
  });
  expect(event.defaultPrevented).toBe(true);
  fireEvent.click(view.getByRole("button", { name: "Show install" }));
  await act(async () => {
    fireEvent.click(view.getByRole("button", { name: "Install Gym Ladder" }));
  });
  expect(prompt).toHaveBeenCalledTimes(1);
  expect(view.queryByRole("status")).toBeNull();
  await act(async () => {
    fireEvent.click(view.getByRole("button", { name: "Install Gym Ladder" }));
  });
  expect(prompt).toHaveBeenCalledTimes(1);
  expect(view.getByRole("status").textContent).toContain("browser menu");
});

test("native acceptance waits for appinstalled before hiding the install button", async () => {
  const view = render(
    <PwaInstallProvider>
      <PwaInstallButton />
    </PwaInstallProvider>,
  );
  browser.dispatchEvent(
    Object.assign(new browser.Event("beforeinstallprompt"), {
      prompt: async () => {},
      userChoice: Promise.resolve({ outcome: "accepted" }),
    }),
  );
  await act(async () => {
    fireEvent.click(view.getByRole("button", { name: "Install Gym Ladder" }));
  });
  expect(view.getByRole("button", { name: "Install Gym Ladder" })).toBeTruthy();
  act(() => {
    browser.dispatchEvent(new browser.Event("appinstalled"));
  });
  expect(view.queryByRole("button", { name: "Install Gym Ladder" })).toBeNull();
});

test("iOS receives Safari installation instructions", async () => {
  Object.defineProperty(browser.navigator, "userAgent", {
    configurable: true,
    value: "iPhone",
  });
  const view = render(
    <PwaInstallProvider>
      <PwaInstallButton />
    </PwaInstallProvider>,
  );
  await act(async () => {
    fireEvent.click(view.getByRole("button", { name: "Install Gym Ladder" }));
  });
  expect(view.getByRole("status").textContent).toContain(
    "In Safari, tap Share",
  );
});

test("a failed native prompt falls back to manual instructions", async () => {
  const view = render(
    <PwaInstallProvider>
      <PwaInstallButton />
    </PwaInstallProvider>,
  );
  browser.dispatchEvent(
    Object.assign(new browser.Event("beforeinstallprompt"), {
      prompt: async () => {
        throw new Error("Prompt unavailable");
      },
      userChoice: Promise.resolve({ outcome: "dismissed" }),
    }),
  );
  await act(async () => {
    fireEvent.click(view.getByRole("button", { name: "Install Gym Ladder" }));
  });
  expect(view.getByRole("status").textContent).toContain("browser menu");
  expect(
    view
      .getByRole("button", { name: "Install Gym Ladder" })
      .hasAttribute("disabled"),
  ).toBe(false);
});
