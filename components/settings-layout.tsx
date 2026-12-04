import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";

import { AppLink } from "@/components/app-navigation";
import { Button } from "@/components/ui/button";

export function SettingsLayout({
  title,
  back = true,
  children,
}: {
  title: string;
  back?: boolean;
  children: ReactNode;
}) {
  return (
    <main className="gym-page max-w-2xl">
      <div className="grid gap-4">
        <header className="flex min-h-11 flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <h1 className="gym-page-title">
            {title}
          </h1>
          {back && (
            <Button asChild variant="ghost" className="min-h-11 text-muted-foreground hover:text-foreground">
              <AppLink href="/settings" aria-label="Back to settings">
                <ArrowLeft aria-hidden="true" />
                Back
              </AppLink>
            </Button>
          )}
        </header>
        {children}
      </div>
    </main>
  );
}
