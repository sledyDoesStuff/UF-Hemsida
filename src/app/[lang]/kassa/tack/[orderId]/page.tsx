import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { CircleCheck, Clock, TriangleAlert } from "lucide-react";

import { OrderSummary } from "@/components/checkout/order-summary";
import { ClearCartForCompany, RefreshWhilePending } from "@/components/checkout/thank-you-effects";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { isUuid } from "@/lib/api";
import { data } from "@/lib/data";
import { getStripe, isStripeSimulated } from "@/lib/stripe";
import type { PublicOrder } from "@/lib/types";
import { getT } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return {
    title: t("Tack för din beställning"),
    robots: { index: false },
  };
}

export default function ThankYouPage({ params, searchParams }: PageProps<"/[lang]/kassa/tack/[orderId]">) {
  return (
    <div className="container-page py-10 sm:py-12">
      <Suspense fallback={<Skeleton className="mx-auto h-96 max-w-3xl rounded-3xl" />}>
        <ThankYou params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

/**
 * Stripe redirects here with ?session_id=… If the webhook hasn't arrived yet
 * (or isn't configured locally), confirm the payment straight from Stripe.
 */
async function confirmFromStripe(order: PublicOrder, sessionId: string | undefined): Promise<PublicOrder> {
  if (order.status !== "pending" || !sessionId || isStripeSimulated()) return order;
  try {
    const info = await data.getOrderPaymentInfo(order.id);
    if (!info?.stripeAccountId || info.stripeCheckoutSessionId !== sessionId) return order;
    // Direct charge: the session lives on the UF company's connected account.
    const session = await getStripe().checkout.sessions.retrieve(sessionId, {}, { stripeAccount: info.stripeAccountId });
    const orderId = session.metadata?.order_id ?? session.client_reference_id;
    if (orderId !== order.id || session.payment_status !== "paid") return order;
    const paymentIntent =
      typeof session.payment_intent === "string" ? session.payment_intent : (session.payment_intent?.id ?? null);
    await data.markStripeOrderPaid(order.id, paymentIntent);
    return (await data.getPublicOrder(order.id)) ?? order;
  } catch (error) {
    console.error("[stripe] could not confirm session on thank-you page", error);
    return order;
  }
}

async function ThankYou({
  params,
  searchParams,
}: {
  params: PageProps<"/[lang]/kassa/tack/[orderId]">["params"];
  searchParams: PageProps<"/[lang]/kassa/tack/[orderId]">["searchParams"];
}) {
  const [{ orderId }, query] = await Promise.all([params, searchParams]);
  if (!isUuid(orderId)) notFound();
  const found = await data.getPublicOrder(orderId);
  if (!found) notFound();
  if (found.paymentMethod === "swish") redirect(`/kassa/swish/${found.id}`);

  const sessionId = typeof query.session_id === "string" ? query.session_id : undefined;
  const order = await confirmFromStripe(found, sessionId);
  const paid = order.status === "paid" || order.status === "shipped";
  const t = await getT();

  return (
    <div className="mx-auto grid max-w-4xl gap-8 lg:grid-cols-[1.3fr_1fr] lg:items-start">
      {order.status !== "cancelled" && <ClearCartForCompany companyId={order.company.id} />}
      {order.status === "pending" && <RefreshWhilePending />}
      <div className="flex flex-col items-center gap-4 rounded-3xl border bg-card p-8 text-center sm:p-10">
        {paid ? (
          <span className="flex size-16 items-center justify-center rounded-full bg-brand-soft text-brand-strong">
            <CircleCheck className="size-8" aria-hidden />
          </span>
        ) : order.status === "cancelled" ? (
          <span className="flex size-16 items-center justify-center rounded-full bg-red-50 text-red-700">
            <TriangleAlert className="size-8" aria-hidden />
          </span>
        ) : (
          <span className="flex size-16 items-center justify-center rounded-full bg-sun-soft text-sun-strong">
            <Clock className="size-8" aria-hidden />
          </span>
        )}
        <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
          {paid ? t("Tack för din beställning!") : order.status === "cancelled" ? t("Betalningen gick inte igenom") : t("Betalningen bekräftas…")}
        </h1>
        <p className="max-w-md text-muted-foreground">
          {paid
            ? t("Betalningen är klar och {namn} har fått din order. De hör av sig om leveransen.", { namn: order.company.name })
            : order.status === "cancelled"
              ? t("Ordern avbröts och inga pengar har dragits. Din varukorg finns kvar om du vill försöka igen.")
              : t("Vi väntar på bekräftelse från Stripe. Sidan uppdateras automatiskt – det brukar ta några sekunder.")}
        </p>
        <p className="text-xs text-muted-foreground">{t("Ordernummer: {nr}", { nr: order.id.slice(0, 8).toUpperCase() })}</p>
        <div className="mt-2 flex flex-col gap-3 sm:flex-row">
          {order.status === "cancelled" ? (
            <Button asChild size="lg">
              <Link href="/kassa">{t("Tillbaka till kassan")}</Link>
            </Button>
          ) : (
            <Button asChild size="lg">
              <Link href={`/uf/${order.company.slug}`}>{t("Tillbaka till {namn}", { namn: order.company.name })}</Link>
            </Button>
          )}
          <Button asChild size="lg" variant="outline">
            <Link href="/utforska">{t("Utforska fler UF-företag")}</Link>
          </Button>
        </div>
      </div>
      <OrderSummary order={order} />
    </div>
  );
}
