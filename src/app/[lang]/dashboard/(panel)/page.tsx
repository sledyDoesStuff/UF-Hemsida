import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  CircleAlert,
  CreditCard,
  EyeOff,
  Inbox,
  KeyRound,
  type LucideIcon,
  MessageCircle,
  Package,
  PackagePlus,
  Smartphone,
  Sparkles,
  Truck,
  UserRound,
  Wallet,
} from "lucide-react";

import { OrderStatusBadge, PaymentMethodBadge } from "@/components/dashboard/order-badges";
import { PublishToggle } from "@/components/dashboard/publish-toggle";
import { feeCheckoutIsDirect } from "@/lib/billing";
import { ShareStoreLink } from "@/components/dashboard/share-store-link";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { paymentOptions } from "@/lib/company";
import { LISTING_FEE_SEK, PLANS } from "@/lib/plans";
import { data, requireOwnCompany } from "@/lib/data";
import { cn, formatDateTime, formatSek } from "@/lib/utils";
import { getLocale, getT } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("UF-panelen") };
}

export default function DashboardOverviewPage({ searchParams }: PageProps<"/[lang]/dashboard">) {
  return (
    <Suspense fallback={<OverviewSkeleton />}>
      <Overview searchParams={searchParams} />
    </Suspense>
  );
}

async function Overview({ searchParams }: { searchParams: PageProps<"/[lang]/dashboard">["searchParams"] }) {
  const [t, locale, query] = await Promise.all([getT(), getLocale(), searchParams]);
  const { company } = await requireOwnCompany();
  const [orders, products, messages] = await Promise.all([
    data.listOwnOrders(company.id),
    data.getOwnProducts(company.id),
    data.listOwnMessages(company.id),
  ]);

  const { acceptsStripe, acceptsSwish } = paymentOptions(company);
  const relevant = orders.filter((o) => o.status !== "pending");
  const waitingSwish = relevant.filter((o) => o.status === "pending_swish").length;
  const toShip = relevant.filter((o) => o.status === "paid").length;
  const revenue = relevant
    .filter((o) => o.status === "paid" || o.status === "shipped")
    .reduce((sum, o) => sum + o.totalSek, 0);
  const unread = messages.filter((m) => !m.isRead).length;
  const activeProducts = products.filter((p) => p.isActive).length;

  return (
    <div className="grid grid-cols-1 gap-8">
      {query.losenord === "nytt" && (
        <Alert variant="success">
          <KeyRound aria-hidden />
          <AlertTitle>{t("Ditt nya lösenord är sparat")}</AlertTitle>
          <AlertDescription>{t("Använd det nästa gång ni loggar in.")}</AlertDescription>
        </Alert>
      )}
      {/* Saker som behöver göras */}
      {(!acceptsStripe && !acceptsSwish) || !company.isPublished || activeProducts === 0 ? (
        <div className="grid gap-3">
          {!acceptsStripe && !acceptsSwish && (
            <Alert variant="warning">
              <CircleAlert aria-hidden />
              <AlertTitle>{t("Kunderna kan inte betala än")}</AlertTitle>
              <AlertDescription>
                <p>{t("Koppla Stripe (18+) eller aktivera Swish så att kunderna kan handla i er butik.")}</p>
                <Button asChild size="sm" variant="amber" className="mt-2">
                  <Link href="/dashboard/betalningar">
                    {t("Aktivera betalningar")} <ArrowRight />
                  </Link>
                </Button>
              </AlertDescription>
            </Alert>
          )}
          {!company.isPublished && (
            <Alert variant="info">
              <EyeOff aria-hidden />
              <AlertTitle>{t("Butiken är ett utkast")}</AlertTitle>
              <AlertDescription>
                <p>
                  {company.listingFeePaidAt
                    ? t("Den syns inte på UF-Torget förrän ni publicerar den.")
                    : t("Den syns på UF-Torget så fort registreringsavgiften ({avgift} kr) är betald.", { avgift: LISTING_FEE_SEK })}{" "}
                  {t("Ni kan förhandsgranska den via ”Visa butik”.")}
                </p>
                <div className="mt-2">
                  <PublishToggle published={false} feePaid={Boolean(company.listingFeePaidAt)} feeCheckout={feeCheckoutIsDirect()} size="sm" />
                </div>
              </AlertDescription>
            </Alert>
          )}
          {activeProducts === 0 && (
            <Alert variant="info">
              <PackagePlus aria-hidden />
              <AlertTitle>{t("Lägg till er första produkt eller tjänst")}</AlertTitle>
              <AlertDescription>
                <p>{t("Butiker med bilder och tydliga priser får flest beställningar.")}</p>
                <Button asChild size="sm" variant="outline" className="mt-2">
                  <Link href="/dashboard/produkter">{t("Hantera produkter")}</Link>
                </Button>
              </AlertDescription>
            </Alert>
          )}
        </div>
      ) : null}

      {/* Nyckeltal */}
      <section aria-labelledby="nyckeltal">
        <h2 id="nyckeltal" className="sr-only">
          {t("Nyckeltal")}
        </h2>
        <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatTile
            label={t("Väntar på Swish")}
            value={String(waitingSwish)}
            icon={Smartphone}
            href="/dashboard/bestallningar?visa=swish"
            note={waitingSwish > 0 ? t("Kontrollera Swish-appen") : t("Inget att bekräfta")}
            attention={waitingSwish > 0}
          />
          <StatTile
            label={t("Att skicka")}
            value={String(toShip)}
            icon={Truck}
            href="/dashboard/bestallningar?visa=att-skicka"
            note={toShip > 0 ? t("Betalda, ej levererade") : t("Allt är levererat")}
            attention={toShip > 0}
          />
          <StatTile
            label={t("Intäkter")}
            value={formatSek(revenue)}
            icon={Wallet}
            href="/dashboard/bestallningar?visa=klara"
            note={t("Betalda och skickade ordrar")}
          />
          <StatTile
            label={t("Olästa meddelanden")}
            value={String(unread)}
            icon={MessageCircle}
            href="/dashboard/meddelanden"
            note={t("{antal} totalt", { antal: messages.length })}
            attention={unread > 0}
          />
        </ul>
      </section>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        {/* Senaste beställningar */}
        <section aria-labelledby="senaste" className="rounded-3xl border bg-card p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <h2 id="senaste" className="text-lg font-bold tracking-tight">
              {t("Senaste beställningar")}
            </h2>
            <Link href="/dashboard/bestallningar" className="text-sm font-semibold text-brand-strong hover:underline">
              {t("Visa alla")}
            </Link>
          </div>
          {relevant.length === 0 ? (
            <div className="mt-4 flex flex-col items-center gap-2 rounded-2xl border border-dashed px-6 py-10 text-center">
              <Inbox className="size-7 text-muted-foreground" aria-hidden />
              <p className="font-semibold">{t("Inga beställningar än")}</p>
              <p className="max-w-xs text-sm text-muted-foreground">{t("Dela butikslänken i er Instagram-bio och på skolan!")}</p>
            </div>
          ) : (
            <ul className="mt-4 divide-y">
              {relevant.slice(0, 5).map((order) => (
                <li key={order.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div className="min-w-0 space-y-1">
                    <p className="truncate font-semibold">{order.buyerName}</p>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <PaymentMethodBadge order={order} />
                      <OrderStatusBadge status={order.status} />
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-bold tabular-nums">{formatSek(order.totalSek)}</p>
                    <p className="text-xs text-muted-foreground">{formatDateTime(order.createdAt, locale)}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <aside className="grid grid-cols-1 gap-4">
          <section aria-labelledby="dela" className="rounded-3xl border bg-card p-5 sm:p-6">
            <h2 id="dela" className="text-lg font-bold tracking-tight">
              {t("Dela er butik")}
            </h2>
            <p className="mt-1 mb-4 text-sm text-muted-foreground">{t("Lägg länken i bion, på affischer och i klassens chatt.")}</p>
            <ShareStoreLink path={`/uf/${company.slug}`} />
          </section>
          <nav aria-label={t("Genvägar")} className="grid gap-2">
            <QuickLink
              href="/dashboard/produkter"
              icon={Package}
              label={t("Produkter & tjänster")}
              detail={t("{antal} av {max} synliga i butiken", { antal: activeProducts, max: PLANS[company.plan].visibleProductLimit })}
            />
            <QuickLink
              href="/dashboard/betalningar"
              icon={CreditCard}
              label={t("Betalningar")}
              detail={[acceptsStripe && t("Kort & Klarna"), acceptsSwish && "Swish"].filter(Boolean).join(" + ") || t("Inte aktiverat")}
            />
            <QuickLink
              href="/dashboard/abonnemang"
              icon={Sparkles}
              label={t("Abonnemang")}
              detail={
                company.plan === "plus"
                  ? t("Plus · {procent} % avgift på kortförsäljning", { procent: PLANS.plus.cardFeePercent })
                  : t("Bas · uppgradera för fler produkter")
              }
            />
            <QuickLink href="/dashboard/profil" icon={UserRound} label={t("Profil & team")} detail={t("Pitch, bilder och sociala medier")} />
          </nav>
        </aside>
      </div>
    </div>
  );
}

function StatTile({
  label,
  value,
  icon: Icon,
  href,
  note,
  attention = false,
}: {
  label: string;
  value: string;
  icon: LucideIcon;
  href: string;
  note: string;
  attention?: boolean;
}) {
  return (
    <li>
      <Link
        href={href}
        className={cn(
          "flex h-full flex-col gap-3 rounded-3xl border bg-card p-4 transition hover:-translate-y-0.5 hover:shadow-md sm:p-5",
          attention && "border-amber-200",
        )}
      >
        <span className="flex items-center justify-between gap-2 text-sm font-medium text-muted-foreground">
          {label}
          <span
            className={cn(
              "grid size-8 place-items-center rounded-xl",
              attention ? "bg-sun-soft text-sun-strong" : "bg-secondary text-foreground",
            )}
          >
            <Icon className="size-4" aria-hidden />
          </span>
        </span>
        <span className="text-2xl font-semibold tracking-tight sm:text-3xl">{value}</span>
        <span className="text-xs text-muted-foreground">{note}</span>
      </Link>
    </li>
  );
}

function QuickLink({ href, icon: Icon, label, detail }: { href: string; icon: LucideIcon; label: string; detail: string }) {
  return (
    <Link href={href} className="group flex items-center gap-3 rounded-2xl border bg-card p-4 transition hover:border-brand/40">
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand-strong">
        <Icon className="size-4.5" aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{label}</span>
        <span className="block truncate text-sm text-muted-foreground">{detail}</span>
      </span>
      <ArrowRight className="size-4 text-muted-foreground transition group-hover:translate-x-0.5" aria-hidden />
    </Link>
  );
}

async function OverviewSkeleton() {
  const t = await getT();
  return (
    <div className="grid gap-8" role="status" aria-label={t("Laddar översikten…")}>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-32 rounded-3xl" />
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <Skeleton className="h-80 rounded-3xl" />
        <Skeleton className="h-64 rounded-3xl" />
      </div>
    </div>
  );
}
