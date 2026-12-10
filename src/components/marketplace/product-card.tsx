import Link from "next/link";
import { Leaf, MapPin, Wrench } from "lucide-react";

import { CompanyLogo, FillImage } from "@/components/marketplace/media-image";
import { REGION_BY_SLUG } from "@/lib/constants";
import { getT } from "@/lib/i18n/server";
import type { ProductWithCompany } from "@/lib/types";
import { formatSek } from "@/lib/utils";

export async function ProductCard({ product, priority }: { product: ProductWithCompany; priority?: boolean }) {
  const t = await getT();
  const soldOut = product.stock === 0;
  const lowStock = product.stock !== null && product.stock > 0 && product.stock <= 3;
  return (
    <Link
      href={`/uf/${product.company.slug}?produkt=${product.id}`}
      className="reveal group flex flex-col overflow-hidden rounded-3xl border bg-card shadow-sm shadow-black/[0.03] transition duration-300 outline-none hover:-translate-y-1 hover:shadow-xl hover:shadow-emerald-900/5 focus-visible:ring-[3px] focus-visible:ring-ring/50"
    >
      <div className="relative aspect-square overflow-hidden bg-muted">
        <FillImage
          src={product.imageUrl}
          alt={product.name}
          sizes="(min-width: 1280px) 300px, (min-width: 768px) 33vw, 50vw"
          priority={priority}
          className="transition duration-500 group-hover:scale-105"
        />
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          {product.type === "service" && (
            <span className="inline-flex items-center gap-1 rounded-full bg-card/95 px-2.5 py-1 text-[11px] font-semibold text-violet-700 shadow-sm">
              <Wrench className="size-3" aria-hidden /> {t("Tjänst")}
            </span>
          )}
          {product.company.isSustainable && (
            <span className="inline-flex items-center gap-1 rounded-full bg-card/95 px-2.5 py-1 text-[11px] font-semibold text-brand-strong shadow-sm">
              <Leaf className="size-3" aria-hidden /> {t("Hållbart")}
            </span>
          )}
        </div>
        {(soldOut || lowStock) && (
          <span
            className={
              soldOut
                ? "absolute right-3 bottom-3 rounded-full bg-navy px-2.5 py-1 text-[11px] font-semibold text-white"
                : "absolute right-3 bottom-3 rounded-full bg-sun px-2.5 py-1 text-[11px] font-semibold text-navy"
            }
          >
            {soldOut ? t("Slutsåld") : t("Bara {antal} kvar", { antal: product.stock ?? 0 })}
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex items-start justify-between gap-3">
          <h3 className="line-clamp-2 leading-snug font-semibold">{product.name}</h3>
          <span className="shrink-0 text-base font-extrabold text-brand-strong tabular-nums">
            {formatSek(product.priceSek)}
          </span>
        </div>
        <div className="mt-auto flex items-center gap-2 text-xs text-muted-foreground">
          <CompanyLogo name={product.company.name} src={product.company.logoUrl} className="size-6 rounded-lg text-[10px]" sizes="24px" />
          <span className="truncate font-semibold text-foreground">{product.company.name}</span>
          <span aria-hidden>·</span>
          <span className="inline-flex shrink-0 items-center gap-0.5" title={t(REGION_BY_SLUG[product.company.region]?.county ?? "")}>
            <MapPin className="size-3" aria-hidden /> {product.company.city}
          </span>
        </div>
      </div>
    </Link>
  );
}
