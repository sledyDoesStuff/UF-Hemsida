import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { Skeleton } from "@/components/ui/skeleton";
import { StorefrontView } from "@/components/storefront/storefront-view";
import { data } from "@/lib/data";

export async function generateMetadata({ params }: PageProps<"/uf/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const storefront = await data.getStorefront(slug);
  if (!storefront) return { title: "UF-företaget hittades inte" };
  const { company } = storefront;
  return {
    title: `${company.name} – ${company.city}`,
    description: company.tagline || `${company.name} är ett UF-företag från ${company.school} i ${company.city}.`,
    openGraph: {
      title: company.name,
      description: company.tagline,
      images: company.coverUrl && !company.coverUrl.startsWith("data:") ? [{ url: company.coverUrl }] : undefined,
    },
    robots: storefront.isOwnerPreview ? { index: false } : undefined,
  };
}

export default function StorefrontPage({ params, searchParams }: PageProps<"/uf/[slug]">) {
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
  params: PageProps<"/uf/[slug]">["params"];
  searchParams: PageProps<"/uf/[slug]">["searchParams"];
}) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const storefront = await data.getStorefront(slug);
  if (!storefront) notFound();
  const productParam = Array.isArray(query.produkt) ? query.produkt[0] : query.produkt;
  return <StorefrontView storefront={storefront} initialProductId={productParam ?? null} />;
}

function StorefrontSkeleton() {
  return (
    <div className="container-page pt-6 sm:pt-8" role="status" aria-label="Laddar butiken…">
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
