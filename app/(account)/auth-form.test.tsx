import { afterEach, beforeEach, expect, mock, test } from "bun:test";
import { Window } from "happy-dom";

const browser = new Window({ url: "http://localhost:3000/login?error=test" });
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
    data: { url: "https://account.y4.gg/authorize" },
    error: null,
  }),
);
mock.module("@/lib/auth-client", () => ({
  authClient: { signIn: { social: signInSocial } },
}));

const { act, cleanup, render } = await import("@testing-library/react");
const { AuthForm } = await import("./auth-form");

afterEach(cleanup);
beforeEach(() => signInSocial.mockClear());

test("login immediately starts interactive Y4 sign-in after a silent failure", async () => {
  const view = render(<AuthForm />);
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 10));
  });

  expect(view.queryByRole("button")).toBeNull();
  expect(signInSocial).toHaveBeenCalledWith({
    provider: "y4",
    callbackURL: "http://localhost:3000/",
    errorCallbackURL: "http://localhost:3000/login",
    disableRedirect: true,
  });
  expect(browser.location.href).toBe("https://account.y4.gg/authorize");
});

test("login shows a retry when Y4 sign-in cannot start", async () => {
  signInSocial.mockImplementationOnce(async () => ({
    data: null,
    error: { message: "Y4 is unavailable" },
  }));

  const view = render(<AuthForm />);
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 10));
  });

  expect(view.getByRole("status").textContent).toBe("Y4 is unavailable");
  expect(view.getByRole("button", { name: "Try again" })).toBeDefined();
});
