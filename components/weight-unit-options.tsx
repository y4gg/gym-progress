"use client";

import { useId } from "react";
import { cn } from "@/lib/utils";
import type { WeightUnit } from "@/lib/weight-units";

const weightUnits = [
  { value: "kg", label: "Kilograms" },
  { value: "lb", label: "Pounds" },
] as const;

export function WeightUnitOptions({
  value,
  onChange,
  className,
}: {
  value: WeightUnit;
  onChange: (unit: WeightUnit) => void;
  className?: string;
}) {
  const name = useId();

  return (
    <div className={cn("grid grid-cols-2 gap-1 rounded-lg bg-muted p-1", className)}>
      {weightUnits.map((unit) => (
        <label key={unit.value} className="min-w-0">
          <input
            type="radio"
            name={name}
            value={unit.value}
            checked={value === unit.value}
            onChange={() => onChange(unit.value)}
            className="peer sr-only"
          />
          <span className="flex min-h-11 cursor-pointer items-center justify-center rounded-md border border-transparent px-2 py-2 text-center text-sm font-medium text-muted-foreground hover:text-foreground peer-checked:border-border peer-checked:bg-background peer-checked:text-foreground peer-focus-visible:outline-2 peer-focus-visible:outline-foreground">
            {unit.label} ({unit.value})
          </span>
        </label>
      ))}
    </div>
  );
}
