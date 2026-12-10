import { Suspense } from "react";
import type { Metadata } from "next";
import { ShieldCheck } from "lucide-react";

import { CheckoutClient, CheckoutSkeleton, type CheckoutPrefill } from "@/components/checkout/checkout-client";
import { data, getViewer } from "@/lib/data";
import { isDemoMode } from "@/lib/env";
import { isStripeSimulated } from "@/lib/stripe";
import { getT } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return {
    title: t("Kassa"),
    robots: { index: false },
  };
}

export default async function CheckoutPage() {
  const t = await getT();
  return (
    <div className="container-page py-10 sm:py-12">
      <header className="mb-8 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{t("Kassa")}</h1>
          <p className="mt-1 text-muted-foreground">{t("En beställning per UF-företag – de skickar och tar betalt själva.")}</p>
        </div>
        <p className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-strong">
          <ShieldCheck className="size-4" aria-hidden /> {t("Trygg betalning med kort, Klarna eller Swish")}
        </p>
      </header>
      <Suspense fallback={<CheckoutSkeleton />}>
        <Checkout />
      </Suspense>
    </div>
  );
}

/** Signed in → the saved name, e-mail, phone and address are filled in. */
async function Checkout() {
  const viewer = await getViewer();
  let prefill: CheckoutPrefill | null = null;
  if (viewer) {
    try {
      const account = await data.getAccount(viewer);
      prefill = { ...account.profile, email: account.email ?? "" };
    } catch (error) {
      console.error("[kassa] could not read the saved details", error);
    }
  }
  return <CheckoutClient demo={isDemoMode() || isStripeSimulated()} prefill={prefill} signedIn={Boolean(viewer)} />;
}
