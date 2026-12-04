import { afterEach, beforeEach, expect, mock, test } from "bun:test";
import { Window } from "happy-dom";
import { StrictMode } from "react";

const origin = "http://localhost:3000";
const authorizeURL = "https://account.y4.gg/authorize";
const browser = new Window({ url: `${origin}/login` });
for (const name of [
  "window",
  "document",
  "navigator",
  "HTMLElement",
  "Element",
  "Node",
  "DocumentFragment",
  "MutationObserver",
  "CustomEvent",
  "Event",
  "getComputedStyle",
] as const) {
  Object.defineProperty(globalThis, name, {
    configurable: true,
    value: name === "window" ? browser : browser[name],
  });
}

type SignInResult = {
  data: { url: string } | null;
  error: { message: string } | null;
};
const signInSocial = mock(
  async (): Promise<SignInResult> => ({
    data: { url: authorizeURL },
    error: null,
  }),
);
let sessionId: string | null = null;
let isPending = false;
let pathname = "/";
mock.module("@/lib/auth-client", () => ({
  authClient: {
    signIn: { social: signInSocial },
    useSession: () => ({
      data: sessionId ? { session: { id: sessionId } } : null,
      isPending,
    }),
  },
}));
mock.module("@/components/app-navigation", () => ({ useAppPathname: () => pathname }));

const { cleanup, fireEvent, render, waitFor } = await import("@testing-library/react");
const { AuthForm } = await import("./auth-form");
const { default: LoginPage } = await import("./login/page");
const { GET: returnFromY4 } = await import("./login/return/route");
const { AutoSignIn } = await import("@/components/auto-sign-in");
const { markSignedOut } = await import("@/lib/auth-redirect");

afterEach(cleanup);
beforeEach(() => {
  signInSocial.mockClear();
  browser.location.href = `${origin}/login`;
  browser.localStorage.clear();
  browser.sessionStorage.clear();
  Object.defineProperty(browser.navigator, "onLine", { configurable: true, value: true });
  sessionId = null;
  isPending = false;
  pathname = "/";
});

test("explicit sign-in starts once with React Strict Mode enabled", async () => {
  const view = render(<StrictMode><AuthForm callbackFailed={false} /></StrictMode>);
  await waitFor(() => expect(browser.location.href).toBe(authorizeURL));

  expect(view.queryByRole("button")).toBeNull();
  expect(signInSocial).toHaveBeenCalledTimes(1);
  expect(signInSocial).toHaveBeenCalledWith({
    provider: "y4",
    callbackURL: `${origin}/`,
    errorCallbackURL: `${origin}/login`,
    disableRedirect: true,
  });
});

test("login shows a retry when Y4 sign-in cannot start", async () => {
  signInSocial.mockImplementationOnce(async () => ({
    data: null,
    error: { message: "Y4 is unavailable" },
  }));

  const view = render(<AuthForm callbackFailed={false} />);
  await waitFor(() => expect(view.getByRole("status").textContent).toBe("Y4 is unavailable"));
  expect(view.getByRole("button", { name: "Try again" })).toBeDefined();
});

test("an interactive callback failure waits for the user to retry", async () => {
  const view = render(await LoginPage({ searchParams: Promise.resolve({ error: "access_denied" }) }));
  expect(signInSocial).not.toHaveBeenCalled();
  fireEvent.click(view.getByRole("button", { name: "Try again" }));
  await waitFor(() => expect(browser.location.href).toBe(authorizeURL));
  expect(signInSocial).toHaveBeenCalledTimes(1);
});

test("auto sign-in can retry a failed check on reload in the same tab", async () => {
  pathname = "/e/bench/logs";
  const returnTo = `${pathname}?select=1#recent`;
  browser.location.href = `${origin}${returnTo}`;
  browser.sessionStorage.setItem("gym-progress:auto-sign-in", "1");
  isPending = true;
  const view = render(<StrictMode><AutoSignIn /></StrictMode>);
  expect(signInSocial).not.toHaveBeenCalled();

  isPending = false;
  view.rerender(<StrictMode><AutoSignIn /></StrictMode>);
  await waitFor(() => expect(browser.location.href).toBe(authorizeURL));
  expect(signInSocial).toHaveBeenCalledWith({
    provider: "y4",
    callbackURL: `${origin}${pathname}?select=1&y4AutoSignIn=1#recent`,
    errorCallbackURL: `${origin}/login/return?returnTo=${encodeURIComponent(returnTo)}`,
    disableRedirect: true,
    additionalParams: { prompt: "none" },
  });

  view.unmount();
  const response = returnFromY4(new Request(
    `${origin}/login/return?returnTo=${encodeURIComponent(returnTo)}&error=login_required`,
  ));
  expect(response.status).toBe(303);
  const returnedPath = response.headers.get("Location");
  expect(returnedPath).toBe(`${pathname}?select=1&y4AutoSignIn=1#recent`);
  browser.location.href = `${origin}${returnedPath}`;
  isPending = true;
  const returned = render(<StrictMode><AutoSignIn /></StrictMode>);
  isPending = false;
  returned.rerender(<StrictMode><AutoSignIn /></StrictMode>);
  await new Promise((resolve) => setTimeout(resolve, 10));
  expect(signInSocial).toHaveBeenCalledTimes(1);
  expect(browser.location.href).toBe(`${origin}${returnTo}`);

  returned.unmount();
  render(<AutoSignIn />);
  await waitFor(() => expect(browser.location.href).toBe(authorizeURL));
  expect(signInSocial).toHaveBeenCalledTimes(2);
});

test("a callback failure can only return to a local app screen", () => {
  const response = returnFromY4(new Request(
    `${origin}/login/return?returnTo=%2F%2Fother.example%2Foverview&error=login_required`,
  ));
  expect(response.headers.get("Location")).toBe("/?y4AutoSignIn=1");
});

test("auto sign-in keeps the offline app open until the connection returns", async () => {
  browser.location.href = `${origin}/`;
  Object.defineProperty(browser.navigator, "onLine", { configurable: true, value: false });
  render(<AutoSignIn />);

  await new Promise((resolve) => setTimeout(resolve, 10));
  expect(signInSocial).not.toHaveBeenCalled();
  expect(browser.location.href).toBe(`${origin}/`);

  Object.defineProperty(browser.navigator, "onLine", { configurable: true, value: true });
  browser.dispatchEvent(new browser.Event("online"));
  await waitFor(() => expect(browser.location.href).toBe(authorizeURL));
  expect(signInSocial).toHaveBeenCalledTimes(1);
});

test("signing out suppresses auto sign-in even if the old session is still cached", async () => {
  browser.location.href = `${origin}/`;
  markSignedOut("old-session");
  sessionId = "old-session";
  const view = render(<AutoSignIn />);
  sessionId = null;
  view.rerender(<AutoSignIn />);
  await new Promise((resolve) => setTimeout(resolve, 10));
  expect(signInSocial).not.toHaveBeenCalled();

  sessionId = "new-session";
  view.rerender(<AutoSignIn />);
  sessionId = null;
  view.rerender(<AutoSignIn />);
  await waitFor(() => expect(browser.location.href).toBe(authorizeURL));
  expect(signInSocial).toHaveBeenCalledTimes(1);
});
