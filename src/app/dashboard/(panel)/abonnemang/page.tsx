import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import {
  BadgeCheck,
  CircleAlert,
  CreditCard,
  ExternalLink,
  Info,
  PartyPopper,
  Receipt,
  Rocket,
  Smartphone,
  Sparkles,
  Store,
} from "lucide-react";

import { BillingCheckoutButton, PlusCancellationButton } from "@/components/dashboard/billing-buttons";
import { PlanCard } from "@/components/plans/plan-card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { CURRENT_SCHOOL_YEAR } from "@/lib/constants";
import { data, requireOwnCompany } from "@/lib/data";
import { LISTING_FEE_SEK, PLANS, plusBreakEvenSek } from "@/lib/plans";
import type { CompanyBilling } from "@/lib/types";
import { formatDate, formatSek } from "@/lib/utils";

export const metadata: Metadata = { title: "Abonnemang" };

export default function SubscriptionPage({ searchParams }: PageProps<"/dashboard/abonnemang">) {
  return (
    <Suspense fallback={<SubscriptionSkeleton />}>
      <Subscription searchParams={searchParams} />
    </Suspense>
  );
}

async function Subscription({ searchParams }: { searchParams: PageProps<"/dashboard/abonnemang">["searchParams"] }) {
  const [{ company }, query] = await Promise.all([requireOwnCompany("/dashboard/abonnemang"), searchParams]);
  const billing = await data.getBilling(company.id);
  const feePaid = Boolean(billing.listingFeePaidAt);
  const isPlus = billing.plan === "plus";

  return (
    <div className="grid gap-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Abonnemang</h2>
        <p className="text-muted-foreground">Registreringsavgift, nivå och kvitton för {company.name}.</p>
      </div>

      <Notices query={query} feePaid={feePaid} />

      {/* Registreringsavgift */}
      <section
        aria-labelledby="registrering-rubrik"
        className="flex flex-col gap-5 rounded-3xl border bg-card p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8"
      >
        <div className="flex min-w-0 gap-4">
          <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-brand-soft text-brand-strong">
            <Store className="size-5" aria-hidden />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 id="registrering-rubrik" className="text-lg font-bold tracking-tight">
                Registreringsavgift
              </h3>
              {feePaid ? (
                <Badge variant="emerald">
                  <BadgeCheck aria-hidden /> Betald
                </Badge>
              ) : (
                <Badge variant="amber">
                  <CircleAlert aria-hidden /> Ej betald
                </Badge>
              )}
            </div>
            {feePaid ? (
              <p className="mt-1 text-sm text-muted-foreground">
                Betald {formatDate(billing.listingFeePaidAt!)} – butiken får synas på UF-Torget under läsåret{" "}
                {CURRENT_SCHOOL_YEAR}.
              </p>
            ) : (
              <p className="mt-1 max-w-xl text-sm text-muted-foreground">
                En engångsavgift på {LISTING_FEE_SEK} kr för att synas på UF-Torget under läsåret {CURRENT_SCHOOL_YEAR}.
                Betala med kort eller Swish – butiken publiceras direkt när betalningen är klar.
              </p>
            )}
          </div>
        </div>
        {!feePaid && (
          <BillingCheckoutButton kind="listing_fee" className="shrink-0">
            Betala {LISTING_FEE_SEK} kr och publicera
          </BillingCheckoutButton>
        )}
      </section>

      {/* Nivåer */}
      <section aria-labelledby="nivaer-rubrik" className="grid gap-4">
        <div>
          <h3 id="nivaer-rubrik" className="text-lg font-bold tracking-tight">
            Er nivå
          </h3>
          <p className="text-sm text-muted-foreground">
            Plus lönar sig redan vid ungefär {formatSek(plusBreakEvenSek())} i kort- och Klarnaförsäljning per månad –
            tack vare den lägre avgiften.
          </p>
        </div>
        <div className="grid items-stretch gap-4 md:grid-cols-2">
          <PlanCard plan={PLANS.bas} current={!isPlus}>
            {!isPlus && (
              <p className="rounded-2xl bg-secondary/60 p-3 text-sm text-muted-foreground">
                Ingår när registreringsavgiften är betald.
              </p>
            )}
          </PlanCard>
          <PlanCard plan={PLANS.plus} current={isPlus}>
            {isPlus ? (
              <PlusStatus billing={billing} />
            ) : (
              <>
                <BillingCheckoutButton kind="plus" variant="navy" disabled={!feePaid}>
                  Uppgradera till Plus – {PLANS.plus.monthlyPriceSek} kr/mån
                </BillingCheckoutButton>
                <p className="text-xs text-muted-foreground">
                  {feePaid
                    ? "Betalas med kort varje månad. Ingen bindningstid – säg upp när ni vill."
                    : "Betala registreringsavgiften först, sedan kan ni uppgradera."}
                </p>
              </>
            )}
          </PlanCard>
        </div>
      </section>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <Receipts billing={billing} />
        <FeesExplained cardFeePercent={PLANS[billing.plan].cardFeePercent} />
      </div>
    </div>
  );
}

function Notices({ query, feePaid }: { query: Record<string, string | string[] | undefined>; feePaid: boolean }) {
  return (
    <>
      {query.valkommen === "1" && !feePaid && (
        <Alert variant="success">
          <PartyPopper aria-hidden />
          <AlertTitle>Butiken är sparad!</AlertTitle>
          <AlertDescription>
            <p>
              Den är ett utkast tills registreringsavgiften ({LISTING_FEE_SEK} kr) är betald. Betala nedan när ni är redo att
              synas på UF-Torget.
            </p>
          </AlertDescription>
        </Alert>
      )}
      {query.plus === "aktiv" && (
        <Alert variant="success">
          <Sparkles aria-hidden />
          <AlertTitle>Välkommen till Plus!</AlertTitle>
          <AlertDescription>
            <p>
              Ni kan nu visa upp till {PLANS.plus.visibleProductLimit} produkter, få statistik och lägga till en
              kampanjbanner. Avgiften på kortförsäljning är sänkt till {PLANS.plus.cardFeePercent} %.
            </p>
            <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 font-semibold">
              <Link href="/dashboard/produkter" className="underline underline-offset-4">
                Visa fler produkter
              </Link>
              <Link href="/dashboard/statistik" className="underline underline-offset-4">
                Se statistiken
              </Link>
              <Link href="/dashboard/profil#kampanjbanner" className="underline underline-offset-4">
                Skriv en kampanjbanner
              </Link>
            </p>
          </AlertDescription>
        </Alert>
      )}
      {query.betalning === "avbruten" && (
        <Alert variant="info">
          <Info aria-hidden />
          <AlertTitle>Betalningen avbröts</AlertTitle>
          <AlertDescription>
            <p>Inga pengar har dragits. Ni kan försöka igen när ni vill.</p>
          </AlertDescription>
        </Alert>
      )}
      {query.betalning === "behandlas" && (
        <Alert variant="info">
          <Info aria-hidden />
          <AlertTitle>Betalningen behandlas</AlertTitle>
          <AlertDescription>
            <p>Stripe bekräftar betalningen. Ladda om sidan om en liten stund.</p>
          </AlertDescription>
        </Alert>
      )}
      {query.betalning === "fel" && (
        <Alert variant="destructive">
          <CircleAlert aria-hidden />
          <AlertTitle>Det gick inte att öppna betalningen</AlertTitle>
          <AlertDescription>
            <p>Försök igen om en stund. Har pengar dragits bekräftas betalningen automatiskt.</p>
          </AlertDescription>
        </Alert>
      )}
    </>
  );
}

function PlusStatus({ billing }: { billing: CompanyBilling }) {
  const sub = billing.subscription;
  const periodEnd = sub?.currentPeriodEnd ? formatDate(sub.currentPeriodEnd) : null;
  const cancelling = Boolean(sub?.cancelAtPeriodEnd);
  const pastDue = sub?.status === "past_due";
  return (
    <>
      <div
        className={
          cancelling || pastDue
            ? "rounded-2xl bg-sun-soft/70 p-3 text-sm text-amber-900"
            : "rounded-2xl bg-brand-soft/70 p-3 text-sm text-emerald-900"
        }
      >
        <p className="flex items-center gap-1.5 font-semibold">
          {cancelling || pastDue ? <CircleAlert className="size-4" aria-hidden /> : <BadgeCheck className="size-4" aria-hidden />}
          {pastDue ? "Betalningen misslyckades" : cancelling ? "Uppsagd" : "Aktiv"}
        </p>
        <p className="mt-0.5">
          {pastDue
            ? "Stripe försöker dra månadsavgiften igen. Uppdatera kortet i kvittomejlet från Stripe så behåller ni Plus."
            : cancelling
              ? `Plus avslutas ${periodEnd ?? "när perioden är slut"}. Sedan går butiken över till Bas.`
              : periodEnd
                ? `Förnyas automatiskt ${periodEnd}.`
                : "Förnyas automatiskt varje månad."}
        </p>
      </div>
      <PlusCancellationButton cancelAtPeriodEnd={cancelling} periodEndLabel={periodEnd} />
    </>
  );
}

function Receipts({ billing }: { billing: CompanyBilling }) {
  return (
    <section aria-labelledby="kvitton-rubrik" className="rounded-3xl border bg-card p-5 sm:p-6">
      <h3 id="kvitton-rubrik" className="inline-flex items-center gap-2 text-lg font-bold tracking-tight">
        <Receipt className="size-5 text-muted-foreground" aria-hidden /> Kvitton
      </h3>
      {billing.payments.length === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">Inga betalningar till UF-Torget än.</p>
      ) : (
        <table className="mt-3 w-full text-sm">
          <caption className="sr-only">Betalningar till UF-Torget</caption>
          <thead>
            <tr className="border-b text-left text-xs text-muted-foreground">
              <th scope="col" className="py-2 font-medium">
                Datum
              </th>
              <th scope="col" className="py-2 font-medium">
                Avser
              </th>
              <th scope="col" className="py-2 text-right font-medium">
                Belopp
              </th>
              <th scope="col" className="py-2 text-right font-medium">
                <span className="sr-only">Kvitto</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {billing.payments.map((payment) => (
              <tr key={payment.id}>
                <td className="py-2.5 pr-3 whitespace-nowrap text-muted-foreground">{formatDate(payment.paidAt)}</td>
                <td className="py-2.5 pr-3">{payment.description}</td>
                <td className="py-2.5 text-right font-semibold whitespace-nowrap tabular-nums">{formatSek(payment.amountSek)}</td>
                <td className="py-2.5 pl-3 text-right">
                  {payment.receiptUrl ? (
                    <a
                      href={payment.receiptUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-semibold whitespace-nowrap text-brand-strong hover:underline"
                    >
                      Kvitto <ExternalLink className="size-3.5" aria-hidden />
                    </a>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}

function FeesExplained({ cardFeePercent }: { cardFeePercent: number }) {
  return (
    <aside aria-labelledby="avgifter-rubrik" className="rounded-3xl border bg-card p-5 text-sm sm:p-6">
      <h3 id="avgifter-rubrik" className="text-lg font-bold tracking-tight">
        Så fungerar avgifterna
      </h3>
      <ul className="mt-3 grid gap-3">
        <li className="flex gap-3">
          <CreditCard className="mt-0.5 size-4 shrink-0 text-brand-strong" aria-hidden />
          <span>
            <strong>Kort &amp; Klarna:</strong> pengarna går direkt till ert eget Stripe-konto. Stripes avgift dras där,
            och UF-Torget tar {cardFeePercent} % av beloppet.
          </span>
        </li>
        <li className="flex gap-3">
          <Smartphone className="mt-0.5 size-4 shrink-0 text-sun-strong" aria-hidden />
          <span>
            <strong>Swish:</strong> kunden betalar direkt till ert Swish-nummer. UF-Torget tar ingen avgift.
          </span>
        </li>
        <li className="flex gap-3">
          <Rocket className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
          <span>
            <strong>Registreringsavgift:</strong> {LISTING_FEE_SEK} kr en gång per läsår.
            {" "}
            <strong>Plus:</strong> {PLANS.plus.monthlyPriceSek} kr/mån, ingen bindningstid.
          </span>
        </li>
      </ul>
    </aside>
  );
}

function SubscriptionSkeleton() {
  return (
    <div className="grid gap-6" role="status" aria-label="Laddar abonnemanget…">
      <Skeleton className="h-10 w-64" />
      <Skeleton className="h-32 rounded-3xl" />
      <div className="grid gap-4 md:grid-cols-2">
        <Skeleton className="h-[28rem] rounded-3xl" />
        <Skeleton className="h-[28rem] rounded-3xl" />
      </div>
    </div>
  );
}
