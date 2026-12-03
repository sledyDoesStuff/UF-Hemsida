"use client";

import { Minus, Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { MAX_LINE_QUANTITY } from "@/lib/cart/store";
import { cn } from "@/lib/utils";

export function QuantityStepper({
  value,
  max,
  onChange,
  label,
  className,
  min = 1,
}: {
  value: number;
  max: number | null;
  onChange: (value: number) => void;
  /** Accessible name, e.g. the product name. */
  label: string;
  className?: string;
  min?: number;
}) {
  const limit = Math.min(max ?? MAX_LINE_QUANTITY, MAX_LINE_QUANTITY);
  return (
    <div
      role="group"
      aria-label={`Antal ${label}`}
      className={cn("inline-flex items-center rounded-full border bg-card p-0.5", className)}
    >
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-label={`Minska antal ${label}`}
        onClick={() => onChange(value - 1)}
        disabled={value <= min}
      >
        <Minus />
      </Button>
      <span className="w-7 text-center text-sm font-semibold tabular-nums" aria-live="polite">
        {value}
      </span>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-label={`Öka antal ${label}`}
        onClick={() => onChange(value + 1)}
        disabled={value >= limit}
      >
        <Plus />
      </Button>
    </div>
  );
}
