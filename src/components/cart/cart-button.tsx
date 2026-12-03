"use client";

import { ShoppingBag } from "lucide-react";

import { useCart } from "@/components/cart/cart-provider";
import { Button } from "@/components/ui/button";

export function CartButton() {
  const { count, ready, setOpen } = useCart();
  const visibleCount = ready ? count : 0;
  return (
    <Button
      variant="ghost"
      size="icon"
      className="relative"
      onClick={() => setOpen(true)}
      aria-label={visibleCount > 0 ? `Varukorg, ${visibleCount} varor` : "Varukorg"}
    >
      <ShoppingBag className="size-5" />
      {visibleCount > 0 && (
        <span className="absolute -top-0.5 -right-0.5 flex min-w-5 items-center justify-center rounded-full bg-sun px-1 text-[11px] leading-5 font-bold text-navy ring-2 ring-background">
          {visibleCount > 99 ? "99+" : visibleCount}
        </span>
      )}
    </Button>
  );
}
