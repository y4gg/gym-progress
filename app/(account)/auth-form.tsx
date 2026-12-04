"use client";

import { useCallback, useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { startY4SignIn } from "@/lib/auth-redirect";

const signInError = "Y4 Account sign-in failed. Please try again.";

export function AuthForm({ callbackFailed }: { callbackFailed: boolean }) {
  const [error, setError] = useState(callbackFailed ? signInError : null);

  const continueWithY4 = useCallback(async () => {
    setError(null);
    try {
      const url = await startY4SignIn({
        callbackURL: new URL("/", window.location.origin),
        errorCallbackURL: new URL("/login", window.location.origin),
      });
      window.location.replace(url);
    } catch (error) {
      setError(error instanceof Error ? error.message : signInError);
    }
  }, []);

  useEffect(() => {
    if (callbackFailed) return;
    const timer = window.setTimeout(() => void continueWithY4(), 0);
    return () => window.clearTimeout(timer);
  }, [callbackFailed, continueWithY4]);

  return (
    <main className="flex min-h-dvh items-center justify-center px-6 py-10">
      <div className="flex flex-col items-center gap-4 text-center">
        <p className="text-sm text-muted-foreground" role="status">
          {error ?? "Connecting to Y4 Account…"}
        </p>
        {error && (
          <Button onClick={continueWithY4} type="button" variant="outline">
            Try again
          </Button>
        )}
      </div>
    </main>
  );
}
