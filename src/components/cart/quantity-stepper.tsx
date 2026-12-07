"use client";

import { Minus, Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { MAX_LINE_QUANTITY } from "@/lib/cart/store";
import { cn } from "@/lib/utils";
import { useT } from "@/components/i18n/i18n-provider";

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
  const t = useT();
  return (
    <div
      role="group"
      aria-label={t("Antal {namn}", { namn: label })}
      className={cn("inline-flex items-center rounded-full border bg-card p-0.5", className)}
    >
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-label={t("Minska antal {namn}", { namn: label })}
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
        aria-label={t("Öka antal {namn}", { namn: label })}
        onClick={() => onChange(value + 1)}
        disabled={value >= limit}
      >
        <Plus />
      </Button>
    </div>
  );
}
