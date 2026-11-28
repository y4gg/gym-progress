import { afterEach, beforeEach, expect, mock, test } from "bun:test";
import { Window } from "happy-dom";
import type { ComponentProps } from "react";

const browser = new Window({ url: "http://localhost:3000" });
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
mock.module("next/link", () => ({
  default: (props: ComponentProps<"a">) => <a {...props} />,
}));
mock.module("sonner", () => ({ toast: { success: mock(), error: mock() } }));
mock.module("@/lib/auth-client", () => ({
  authClient: { signIn: { social: signInSocial } },
}));

const { act, cleanup, fireEvent, render } =
  await import("@testing-library/react");
const { AuthForm } = await import("./auth-form");

afterEach(cleanup);
beforeEach(() => signInSocial.mockClear());

test("login offers only Y4 Account sign-in", () => {
  const view = render(<AuthForm />);

  expect(
    view.getByRole("button", { name: "Continue with Y4 Account" }),
  ).toBeDefined();
  expect(view.queryByRole("textbox")).toBeNull();
  expect(view.queryByText("Google")).toBeNull();
  expect(view.queryByText("passkey")).toBeNull();
  expect(view.queryByText("magic link")).toBeNull();
});

test("Y4 sign-in starts the authorization redirect", async () => {
  const view = render(<AuthForm />);

  await act(async () => {
    fireEvent.click(view.getByRole("button", { name: "Continue with Y4 Account" }));
  });

  expect(signInSocial).toHaveBeenCalledWith({
    provider: "y4",
    callbackURL: "http://localhost:3000/",
    errorCallbackURL: "http://localhost:3000/login",
  });
});
