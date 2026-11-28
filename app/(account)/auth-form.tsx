"use client";

import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";

export function AuthForm() {
  const [isPending, setIsPending] = useState(false);

  async function continueWithY4() {
    if (isPending) return;
    setIsPending(true);

    try {
      const result = await authClient.signIn.social({
        provider: "y4",
        callbackURL: new URL("/", window.location.origin).toString(),
        errorCallbackURL: new URL("/login", window.location.origin).toString(),
      });

      if (result.error) {
        toast.error(result.error.message ?? "Y4 Account sign-in failed.");
      }
    } catch {
      toast.error("Y4 Account sign-in failed.");
    } finally {
      setIsPending(false);
    }
  }

  return (
    <main className="min-h-dvh px-6 py-10">
      <div className="mx-auto flex w-full max-w-sm flex-col gap-5">
        <h1 className="text-center text-4xl font-bold">Login</h1>
        <p className="text-center text-muted-foreground">
          Use your Y4 Account to access Gym Ladder.
        </p>
        <Button
          className="h-14 w-full text-base"
          disabled={isPending}
          onClick={() => void continueWithY4()}
          type="button"
        >
          {isPending ? "Connecting" : "Continue with Y4 Account"}
        </Button>
      </div>
    </main>
  );
}
