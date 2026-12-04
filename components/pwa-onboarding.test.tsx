import { afterEach, beforeEach, expect, mock, test } from "bun:test";
import { Window } from "happy-dom";
import { useState, type ReactNode } from "react";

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

mock.module("@/components/app-navigation", () => ({
  useAppPathname: () => pathname,
  useAppRouter: () => ({ push: mock(), refresh: mock() }),
  AppLink: () => null,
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

const { act, cleanup, fireEvent, render } =
  await import("@testing-library/react");
const { OnboardingProvider } = await import("./onboarding-provider");
const { NavigationMenu } = await import("./navigation-menu");
const { default: Settings } = await import("./screens/settings");
const { PwaInstallProvider, PwaInstallButton } =
  await import("./pwa-install-button");
const { getOnboardingStorageKey } = await import("@/lib/onboarding");
const { useStore } = await import("@/lib/store");

function App({ children }: { children?: ReactNode }) {
  return (
    <PwaInstallProvider>
      <OnboardingProvider>{children ?? <h1>Workouts</h1>}</OnboardingProvider>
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

test("the desktop tour opens a workout, logs a practice set, and displays the result", () => {
  desktop = true;
  const view = render(<App />);
  expect(view.getByRole("heading", { name: "Open a workout" })).toBeTruthy();
  expect((view.getByRole("button", { name: "Overview" }) as HTMLButtonElement).disabled).toBe(true);
  fireEvent.click(view.getByRole("button", { name: "Push day" }));
  fireEvent.click(view.getByRole("button", { name: "Bench press" }));
  fireEvent.click(view.getByRole("button", { name: "Log set" }));
  expect(view.getByRole("dialog", { name: "Track reps?" })).toBeTruthy();
  fireEvent.click(view.getByRole("button", { name: "No" }));
  expect(view.getByRole("button", { name: "Log set" })).toBeTruthy();
  fireEvent.click(view.getByRole("button", { name: "Log set" }));
  fireEvent.click(view.getByRole("button", { name: "Increase reps for Bench press" }));
  fireEvent.click(view.getByRole("button", { name: "Yes" }));
  expect(view.getByText("9 reps logged")).toBeTruthy();
  expect(view.getByText("2 of 3")).toBeTruthy();
  fireEvent.click(view.getByRole("button", { name: "Overview" }));
  expect(view.getByRole("heading", { name: "Overview" })).toBeTruthy();
  expect(view.getByText("1 set · 60 kg × 9 reps")).toBeTruthy();
  expect(view.getByText("540 kg")).toBeTruthy();
  expect(useStore.getState().workouts).toHaveLength(0);
  expect(useStore.getState().exerciseLogs).toHaveLength(0);
  expect(useStore.getState().pendingSyncOperations).toHaveLength(0);
  fireEvent.click(view.getByRole("button", { name: "Finish onboarding" }));
  expect(view.getByRole("heading", { name: "Workouts" })).toBeTruthy();
  expect(browser.localStorage.getItem(getOnboardingStorageKey(userId!, "desktop"))).toBe("complete");
  expect(browser.localStorage.getItem(getOnboardingStorageKey(userId!, "pwa"))).toBeNull();
  view.unmount();
  expect(render(<App />).getByRole("heading", { name: "Workouts" })).toBeTruthy();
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
  fireEvent.click(view.getByRole("button", { name: "Push day" }));
  fireEvent.click(view.getByRole("button", { name: "Skip onboarding" }));
  expect(browser.localStorage.getItem(getOnboardingStorageKey("guest", "desktop"))).toBe("complete");

  pathname = "/settings";
  view.rerender(<App><Settings /></App>);
  fireEvent.click(view.getByRole("button", { name: "Replay onboarding" }));
  expect(view.getByRole("heading", { name: "Open a workout" })).toBeTruthy();
  fireEvent.click(view.getByRole("button", { name: "Skip onboarding" }));
  expect(view.getByRole("heading", { name: "Settings" })).toBeTruthy();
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
  expect(view.getByRole("heading", { name: "Open a workout" })).toBeTruthy();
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
  expect(view.getByRole("heading", { name: "Workouts" })).toBeTruthy();

  hydrated = true;
  view.rerender(<App />);
  expect(view.getByRole("heading", { name: "Workouts" })).toBeTruthy();

  act(() => useStore.getState().setSyncUser(userId));
  expect(view.getByRole("heading", { name: "Open a workout" })).toBeTruthy();
});

test.each(["/login", "/w/push-day", "/e/bench-press", "/settings"])(
  "desktop onboarding leaves %s available on first visit",
  (route) => {
    desktop = true;
    pathname = route;
    const view = render(<App />);
    expect(view.queryByRole("heading", { name: "Open a workout" })).toBeNull();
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
