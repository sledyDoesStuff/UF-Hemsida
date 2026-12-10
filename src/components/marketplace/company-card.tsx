import Link from "next/link";
import { ArrowRight, BadgeCheck, Leaf, MapPin } from "lucide-react";

import { CategoryBadge } from "@/components/marketplace/category-badge";
import { CompanyLogo, FillImage } from "@/components/marketplace/media-image";
import { PaymentBadges } from "@/components/marketplace/payment-badges";
import { PlusBadge } from "@/components/marketplace/plus-badge";
import { getT } from "@/lib/i18n/server";
import { plural } from "@/lib/i18n/translate";
import type { CompanyListItem } from "@/lib/types";
import { formatSek } from "@/lib/utils";

export async function CompanyCard({ company, priority }: { company: CompanyListItem; priority?: boolean }) {
  const t = await getT();
  return (
    <Link
      href={`/uf/${company.slug}`}
      className="reveal group flex flex-col overflow-hidden rounded-3xl border bg-card shadow-sm shadow-black/[0.03] transition duration-300 outline-none hover:-translate-y-1 hover:shadow-xl hover:shadow-emerald-900/5 focus-visible:ring-[3px] focus-visible:ring-ring/50"
    >
      <div className="relative aspect-[16/7] overflow-hidden bg-muted">
        <FillImage
          src={company.coverUrl}
          alt=""
          sizes="(min-width: 1280px) 400px, (min-width: 640px) 50vw, 100vw"
          priority={priority}
          className="transition duration-500 group-hover:scale-105"
        />
        {company.isSustainable && (
          <span className="absolute top-3 left-3 inline-flex items-center gap-1 rounded-full bg-card/95 px-2.5 py-1 text-xs font-semibold text-brand-strong shadow-sm">
            <Leaf className="size-3.5" aria-hidden /> {t("Hållbart UF")}
          </span>
        )}
        {company.plan === "plus" && <PlusBadge className="absolute top-3 right-3 py-1 shadow-sm" />}
      </div>
      <div className="flex flex-1 flex-col px-5 pb-5">
        <CompanyLogo
          name={company.name}
          src={company.logoUrl}
          className="-mt-8 size-16 rounded-2xl shadow-md ring-4 ring-card"
          sizes="64px"
        />
        <div className="mt-3 flex items-center gap-1.5">
          <h3 className="truncate text-lg font-bold tracking-tight">{company.name}</h3>
          {company.isVerified && (
            <BadgeCheck className="size-4.5 shrink-0 text-brand" aria-label={t("Verifierat UF-företag")} />
          )}
        </div>
        <p className="mt-1 line-clamp-2 min-h-10 text-sm text-muted-foreground">{company.tagline}</p>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full border bg-card px-2.5 py-0.5 text-xs font-semibold">
            <MapPin className="size-3 text-brand-strong" aria-hidden /> {company.city}
          </span>
          <CategoryBadge category={company.category} />
        </div>
        <div className="mt-4 flex items-center justify-between gap-2 border-t pt-4 text-xs text-muted-foreground">
          <span>
            {company.productCount > 0
              ? `${plural(t, company.productCount, "{n} erbjudande", "{n} erbjudanden")}${company.minPriceSek !== null ? ` · ${t("från {pris}", { pris: formatSek(company.minPriceSek) })}` : ""}`
              : t("Inga erbjudanden ännu")}
          </span>
          <PaymentBadges acceptsStripe={company.acceptsStripe} acceptsSwish={company.acceptsSwish} />
        </div>
        <span className="mt-4 inline-flex h-10 items-center justify-center gap-2 rounded-full border bg-card text-sm font-semibold transition group-hover:border-brand group-hover:bg-brand group-hover:text-primary-foreground">
          {t("Besök profil")} <ArrowRight className="size-4 transition group-hover:translate-x-0.5" aria-hidden />
        </span>
      </div>
    </Link>
  );
}
