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

const signInSocial = mock(async () => ({ error: null }));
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
  });
});
