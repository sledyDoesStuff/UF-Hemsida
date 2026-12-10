"use client";

import { BadgeCheck, CalendarDays, Eye, GraduationCap, Leaf, MapPin, Truck } from "lucide-react";

import { CategoryBadge } from "@/components/marketplace/category-badge";
import { CompanyLogo, FillImage } from "@/components/marketplace/media-image";
import { PaymentBadges } from "@/components/marketplace/payment-badges";
import { PlusBadge } from "@/components/marketplace/plus-badge";
import { AnnouncementBanner } from "@/components/storefront/announcement-banner";
import { CompanyContactButton } from "@/components/storefront/company-contact-button";
import { ProductGrid } from "@/components/storefront/product-grid";
import { SocialLinks } from "@/components/storefront/social-links";
import { StorefrontTracker } from "@/components/storefront/storefront-tracker";
import { TeamGrid } from "@/components/storefront/team-section";
import { REGION_BY_SLUG } from "@/lib/constants";
import type { Storefront } from "@/lib/types";
import { cn, formatSek } from "@/lib/utils";
import { useT } from "@/components/i18n/i18n-provider";

/**
 * The public UF storefront. Also rendered client-side as the live preview in
 * the onboarding wizard (mode="preview"), so it must stay free of server-only code.
 */
export function StorefrontView({
  storefront,
  mode = "live",
  initialProductId = null,
}: {
  storefront: Storefront;
  mode?: "live" | "preview";
  initialProductId?: string | null;
}) {
  const { company, products, team } = storefront;
  const t = useT();
  const preview = mode === "preview";
  const region = REGION_BY_SLUG[company.region];
  const hasPhysical = products.some((p) => p.type === "product");
  // Visits by the public (not the owner's preview, not the wizard) count towards the Plus statistics.
  const track = !preview && !storefront.isOwnerPreview;

  return (
    <div className={cn(preview ? "pb-10" : "container-page pt-6 pb-4 sm:pt-8")}>
      {storefront.isOwnerPreview && !preview && (
        <div className="mb-4 flex items-center gap-2 rounded-2xl border border-amber-200 bg-sun-soft px-4 py-3 text-sm font-medium text-amber-900">
          <Eye className="size-4 shrink-0" aria-hidden /> {t("Förhandsvisning: butiken är inte publicerad och syns bara för dig.")}
        </div>
      )}
      {track && <StorefrontTracker companyId={company.id} />}
      {company.announcement && <AnnouncementBanner text={company.announcement} className="mb-4" />}

      {/* Omslag + logotyp */}
      <section aria-label={t("Omslagsbild")} className="relative">
        <div
          className={cn(
            "relative overflow-hidden bg-muted",
            preview ? "aspect-[16/6] rounded-2xl" : "aspect-[16/9] rounded-3xl sm:aspect-[16/6] lg:aspect-[16/5]",
          )}
        >
          <FillImage
            src={company.coverUrl}
            alt=""
            sizes="(min-width: 1280px) 1216px, 100vw"
            priority={!preview}
            fallbackLabel={preview ? t("Omslagsbild") : undefined}
          />
          {company.coverUrl && <div className="absolute inset-0 bg-gradient-to-t from-navy/35 via-transparent to-transparent" />}
        </div>
        <CompanyLogo
          name={company.name || "UF"}
          src={company.logoUrl}
          priority={!preview}
          sizes="112px"
          className={cn(
            "absolute -bottom-10 left-5 rounded-3xl text-2xl shadow-lg ring-4 ring-background sm:left-8",
            preview ? "size-20" : "size-24 sm:size-28",
          )}
        />
      </section>

      {/* Namn, skola, kommun, sociala medier */}
      <section className={cn("grid gap-6 pt-14", !preview && "lg:grid-cols-[1fr_auto] lg:items-end")}>
        <div className="min-w-0 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className={cn("font-extrabold tracking-tight", preview ? "text-2xl" : "text-3xl sm:text-4xl")}>
              {company.name || t("Ert UF-företag")}
            </h1>
            {company.plan === "plus" && <PlusBadge />}
            {company.isVerified && (
              <span className="inline-flex items-center gap-1 rounded-full bg-brand-soft px-2.5 py-1 text-xs font-semibold text-brand-strong">
                <BadgeCheck className="size-3.5" aria-hidden /> {t("Verifierat UF-företag")}
              </span>
            )}
          </div>
          {company.tagline && <p className="max-w-2xl text-lg text-muted-foreground">{company.tagline}</p>}
          <ul className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
            {company.school && (
              <li className="inline-flex items-center gap-1.5">
                <GraduationCap className="size-4 text-brand-strong" aria-hidden /> {company.school}
              </li>
            )}
            {company.city && (
              <li className="inline-flex items-center gap-1.5">
                <MapPin className="size-4 text-brand-strong" aria-hidden /> {company.city}
                {region && <span className="text-muted-foreground">· {t(region.county)}</span>}
              </li>
            )}
            <li className="inline-flex items-center gap-1.5">
              <CalendarDays className="size-4 text-brand-strong" aria-hidden /> {t("UF-företag {år}", { år: company.schoolYear })}
            </li>
          </ul>
          <div className="flex flex-wrap items-center gap-2">
            <CategoryBadge category={company.category} />
            {company.isSustainable && (
              <span className="inline-flex items-center gap-1 rounded-full bg-brand-soft px-2.5 py-0.5 text-xs font-semibold text-brand-strong ring-1 ring-emerald-100 ring-inset">
                <Leaf className="size-3" aria-hidden /> {t("Hållbart UF")}
              </span>
            )}
            <PaymentBadges acceptsStripe={company.acceptsStripe} acceptsSwish={company.acceptsSwish} />
          </div>
          <SocialLinks company={company} />
        </div>
        <div className="flex flex-wrap gap-2">
          <CompanyContactButton
            companyId={company.id}
            companyName={company.name}
            contactEmail={company.contactEmail}
            preview={preview}
          />
        </div>
      </section>

      {/* Om oss */}
      <section aria-labelledby="om-oss" className={cn("mt-10 grid gap-5", !preview && "lg:grid-cols-[1.6fr_1fr]")}>
        <div className="rounded-3xl border bg-card p-6 sm:p-8">
          <h2 id="om-oss" className="text-xl font-bold tracking-tight">
            {t("Om oss")}
          </h2>
          <p className="mt-3 leading-relaxed whitespace-pre-line text-muted-foreground">
            {company.about || t("Här berättar UF-företaget om sin idé, sitt team och vad som gör dem unika.")}
          </p>
        </div>
        <aside className="grid content-start gap-3 rounded-3xl border bg-card p-6 text-sm sm:p-8">
          <h2 className="text-base font-bold">{t("Bra att veta")}</h2>
          <dl className="grid gap-3">
            <div className="flex justify-between gap-4">
              <dt className="text-muted-foreground">{t("Skola")}</dt>
              <dd className="text-right font-semibold">{company.school || t("Ej angivet")}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-muted-foreground">{t("Kommun")}</dt>
              <dd className="text-right font-semibold">{company.city || t("Ej angivet")}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-muted-foreground">{t("Län")}</dt>
              <dd className="text-right font-semibold">{region ? t(region.county) : t("Ej angivet")}</dd>
            </div>
            {hasPhysical && (
              <div className="flex justify-between gap-4">
                <dt className="inline-flex items-center gap-1.5 text-muted-foreground">
                  <Truck className="size-3.5" aria-hidden /> {t("Leverans")}
                </dt>
                <dd className="text-right font-semibold">{t("Frakt {pris} · Upphämtning 0 kr", { pris: formatSek(company.shippingFeeSek) })}</dd>
              </div>
            )}
            <div className="flex justify-between gap-4">
              <dt className="text-muted-foreground">{t("Betalning")}</dt>
              <dd className="text-right font-semibold">
                {[company.acceptsStripe && t("Kort, Klarna"), company.acceptsSwish && "Swish"].filter(Boolean).join(" · ") ||
                  t("Öppnar snart")}
              </dd>
            </div>
          </dl>
        </aside>
      </section>

      {/* Produkter & tjänster */}
      <section aria-labelledby="erbjudanden" className="mt-12">
        <div className="mb-5 flex items-end justify-between gap-4">
          <div>
            <h2 id="erbjudanden" className="text-2xl font-bold tracking-tight">
              {t("Våra produkter & tjänster")}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">{t("Klicka på en produkt för att beställa eller ställa en fråga.")}</p>
          </div>
        </div>
        <ProductGrid
          company={company}
          products={products}
          initialProductId={initialProductId}
          preview={preview}
          track={track}
        />
      </section>

      {/* Teamet */}
      <section aria-labelledby="teamet" className="mt-12">
        <h2 id="teamet" className="mb-5 text-2xl font-bold tracking-tight">
          {t("Möt teamet")}
        </h2>
        <TeamGrid team={team} />
      </section>
    </div>
  );
}
