import { Suspense } from "react";
import type { Metadata } from "next";
import { ShieldCheck } from "lucide-react";

import { CheckoutClient, CheckoutSkeleton } from "@/components/checkout/checkout-client";
import { isDemoMode } from "@/lib/env";
import { isStripeSimulated } from "@/lib/stripe";

export const metadata: Metadata = {
  title: "Kassa",
  robots: { index: false },
};

export default function CheckoutPage() {
  return (
    <div className="container-page py-10 sm:py-12">
      <header className="mb-8 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Kassa</h1>
          <p className="mt-1 text-muted-foreground">En beställning per UF-företag – de skickar och tar betalt själva.</p>
        </div>
        <p className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-strong">
          <ShieldCheck className="size-4" aria-hidden /> Trygg betalning med kort, Klarna eller Swish
        </p>
      </header>
      <Suspense fallback={<CheckoutSkeleton />}>
        <CheckoutClient demo={isDemoMode() || isStripeSimulated()} />
      </Suspense>
    </div>
  );
}
