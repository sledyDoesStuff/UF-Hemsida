import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export function CompanyCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-3xl border bg-card" aria-hidden>
      <Skeleton className="aspect-[16/7] rounded-none" />
      <div className="space-y-3 px-5 pb-5">
        <Skeleton className="-mt-8 size-16 rounded-2xl ring-4 ring-card" />
        <Skeleton className="h-5 w-2/3" />
        <Skeleton className="h-4 w-full" />
        <div className="flex gap-2">
          <Skeleton className="h-5 w-20 rounded-full" />
          <Skeleton className="h-5 w-28 rounded-full" />
        </div>
        <Skeleton className="h-10 w-full rounded-full" />
      </div>
    </div>
  );
}

export function ProductCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-3xl border bg-card" aria-hidden>
      <Skeleton className="aspect-square rounded-none" />
      <div className="space-y-3 p-4">
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-4 w-1/3" />
        <Skeleton className="h-3 w-1/2" />
      </div>
    </div>
  );
}

export function CardGridSkeleton({
  count = 6,
  variant = "company",
  className,
}: {
  count?: number;
  variant?: "company" | "product";
  className?: string;
}) {
  return (
    <div
      role="status"
      aria-label="Laddar…"
      className={cn(
        "grid gap-5",
        variant === "company" ? "sm:grid-cols-2 lg:grid-cols-3" : "grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 xl:grid-cols-4",
        className,
      )}
    >
      {Array.from({ length: count }, (_, i) =>
        variant === "company" ? <CompanyCardSkeleton key={i} /> : <ProductCardSkeleton key={i} />,
      )}
    </div>
  );
}
