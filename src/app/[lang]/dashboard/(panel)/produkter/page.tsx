import { Suspense } from "react";
import type { Metadata } from "next";

import { ProductManager } from "@/components/dashboard/product-manager";
import { Skeleton } from "@/components/ui/skeleton";
import { data, requireOwnCompany } from "@/lib/data";
import { getT } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("Produkter") };
}

export default function ProductsPage() {
  return (
    <Suspense fallback={<ProductsSkeleton />}>
      <Products />
    </Suspense>
  );
}

async function Products() {
  const { company } = await requireOwnCompany("/dashboard/produkter");
  const products = await data.getOwnProducts(company.id);
  return <ProductManager products={products} plan={company.plan} />;
}

async function ProductsSkeleton() {
  const t = await getT();
  return (
    <div className="grid gap-4" role="status" aria-label={t("Laddar produkter…")}>
      <Skeleton className="h-10 w-72" />
      {Array.from({ length: 3 }, (_, i) => (
        <Skeleton key={i} className="h-28 rounded-3xl" />
      ))}
    </div>
  );
}
