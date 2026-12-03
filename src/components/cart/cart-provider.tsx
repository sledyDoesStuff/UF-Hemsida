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

  const report = React.useCallback((result: AddResult, name: string) => {
    if (result === "out_of_stock") {
      toast.error(`${name} är tyvärr slutsåld.`);
      return;
    }
    if (result === "limited") {
      toast.warning(`Du har redan maxantalet av ${name} i varukorgen.`);
      return;
    }
    toast.success(`${name} ligger nu i varukorgen`, {
      action: { label: "Visa varukorg", onClick: () => setOpen(true) },
    });
  }, []);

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
            <AlertDialogTitle>Starta en ny varukorg?</AlertDialogTitle>
            <AlertDialogDescription>
              Din varukorg innehåller redan varor från <strong>{cart.company?.name}</strong>. På UF-Torget handlar du
              från ett UF-företag i taget, eftersom varje UF-företag tar betalt och skickar sina beställningar själva.
              Vill du tömma varukorgen och i stället handla från <strong>{pending?.company.name}</strong>?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Behåll nuvarande varukorg</AlertDialogCancel>
            <AlertDialogAction onClick={confirmReplace}>Töm och starta ny varukorg</AlertDialogAction>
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
