import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { CircleAlert, CreditCard, Info, Lock, PartyPopper, ShieldCheck, Smartphone } from "lucide-react";

import { StripeConnectCard } from "@/components/dashboard/stripe-connect-card";
import { SwishSettingsCard } from "@/components/dashboard/swish-settings-card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { paymentOptions, stripeConnectStatus } from "@/lib/company";
import { requireOwnCompany } from "@/lib/data";
import { isStripeConfigured } from "@/lib/env";
import { PLANS } from "@/lib/plans";
import { isPlaceholderStripeAccount, isStripeSimulated } from "@/lib/stripe";

export const metadata: Metadata = { title: "Betalningar" };

export default function PaymentsPage({ searchParams }: PageProps<"/dashboard/betalningar">) {
  return (
    <Suspense fallback={<PaymentsSkeleton />}>
      <Payments searchParams={searchParams} />
    </Suspense>
  );
}

async function Payments({ searchParams }: { searchParams: PageProps<"/dashboard/betalningar">["searchParams"] }) {
  const [{ company }, query] = await Promise.all([requireOwnCompany("/dashboard/betalningar"), searchParams]);
  const simulated = isStripeSimulated();
  const placeholder = !simulated && isPlaceholderStripeAccount(company.stripeAccountId);
  const status = stripeConnectStatus(company);
  const options = paymentOptions(company);
  const acceptsStripe = options.acceptsStripe && !placeholder;
  const { acceptsSwish } = options;

  return (
    <div className="grid gap-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Betalningar</h2>
        <p className="text-muted-foreground">
          Välj hur kunderna ska kunna betala. Ni kan använda ett av alternativen – eller båda.
        </p>
      </div>

      {query.publicerad === "1" && (
        <Alert variant="success">
          <PartyPopper aria-hidden />
          <AlertTitle>Tack! Butiken är publicerad</AlertTitle>
          <AlertDescription>
            <p>
              {company.name} syns nu på UF-Torget. Sista steget: välj hur kunderna ska betala. Är ingen i teamet 18 år?
              Aktivera Swish nedan – det tar en minut.
            </p>
          </AlertDescription>
        </Alert>
      )}
      {query.valkommen === "1" && (
        <Alert variant="success">
          <PartyPopper aria-hidden />
          <AlertTitle>Välkommen till UF-Torget!</AlertTitle>
          <AlertDescription>
            <p>
              Sista steget: välj hur kunderna ska betala. Är ingen i teamet 18 år? Aktivera Swish nedan – det tar en minut.
            </p>
          </AlertDescription>
        </Alert>
      )}
      {query.stripe === "demo" && (
        <Alert variant="info">
          <Info aria-hidden />
          <AlertTitle>Demoläge: Stripe-kontot är kopplat</AlertTitle>
          <AlertDescription>
            <p>
              I en riktig installation skickas ni nu till Stripe för att verifiera kontot. Klicka på &quot;Simulera
              godkännande (demo)&quot; för att aktivera kort &amp; Klarna i kassan.
            </p>
          </AlertDescription>
        </Alert>
      )}
      {query.stripe === "klart" &&
        (status === "active" ? (
          <Alert variant="success">
            <ShieldCheck aria-hidden />
            <AlertTitle>Stripe är aktivt!</AlertTitle>
            <AlertDescription>
              <p>Kunderna kan nu betala med kort och Klarna i er kassa.</p>
            </AlertDescription>
          </Alert>
        ) : (
          <Alert variant="info">
            <Info aria-hidden />
            <AlertTitle>Tack – uppgifterna är skickade till Stripe</AlertTitle>
            <AlertDescription>
              <p>
                {company.stripeDetailsSubmitted
                  ? "Stripe granskar kontot. Klicka på \"Uppdatera status\" om en stund."
                  : "Verifieringen är inte helt klar. Klicka på \"Fortsätt verifieringen hos Stripe\" för att slutföra."}
              </p>
            </AlertDescription>
          </Alert>
        ))}
      {query.stripe === "fel" && (
        <Alert variant="destructive">
          <CircleAlert aria-hidden />
          <AlertTitle>Det gick inte att öppna Stripe</AlertTitle>
          <AlertDescription>
            <p>Försök igen om en stund. Fungerar det fortfarande inte kan ni använda Swish så länge.</p>
          </AlertDescription>
        </Alert>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="grid gap-6">
          <StripeConnectCard
            status={status}
            detailsSubmitted={company.stripeDetailsSubmitted}
            available={simulated || isStripeConfigured()}
            simulated={simulated}
            placeholder={placeholder}
            cardFeePercent={PLANS[company.plan].cardFeePercent}
          />
          <SwishSettingsCard
            initial={{
              enabled: company.swishEnabled,
              number: company.swishNumber ?? "",
              recipientName: company.swishRecipientName ?? "",
            }}
          />
        </div>

        <aside className="grid gap-4 lg:sticky lg:top-24">
          <CheckoutPreview acceptsStripe={acceptsStripe} acceptsSwish={acceptsSwish} />
          <div className="rounded-3xl border bg-card p-5 text-sm">
            <p className="inline-flex items-center gap-2 font-semibold">
              <Lock className="size-4 text-brand-strong" aria-hidden /> Ert Swish-nummer skyddas
            </p>
            <p className="mt-2 text-muted-foreground">
              Numret visas aldrig publikt i butiken – bara i kassan för kunder som lagt en beställning, tillsammans med
              orderns unika referensnummer.
            </p>
            <Link href="/for-uf-foretag#betalningar" className="mt-3 inline-block font-semibold text-brand-strong hover:underline">
              Läs mer om betalningar
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}

/** What buyers see in /kassa with the currently saved settings. */
function CheckoutPreview({ acceptsStripe, acceptsSwish }: { acceptsStripe: boolean; acceptsSwish: boolean }) {
  const both = acceptsStripe && acceptsSwish;
  return (
    <div className="rounded-3xl border bg-card p-5">
      <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">Så ser kassan ut</p>
      <div className="mt-4 grid gap-2" aria-label="Förhandsvisning av kassans betalningsknappar">
        {acceptsStripe && (
          <div className="flex items-center gap-3 rounded-2xl border-2 border-brand bg-brand-soft/50 px-4 py-3 text-sm font-semibold">
            <CreditCard className="size-4 text-brand-strong" aria-hidden />
            {both ? "Betala direkt med Kort / Klarna" : "Betala säkert med Kort / Klarna"}
          </div>
        )}
        {acceptsSwish && (
          <div className="flex items-center gap-3 rounded-2xl border-2 border-amber-300 bg-sun-soft/60 px-4 py-3 text-sm font-semibold">
            <Smartphone className="size-4 text-sun-strong" aria-hidden />
            Betala med Swish
          </div>
        )}
        {!acceptsStripe && !acceptsSwish && (
          <>
            <div className="rounded-2xl bg-muted px-4 py-3 text-center text-sm font-semibold text-muted-foreground">
              Butiken förbereder sina betalningsalternativ
            </div>
            <p className="text-xs text-muted-foreground">
              Kunderna kan inte handla förrän Stripe är aktivt eller Swish är aktiverat. De kan fortfarande skicka
              meddelanden.
            </p>
          </>
        )}
      </div>
    </div>
  );
}

function PaymentsSkeleton() {
  return (
    <div className="grid gap-6" role="status" aria-label="Laddar betalningar…">
      <Skeleton className="h-10 w-64" />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="grid gap-6">
          <Skeleton className="h-96 rounded-3xl" />
          <Skeleton className="h-96 rounded-3xl" />
        </div>
        <Skeleton className="h-48 rounded-3xl" />
      </div>
    </div>
  );
}
