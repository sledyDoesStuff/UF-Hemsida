"use client";

import * as React from "react";
import { useRouter } from "next/navigation";

import { cartStore } from "@/lib/cart/store";

/** Empties the cart once an order from that store has gone through. */
export function ClearCartForCompany({ companyId }: { companyId: string }) {
  React.useEffect(() => {
    if (cartStore.getSnapshot().company?.id === companyId) cartStore.clear();
  }, [companyId]);
  return null;
}

/** Polls while Stripe's webhook hasn't confirmed the payment yet. */
export function RefreshWhilePending({ intervalMs = 3000, maxTries = 20 }: { intervalMs?: number; maxTries?: number }) {
  const router = useRouter();
  React.useEffect(() => {
    let tries = 0;
    const id = setInterval(() => {
      tries += 1;
      if (tries > maxTries) {
        clearInterval(id);
        return;
      }
      router.refresh();
    }, intervalMs);
    return () => clearInterval(id);
  }, [router, intervalMs, maxTries]);
  return null;
}
