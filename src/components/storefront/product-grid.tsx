"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { MessageCircle, PackageOpen, ShoppingBag, Wrench } from "lucide-react";

import { usePagePathname, useT } from "@/components/i18n/i18n-provider";
import { FillImage } from "@/components/marketplace/media-image";
import { ProductDialog, type StoreCompany } from "@/components/storefront/product-dialog";
import { trackProductClick } from "@/lib/track";
import type { Product } from "@/lib/types";
import { cn, formatSek } from "@/lib/utils";

export function ProductGrid({
  company,
  products,
  initialProductId = null,
  preview = false,
  track = false,
}: {
  company: StoreCompany;
  products: Product[];
  initialProductId?: string | null;
  preview?: boolean;
  /** Count product clicks for the shop's statistics (public storefront only). */
  track?: boolean;
}) {
  const router = useRouter();
  const t = useT();
  const pathname = usePagePathname();
  const [openId, setOpenId] = React.useState<string | null>(
    initialProductId && products.some((p) => p.id === initialProductId) ? initialProductId : null,
  );
  const selected = products.find((p) => p.id === openId) ?? null;
  const canCheckout = company.acceptsStripe || company.acceptsSwish;

  const onOpenChange = (open: boolean) => {
    if (open) return;
    setOpenId(null);
    // Drop ?produkt=… so a refresh doesn't reopen the dialog.
    if (!preview && initialProductId) router.replace(pathname, { scroll: false });
  };

  if (products.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-3xl border border-dashed bg-card px-6 py-14 text-center">
        <PackageOpen className="size-8 text-muted-foreground" aria-hidden />
        <p className="font-semibold">{t("Inga produkter eller tjänster ännu")}</p>
        <p className="max-w-sm text-sm text-muted-foreground">
          {preview ? t("Lägg till produkter i steg 5 så syns de här.") : t("Titta in snart igen – eller skicka ett meddelande till teamet!")}
        </p>
      </div>
    );
  }

  return (
    <>
      <ul className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4">
        {products.map((product) => {
          const soldOut = product.stock === 0;
          return (
            <li key={product.id}>
              <button
                type="button"
                onClick={() => {
                  setOpenId(product.id);
                  if (track) trackProductClick(company.id, product.id);
                }}
                className="group flex h-full w-full flex-col overflow-hidden rounded-3xl border bg-card text-left shadow-sm shadow-black/[0.03] transition duration-300 outline-none hover:-translate-y-1 hover:shadow-xl hover:shadow-emerald-900/5 focus-visible:ring-[3px] focus-visible:ring-ring/50"
              >
                <div className="relative aspect-square w-full overflow-hidden bg-muted">
                  <FillImage
                    src={product.imageUrl}
                    alt={product.name}
                    sizes="(min-width: 1280px) 280px, (min-width: 1024px) 33vw, 50vw"
                    className="transition duration-500 group-hover:scale-105"
                  />
                  {product.type === "service" && (
                    <span className="absolute top-3 left-3 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-violet-700 shadow-sm">
                      <Wrench className="size-3" aria-hidden /> {t("Tjänst")}
                    </span>
                  )}
                  {soldOut && (
                    <span className="absolute right-3 bottom-3 rounded-full bg-navy px-2.5 py-1 text-[11px] font-semibold text-white">
                      {t("Slutsåld")}
                    </span>
                  )}
                </div>
                <div className="flex flex-1 flex-col gap-2 p-4">
                  <h3 className="line-clamp-2 leading-snug font-semibold">{product.name}</h3>
                  <p className="line-clamp-2 text-xs text-muted-foreground">{product.description}</p>
                  <div className="mt-auto flex items-center justify-between gap-2 pt-2">
                    <span className="text-base font-extrabold text-brand-strong tabular-nums">{formatSek(product.priceSek)}</span>
                    <span
                      className={cn(
                        "inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition",
                        canCheckout
                          ? "bg-brand-soft text-brand-strong group-hover:bg-brand group-hover:text-primary-foreground"
                          : "bg-secondary text-secondary-foreground",
                      )}
                    >
                      {canCheckout ? <ShoppingBag className="size-3.5" aria-hidden /> : <MessageCircle className="size-3.5" aria-hidden />}
                      <span className="hidden sm:inline">{t("Kontakta / Beställ")}</span>
                      <span className="sm:hidden">{canCheckout ? t("Beställ") : t("Kontakta")}</span>
                    </span>
                  </div>
                </div>
              </button>
            </li>
          );
        })}
      </ul>
      <ProductDialog product={selected} company={company} open={selected !== null} onOpenChange={onOpenChange} preview={preview} />
    </>
  );
}
