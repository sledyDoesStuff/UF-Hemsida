import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { SearchX } from "lucide-react";

import { CatalogFilterBar, CatalogFilterBarFallback } from "@/components/marketplace/catalog-filter-bar";
import { CompanyCard } from "@/components/marketplace/company-card";
import { ProductCard } from "@/components/marketplace/product-card";
import { CardGridSkeleton } from "@/components/marketplace/skeletons";
import { Button } from "@/components/ui/button";
import { parseCatalogParams } from "@/lib/catalog-params";
import { CATEGORY_BY_SLUG, REGION_BY_SLUG } from "@/lib/constants";
import { data } from "@/lib/data";
import { hasActiveFilters } from "@/lib/data/catalog-filter";
import { plural } from "@/lib/i18n/translate";
import { getT } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return {
    title: t("Utforska marknadsplatsen"),
    description: t("Hitta produkter och tjänster från UF-företag i hela Sverige. Filtrera på län, kategori och hållbarhet."),
  };
}

export default async function ExplorePage({ searchParams }: PageProps<"/[lang]/utforska">) {
  const t = await getT();
  return (
    <div className="container-page py-10 sm:py-12">
      <header className="mb-8 max-w-3xl space-y-3">
        <p className="text-sm font-bold tracking-wide text-brand-strong uppercase">{t("Marknadsplats")}</p>
        <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">{t("Utforska UF-företag")}</h1>
        <p className="text-lg text-muted-foreground">
          {t("Produkter och tjänster från elever i hela Sverige – filtrera på län, kategori eller hållbara UF-företag.")}
        </p>
      </header>

      <div className="sticky top-16 z-30 -mx-4 mb-8 border-b bg-background/90 px-4 py-4 backdrop-blur-md sm:mx-0 sm:rounded-3xl sm:border sm:bg-card/90 sm:p-4 sm:shadow-sm">
        <Suspense fallback={<CatalogFilterBarFallback />}>
          <CatalogFilterBar />
        </Suspense>
      </div>

      <Suspense fallback={<CardGridSkeleton count={8} variant="product" />}>
        <CatalogResults searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function CatalogResults({ searchParams }: { searchParams: PageProps<"/[lang]/utforska">["searchParams"] }) {
  const { filters, view } = parseCatalogParams(await searchParams);
  const t = await getT();
  const filterSummary = [
    filters.q && `”${filters.q}”`,
    filters.region && t(REGION_BY_SLUG[filters.region].label),
    filters.category && t(CATEGORY_BY_SLUG[filters.category].label),
    filters.type && (filters.type === "product" ? t("Produkter") : t("Tjänster")),
    filters.sustainable && t("Hållbart UF"),
  ].filter(Boolean);

  if (view === "foretag") {
    const companies = await data.listCompanies(filters);
    return (
      <section aria-label={t("Resultat")}>
        <ResultCount label={plural(t, companies.length, "{n} UF-företag", "{n} UF-företag")} summary={filterSummary as string[]} />
        {companies.length === 0 ? (
          <EmptyResults filtered={hasActiveFilters(filters)} view={view} />
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {companies.map((company, i) => (
              <CompanyCard key={company.id} company={company} priority={i < 3} />
            ))}
          </div>
        )}
      </section>
    );
  }

  const products = await data.listProducts(filters);
  return (
    <section aria-label={t("Resultat")}>
      <ResultCount label={plural(t, products.length, "{n} erbjudande", "{n} erbjudanden")} summary={filterSummary as string[]} />
      {products.length === 0 ? (
        <EmptyResults filtered={hasActiveFilters(filters)} view={view} />
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 xl:grid-cols-4">
          {products.map((product, i) => (
            <ProductCard key={product.id} product={product} priority={i < 4} />
          ))}
        </div>
      )}
    </section>
  );
}

async function ResultCount({ label, summary }: { label: string; summary: string[] }) {
  const t = await getT();
  return (
    <p className="mb-5 text-sm text-muted-foreground" aria-live="polite">
      <strong className="text-foreground">{label}</strong>
      {summary.length > 0 && <> {t("för {filter}", { filter: summary.join(" · ") })}</>}
    </p>
  );
}

async function EmptyResults({ filtered, view }: { filtered: boolean; view: "produkter" | "foretag" }) {
  const t = await getT();
  return (
    <div className="flex flex-col items-center gap-4 rounded-3xl border border-dashed bg-card px-6 py-16 text-center">
      <span className="flex size-14 items-center justify-center rounded-full bg-secondary">
        <SearchX className="size-6 text-muted-foreground" aria-hidden />
      </span>
      <div className="space-y-1">
        <p className="text-lg font-semibold">{t("Inga träffar just nu")}</p>
        <p className="max-w-md text-sm text-muted-foreground">
          {filtered
            ? t("Prova ett annat sökord, ett annat län eller ta bort några filter.")
            : t("Här dyker UF-företagens produkter upp så snart de publicerats.")}
        </p>
      </div>
      {filtered && (
        <Button asChild variant="outline">
          <Link href={view === "foretag" ? "/utforska?visa=foretag" : "/utforska"}>{t("Rensa alla filter")}</Link>
        </Button>
      )}
    </div>
  );
}
