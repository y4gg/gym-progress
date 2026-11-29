"use client";

import type { FormEvent } from "react";
import { useState } from "react";
import { ShieldAlert, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { AccountActionButton } from "@/components/account/account-action-button";
import { getAuthErrorMessage } from "@/components/account/auth-error";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { authClient } from "@/lib/auth-client";
import { useStore } from "@/lib/store";
import { markSignedOut } from "@/lib/auth-redirect";

export function DeleteAccountDialog({ disabled }: { disabled?: boolean }) {
  const router = useRouter();
  const clearData = useStore((state) => state.clearData);
  const [open, setOpen] = useState(false);
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isPending || disabled) return;
    setError(null);
    setIsPending(true);

    try {
      const result = await authClient.deleteUser({
        callbackURL: "/login",
      });

      if (result.error) {
        const message =
          result.error.code === "SESSION_EXPIRED"
            ? "Sign in again before deleting your account."
            : getAuthErrorMessage(result.error);
        setError(message);
        toast.error(message);
        return;
      }

      clearData();
      markSignedOut();
      toast.success("Account deleted.");
      setOpen(false);
      router.push("/");
      router.refresh();
    } catch {
      const message = "Account could not be deleted.";
      setError(message);
      toast.error(message);
    } finally {
      setIsPending(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (isPending) return;
        setOpen(nextOpen);
        setError(null);
      }}
    >
      <DialogTrigger asChild>
        <AccountActionButton
          className="text-destructive hover:text-destructive"
          disabled={disabled}
          icon={<Trash2 />}
          variant="ghost"
        >
          Delete my account &amp; data
        </AccountActionButton>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader className="items-center text-center">
          <div className="mb-1 flex size-12 items-center justify-center rounded-lg bg-destructive/10 text-destructive dark:bg-destructive/20">
            <ShieldAlert />
          </div>
          <DialogTitle className="text-2xl font-bold">
            Delete account?
          </DialogTitle>
          <DialogDescription>
            This deletes your account and clears workout data stored on this
            device.
          </DialogDescription>
        </DialogHeader>
        <form className="grid gap-4" onSubmit={handleSubmit}>
          <p className="text-sm text-muted-foreground">
            Y4 Account confirms your identity for account security.
          </p>
          {error ? (
            <p className="text-sm text-destructive" role="alert">
              {error}
            </p>
          ) : null}
          <DialogFooter className="grid grid-cols-2 sm:grid-cols-2">
            <DialogClose asChild>
              <Button
                className="h-14 text-lg font-semibold"
                type="button"
                variant="outline"
              >
                Cancel
              </Button>
            </DialogClose>
            <Button
              className="h-14 text-lg font-semibold"
              disabled={isPending}
              type="submit"
              variant="destructive"
            >
              {isPending ? "Deleting" : "Delete"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
