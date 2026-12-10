import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { Skeleton } from "@/components/ui/skeleton";
import { StorefrontView } from "@/components/storefront/storefront-view";
import { data } from "@/lib/data";
import { getT } from "@/lib/i18n/server";

export async function generateMetadata({ params }: PageProps<"/[lang]/uf/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const storefront = await data.getStorefront(slug);
  const t = await getT();
  if (!storefront) return { title: t("UF-företaget hittades inte") };
  const { company } = storefront;
  return {
    title: company.city ? `${company.name}, ${company.city}` : company.name,
    description:
      company.tagline ||
      t("{namn} är ett UF-företag från {skola} i {ort}.", { namn: company.name, skola: company.school, ort: company.city }),
    openGraph: {
      title: company.name,
      description: company.tagline,
      images: company.coverUrl && !company.coverUrl.startsWith("data:") ? [{ url: company.coverUrl }] : undefined,
    },
    robots: storefront.isOwnerPreview ? { index: false } : undefined,
  };
}

export default function StorefrontPage({ params, searchParams }: PageProps<"/[lang]/uf/[slug]">) {
  return (
    <Suspense fallback={<StorefrontSkeleton />}>
      <Storefront params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Storefront({
  params,
  searchParams,
}: {
  params: PageProps<"/[lang]/uf/[slug]">["params"];
  searchParams: PageProps<"/[lang]/uf/[slug]">["searchParams"];
}) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const storefront = await data.getStorefront(slug);
  if (!storefront) notFound();
  const productParam = Array.isArray(query.produkt) ? query.produkt[0] : query.produkt;
  return <StorefrontView storefront={storefront} initialProductId={productParam ?? null} />;
}

async function StorefrontSkeleton() {
  const t = await getT();
  return (
    <div className="container-page pt-6 sm:pt-8" role="status" aria-label={t("Laddar butiken…")}>
      <Skeleton className="aspect-[16/9] w-full rounded-3xl sm:aspect-[16/6] lg:aspect-[16/5]" />
      <div className="space-y-3 pt-16">
        <Skeleton className="h-9 w-72" />
        <Skeleton className="h-5 w-96 max-w-full" />
        <Skeleton className="h-5 w-64" />
      </div>
      <div className="mt-10 grid gap-5 lg:grid-cols-[1.6fr_1fr]">
        <Skeleton className="h-48 rounded-3xl" />
        <Skeleton className="h-48 rounded-3xl" />
      </div>
    </div>
  );
}
