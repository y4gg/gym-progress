"use client";

import { useEffect } from "react";

import { useAppPathname } from "@/components/app-navigation";
import { isLocalAppPathname } from "@/lib/app-routes";
import { authClient } from "@/lib/auth-client";
import {
  beginAutoSignIn,
  clearSignInMarkers,
  startY4SignIn,
} from "@/lib/auth-redirect";

export function AutoSignIn() {
  const pathname = useAppPathname();
  const { data: session, error, isPending } = authClient.useSession();

  useEffect(() => {
    if (session) {
      clearSignInMarkers(session.session.id);
      return;
    }
    if (error || isPending || !isLocalAppPathname(pathname)) return;

    let active = true;
    async function signInSilently() {
      if (!navigator.onLine || !beginAutoSignIn()) return;

      const current = new URL(window.location.href);
      const fallback = new URL("/login/return", current);
      fallback.searchParams.set(
        "returnTo",
        `${current.pathname}${current.search}${current.hash}`,
      );

      try {
        const url = await startY4SignIn({
          callbackURL: current,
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
