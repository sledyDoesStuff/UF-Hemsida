"use client";

import * as React from "react";
import { toast } from "sonner";

import { CartSheet } from "@/components/cart/cart-sheet";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useT } from "@/components/i18n/i18n-provider";
import {
  type AddResult,
  type CartCompany,
  type CartItem,
  type CartState,
  cartCount,
  cartStore,
  cartSubtotal,
} from "@/lib/cart/store";

interface CartContextValue {
  cart: CartState;
  count: number;
  subtotal: number;
  /** false during SSR/hydration – the cart is only known in the browser. */
  ready: boolean;
  isOpen: boolean;
  setOpen: (open: boolean) => void;
  addItem: (company: CartCompany, item: Omit<CartItem, "quantity">, quantity?: number) => void;
  setQuantity: (productId: string, quantity: number) => void;
  removeItem: (productId: string) => void;
  clear: () => void;
}

const CartContext = React.createContext<CartContextValue | null>(null);

interface PendingAdd {
  company: CartCompany;
  item: Omit<CartItem, "quantity">;
  quantity: number;
}

const noopSubscribe = () => () => {};

export function CartProvider({ children }: { children: React.ReactNode }) {
  const cart = React.useSyncExternalStore(cartStore.subscribe, cartStore.getSnapshot, cartStore.getServerSnapshot);
  const ready = React.useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
  const [isOpen, setOpen] = React.useState(false);
  const [pending, setPending] = React.useState<PendingAdd | null>(null);
  const t = useT();

  const report = React.useCallback((result: AddResult, name: string) => {
    if (result === "out_of_stock") {
      toast.error(t("{namn} är tyvärr slutsåld.", { namn: name }));
      return;
    }
    if (result === "limited") {
      toast.warning(t("Du har redan maxantalet av {namn} i varukorgen.", { namn: name }));
      return;
    }
    toast.success(t("{namn} ligger nu i varukorgen", { namn: name }), {
      action: { label: t("Visa varukorg"), onClick: () => setOpen(true) },
    });
  }, [t]);

  const addItem = React.useCallback<CartContextValue["addItem"]>(
    (company, item, quantity = 1) => {
      const result = cartStore.add(company, item, quantity);
      if (result === "different_store") {
        setPending({ company, item, quantity });
        return;
      }
      report(result, item.name);
    },
    [report],
  );

  const confirmReplace = () => {
    if (!pending) return;
    const result = cartStore.replace(pending.company, pending.item, pending.quantity);
    setPending(null);
    report(result, pending.item.name);
  };

  const value = React.useMemo<CartContextValue>(
    () => ({
      cart,
      count: cartCount(cart),
      subtotal: cartSubtotal(cart),
      ready,
      isOpen,
      setOpen,
      addItem,
      setQuantity: cartStore.setQuantity,
      removeItem: cartStore.remove,
      clear: cartStore.clear,
    }),
    [cart, ready, isOpen, addItem],
  );

  return (
    <CartContext.Provider value={value}>
      {children}
      <CartSheet />
      <AlertDialog open={pending !== null} onOpenChange={(open) => !open && setPending(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("Starta en ny varukorg?")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("Din varukorg innehåller redan varor från {nu}. På UF-Torget handlar du från ett UF-företag i taget, eftersom varje UF-företag tar betalt och skickar sina beställningar själva. Vill du tömma varukorgen och i stället handla från {ny}?", { nu: cart.company?.name ?? "", ny: pending?.company.name ?? "" })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("Behåll nuvarande varukorg")}</AlertDialogCancel>
            <AlertDialogAction onClick={confirmReplace}>{t("Töm och starta ny varukorg")}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </CartContext.Provider>
  );
}

export function useCart(): CartContextValue {
  const context = React.useContext(CartContext);
  if (!context) throw new Error("useCart måste användas inuti <CartProvider>.");
  return context;
}
