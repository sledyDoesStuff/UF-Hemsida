import Link from "next/link";

import { CompanyLogo } from "@/components/marketplace/media-image";
import type { PublicOrder } from "@/lib/types";
import { getT } from "@/lib/i18n/server";
import { formatSek } from "@/lib/utils";

/** Read-only receipt used on the Swish payment page and the thank-you page. */
export async function OrderSummary({ order }: { order: PublicOrder }) {
  const t = await getT();
  return (
    <div className="rounded-3xl border bg-card p-6">
      <Link href={`/uf/${order.company.slug}`} className="flex items-center gap-3">
        <CompanyLogo name={order.company.name} src={order.company.logoUrl} className="size-11 rounded-xl" sizes="44px" />
        <span className="min-w-0">
          <span className="block text-xs text-muted-foreground">{t("Beställning från")}</span>
          <span className="block truncate font-bold hover:underline">{order.company.name}</span>
        </span>
      </Link>
      <ul className="mt-5 divide-y text-sm">
        {order.items.map((item, index) => (
          <li key={`${item.productId ?? "x"}-${index}`} className="flex justify-between gap-4 py-2.5">
            <span>
              <span className="font-medium">{item.name}</span>
              <span className="text-muted-foreground"> × {item.quantity}</span>
            </span>
            <span className="font-semibold tabular-nums">{formatSek(item.unitPriceSek * item.quantity)}</span>
          </li>
        ))}
      </ul>
      <dl className="mt-3 grid gap-1.5 border-t pt-4 text-sm">
        <div className="flex justify-between">
          <dt className="text-muted-foreground">{t("Delsumma")}</dt>
          <dd className="tabular-nums">{formatSek(order.subtotalSek)}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-muted-foreground">{order.deliveryMethod === "shipping" ? t("Frakt") : t("Upphämtning")}</dt>
          <dd className="tabular-nums">{order.shippingSek > 0 ? formatSek(order.shippingSek) : "0 kr"}</dd>
        </div>
        <div className="mt-1 flex justify-between text-base font-bold">
          <dt>{t("Totalt")}</dt>
          <dd className="tabular-nums">{formatSek(order.totalSek)}</dd>
        </div>
      </dl>
    </div>
  );
}
