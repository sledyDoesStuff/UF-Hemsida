"use client";

import { ShoppingBag } from "lucide-react";

import { useCart } from "@/components/cart/cart-provider";
import { useT } from "@/components/i18n/i18n-provider";
import { Button } from "@/components/ui/button";

export function CartButton() {
  const { count, ready, setOpen } = useCart();
  const visibleCount = ready ? count : 0;
  const t = useT();
  return (
    <Button
      variant="ghost"
      size="icon"
      className="relative"
      onClick={() => setOpen(true)}
      aria-label={visibleCount > 0 ? t("Varukorg, {antal} varor", { antal: visibleCount }) : t("Varukorg")}
    >
      <ShoppingBag className="size-5" />
      {visibleCount > 0 && (
        // A new key per count replays the bump when something is added.
        <span
          key={visibleCount}
          className="animate-bump absolute -top-0.5 -right-0.5 flex min-w-5 items-center justify-center rounded-full bg-sun px-1 text-[11px] leading-5 font-bold text-navy ring-2 ring-background"
        >
          {visibleCount > 99 ? "99+" : visibleCount}
        </span>
      )}
    </Button>
  );
}
