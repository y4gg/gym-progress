"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";
import { consumeSignedOutMarker } from "@/lib/auth-redirect";

export function AuthForm() {
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const hasStartedRef = useRef(false);

  const continueWithY4 = useCallback(
    async ({ silent = false }: { silent?: boolean } = {}) => {
      if (isPending) return;
      setIsPending(true);
      setError(null);

      try {
        const result = await authClient.signIn.social({
          provider: "y4",
          callbackURL: new URL("/", window.location.origin).toString(),
          errorCallbackURL: new URL("/login", window.location.origin).toString(),
          // Keep the OAuth request in this document. Mobile browsers can
          // reject the cross-origin fetch after following the API redirect.
          disableRedirect: true,
          ...(silent ? { additionalParams: { prompt: "none" } } : {}),
        });

        if (result.error) {
          setError(result.error.message ?? "Y4 Account sign-in failed.");
          return;
        }

        const redirectURL = result.data?.url;
        if (!redirectURL) {
          setError("Y4 Account sign-in could not start.");
          return;
        }

        window.location.assign(redirectURL);
      } catch {
        setError("Y4 Account sign-in failed. Please try again.");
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
    <main className="flex min-h-[calc(100dvh-var(--top-safe-area))] items-center justify-center px-6 py-10">
      <div className="flex flex-col items-center gap-4 text-center">
        <p className="text-sm text-muted-foreground" role="status">
          {error ??
            (isPending
              ? "Connecting to Y4 Account…"
              : "Redirecting to Y4 Account…")}
        </p>
        {error ? (
          <Button
            onClick={() => void continueWithY4()}
            type="button"
            variant="outline"
          >
            Try again
          </Button>
        ) : null}
      </div>
    </main>
  );
}
