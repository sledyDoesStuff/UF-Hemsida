"use client";

import { useT } from "@/components/i18n/i18n-provider";
import * as React from "react";
import { CalendarX2, CreditCard, LoaderCircle, Lock, RotateCcw, Smartphone, Sparkles } from "lucide-react";
import { toast } from "sonner";

import { completeDemoBillingAction, setPlusCancellationAction, startBillingAction } from "@/app/actions/dashboard";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import type { BillingKind } from "@/lib/plans";
import { cn } from "@/lib/utils";

/** Server actions that redirect reject with Next's NEXT_REDIRECT digest – that is success. */
function isRedirect(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "digest" in error &&
    String((error as { digest: unknown }).digest).startsWith("NEXT_REDIRECT")
  );
}

/** "Betala 149 kr och publicera" / "Uppgradera till Plus" → Stripe Checkout (or the demo page). */
export function BillingCheckoutButton({
  kind,
  children,
  variant = "default",
  size = "lg",
  disabled = false,
  className,
}: {
  kind: BillingKind;
  children: React.ReactNode;
  variant?: "default" | "navy" | "outline";
  size?: "default" | "sm" | "lg";
  disabled?: boolean;
  className?: string;
}) {
  const t = useT();
  const [pending, setPending] = React.useState(false);
  const start = async () => {
    setPending(true);
    try {
      const result = await startBillingAction(kind);
      // Success redirects; only errors come back.
      if (!result.ok) toast.error(t(result.error));
      setPending(false);
    } catch (error) {
      if (isRedirect(error)) return; // keep the spinner while the browser leaves for Stripe
      toast.error(t("Något gick fel. Kontrollera anslutningen och försök igen."));
      setPending(false);
    }
  };
  return (
    <Button type="button" variant={variant} size={size} onClick={start} disabled={pending || disabled} className={className}>
      {pending ? <LoaderCircle className="animate-spin" /> : kind === "plus" ? <Sparkles /> : <Lock />}
      {children}
    </Button>
  );
}

/** "Säg upp Plus" (confirmation first) or "Ångra uppsägningen". */
export function PlusCancellationButton({ cancelAtPeriodEnd, periodEndLabel }: { cancelAtPeriodEnd: boolean; periodEndLabel: string | null }) {
  const t = useT();
  const [pending, startTransition] = React.useTransition();
  const [open, setOpen] = React.useState(false);
  const run = (cancel: boolean) =>
    startTransition(async () => {
      const result = await setPlusCancellationAction(cancel);
      if (result.ok) {
        toast.success(t(result.message ?? ""));
        setOpen(false);
      } else toast.error(t(result.error));
    });

  if (cancelAtPeriodEnd) {
    return (
      <Button type="button" size="lg" onClick={() => run(false)} disabled={pending}>
        {pending ? <LoaderCircle className="animate-spin" /> : <RotateCcw />}
        {t("Ångra uppsägningen")}
      </Button>
    );
  }
  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>
        <Button type="button" variant="outline" size="lg" disabled={pending}>
          <CalendarX2 /> {t("Säg upp Plus")}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t("Säga upp Plus?")}</AlertDialogTitle>
          <AlertDialogDescription>
            {periodEndLabel
              ? t("Ni behåller Plus till och med {datum}.", { datum: periodEndLabel })
              : t("Ni behåller Plus månaden ut.")}{" "}
            {t("Sedan går butiken över till Bas: de tre första produkterna fortsätter att synas och resten döljs (inget raderas). Ni kan ångra uppsägningen fram till dess.")}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>{t("Behåll Plus")}</AlertDialogCancel>
          <AlertDialogAction
            onClick={(event) => {
              event.preventDefault();
              run(true);
            }}
            disabled={pending}
            className="bg-destructive text-white hover:bg-destructive/90"
          >
            {pending && <LoaderCircle className="animate-spin" />}
            {t("Säg upp")}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

/** The local stand-in for Stripe Checkout in pure demo mode. */
export function DemoBillingForm({ kind, amountLabel }: { kind: BillingKind; amountLabel: string }) {
  const t = useT();
  const [method, setMethod] = React.useState("card");
  const [pending, setPending] = React.useState(false);
  const options =
    kind === "listing_fee"
      ? [
          { value: "card", label: t("Kort (testkort 4242 4242 4242 4242)"), icon: CreditCard },
          { value: "swish", label: "Swish", icon: Smartphone },
        ]
      : [{ value: "card", label: t("Kort (testkort 4242 4242 4242 4242)"), icon: CreditCard }];

  const pay = async () => {
    setPending(true);
    try {
      const result = await completeDemoBillingAction(kind);
      if (!result.ok) toast.error(t(result.error));
      setPending(false);
    } catch (error) {
      if (isRedirect(error)) return;
      toast.error(t("Demobetalningen misslyckades."));
      setPending(false);
    }
  };

  return (
    <div className="grid gap-5">
      <RadioGroup value={method} onValueChange={setMethod} aria-label={t("Betalsätt (demo)")} className="grid gap-3">
        {options.map((option) => (
          <label
            key={option.value}
            htmlFor={`demo-${option.value}`}
            className={cn(
              "flex cursor-pointer items-center gap-3 rounded-2xl border-2 p-4 transition",
              method === option.value ? "border-primary bg-brand-soft/40" : "border-border",
            )}
          >
            <RadioGroupItem id={`demo-${option.value}`} value={option.value} />
            <option.icon className="size-5" aria-hidden />
            <span className="font-semibold">{option.label}</span>
          </label>
        ))}
      </RadioGroup>
      <Button size="xl" onClick={pay} disabled={pending}>
        {pending ? <LoaderCircle className="animate-spin" /> : <Lock />}
        {t("Betala {pris} (demo)", { pris: amountLabel })}
      </Button>
    </div>
  );
}
