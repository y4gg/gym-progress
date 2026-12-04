import type { ReactNode } from "react";

type EmptyStateProps = {
  icon?: ReactNode;
  title: string;
  children?: ReactNode;
};

export function EmptyState({ icon, title, children }: EmptyStateProps) {
  return (
    <div className="flex w-full flex-col items-center gap-4 px-4 py-6 text-center">
      <div className="flex flex-col items-center gap-2">
        {icon ? (
          <div aria-hidden="true" className="text-muted-foreground">
            {icon}
          </div>
        ) : null}
        <h2 className="text-lg font-semibold">{title}</h2>
      </div>
      {children}
    </div>
  );
}
