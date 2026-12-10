import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, LayoutDashboard, LogOut, PartyPopper, Receipt, Rocket, Settings, ShoppingBag, Store } from "lucide-react";

import { signOutAction } from "@/app/actions/auth";
import { OrderStatusBadge } from "@/components/dashboard/order-badges";
import { CompanyLogo } from "@/components/marketplace/media-image";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { data, getOwnCompany, requireViewer } from "@/lib/data";
import type { Locale } from "@/lib/i18n/config";
import { getLocale, getT } from "@/lib/i18n/server";
import type { BuyerOrder, Viewer } from "@/lib/types";
import { formatDateTime, formatSek } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("Mitt konto"), robots: { index: false } };
}

export default function AccountPage({ searchParams }: PageProps<"/[lang]/konto">) {
  return (
    <div className="container-page py-8 sm:py-10">
      <Suspense fallback={<AccountSkeleton />}>
        <Account searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Account({ searchParams }: { searchParams: PageProps<"/[lang]/konto">["searchParams"] }) {
  const viewer = await requireViewer("/konto");
  const [t, locale, query, company, account] = await Promise.all([
    getT(),
    getLocale(),
    searchParams,
    getOwnCompany(),
    data.getAccount(viewer),
  ]);
  const firstName = account.profile.name.split(/\s+/)[0];

  return (
    <div className="grid gap-8">
      <header className="animate-fade-up flex flex-col gap-5 rounded-3xl border bg-card p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
        <div className="min-w-0">
          <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{t("Mitt konto")}</p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight">
            {firstName ? t("Hej {namn}!", { namn: firstName }) : t("Hej!")}
          </h1>
          <p className="mt-1 truncate text-muted-foreground">
            {account.email ?? (viewer.isDemo ? t("Demokonto") : "")}
            {viewer.isDemo && account.email && (
              <Badge variant="muted" className="ml-2 align-middle">
                {t("Demokonto")}
              </Badge>
            )}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button asChild variant="outline">
            <Link href="/installningar">
              <Settings /> {t("Inställningar")}
            </Link>
          </Button>
          <form action={signOutAction}>
            <Button type="submit" variant="ghost">
              <LogOut /> {t("Logga ut")}
            </Button>
          </form>
        </div>
      </header>

      {query.valkommen === "1" && (
        <Alert variant="success">
          <PartyPopper aria-hidden />
          <AlertTitle>{t("Välkommen till UF-Torget!")}</AlertTitle>
          <AlertDescription>
            {t("Beställningar du gör när du är inloggad sparas här. Under Inställningar kan du spara adress och telefon så fyller vi i kassan åt dig.")}
          </AlertDescription>
        </Alert>
      )}

      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <section aria-labelledby="bestallningar-rubrik" className="grid gap-4">
          <div className="flex items-end justify-between gap-3">
            <div>
              <h2 id="bestallningar-rubrik" className="text-xl font-bold tracking-tight">
                {t("Mina beställningar")}
              </h2>
              <p className="text-sm text-muted-foreground">{t("Allt du har beställt när du var inloggad, nyast först.")}</p>
            </div>
          </div>
          <Suspense fallback={<OrdersSkeleton />}>
            <Orders viewer={viewer} locale={locale} />
          </Suspense>
        </section>

        <aside className="grid gap-4">
          {company ? (
            <div className="animate-fade-up grid gap-3 rounded-3xl border bg-card p-5 [animation-delay:120ms]">
              <div className="flex items-center gap-3">
                <CompanyLogo name={company.name} src={company.logoUrl} className="size-11 rounded-xl" sizes="44px" />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-muted-foreground">{t("Ditt UF-företag")}</p>
                  <p className="truncate font-bold">{company.name}</p>
                </div>
              </div>
              <Button asChild variant="navy">
                <Link href="/dashboard">
                  <LayoutDashboard /> {t("Min UF-panel")}
                </Link>
              </Button>
            </div>
          ) : (
            <div className="animate-fade-up grid gap-3 rounded-3xl border bg-gradient-to-br from-brand-soft to-card p-5 [animation-delay:120ms]">
              <span className="grid size-10 place-items-center rounded-2xl bg-card text-brand-strong shadow-sm">
                <Rocket className="size-5" aria-hidden />
              </span>
              <p className="font-bold">{t("Driver du ett UF-företag?")}</p>
              <p className="text-sm text-muted-foreground">
                {t("Skapa en butik på UF-Torget med samma konto – vi guidar er genom profil, team och produkter.")}
              </p>
              <Button asChild variant="outline">
                <Link href="/dashboard/skapa">
                  <Store /> {t("Starta en UF-butik")}
                </Link>
              </Button>
            </div>
          )}
          <div className="animate-fade-up grid gap-2 rounded-3xl border bg-card p-5 text-sm [animation-delay:200ms]">
            <p className="font-bold">{t("Snabbare i kassan")}</p>
            <p className="text-muted-foreground">
              {account.profile.address || account.profile.phone
                ? t("Dina sparade uppgifter fylls i åt dig när du handlar.")
                : t("Spara namn, telefon och adress så fyller vi i kassan åt dig.")}
            </p>
            <Link href="/installningar#uppgifter" className="inline-flex items-center gap-1 font-semibold text-brand-strong hover:underline">
              {t("Dina uppgifter")} <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}

async function Orders({ viewer, locale }: { viewer: Viewer; locale: Locale }) {
  const t = await getT();
  const orders = await data.listBuyerOrders(viewer);
  if (orders.length === 0) {
    return (
      <div className="flex flex-col items-center gap-4 rounded-3xl border border-dashed bg-card px-6 py-14 text-center">
        <span className="grid size-14 place-items-center rounded-full bg-brand-soft text-brand-strong">
          <ShoppingBag className="size-6" aria-hidden />
        </span>
        <p className="font-bold">{t("Inga beställningar ännu")}</p>
        <p className="max-w-sm text-sm text-muted-foreground">
          {t("När du handlar av ett UF-företag medan du är inloggad hamnar beställningen här.")}
        </p>
        <Button asChild>
          <Link href="/utforska">
            {t("Utforska UF-företag")} <ArrowRight />
          </Link>
        </Button>
      </div>
    );
  }
  return (
    <ul className="grid gap-3">
      {orders.map((order, index) => (
        <li key={order.id} className="animate-fade-up" style={{ animationDelay: `${Math.min(index, 8) * 60}ms` }}>
          <OrderCard order={order} locale={locale} />
        </li>
      ))}
    </ul>
  );
}

async function OrderCard({ order, locale }: { order: BuyerOrder; locale: Locale }) {
  const t = await getT();
  const swishWaiting = order.status === "pending_swish";
  const href = swishWaiting ? `/kassa/swish/${order.id}` : `/kassa/tack/${order.id}`;
  const itemCount = order.items.reduce((sum, item) => sum + item.quantity, 0);
  return (
    <article className="grid gap-4 rounded-3xl border bg-card p-5 transition hover:-translate-y-0.5 hover:shadow-lg hover:shadow-emerald-950/5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <CompanyLogo
            name={order.company?.name ?? "UF"}
            src={order.company?.logoUrl ?? null}
            className="size-11 rounded-xl"
            sizes="44px"
          />
          <div className="min-w-0">
            {order.company ? (
              <Link href={`/uf/${order.company.slug}`} className="block truncate font-bold hover:underline">
                {order.company.name}
              </Link>
            ) : (
              <p className="truncate font-bold text-muted-foreground">{t("UF-företaget finns inte längre på UF-Torget")}</p>
            )}
            <p className="text-xs text-muted-foreground">{formatDateTime(order.createdAt, locale)}</p>
          </div>
        </div>
        <OrderStatusBadge status={order.status} />
      </div>
      <ul className="grid gap-1 text-sm">
        {order.items.slice(0, 4).map((item, index) => (
          <li key={`${item.productName}-${index}`} className="flex justify-between gap-3">
            <span className="min-w-0 truncate">
              {item.quantity} × {item.productName}
            </span>
            <span className="shrink-0 text-muted-foreground">{formatSek(item.unitPriceSek * item.quantity)}</span>
          </li>
        ))}
        {order.items.length > 4 && (
          <li className="text-muted-foreground">{t("+ {antal} till", { antal: order.items.length - 4 })}</li>
        )}
      </ul>
      {swishWaiting && (
        <p className="rounded-2xl bg-sun-soft px-3 py-2 text-sm text-amber-900">
          {order.buyerConfirmedAt
            ? t("Du har swishat – UF-företaget bekräftar när pengarna har kommit in.")
            : t("Swisha {belopp} med meddelandet {ref} för att slutföra köpet.", {
                belopp: formatSek(order.totalSek),
                ref: order.swishReference ?? "",
              })}
        </p>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
        <p className="text-sm text-muted-foreground">
          {t("{antal} st", { antal: itemCount })} ·{" "}
          <span className="font-bold text-foreground">{formatSek(order.totalSek)}</span>
        </p>
        <Button asChild size="sm" variant={swishWaiting && !order.buyerConfirmedAt ? "default" : "outline"}>
          <Link href={href}>
            <Receipt /> {swishWaiting && !order.buyerConfirmedAt ? t("Visa Swish-uppgifter") : t("Visa beställningen")}
          </Link>
        </Button>
      </div>
    </article>
  );
}

function OrdersSkeleton() {
  return (
    <div className="grid gap-3">
      {[0, 1].map((i) => (
        <Skeleton key={i} className="h-44 rounded-3xl" />
      ))}
    </div>
  );
}

function AccountSkeleton() {
  return (
    <div className="grid gap-8">
      <Skeleton className="h-32 rounded-3xl" />
      <OrdersSkeleton />
    </div>
  );
}
