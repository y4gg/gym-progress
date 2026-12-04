"use client";

import { useState } from "react";
import { ChevronUp, ExternalLink, LogIn, LogOut, UserRound } from "lucide-react";
import { DropdownMenu } from "radix-ui";
import { toast } from "sonner";

import { AppLink, useAppRouter } from "@/components/app-navigation";
import { authClient } from "@/lib/auth-client";
import { markSignedOut } from "@/lib/auth-redirect";
import { useStore } from "@/lib/store";

const profileClassName =
  "gym-nav-item gym-focus flex min-h-12 w-full min-w-0 items-center gap-3 rounded-xl px-2 py-1 text-left text-sm";
const avatarClassName =
  "flex size-9 shrink-0 items-center justify-center rounded-xl bg-muted font-semibold text-foreground";
const itemClassName =
  "flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-3 text-sm font-medium outline-none data-highlighted:bg-accent data-disabled:pointer-events-none data-disabled:opacity-50";

export type UserMenuProps = {
  session: typeof authClient.$Infer.Session | null;
  isSessionPending: boolean;
  onNavigate?: () => void;
};

export function UserMenu({ session, isSessionPending, onNavigate }: UserMenuProps) {
  const router = useAppRouter();
  const [isSigningOut, setIsSigningOut] = useState(false);

  async function signOut(sessionId: string) {
    setIsSigningOut(true);
    try {
      const { error } = await authClient.signOut({ disableRedirect: true });
      if (error) {
        toast.error(error.message ?? "Sign out failed.");
        return;
      }
      markSignedOut(sessionId);
      useStore.getState().clearData();
      onNavigate?.();
      toast.success("Signed out.");
      router.push("/");
      router.refresh();
    } catch {
      toast.error("Sign out failed.");
    } finally {
      setIsSigningOut(false);
    }
  }

  if (!session) {
    if (isSessionPending) {
      return (
        <p className="flex min-h-12 items-center px-2 text-sm text-muted-foreground" role="status">
          Checking session…
        </p>
      );
    }

    return (
      <AppLink href="/login" onNavigate={onNavigate} className={profileClassName}>
        <span className={avatarClassName}>
          <LogIn className="size-5" aria-hidden="true" />
        </span>
        <span className="font-semibold">Sign in</span>
      </AppLink>
    );
  }

  const { email, name } = session.user;
  const displayName = name.trim();

  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger type="button" className={profileClassName}>
        <span className={avatarClassName} aria-hidden="true">
          {displayName.charAt(0).toUpperCase() || <UserRound className="size-5" />}
        </span>
        <span className="min-w-0 flex-1">
          {displayName && (
            <span className="block truncate font-semibold text-foreground">{displayName}</span>
          )}
          <span className="block truncate text-xs text-muted-foreground">{email}</span>
        </span>
        <ChevronUp className="size-4 shrink-0" aria-hidden="true" />
      </DropdownMenu.Trigger>
      <DropdownMenu.Content
        side="top"
        sideOffset={8}
        align="start"
        collisionPadding={16}
        className="gym-panel z-10 max-h-(--radix-dropdown-menu-content-available-height) w-(--radix-dropdown-menu-trigger-width) overflow-y-auto p-1 text-popover-foreground"
      >
        <DropdownMenu.Item asChild className={itemClassName} onSelect={onNavigate}>
          <a href="https://account.y4.gg/">
            <ExternalLink className="size-4 shrink-0" aria-hidden="true" />
            Manage Y4 Account
          </a>
        </DropdownMenu.Item>
        <DropdownMenu.Item
          className={itemClassName}
          disabled={isSigningOut}
          onSelect={() => void signOut(session.session.id)}
        >
          <LogOut className="size-4 shrink-0" aria-hidden="true" />
          {isSigningOut ? "Signing out…" : "Sign out"}
        </DropdownMenu.Item>
      </DropdownMenu.Content>
    </DropdownMenu.Root>
  );
}
