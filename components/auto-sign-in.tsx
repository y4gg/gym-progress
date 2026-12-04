"use client";

import { useEffect, useRef } from "react";

import { useAppPathname } from "@/components/app-navigation";
import { isLocalAppPathname, y4AutoSignInReturnParam } from "@/lib/app-routes";
import { authClient } from "@/lib/auth-client";
import {
  canAutoSignIn,
  clearSignedOutMarker,
  startY4SignIn,
} from "@/lib/auth-redirect";

export function AutoSignIn() {
  const pathname = useAppPathname();
  const { data: session, error, isPending } = authClient.useSession();
  const attempted = useRef(false);

  useEffect(() => {
    if (!isLocalAppPathname(pathname)) return;

    const location = new URL(window.location.href);
    if (location.searchParams.has(y4AutoSignInReturnParam)) {
      attempted.current = true;
      location.searchParams.delete(y4AutoSignInReturnParam);
      window.history.replaceState(null, "", location);
    }

    if (session) {
      clearSignedOutMarker(session.session.id);
      return;
    }
    if (error || isPending) return;

    let active = true;
    async function signInSilently() {
      if (!navigator.onLine || attempted.current || !canAutoSignIn()) return;
      attempted.current = true;

      const current = new URL(window.location.href);
      const callbackURL = new URL(current);
      callbackURL.searchParams.set(y4AutoSignInReturnParam, "1");
      const fallback = new URL("/login/return", current);
      fallback.searchParams.set(
        "returnTo",
        `${current.pathname}${current.search}${current.hash}`,
      );

      try {
        const url = await startY4SignIn({
          callbackURL,
          errorCallbackURL: fallback,
          silent: true,
        });
        if (active && window.location.href === current.href) {
          window.location.replace(url);
        }
      } catch {
        // Gym Ladder remains available as a guest if Y4 is unreachable.
      }
    }

    const timer = window.setTimeout(signInSilently, 0);
    window.addEventListener("online", signInSilently);
    return () => {
      active = false;
      window.clearTimeout(timer);
      window.removeEventListener("online", signInSilently);
    };
  }, [error, isPending, pathname, session]);

  return null;
}
