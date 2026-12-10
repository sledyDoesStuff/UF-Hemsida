"use client";

import { CartProvider } from "@/components/cart/cart-provider";
import { ThemeSync } from "@/components/theme/theme";
import { Toaster } from "@/components/ui/sonner";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <CartProvider>
      {children}
      <Toaster />
      <ThemeSync />
    </CartProvider>
  );
}
