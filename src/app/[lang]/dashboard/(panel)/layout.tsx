import { getT } from "@/lib/i18n/server";
import { Suspense } from "react";
import Link from "next/link";
import { ExternalLink, LogOut, Sparkles } from "lucide-react";

import { signOutAction } from "@/app/actions/auth";
import { DashboardNav } from "@/components/dashboard/dashboard-nav";
import { PublishToggle } from "@/components/dashboard/publish-toggle";
import { feeCheckoutIsDirect } from "@/lib/billing";
import { CompanyLogo } from "@/components/marketplace/media-image";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { requireOwnCompany } from "@/lib/data";

export default function PanelLayout({ children }: LayoutProps<"/[lang]/dashboard">) {
  return (
    <div className="container-page py-8 sm:py-10">
      <Suspense fallback={<PanelHeaderSkeleton />}>
        <PanelHeader />
      </Suspense>
      <div className="mt-6">
        <DashboardNav />
      </div>
      <div className="mt-8">{children}</div>
    </div>
  );
}

async function PanelHeader() {
  const t = await getT();
  const { viewer, company } = await requireOwnCompany();
  return (
    <header className="flex flex-col gap-5 rounded-3xl border bg-card p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
      <div className="flex min-w-0 items-center gap-4">
        <CompanyLogo name={company.name} src={company.logoUrl} className="size-14 rounded-2xl" sizes="56px" />
        <div className="min-w-0">
          <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{t("UF-panelen")}</p>
          <h1 className="truncate text-2xl font-extrabold tracking-tight">{company.name}</h1>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            {company.isPublished ? (
              <Badge variant="emerald">{t("Publicerad")}</Badge>
            ) : (
              <Badge variant="amber">{t("Utkast – syns inte publikt")}</Badge>
            )}
            {company.plan === "plus" ? (
              <Badge variant="navy">
                <Sparkles aria-hidden /> {t("Plus")}
              </Badge>
            ) : (
              <Badge variant="outline">{t("Bas")}</Badge>
            )}
            {viewer.isDemo && <Badge variant="muted">{t("Demokonto")}</Badge>}
          </div>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button asChild variant="outline">
          <Link href={`/uf/${company.slug}`}>
            <ExternalLink /> {t("Visa butik")}
          </Link>
        </Button>
        <PublishToggle published={company.isPublished} feePaid={Boolean(company.listingFeePaidAt)} feeCheckout={feeCheckoutIsDirect()} />
        <form action={signOutAction}>
          <Button type="submit" variant="ghost" aria-label={t("Logga ut")}>
            <LogOut /> <span className="hidden sm:inline">{t("Logga ut")}</span>
          </Button>
        </form>
      </div>
    </header>
  );
}

function PanelHeaderSkeleton() {
  return (
    <div className="flex items-center gap-4 rounded-3xl border bg-card p-6">
      <Skeleton className="size-14 rounded-2xl" />
      <div className="space-y-2">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-7 w-56" />
      </div>
    </div>
  );
}
