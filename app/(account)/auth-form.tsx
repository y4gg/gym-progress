"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { authClient } from "@/lib/auth-client";
import { consumeSignedOutMarker } from "@/lib/auth-redirect";

export function AuthForm() {
  const [isPending, setIsPending] = useState(false);
  const hasStartedRef = useRef(false);

  const continueWithY4 = useCallback(
    async ({ silent = false }: { silent?: boolean } = {}) => {
      if (isPending) return;
      setIsPending(true);

      try {
        await authClient.signIn.social({
          provider: "y4",
          callbackURL: new URL("/", window.location.origin).toString(),
          errorCallbackURL: new URL("/login", window.location.origin).toString(),
          ...(silent ? { additionalParams: { prompt: "none" } } : {}),
        });
      } finally {
        setIsPending(false);
      }
    },
    [isPending],
  );

  useEffect(() => {
    if (hasStartedRef.current) return;
    hasStartedRef.current = true;
    const silent =
      !window.location.search.includes("error=") && !consumeSignedOutMarker();
    const timer = window.setTimeout(() => {
      void continueWithY4({ silent });
    }, 0);
    return () => window.clearTimeout(timer);
  }, [continueWithY4]);

  return (
    <main className="flex min-h-dvh items-center justify-center px-6 py-10">
      <p className="text-sm text-muted-foreground">
        {isPending ? "Connecting to Y4 Account…" : "Redirecting to Y4 Account…"}
      </p>
    </main>
  );
}
