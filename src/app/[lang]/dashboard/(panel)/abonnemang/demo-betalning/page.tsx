import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, Lock } from "lucide-react";

import { DemoBillingForm } from "@/components/dashboard/billing-buttons";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { CURRENT_SCHOOL_YEAR } from "@/lib/constants";
import { requireOwnCompany } from "@/lib/data";
import { type BillingKind, LISTING_FEE_SEK, PLANS } from "@/lib/plans";
import { isStripeSimulated } from "@/lib/stripe";
import { formatSek } from "@/lib/utils";
import { getT } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("Demobetalning"), robots: { index: false } };
}

const KINDS: Record<string, BillingKind> = { registrering: "listing_fee", plus: "plus" };

/** Stand-in for Stripe Checkout (registration fee / Plus) in pure demo mode. */
export default function DemoBillingPage({ searchParams }: PageProps<"/[lang]/dashboard/abonnemang/demo-betalning">) {
  return (
    <Suspense fallback={<Skeleton className="mx-auto h-96 max-w-xl rounded-3xl" />}>
      <DemoBilling searchParams={searchParams} />
    </Suspense>
  );
}

async function DemoBilling({ searchParams }: { searchParams: PageProps<"/[lang]/dashboard/abonnemang/demo-betalning">["searchParams"] }) {
  const t = await getT();
  const [{ company }, query] = await Promise.all([requireOwnCompany("/dashboard/abonnemang"), searchParams]);
  const kind = typeof query.avgift === "string" ? KINDS[query.avgift] : undefined;
  if (!isStripeSimulated() || !kind) notFound();
  if (kind === "listing_fee" && company.listingFeePaidAt) redirect("/dashboard/abonnemang");
  if (kind === "plus" && (company.plan === "plus" || !company.listingFeePaidAt)) redirect("/dashboard/abonnemang");

  const amount = kind === "listing_fee" ? LISTING_FEE_SEK : PLANS.plus.monthlyPriceSek;
  return (
    <div className="mx-auto grid max-w-xl gap-5 rounded-3xl border bg-card p-6 sm:p-8">
      <Alert variant="warning">
        <Lock aria-hidden />
        <AlertTitle>{t("Demoläge: simulerad Stripe Checkout")}</AlertTitle>
        <AlertDescription>
          {t("Här skickas ni annars till Stripes säkra betalsida. Inga pengar dras i demoläget.")}
        </AlertDescription>
      </Alert>
      <div>
        <p className="text-sm text-muted-foreground">
          {kind === "listing_fee"
            ? t("Registreringsavgift för {namn}, läsåret {år}", { namn: company.name, år: CURRENT_SCHOOL_YEAR })
            : t("UFtorget Plus för {namn}", { namn: company.name })}
        </p>
        <p className="text-4xl font-extrabold tracking-tight tabular-nums">
          {formatSek(amount)}
          {kind === "plus" && <span className="text-lg font-semibold text-muted-foreground"> {t("/ månad")}</span>}
        </p>
      </div>
      <DemoBillingForm kind={kind} amountLabel={formatSek(amount)} />
      <Button asChild variant="ghost">
        <Link href="/dashboard/abonnemang?betalning=avbruten">
          <ArrowLeft /> {t("Avbryt")}
        </Link>
      </Button>
    </div>
  );
}
