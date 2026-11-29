"use client";

import { useState } from "react";
import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { AccountActionButton } from "@/components/account/account-action-button";
import { authClient } from "@/lib/auth-client";
import { useStore } from "@/lib/store";
import { markSignedOut } from "@/lib/auth-redirect";

export function SignOutButton({ disabled }: { disabled?: boolean }) {
  const router = useRouter();
  const [isPending, setIsPending] = useState(false);

  async function handleSignOut() {
    setIsPending(true);

    try {
      const result = await authClient.signOut();

      if (result.error) {
        toast.error(result.error.message ?? "Sign out failed.");
        return;
      }

      useStore.getState().clearData();
      markSignedOut();
      toast.success("Signed out.");
      router.push("/");
      router.refresh();
    } catch {
      toast.error("Sign out failed.");
    } finally {
      setIsPending(false);
    }
  }

  return (
    <AccountActionButton
      disabled={disabled || isPending}
      icon={<LogOut />}
      onClick={handleSignOut}
      variant="ghost"
    >
      {isPending ? "Signing out" : "Sign out"}
    </AccountActionButton>
  );
}
