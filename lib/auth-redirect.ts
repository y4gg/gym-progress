import { authClient } from "@/lib/auth-client";

const signedOutMarker = "gym-progress:signed-out";

export function markSignedOut(sessionId: string) {
  try {
    window.localStorage.setItem(signedOutMarker, sessionId);
  } catch {
    // Keep sign-out usable when browser storage is blocked.
  }
}

export function clearSignedOutMarker(sessionId: string) {
  try {
    // A cached copy of the session that just signed out must not re-enable SSO.
    if (window.localStorage.getItem(signedOutMarker) === sessionId) return;
    window.localStorage.removeItem(signedOutMarker);
    window.sessionStorage.removeItem(signedOutMarker);
  } catch {
    // Storage is optional for explicit sign-in.
  }
}

export function canAutoSignIn() {
  try {
    return !window.localStorage.getItem(signedOutMarker) &&
      !window.sessionStorage.getItem(signedOutMarker);
  } catch {
    // Keep explicit sign-out effective when browser storage is unavailable.
    return false;
  }
}

export async function startY4SignIn({
  callbackURL,
  errorCallbackURL,
  silent = false,
}: {
  callbackURL: URL;
  errorCallbackURL: URL;
  silent?: boolean;
}) {
  const result = await authClient.signIn.social({
    provider: "y4",
    callbackURL: callbackURL.href,
    errorCallbackURL: errorCallbackURL.href,
    // Navigate the top-level document so Y4 can use its existing session.
    disableRedirect: true,
    ...(silent ? { additionalParams: { prompt: "none" } } : {}),
  });

  if (result.error) {
    throw new Error(result.error.message ?? "Y4 Account sign-in failed.");
  }
  if (!result.data?.url) throw new Error("Y4 Account sign-in could not start.");
  return result.data.url;
}
