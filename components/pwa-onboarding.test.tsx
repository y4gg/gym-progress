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
const desktopMode = browser.matchMedia("(min-width: 1024px)");
Object.defineProperty(desktopMode, "matches", { get: () => desktop });
const mobile = browser.matchMedia("(max-width: 767px)");
Object.defineProperty(mobile, "matches", { value: true });
const originalMatchMedia = browser.matchMedia.bind(browser);
browser.matchMedia = (query: string) =>
  query === "(display-mode: standalone)"
    ? displayMode
    : query === "(min-width: 1024px)"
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

test("first browser visit can choose and save units through the desktop tour", async () => {
  desktop = true;
  const view = render(<App />);
  expect(view.getByRole("progressbar").getAttribute("aria-valuetext")).toBe("Step 1 of 4");
  fireEvent.click(view.getByRole("button", { name: "Continue" }));
  expect(view.getByRole("heading", { name: "Choose your weight unit" })).toBeTruthy();
  fireEvent.click(view.getByRole("radio", { name: "Pounds (lb)" }));
  expect(useStore.getState().weightUnit).toBe("kg");
  fireEvent.click(view.getByRole("button", { name: "Continue" }));
  expect(view.getByRole("heading", { name: "Use the sidebar" })).toBeTruthy();
  expect(view.queryByRole("button", { name: "Open menu" })).toBeNull();
  fireEvent.click(view.getByRole("button", { name: "Back" }));
  expect((view.getByRole("radio", { name: "Pounds (lb)" }) as HTMLInputElement).checked).toBe(true);
  fireEvent.click(view.getByRole("button", { name: "Continue" }));
  fireEvent.click(view.getByRole("button", { name: "Continue" }));
  expect(view.getByText("Set 1, 135 lb × 8 reps")).toBeTruthy();
  fireEvent.click(view.getByRole("button", { name: "Get started" }));
  expect(view.getByRole("heading", { name: "Workouts" })).toBeTruthy();
  expect(useStore.getState().weightUnit).toBe("lb");
  await act(async () => {
    await useStore.persist.rehydrate();
  });
  expect(useStore.getState().weightUnit).toBe("lb");
  expect(browser.localStorage.getItem(getOnboardingStorageKey(userId!))).toBe("complete");
  view.unmount();
  expect(render(<App />).getByRole("heading", { name: "Workouts" })).toBeTruthy();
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
  fireEvent.click(view.getByRole("button", { name: "Continue" }));
  swipeLeft(view.getByRole("heading", { name: "Open your menu" }));
  expect(view.getByRole("heading", { name: "You found your launchpad" })).toBeTruthy();
  fireEvent.click(view.getByRole("button", { name: "Close menu" }));
  expect(view.getByRole("heading", { name: "You’re all set" })).toBeTruthy();
  fireEvent.click(view.getByRole("button", { name: "Get started" }));
  expect(browser.localStorage.getItem(getOnboardingStorageKey(userId!))).toBe("complete");
  view.unmount();
  expect(render(<App />).getByRole("heading", { name: "Workouts" })).toBeTruthy();
});

test("the mobile menu tutorial works without a touch gesture", () => {
  const view = render(<App />);
  fireEvent.click(view.getByRole("button", { name: "Continue" }));
  fireEvent.click(view.getByRole("button", { name: "Continue" }));
  fireEvent.click(view.getByRole("button", { name: "Open menu" }));
  expect(view.getByRole("heading", { name: "You found your launchpad" })).toBeTruthy();
  fireEvent.click(view.getByRole("button", { name: "Continue" }));
  expect(view.getByRole("heading", { name: "You’re all set" })).toBeTruthy();
});

test("guests can skip and replay from Settings without saving an unfinished unit choice", () => {
  desktop = true;
  userId = null;
  useStore.getState().setSyncUser(null);
  const view = render(<App />);
  fireEvent.click(view.getByRole("button", { name: "Continue" }));
  fireEvent.click(view.getByRole("radio", { name: "Pounds (lb)" }));
  fireEvent.click(view.getByRole("button", { name: "Skip onboarding" }));
  expect(useStore.getState().weightUnit).toBe("kg");
  expect(browser.localStorage.getItem(getOnboardingStorageKey("guest"))).toBe("complete");

  pathname = "/settings";
  view.rerender(<App><Settings /></App>);
  fireEvent.click(view.getByRole("button", { name: "Replay onboarding" }));
  expect(view.getByRole("heading", { name: "Welcome to Gym Ladder" })).toBeTruthy();
  fireEvent.click(view.getByRole("button", { name: "Skip onboarding" }));
  expect(view.getByRole("heading", { name: "Settings" })).toBeTruthy();
});

test("completion from the original installed tour is still scoped to the current account", () => {
  browser.localStorage.setItem(`gym-ladder-pwa-onboarding-1:${userId}`, "complete");
  const view = render(<App />);
  expect(view.getByRole("heading", { name: "Workouts" })).toBeTruthy();

  userId = `other-${testId}`;
  act(() => useStore.getState().setSyncUser(userId));
  expect(view.getByRole("heading", { name: "Welcome to Gym Ladder" })).toBeTruthy();
});

test("returning users with workouts keep their normal Home screen", () => {
  useStore.getState().addWorkout({ id: "workout-1", name: "Push day", exercises: [] });
  const view = render(<App />);
  expect(view.getByRole("heading", { name: "Workouts" })).toBeTruthy();
});

test("onboarding waits for local store hydration and initial sync", () => {
  hydrated = false;
  useStore.getState().setSyncUser(null);
  const view = render(<App />);
  expect(view.getByRole("heading", { name: "Workouts" })).toBeTruthy();

  hydrated = true;
  view.rerender(<App />);
  expect(view.getByRole("heading", { name: "Workouts" })).toBeTruthy();

  act(() => useStore.getState().setSyncUser(userId));
  expect(view.getByRole("heading", { name: "Welcome to Gym Ladder" })).toBeTruthy();
});

test.each(["/login", "/w/push-day", "/e/bench-press", "/settings"])(
  "onboarding leaves %s available on first visit",
  (route) => {
    pathname = route;
    const view = render(<App />);
    expect(view.queryByRole("heading", { name: "Welcome to Gym Ladder" })).toBeNull();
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
  expect(browser.localStorage.getItem(getOnboardingStorageKey(savedUserId))).toBe("complete");
});

test("storage failures still allow completion for the rest of the visit", () => {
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
