const signedOutMarker = "gym-progress:signed-out";

export function markSignedOut() {
  if (typeof window !== "undefined") {
    window.sessionStorage.setItem(signedOutMarker, "1");
  }
}

export function consumeSignedOutMarker() {
  if (typeof window === "undefined") return false;

  const wasSignedOut = window.sessionStorage.getItem(signedOutMarker) === "1";
  if (wasSignedOut) window.sessionStorage.removeItem(signedOutMarker);
  return wasSignedOut;
}
