"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { CreditCard, LoaderCircle, Lock, Wallet } from "lucide-react";
import { toast } from "sonner";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { cn, formatSek } from "@/lib/utils";

export function DemoPaymentForm({
  orderId,
  totalSek,
  companyName,
}: {
  orderId: string;
  totalSek: number;
  companyName: string;
}) {
  const router = useRouter();
  const [method, setMethod] = React.useState("card");
  const [pending, setPending] = React.useState<"pay" | "cancel" | null>(null);

  const pay = async () => {
    setPending("pay");
    try {
      const res = await fetch("/api/stripe/demo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error);
      router.push(body.url);
    } catch (error) {
      toast.error(error instanceof Error && error.message ? error.message : "Demobetalningen misslyckades.");
      setPending(null);
    }
  };

  return (
    <div className="grid gap-5 rounded-3xl border bg-card p-6 sm:p-8">
      <Alert variant="warning">
        <Lock />
        <AlertTitle>Demoläge – simulerad Stripe Checkout</AlertTitle>
        <AlertDescription>
          Här skulle köparen skickas till Stripes säkra betalsida. Inga pengar dras. Lägg in STRIPE_SECRET_KEY och
          Supabase för riktiga betalningar.
        </AlertDescription>
      </Alert>
      <div>
        <p className="text-sm text-muted-foreground">Betala till {companyName}</p>
        <p className="text-4xl font-extrabold tracking-tight tabular-nums">{formatSek(totalSek)}</p>
      </div>
      <RadioGroup value={method} onValueChange={setMethod} aria-label="Betalsätt (demo)" className="grid gap-3">
        {[
          { value: "card", label: "Kort (testkort 4242 4242 4242 4242)", icon: CreditCard },
          { value: "klarna", label: "Klarna – betala senare", icon: Wallet },
        ].map((option) => (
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
      <Button size="xl" onClick={pay} disabled={pending !== null}>
        {pending === "pay" ? <LoaderCircle className="animate-spin" /> : <Lock />}
        Betala {formatSek(totalSek)} (demo)
      </Button>
      <Button
        variant="ghost"
        disabled={pending !== null}
        onClick={() => {
          setPending("cancel");
          router.push(`/kassa?avbruten=${orderId}`);
        }}
      >
        Avbryt och gå tillbaka till kassan
      </Button>
    </div>
  );
}
