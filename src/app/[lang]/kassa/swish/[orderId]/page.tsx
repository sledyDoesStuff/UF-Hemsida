import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { OrderSummary } from "@/components/checkout/order-summary";
import { SwishPayment } from "@/components/checkout/swish-payment";
import { Skeleton } from "@/components/ui/skeleton";
import { isUuid } from "@/lib/api";
import { data } from "@/lib/data";
import { isDemoMode } from "@/lib/env";
import { getT } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return {
    title: t("Betala med Swish"),
    robots: { index: false },
  };
}

export default function SwishOrderPage({ params }: PageProps<"/[lang]/kassa/swish/[orderId]">) {
  return (
    <div className="container-page py-10 sm:py-12">
      <Suspense fallback={<SwishSkeleton />}>
        <SwishOrder params={params} />
      </Suspense>
    </div>
  );
}

async function SwishOrder({ params }: { params: PageProps<"/[lang]/kassa/swish/[orderId]">["params"] }) {
  const { orderId } = await params;
  if (!isUuid(orderId)) notFound();
  const order = await data.getPublicOrder(orderId);
  if (!order) notFound();
  if (order.paymentMethod !== "swish") redirect(`/kassa/tack/${order.id}`);
  const t = await getT();

  return (
    <div className="grid gap-8 lg:grid-cols-[1.5fr_1fr] lg:items-start">
      <div className="grid gap-4">
        {isDemoMode() && (
          <p className="rounded-2xl border border-amber-200 bg-sun-soft px-4 py-3 text-sm text-amber-900">
            <strong>{t("Demoläge:")}</strong>{" "}
            {t("Swish-numret är påhittat – skicka inga riktiga pengar. Logga in som UF-företaget för att bekräfta betalningen under Beställningar.")}
          </p>
        )}
        <SwishPayment order={order} />
      </div>
      <aside className="grid gap-4 lg:sticky lg:top-24">
        <OrderSummary order={order} />
        <p className="px-2 text-xs text-muted-foreground">
          {order.company.contactEmail
            ? t("Spara den här sidan – länken är ditt kvitto. Frågor? Kontakta {namn} på {epost}.", { namn: order.company.name, epost: order.company.contactEmail })
            : t("Spara den här sidan – länken är ditt kvitto. Frågor? Kontakta {namn} via deras butikssida.", { namn: order.company.name })}
        </p>
      </aside>
    </div>
  );
}

async function SwishSkeleton() {
  const t = await getT();
  return (
    <div className="grid gap-8 lg:grid-cols-[1.5fr_1fr]" role="status" aria-label={t("Laddar betalningen…")}>
      <Skeleton className="h-[34rem] rounded-3xl" />
      <Skeleton className="h-72 rounded-3xl" />
    </div>
  );
}
