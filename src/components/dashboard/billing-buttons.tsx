"use client";

import * as React from "react";
import { CalendarX2, CreditCard, LoaderCircle, Lock, RotateCcw, Smartphone, Sparkles } from "lucide-react";
import { toast } from "sonner";

import { completeDemoBillingAction, setPlusCancellationAction, startBillingAction } from "@/app/dashboard/actions";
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
  const [pending, setPending] = React.useState(false);
  const start = async () => {
    setPending(true);
    try {
      const result = await startBillingAction(kind);
      // Success redirects; only errors come back.
      if (!result.ok) toast.error(result.error);
      setPending(false);
    } catch (error) {
      if (isRedirect(error)) return; // keep the spinner while the browser leaves for Stripe
      toast.error("Något gick fel. Kontrollera anslutningen och försök igen.");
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
  const [pending, startTransition] = React.useTransition();
  const [open, setOpen] = React.useState(false);
  const run = (cancel: boolean) =>
    startTransition(async () => {
      const result = await setPlusCancellationAction(cancel);
      if (result.ok) {
        toast.success(result.message);
        setOpen(false);
      } else toast.error(result.error);
    });

  if (cancelAtPeriodEnd) {
    return (
      <Button type="button" size="lg" onClick={() => run(false)} disabled={pending}>
        {pending ? <LoaderCircle className="animate-spin" /> : <RotateCcw />}
        Ångra uppsägningen
      </Button>
    );
  }
  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>
        <Button type="button" variant="outline" size="lg" disabled={pending}>
          <CalendarX2 /> Säg upp Plus
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Säga upp Plus?</AlertDialogTitle>
          <AlertDialogDescription>
            Ni behåller Plus {periodEndLabel ? `till och med ${periodEndLabel}` : "månaden ut"}. Sedan går butiken över
            till Bas: de tre första produkterna fortsätter att synas och resten döljs (inget raderas). Ni kan ångra
            uppsägningen fram till dess.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Behåll Plus</AlertDialogCancel>
          <AlertDialogAction
            onClick={(event) => {
              event.preventDefault();
              run(true);
            }}
            disabled={pending}
            className="bg-destructive text-white hover:bg-destructive/90"
          >
            {pending && <LoaderCircle className="animate-spin" />}
            Säg upp
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

/** The local stand-in for Stripe Checkout in pure demo mode. */
export function DemoBillingForm({ kind, amountLabel }: { kind: BillingKind; amountLabel: string }) {
  const [method, setMethod] = React.useState("card");
  const [pending, setPending] = React.useState(false);
  const options =
    kind === "listing_fee"
      ? [
          { value: "card", label: "Kort (testkort 4242 4242 4242 4242)", icon: CreditCard },
          { value: "swish", label: "Swish", icon: Smartphone },
        ]
      : [{ value: "card", label: "Kort (testkort 4242 4242 4242 4242)", icon: CreditCard }];

  const pay = async () => {
    setPending(true);
    try {
      const result = await completeDemoBillingAction(kind);
      if (!result.ok) toast.error(result.error);
      setPending(false);
    } catch (error) {
      if (isRedirect(error)) return;
      toast.error("Demobetalningen misslyckades.");
      setPending(false);
    }
  };

  return (
    <div className="grid gap-5">
      <RadioGroup value={method} onValueChange={setMethod} aria-label="Betalsätt (demo)" className="grid gap-3">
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
        Betala {amountLabel} (demo)
      </Button>
    </div>
  );
}
