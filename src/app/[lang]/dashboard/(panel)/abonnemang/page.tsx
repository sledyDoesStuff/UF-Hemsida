import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import {
  BadgeCheck,
  CircleAlert,
  Clock,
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
import { FeeSwishPanel } from "@/components/dashboard/fee-swish-panel";
import { PlanCard } from "@/components/plans/plan-card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { canPayFeeByCard } from "@/lib/billing";
import { CURRENT_SCHOOL_YEAR } from "@/lib/constants";
import { data, requireOwnCompany } from "@/lib/data";
import { LISTING_FEE_SEK, PLANS, plusBreakEvenSek } from "@/lib/plans";
import type { CompanyBilling } from "@/lib/types";
import { feeSwishConfig, feeSwishReference } from "@/lib/swish-fee";
import { formatDate, formatSek } from "@/lib/utils";
import type { Locale } from "@/lib/i18n/config";
import { getLocale, getT } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("Abonnemang") };
}

export default function SubscriptionPage({ searchParams }: PageProps<"/[lang]/dashboard/abonnemang">) {
  return (
    <Suspense fallback={<SubscriptionSkeleton />}>
      <Subscription searchParams={searchParams} />
    </Suspense>
  );
}

async function Subscription({ searchParams }: { searchParams: PageProps<"/[lang]/dashboard/abonnemang">["searchParams"] }) {
  const [t, locale] = await Promise.all([getT(), getLocale()]);
  const [{ company }, query] = await Promise.all([requireOwnCompany("/dashboard/abonnemang"), searchParams]);
  const billing = await data.getBilling(company.id);
  const feePaid = Boolean(billing.listingFeePaidAt);
  const isPlus = billing.plan === "plus";
  const card = canPayFeeByCard();
  const swish = feeSwishConfig();
  const swishPending = billing.feeSwishRequest?.status === "pending";

  return (
    <div className="grid gap-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">{t("Abonnemang")}</h2>
        <p className="text-muted-foreground">{t("Registreringsavgift, nivå och kvitton för {namn}.", { namn: company.name })}</p>
      </div>

      <Notices query={query} feePaid={feePaid} />

      {/* Registreringsavgift */}
      <section
        id="registrering"
        aria-labelledby="registrering-rubrik"
        className="grid scroll-mt-24 gap-6 rounded-3xl border bg-card p-6 sm:p-8"
      >
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 gap-4">
            <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-brand-soft text-brand-strong">
              <Store className="size-5" aria-hidden />
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 id="registrering-rubrik" className="text-lg font-bold tracking-tight">
                  {t("Registreringsavgift")}
                </h3>
                {feePaid ? (
                  <Badge variant="emerald">
                    <BadgeCheck aria-hidden /> {t("Betald")}
                  </Badge>
                ) : swishPending ? (
                  <Badge variant="amber">
                    <Clock aria-hidden /> {t("Väntar på godkännande")}
                  </Badge>
                ) : (
                  <Badge variant="amber">
                    <CircleAlert aria-hidden /> {t("Ej betald")}
                  </Badge>
                )}
              </div>
              <p className="mt-1 max-w-xl text-sm text-muted-foreground">
                {feePaid
                  ? t("Betald {datum} – butiken får synas på UF-Torget under läsåret {år}.", {
                      datum: formatDate(billing.listingFeePaidAt!, locale),
                      år: CURRENT_SCHOOL_YEAR,
                    })
                  : card && swish
                    ? t("En engångsavgift på {avgift} kr för att synas på UF-Torget under läsåret {år}. Betalar ni med kort publiceras butiken direkt. Swishar ni publiceras den när vi har sett betalningen – oftast samma dag.", { avgift: LISTING_FEE_SEK, år: CURRENT_SCHOOL_YEAR })
                    : swish
                      ? t("En engångsavgift på {avgift} kr för att synas på UF-Torget under läsåret {år}. Swisha till UF-Torget nedan – butiken publiceras när vi har sett betalningen, oftast samma dag.", { avgift: LISTING_FEE_SEK, år: CURRENT_SCHOOL_YEAR })
                      : card
                        ? t("En engångsavgift på {avgift} kr för att synas på UF-Torget under läsåret {år}. Betala med kort eller Swish – butiken publiceras direkt när betalningen är klar.", { avgift: LISTING_FEE_SEK, år: CURRENT_SCHOOL_YEAR })
                        : t("En engångsavgift på {avgift} kr för att synas på UF-Torget under läsåret {år}. Betalningen är inte igång ännu – kontakta UF-Torget så hjälper vi er.", { avgift: LISTING_FEE_SEK, år: CURRENT_SCHOOL_YEAR })}
              </p>
            </div>
          </div>
          {!feePaid && card && !swishPending && (
            <BillingCheckoutButton kind="listing_fee" className="shrink-0">
              {swish
                ? t("Betala med kort – {avgift} kr", { avgift: LISTING_FEE_SEK })
                : t("Betala {avgift} kr och publicera", { avgift: LISTING_FEE_SEK })}
            </BillingCheckoutButton>
          )}
        </div>

        {!feePaid && swish && (
          <div className="grid gap-4 border-t pt-6">
            {!swishPending && (
              <h4 className="inline-flex items-center gap-2 font-bold">
                <Smartphone className="size-5 text-sun-strong" aria-hidden />
                {card ? t("Eller swisha till UF-Torget") : t("Swisha till UF-Torget")}
              </h4>
            )}
            <FeeSwishPanel
              number={swish.number}
              displayNumber={swish.displayNumber}
              recipientName={swish.recipientName}
              reference={feeSwishReference(company.id)}
              amountSek={LISTING_FEE_SEK}
              latest={
                billing.feeSwishRequest
                  ? {
                      status: billing.feeSwishRequest.status,
                      note: billing.feeSwishRequest.note,
                      amountSek: billing.feeSwishRequest.amountSek,
                      createdLabel: formatDate(billing.feeSwishRequest.createdAt, locale),
                    }
                  : null
              }
            />
          </div>
        )}
      </section>

      {/* Nivåer */}
      <section aria-labelledby="nivaer-rubrik" className="grid gap-4">
        <div>
          <h3 id="nivaer-rubrik" className="text-lg font-bold tracking-tight">
            {t("Er nivå")}
          </h3>
          <p className="text-sm text-muted-foreground">
            {t("Plus lönar sig redan vid ungefär {belopp} i kort- och Klarnaförsäljning per månad – tack vare den lägre avgiften.", { belopp: formatSek(plusBreakEvenSek()) })}
          </p>
        </div>
        <div className="grid items-stretch gap-4 md:grid-cols-2">
          <PlanCard plan={PLANS.bas} current={!isPlus}>
            {!isPlus && (
              <p className="rounded-2xl bg-secondary/60 p-3 text-sm text-muted-foreground">
                {t("Ingår när registreringsavgiften är betald.")}
              </p>
            )}
          </PlanCard>
          <PlanCard plan={PLANS.plus} current={isPlus}>
            {isPlus ? (
              <PlusStatus billing={billing} locale={locale} />
            ) : (
              <>
                <BillingCheckoutButton kind="plus" variant="navy" disabled={!feePaid}>
                  {t("Uppgradera till Plus – {pris} kr/mån", { pris: PLANS.plus.monthlyPriceSek })}
                </BillingCheckoutButton>
                <p className="text-xs text-muted-foreground">
                  {feePaid
                    ? t("Betalas med kort varje månad. Ingen bindningstid – säg upp när ni vill.")
                    : t("Betala registreringsavgiften först, sedan kan ni uppgradera.")}
                </p>
              </>
            )}
          </PlanCard>
        </div>
      </section>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <Receipts billing={billing} locale={locale} />
        <FeesExplained cardFeePercent={PLANS[billing.plan].cardFeePercent} />
      </div>
    </div>
  );
}

async function Notices({ query, feePaid }: { query: Record<string, string | string[] | undefined>; feePaid: boolean }) {
  const t = await getT();
  return (
    <>
      {query.valkommen === "1" && !feePaid && (
        <Alert variant="success">
          <PartyPopper aria-hidden />
          <AlertTitle>{t("Butiken är sparad!")}</AlertTitle>
          <AlertDescription>
            <p>
              {t("Den är ett utkast tills registreringsavgiften ({avgift} kr) är betald. Betala nedan när ni är redo att synas på UF-Torget.", { avgift: LISTING_FEE_SEK })}
            </p>
          </AlertDescription>
        </Alert>
      )}
      {query.plus === "aktiv" && (
        <Alert variant="success">
          <Sparkles aria-hidden />
          <AlertTitle>{t("Välkommen till Plus!")}</AlertTitle>
          <AlertDescription>
            <p>
              {t("Ni kan nu visa upp till {antal} produkter, få statistik och lägga till en kampanjbanner. Avgiften på kortförsäljning är sänkt till {procent} %.", { antal: PLANS.plus.visibleProductLimit, procent: PLANS.plus.cardFeePercent })}
            </p>
            <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 font-semibold">
              <Link href="/dashboard/produkter" className="underline underline-offset-4">
                {t("Visa fler produkter")}
              </Link>
              <Link href="/dashboard/statistik" className="underline underline-offset-4">
                {t("Se statistiken")}
              </Link>
              <Link href="/dashboard/profil#kampanjbanner" className="underline underline-offset-4">
                {t("Skriv en kampanjbanner")}
              </Link>
            </p>
          </AlertDescription>
        </Alert>
      )}
      {query.betalning === "avbruten" && (
        <Alert variant="info">
          <Info aria-hidden />
          <AlertTitle>{t("Betalningen avbröts")}</AlertTitle>
          <AlertDescription>
            <p>{t("Inga pengar har dragits. Ni kan försöka igen när ni vill.")}</p>
          </AlertDescription>
        </Alert>
      )}
      {query.betalning === "behandlas" && (
        <Alert variant="info">
          <Info aria-hidden />
          <AlertTitle>{t("Betalningen behandlas")}</AlertTitle>
          <AlertDescription>
            <p>{t("Stripe bekräftar betalningen. Ladda om sidan om en liten stund.")}</p>
          </AlertDescription>
        </Alert>
      )}
      {query.betalning === "fel" && (
        <Alert variant="destructive">
          <CircleAlert aria-hidden />
          <AlertTitle>{t("Det gick inte att öppna betalningen")}</AlertTitle>
          <AlertDescription>
            <p>{t("Försök igen om en stund. Har pengar dragits bekräftas betalningen automatiskt.")}</p>
          </AlertDescription>
        </Alert>
      )}
    </>
  );
}

async function PlusStatus({ billing, locale }: { billing: CompanyBilling; locale: Locale }) {
  const t = await getT();
  const sub = billing.subscription;
  const periodEnd = sub?.currentPeriodEnd ? formatDate(sub.currentPeriodEnd, locale) : null;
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
          {pastDue ? t("Betalningen misslyckades") : cancelling ? t("Uppsagd") : t("Aktiv")}
        </p>
        <p className="mt-0.5">
          {pastDue
            ? t("Stripe försöker dra månadsavgiften igen. Uppdatera kortet i kvittomejlet från Stripe så behåller ni Plus.")
            : cancelling
              ? periodEnd
                ? t("Plus avslutas {datum}. Sedan går butiken över till Bas.", { datum: periodEnd })
                : t("Plus avslutas när perioden är slut. Sedan går butiken över till Bas.")
              : periodEnd
                ? t("Förnyas automatiskt {datum}.", { datum: periodEnd })
                : t("Förnyas automatiskt varje månad.")}
        </p>
      </div>
      <PlusCancellationButton cancelAtPeriodEnd={cancelling} periodEndLabel={periodEnd} />
    </>
  );
}

async function Receipts({ billing, locale }: { billing: CompanyBilling; locale: Locale }) {
  const t = await getT();
  return (
    <section aria-labelledby="kvitton-rubrik" className="rounded-3xl border bg-card p-5 sm:p-6">
      <h3 id="kvitton-rubrik" className="inline-flex items-center gap-2 text-lg font-bold tracking-tight">
        <Receipt className="size-5 text-muted-foreground" aria-hidden /> {t("Kvitton")}
      </h3>
      {billing.payments.length === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">{t("Inga betalningar till UF-Torget än.")}</p>
      ) : (
        <table className="mt-3 w-full text-sm">
          <caption className="sr-only">{t("Betalningar till UF-Torget")}</caption>
          <thead>
            <tr className="border-b text-left text-xs text-muted-foreground">
              <th scope="col" className="py-2 font-medium">
                {t("Datum")}
              </th>
              <th scope="col" className="py-2 font-medium">
                {t("Avser")}
              </th>
              <th scope="col" className="py-2 text-right font-medium">
                {t("Belopp")}
              </th>
              <th scope="col" className="py-2 text-right font-medium">
                <span className="sr-only">{t("Kvitto")}</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {billing.payments.map((payment) => (
              <tr key={payment.id}>
                <td className="py-2.5 pr-3 whitespace-nowrap text-muted-foreground">{formatDate(payment.paidAt, locale)}</td>
                <td className="py-2.5 pr-3">{t(payment.description)}</td>
                <td className="py-2.5 text-right font-semibold whitespace-nowrap tabular-nums">{formatSek(payment.amountSek)}</td>
                <td className="py-2.5 pl-3 text-right">
                  {payment.receiptUrl ? (
                    <a
                      href={payment.receiptUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-semibold whitespace-nowrap text-brand-strong hover:underline"
                    >
                      {t("Kvitto")} <ExternalLink className="size-3.5" aria-hidden />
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

async function FeesExplained({ cardFeePercent }: { cardFeePercent: number }) {
  const t = await getT();
  return (
    <aside aria-labelledby="avgifter-rubrik" className="rounded-3xl border bg-card p-5 text-sm sm:p-6">
      <h3 id="avgifter-rubrik" className="text-lg font-bold tracking-tight">
        {t("Så fungerar avgifterna")}
      </h3>
      <ul className="mt-3 grid gap-3">
        <li className="flex gap-3">
          <CreditCard className="mt-0.5 size-4 shrink-0 text-brand-strong" aria-hidden />
          <span>
            <strong>{t("Kort & Klarna:")}</strong>{" "}
            {t("pengarna går direkt till ert eget Stripe-konto. Stripes avgift dras där, och UF-Torget tar {procent} % av beloppet.", { procent: cardFeePercent })}
          </span>
        </li>
        <li className="flex gap-3">
          <Smartphone className="mt-0.5 size-4 shrink-0 text-sun-strong" aria-hidden />
          <span>
            <strong>{t("Swish:")}</strong> {t("kunden betalar direkt till ert Swish-nummer. UF-Torget tar ingen avgift.")}
          </span>
        </li>
        <li className="flex gap-3">
          <Rocket className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
          <span>
            <strong>{t("Registreringsavgift:")}</strong> {t("{avgift} kr en gång per läsår.", { avgift: LISTING_FEE_SEK })}{" "}
            <strong>Plus:</strong> {t("{pris} kr/mån, ingen bindningstid.", { pris: PLANS.plus.monthlyPriceSek })}
          </span>
        </li>
      </ul>
    </aside>
  );
}

async function SubscriptionSkeleton() {
  const t = await getT();
  return (
    <div className="grid gap-6" role="status" aria-label={t("Laddar abonnemanget…")}>
      <Skeleton className="h-10 w-64" />
      <Skeleton className="h-32 rounded-3xl" />
      <div className="grid gap-4 md:grid-cols-2">
        <Skeleton className="h-[28rem] rounded-3xl" />
        <Skeleton className="h-[28rem] rounded-3xl" />
      </div>
    </div>
  );
}
