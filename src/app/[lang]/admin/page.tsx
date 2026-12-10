import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { BadgeCheck, CircleAlert, Clock, Inbox, Mail, ShieldCheck, Smartphone, XCircle } from "lucide-react";

import { FeeRequestActions } from "@/components/admin/fee-request-actions";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { requireAdminPage } from "@/lib/admin";
import { data } from "@/lib/data";
import { type Locale } from "@/lib/i18n/config";
import { getLocale, getT } from "@/lib/i18n/server";
import { LISTING_FEE_SEK } from "@/lib/plans";
import { feeSwishConfig } from "@/lib/swish-fee";
import type { AdminFeeSwishRequest } from "@/lib/types";
import { formatDateTime, formatSek } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("Admin: Swish-avgifter"), robots: { index: false } };
}

export default function AdminPage() {
  return (
    <div className="container-page py-8 sm:py-10">
      <Suspense fallback={<AdminSkeleton />}>
        <Admin />
      </Suspense>
    </div>
  );
}

async function Admin() {
  await requireAdminPage();
  const [t, locale, requests] = await Promise.all([getT(), getLocale(), data.listFeeSwishRequests()]);
  const swish = feeSwishConfig();
  const pending = requests.filter((r) => r.status === "pending");
  const handled = requests.filter((r) => r.status !== "pending");

  return (
    <div className="grid gap-8">
      <header>
        <p className="inline-flex items-center gap-1.5 rounded-full bg-navy px-3 py-1 text-xs font-semibold text-navy-foreground">
          <ShieldCheck className="size-3.5" aria-hidden /> {t("Admin")}
        </p>
        <h1 className="mt-3 text-3xl font-extrabold tracking-tight">{t("Registreringsavgifter via Swish")}</h1>
        <p className="mt-2 max-w-2xl text-muted-foreground">
          {swish
            ? t("Öppna Swish-appen för {nummer} och leta efter betalningar på {avgift} kr med meddelandet nedan. Godkänn när pengarna har kommit in. Då publiceras butiken direkt.", { nummer: swish.displayNumber, avgift: LISTING_FEE_SEK })
            : t("Öppna Swish-appen och leta efter betalningar på {avgift} kr med meddelandet nedan. Godkänn när pengarna har kommit in. Då publiceras butiken direkt.", { avgift: LISTING_FEE_SEK })}
        </p>
      </header>

      {!swish && (
        <Alert variant="warning">
          <CircleAlert aria-hidden />
          <AlertTitle>{t("Swish för avgiften är avstängt")}</AlertTitle>
          <AlertDescription>
            <p>{t("Lägg till FEE_SWISH_NUMBER på Netlify och bygg om sidan, så ser UF-företagen Swish-alternativet.")}</p>
          </AlertDescription>
        </Alert>
      )}

      <section aria-labelledby="vantar-rubrik" className="grid gap-4">
        <h2 id="vantar-rubrik" className="inline-flex items-center gap-2 text-xl font-bold tracking-tight">
          <Clock className="size-5 text-sun-strong" aria-hidden /> {t("Väntar på godkännande")}
          <Badge variant={pending.length ? "amber" : "muted"}>{pending.length}</Badge>
        </h2>
        {pending.length === 0 ? (
          <div className="flex items-center gap-3 rounded-3xl border border-dashed p-6 text-muted-foreground">
            <Inbox className="size-5" aria-hidden /> {t("Inget att godkänna just nu.")}
          </div>
        ) : (
          <ul className="grid gap-4 lg:grid-cols-2">
            {pending.map((request) => (
              <li key={request.id}>
                <PendingCard request={request} locale={locale} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="hanterade-rubrik" className="grid gap-3">
        <h2 id="hanterade-rubrik" className="text-xl font-bold tracking-tight">
          {t("Senast hanterade")}
        </h2>
        {handled.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("Inga hanterade betalningar än.")}</p>
        ) : (
          <div className="overflow-x-auto rounded-3xl border bg-card">
            <table className="w-full text-sm">
              <caption className="sr-only">{t("Senast hanterade Swish-betalningar")}</caption>
              <thead>
                <tr className="border-b text-left text-xs text-muted-foreground">
                  <th scope="col" className="px-4 py-2.5 font-medium">{t("UF-företag")}</th>
                  <th scope="col" className="px-4 py-2.5 font-medium">{t("Meddelande")}</th>
                  <th scope="col" className="px-4 py-2.5 font-medium">{t("Status")}</th>
                  <th scope="col" className="px-4 py-2.5 font-medium">{t("Hanterad")}</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {handled.map((request) => (
                  <tr key={request.id}>
                    <td className="px-4 py-2.5 font-semibold">{request.company.name}</td>
                    <td className="px-4 py-2.5 font-mono">{request.reference}</td>
                    <td className="px-4 py-2.5">
                      {request.status === "approved" ? (
                        <Badge variant="emerald">
                          <BadgeCheck aria-hidden /> {t("Godkänd")}
                        </Badge>
                      ) : (
                        <Badge variant="muted" title={request.note ?? undefined}>
                          <XCircle aria-hidden /> {t("Avvisad")}
                        </Badge>
                      )}
                    </td>
                    <td className="px-4 py-2.5 whitespace-nowrap text-muted-foreground">
                      {request.decidedAt ? formatDateTime(request.decidedAt, locale) : t("Inte än")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

async function PendingCard({ request, locale }: { request: AdminFeeSwishRequest; locale: Locale }) {
  const t = await getT();
  const amount = formatSek(request.amountSek);
  return (
    <article className="grid h-full gap-4 rounded-3xl border bg-card p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate text-lg font-bold tracking-tight">{request.company.name}</h3>
          <p className="text-sm text-muted-foreground">
            {request.company.school} · {request.company.city}
          </p>
        </div>
        <p className="text-sm whitespace-nowrap text-muted-foreground">{formatDateTime(request.createdAt, locale)}</p>
      </div>

      <dl className="grid grid-cols-2 gap-3 text-sm">
        <div className="col-span-2 rounded-2xl border-2 border-sun bg-sun-soft p-3">
          <dt className="text-xs font-semibold tracking-wide text-sun-strong uppercase">{t("Meddelande i Swish")}</dt>
          <dd className="mt-0.5 font-mono text-xl font-extrabold">{request.reference}</dd>
        </div>
        <div className="rounded-2xl bg-secondary/60 p-3">
          <dt className="text-xs text-muted-foreground">{t("Belopp")}</dt>
          <dd className="font-bold tabular-nums">{amount}</dd>
        </div>
        <div className="rounded-2xl bg-secondary/60 p-3">
          <dt className="inline-flex items-center gap-1 text-xs text-muted-foreground">
            <Smartphone className="size-3" aria-hidden /> {t("Swishat av")}
          </dt>
          <dd className="truncate font-bold">{request.payerName ?? t("Ej angivet")}</dd>
        </div>
      </dl>

      {request.company.listingFeePaidAt && (
        <p className="rounded-2xl bg-red-50 p-3 text-sm text-red-900">
          {t("Avgiften är redan betald på annat sätt. Avvisa och swisha tillbaka pengarna.")}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <FeeRequestActions
          requestId={request.id}
          companyName={request.company.name}
          amountLabel={amount}
          reference={request.reference}
        />
        {request.company.contactEmail && (
          <Link
            href={`mailto:${request.company.contactEmail}`}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-strong hover:underline"
          >
            <Mail className="size-4" aria-hidden /> {request.company.contactEmail}
          </Link>
        )}
      </div>
    </article>
  );
}

async function AdminSkeleton() {
  const t = await getT();
  return (
    <div className="grid gap-6" role="status" aria-label={t("Laddar…")}>
      <Skeleton className="h-10 w-80" />
      <div className="grid gap-4 lg:grid-cols-2">
        <Skeleton className="h-64 rounded-3xl" />
        <Skeleton className="h-64 rounded-3xl" />
      </div>
    </div>
  );
}
