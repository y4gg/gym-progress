"use client";

import { DeleteAccountDialog } from "@/components/account/delete-account-dialog";
import { SignOutButton } from "@/components/account/sign-out-button";
import { SettingsLayout } from "@/components/settings-layout";
import { authClient } from "@/lib/auth-client";

export default function AccountPage() {
  const session = authClient.useSession();
  const actionsDisabled = session.isPending || !session.data;

  return (
    <SettingsLayout title="Account">
      <div className="grid max-w-md gap-5 lg:max-w-none">
        <section className="gym-row overflow-hidden" aria-labelledby="account-owner">
          <div className="border-b border-border px-5 py-4">
            <h2 id="account-owner" className="text-base font-semibold">
              Y4 Account
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Identity, security, and sign-in methods are managed by Y4 Account.
            </p>
          </div>
          <div className="divide-y divide-border">
            <SignOutButton disabled={actionsDisabled} />
            <DeleteAccountDialog disabled={actionsDisabled} />
          </div>
        </section>
        <div className="grid gap-2">
          <p className="px-1 text-xs text-muted-foreground">
            Gym Ladder manages your workouts and synced training data here.
          </p>
        </div>

        {!session.isPending && !session.data ? (
          <p className="text-sm text-muted-foreground">
            Login to manage your account.
          </p>
        ) : null}
      </div>
    </SettingsLayout>
  );
}
