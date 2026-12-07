"use client";

import { CreditCard, Smartphone } from "lucide-react";

import { cn } from "@/lib/utils";
import { useT } from "@/components/i18n/i18n-provider";

/** Small chips telling buyers how a UF company takes payment. */
export function PaymentBadges({
  acceptsStripe,
  acceptsSwish,
  className,
}: {
  acceptsStripe: boolean;
  acceptsSwish: boolean;
  className?: string;
}) {
  const t = useT();
  if (!acceptsStripe && !acceptsSwish) {
    return <span className={cn("text-xs text-muted-foreground", className)}>{t("Betalning öppnar snart")}</span>;
  }
  return (
    <span className={cn("flex flex-wrap items-center gap-1.5", className)}>
      {acceptsStripe && (
        <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-2 py-0.5 text-[11px] font-semibold text-secondary-foreground">
          <CreditCard className="size-3" aria-hidden /> {t("Kort & Klarna")}
        </span>
      )}
      {acceptsSwish && (
        <span className="inline-flex items-center gap-1 rounded-full bg-sun-soft px-2 py-0.5 text-[11px] font-semibold text-sun-strong">
          <Smartphone className="size-3" aria-hidden /> Swish
        </span>
      )}
    </span>
  );
}
