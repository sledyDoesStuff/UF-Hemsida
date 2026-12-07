import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { DemoPaymentForm } from "@/components/checkout/demo-payment-form";
import { OrderSummary } from "@/components/checkout/order-summary";
import { Skeleton } from "@/components/ui/skeleton";
import { isUuid } from "@/lib/api";
import { data } from "@/lib/data";
import { isStripeSimulated } from "@/lib/stripe";
import { getT } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return {
    title: t("Demobetalning"),
    robots: { index: false },
  };
}

/** Stand-in for Stripe Checkout in pure demo mode (no Supabase, no Stripe keys). */
export default function DemoPaymentPage({ params }: PageProps<"/[lang]/kassa/demo-betalning/[orderId]">) {
  return (
    <div className="container-page py-10 sm:py-12">
      <Suspense fallback={<Skeleton className="mx-auto h-96 max-w-4xl rounded-3xl" />}>
        <DemoPayment params={params} />
      </Suspense>
    </div>
  );
}

async function DemoPayment({ params }: { params: PageProps<"/[lang]/kassa/demo-betalning/[orderId]">["params"] }) {
  const { orderId } = await params;
  if (!isStripeSimulated() || !isUuid(orderId)) notFound();
  const order = await data.getPublicOrder(orderId);
  if (!order || order.paymentMethod !== "stripe") notFound();
  if (order.status !== "pending") redirect(`/kassa/tack/${order.id}`);

  return (
    <div className="mx-auto grid max-w-4xl gap-8 lg:grid-cols-[1.2fr_1fr] lg:items-start">
      <DemoPaymentForm orderId={order.id} totalSek={order.totalSek} companyName={order.company.name} />
      <OrderSummary order={order} />
    </div>
  );
}
