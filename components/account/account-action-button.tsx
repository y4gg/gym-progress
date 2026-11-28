"use client";

import type { ComponentProps, ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type AccountActionButtonProps = Omit<
  ComponentProps<typeof Button>,
  "children"
> & {
  children: ReactNode;
  icon: ReactNode;
};

export function AccountActionButton({
  children,
  className,
  icon,
  type = "button",
  variant = "outline",
  ...props
}: AccountActionButtonProps) {
  return (
    <Button
      className={cn(
        "h-16 w-full justify-start gap-3 rounded-none border-0 px-4 text-base shadow-none",
        className,
      )}
      type={type}
      variant={variant}
      {...props}
    >
      {icon}
      <span className="min-w-0 truncate">{children}</span>
    </Button>
  );
}
