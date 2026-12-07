"use client";

import { useT } from "@/components/i18n/i18n-provider";
import { Check, Package, Percent, Sparkles } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { type PlanInfo } from "@/lib/plans";
import { cn } from "@/lib/utils";

/** Bas / Plus side by side – used in the dashboard (Abonnemang) and on /for-uf-foretag. */
export function PlanCard({
  plan,
  current = false,
  headingLevel = "h3",
  children,
}: {
  plan: PlanInfo;
  current?: boolean;
  headingLevel?: "h2" | "h3";
  /** Buttons / status under the feature list. */
  children?: React.ReactNode;
}) {
  const Heading = headingLevel;
  const t = useT();
  const plus = plan.id === "plus";
  return (
    <article
      className={cn(
        "flex h-full flex-col rounded-3xl border bg-card p-6 sm:p-7",
        plus && "border-navy/25 shadow-[0_1px_0_0_rgb(15_23_42/0.04),0_12px_32px_-16px_rgb(15_23_42/0.25)]",
        current && "ring-2 ring-brand",
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <Heading className="inline-flex items-center gap-2 text-xl font-extrabold tracking-tight">
            {plus && <Sparkles className="size-5 text-sun-strong" aria-hidden />}
            {t(plan.name)}
          </Heading>
          <p className="mt-0.5 text-sm text-muted-foreground">{t(plan.tagline)}</p>
        </div>
        {current && <Badge variant="emerald">{t("Er nivå")}</Badge>}
      </div>

      <p className="mt-5 flex items-baseline gap-1.5">
        {plan.monthlyPriceSek > 0 ? (
          <>
            <span className="text-4xl font-extrabold tracking-tight tabular-nums">{plan.monthlyPriceSek} kr</span>
            <span className="text-sm text-muted-foreground">{t("/ månad")}</span>
          </>
        ) : (
          <>
            <span className="text-4xl font-extrabold tracking-tight">0 kr</span>
            <span className="text-sm text-muted-foreground">{t("ingår i registreringen")}</span>
          </>
        )}
      </p>

      <dl className="mt-5 grid grid-cols-2 gap-2 text-sm">
        <div className="rounded-2xl bg-secondary/70 p-3">
          <dt className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <Package className="size-3.5" aria-hidden /> {t("Synliga produkter")}
          </dt>
          <dd className="mt-0.5 text-lg font-bold tabular-nums">{t("{antal} st", { antal: plan.visibleProductLimit })}</dd>
        </div>
        <div className="rounded-2xl bg-secondary/70 p-3">
          <dt className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <Percent className="size-3.5" aria-hidden /> {t("Avgift kort & Klarna")}
          </dt>
          <dd className="mt-0.5 text-lg font-bold tabular-nums">{plan.cardFeePercent} %</dd>
        </div>
      </dl>

      <ul className="mt-5 grid flex-1 content-start gap-2 text-sm">
        {plan.features.map((feature) => (
          <li key={feature} className="flex items-start gap-2">
            <Check className={cn("mt-0.5 size-4 shrink-0", plus ? "text-sun-strong" : "text-brand-strong")} aria-hidden />
            {t(feature)}
          </li>
        ))}
      </ul>

      {children && <div className="mt-6 grid gap-3">{children}</div>}
    </article>
  );
}
