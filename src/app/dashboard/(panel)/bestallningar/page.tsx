import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Inbox, Info, Mail, MapPin, Phone, Smartphone, StickyNote, Store } from "lucide-react";

import { OrderActions } from "@/components/dashboard/order-actions";
import { OrderStatusBadge, PaymentMethodBadge } from "@/components/dashboard/order-badges";
import { Skeleton } from "@/components/ui/skeleton";
import { data, requireOwnCompany } from "@/lib/data";
import type { Order } from "@/lib/types";
import { cn, formatDateTime, formatSek } from "@/lib/utils";

export const metadata: Metadata = { title: "Beställningar" };

const FILTERS = [
  { value: "alla", label: "Alla", match: () => true },
  { value: "swish", label: "Väntar på Swish", match: (o: Order) => o.status === "pending_swish" },
  { value: "att-skicka", label: "Att skicka", match: (o: Order) => o.status === "paid" },
  { value: "klara", label: "Skickade", match: (o: Order) => o.status === "shipped" },
  { value: "avbrutna", label: "Avbrutna", match: (o: Order) => o.status === "cancelled" },
] as const;

export default function OrdersPage({ searchParams }: PageProps<"/dashboard/bestallningar">) {
  return (
    <Suspense fallback={<OrdersSkeleton />}>
      <Orders searchParams={searchParams} />
    </Suspense>
  );
}

async function Orders({ searchParams }: { searchParams: PageProps<"/dashboard/bestallningar">["searchParams"] }) {
  const { company } = await requireOwnCompany("/dashboard/bestallningar");
  const [orders, query] = await Promise.all([data.listOwnOrders(company.id), searchParams]);
  // Unfinished card checkouts are noise for the seller – they're released automatically.
  const visible = orders.filter((o) => o.status !== "pending");
  const filter = FILTERS.find((f) => f.value === query.visa) ?? FILTERS[0];
  const shown = visible.filter(filter.match);
  const waitingSwish = visible.filter((o) => o.status === "pending_swish").length;

  return (
    <div className="grid gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Beställningar</h2>
          <p className="text-muted-foreground">
            Kortbetalningar via Stripe bekräftas automatiskt. Swish-betalningar bekräftar ni själva.
          </p>
        </div>
      </div>

      {waitingSwish > 0 && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-sun-soft p-4 text-sm text-amber-900">
          <Smartphone className="mt-0.5 size-5 shrink-0" aria-hidden />
          <p>
            <strong>{waitingSwish} order{waitingSwish === 1 ? "" : "s"} väntar på Swish.</strong> Öppna Swish-appen och
            jämför belopp och meddelande (t.ex. <em>UF-9274</em>) innan ni trycker på &quot;Bekräfta mottagen Swish&quot;.
          </p>
        </div>
      )}

      <nav aria-label="Filtrera beställningar" className="scrollbar-none -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        {FILTERS.map((f) => {
          const count = visible.filter(f.match).length;
          const active = f.value === filter.value;
          return (
            <Link
              key={f.value}
              href={f.value === "alla" ? "/dashboard/bestallningar" : `/dashboard/bestallningar?visa=${f.value}`}
              aria-current={active ? "page" : undefined}
              className={cn(
                "inline-flex h-9 shrink-0 items-center gap-2 rounded-full border px-3.5 text-sm font-semibold transition",
                active ? "border-navy bg-navy text-white" : "bg-card text-muted-foreground hover:text-foreground",
              )}
            >
              {f.label}
              <span className={cn("rounded-full px-1.5 text-xs", active ? "bg-white/20" : "bg-secondary")}>{count}</span>
            </Link>
          );
        })}
      </nav>

      {shown.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-3xl border border-dashed bg-card px-6 py-16 text-center">
          <Inbox className="size-8 text-muted-foreground" aria-hidden />
          <p className="font-semibold">Inga beställningar här</p>
          <p className="max-w-sm text-sm text-muted-foreground">
            {visible.length === 0
              ? "När någon handlar i er butik dyker beställningen upp här. Dela butikslänken på sociala medier!"
              : "Prova ett annat filter."}
          </p>
        </div>
      ) : (
        <ul className="grid gap-4">
          {shown.map((order) => (
            <li key={order.id}>
              <OrderCard order={order} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function OrderCard({ order }: { order: Order }) {
  const waiting = order.status === "pending_swish";
  return (
    <article
      className={cn(
        "grid gap-5 rounded-3xl border bg-card p-5 sm:p-6",
        waiting && "border-amber-200 ring-1 ring-amber-100",
        order.status === "cancelled" && "opacity-75",
      )}
    >
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-bold">Order #{order.id.slice(0, 8).toUpperCase()}</h3>
            <PaymentMethodBadge order={order} />
            <OrderStatusBadge status={order.status} />
          </div>
          <p className="text-xs text-muted-foreground">Lagd {formatDateTime(order.createdAt)}</p>
        </div>
        <p className="text-xl font-extrabold tabular-nums">{formatSek(order.totalSek)}</p>
      </header>

      <div className="grid gap-5 md:grid-cols-2">
        <div className="grid content-start gap-2 text-sm">
          <p className="font-semibold">{order.buyerName}</p>
          <a href={`mailto:${order.buyerEmail}`} className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground">
            <Mail className="size-4" aria-hidden /> {order.buyerEmail}
          </a>
          {order.buyerPhone && (
            <a href={`tel:${order.buyerPhone.replace(/\s/g, "")}`} className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground">
              <Phone className="size-4" aria-hidden /> {order.buyerPhone}
            </a>
          )}
          <p className="inline-flex items-start gap-2 text-muted-foreground">
            {order.deliveryMethod === "shipping" ? (
              <>
                <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden />
                <span>
                  {order.shippingAddress}, {order.shippingPostalCode} {order.shippingCity}
                </span>
              </>
            ) : (
              <>
                <Store className="mt-0.5 size-4 shrink-0" aria-hidden /> Hämtas / bokas direkt med köparen
              </>
            )}
          </p>
          {order.note && (
            <p className="inline-flex items-start gap-2 rounded-xl bg-secondary/60 p-3 text-muted-foreground">
              <StickyNote className="mt-0.5 size-4 shrink-0" aria-hidden /> {order.note}
            </p>
          )}
        </div>
        <div className="rounded-2xl bg-secondary/40 p-4 text-sm">
          <ul className="grid gap-1.5">
            {order.items.map((item) => (
              <li key={item.id} className="flex justify-between gap-3">
                <span>
                  {item.productName} <span className="text-muted-foreground">× {item.quantity}</span>
                </span>
                <span className="tabular-nums">{formatSek(item.unitPriceSek * item.quantity)}</span>
              </li>
            ))}
            {order.shippingSek > 0 && (
              <li className="flex justify-between gap-3 text-muted-foreground">
                <span>Frakt</span>
                <span className="tabular-nums">{formatSek(order.shippingSek)}</span>
              </li>
            )}
          </ul>
          <p className="mt-3 flex justify-between border-t pt-3 font-bold">
            <span>Totalt</span>
            <span className="tabular-nums">{formatSek(order.totalSek)}</span>
          </p>
        </div>
      </div>

      {waiting && order.buyerConfirmedAt && (
        <p className="inline-flex items-center gap-2 text-sm font-medium text-amber-900">
          <Info className="size-4" aria-hidden /> Köparen markerade &quot;Jag har swishat&quot; {formatDateTime(order.buyerConfirmedAt)}.
        </p>
      )}
      {order.status === "paid" && order.paidAt && (
        <p className="text-sm text-muted-foreground">
          Betald {formatDateTime(order.paidAt)}
          {order.paymentMethod === "stripe" ? " · verifierad automatiskt av Stripe" : " · Swish bekräftad av er"}
        </p>
      )}
      {order.status === "shipped" && order.shippedAt && (
        <p className="text-sm text-muted-foreground">Skickad {formatDateTime(order.shippedAt)}</p>
      )}

      <OrderActions
        orderId={order.id}
        status={order.status}
        paymentMethod={order.paymentMethod}
        totalSek={order.totalSek}
        swishReference={order.swishReference}
      />
    </article>
  );
}

function OrdersSkeleton() {
  return (
    <div className="grid gap-4" role="status" aria-label="Laddar beställningar…">
      <Skeleton className="h-10 w-72" />
      <Skeleton className="h-9 w-full max-w-xl rounded-full" />
      <Skeleton className="h-56 rounded-3xl" />
      <Skeleton className="h-56 rounded-3xl" />
    </div>
  );
}
