import type { OfferingType } from "@/lib/types";

/**
 * Client-side cart persisted in localStorage. A cart always belongs to ONE
 * UF company – each company takes its own payments (Stripe or Swish) and
 * ships its own orders, so checkout happens per store.
 *
 * Exposed as an external store for React's useSyncExternalStore: the server
 * snapshot is always an empty cart, so hydration never mismatches.
 */

export interface CartCompany {
  id: string;
  slug: string;
  name: string;
  logoUrl: string | null;
}

export interface CartItem {
  productId: string;
  name: string;
  priceSek: number;
  imageUrl: string | null;
  type: OfferingType;
  quantity: number;
  /** null = no stock limit */
  maxQuantity: number | null;
}

export interface CartState {
  company: CartCompany | null;
  items: CartItem[];
}

export type AddResult = "added" | "limited" | "out_of_stock" | "different_store";

export const MAX_LINE_QUANTITY = 99;
const STORAGE_KEY = "uf-torget:varukorg:v1";
const EMPTY: CartState = Object.freeze({ company: null, items: [] }) as CartState;

let state: CartState = EMPTY;
let hydrated = false;
const listeners = new Set<() => void>();

const isString = (v: unknown): v is string => typeof v === "string" && v.length > 0;

function sanitize(raw: unknown): CartState {
  if (!raw || typeof raw !== "object") return EMPTY;
  const value = raw as { company?: Partial<CartCompany>; items?: Partial<CartItem>[] };
  const c = value.company;
  if (!c || !isString(c.id) || !isString(c.slug) || !isString(c.name) || !Array.isArray(value.items)) return EMPTY;
  const items = value.items
    .filter(
      (i): i is CartItem =>
        !!i &&
        isString(i.productId) &&
        isString(i.name) &&
        Number.isInteger(i.priceSek) &&
        Number.isInteger(i.quantity) &&
        (i.quantity ?? 0) > 0 &&
        (i.type === "product" || i.type === "service"),
    )
    .map((i) => ({
      productId: i.productId,
      name: i.name,
      priceSek: i.priceSek,
      imageUrl: typeof i.imageUrl === "string" ? i.imageUrl : null,
      type: i.type,
      quantity: Math.min(i.quantity, MAX_LINE_QUANTITY),
      maxQuantity: Number.isInteger(i.maxQuantity) ? i.maxQuantity : null,
    }));
  if (items.length === 0) return EMPTY;
  return { company: { id: c.id, slug: c.slug, name: c.name, logoUrl: c.logoUrl ?? null }, items };
}

function read(): CartState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? sanitize(JSON.parse(raw)) : EMPTY;
  } catch {
    return EMPTY;
  }
}

function emit() {
  for (const listener of listeners) listener();
}

function commit(next: CartState) {
  state = next.items.length > 0 && next.company ? next : EMPTY;
  try {
    if (state === EMPTY) window.localStorage.removeItem(STORAGE_KEY);
    else window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Private mode / quota – the cart still works for this tab.
  }
  emit();
}

function current(): CartState {
  if (!hydrated && typeof window !== "undefined") {
    state = read();
    hydrated = true;
  }
  return state;
}

const limitFor = (max: number | null) => Math.min(max ?? MAX_LINE_QUANTITY, MAX_LINE_QUANTITY);

export const cartStore = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    const onStorage = (event: StorageEvent) => {
      if (event.key !== STORAGE_KEY) return;
      state = read();
      emit();
    };
    window.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(listener);
      window.removeEventListener("storage", onStorage);
    };
  },

  getSnapshot: current,

  getServerSnapshot(): CartState {
    return EMPTY;
  },

  add(company: CartCompany, item: Omit<CartItem, "quantity">, quantity = 1): AddResult {
    const cart = current();
    if (cart.company && cart.company.id !== company.id) return "different_store";
    const limit = limitFor(item.maxQuantity);
    if (limit <= 0) return "out_of_stock";
    const existing = cart.items.find((i) => i.productId === item.productId);
    const wanted = (existing?.quantity ?? 0) + quantity;
    const nextQuantity = Math.min(wanted, limit);
    if (existing && existing.quantity >= limit) return "limited";
    const items = existing
      ? cart.items.map((i) => (i.productId === item.productId ? { ...i, ...item, quantity: nextQuantity } : i))
      : [...cart.items, { ...item, quantity: nextQuantity }];
    commit({ company, items });
    return nextQuantity < wanted ? "limited" : "added";
  },

  /** Empties the cart and starts a new one for another store. */
  replace(company: CartCompany, item: Omit<CartItem, "quantity">, quantity = 1): AddResult {
    commit(EMPTY);
    return cartStore.add(company, item, quantity);
  },

  setQuantity(productId: string, quantity: number) {
    const cart = current();
    if (!cart.company) return;
    const items = cart.items
      .map((i) => (i.productId === productId ? { ...i, quantity: Math.min(Math.max(0, quantity), limitFor(i.maxQuantity)) } : i))
      .filter((i) => i.quantity > 0);
    commit({ company: cart.company, items });
  },

  remove(productId: string) {
    const cart = current();
    if (!cart.company) return;
    commit({ company: cart.company, items: cart.items.filter((i) => i.productId !== productId) });
  },

  clear() {
    commit(EMPTY);
  },

  /** Applies fresh prices/stock from the server; drops products that no longer exist. */
  sync(products: { id: string; name: string; priceSek: number; stock: number | null; isActive: boolean }[]) {
    const cart = current();
    if (!cart.company) return;
    const byId = new Map(products.map((p) => [p.id, p]));
    let changed = false;
    const items: CartItem[] = [];
    for (const item of cart.items) {
      const fresh = byId.get(item.productId);
      if (!fresh || !fresh.isActive) {
        changed = true;
        continue;
      }
      const maxQuantity = fresh.stock;
      const quantity = Math.min(item.quantity, limitFor(maxQuantity));
      if (quantity <= 0) {
        changed = true;
        continue;
      }
      if (fresh.priceSek !== item.priceSek || fresh.name !== item.name || maxQuantity !== item.maxQuantity || quantity !== item.quantity) {
        changed = true;
      }
      items.push({ ...item, name: fresh.name, priceSek: fresh.priceSek, maxQuantity, quantity });
    }
    if (changed) commit({ company: cart.company, items });
    return changed;
  },
};

export function cartCount(cart: CartState): number {
  return cart.items.reduce((sum, i) => sum + i.quantity, 0);
}

export function cartSubtotal(cart: CartState): number {
  return cart.items.reduce((sum, i) => sum + i.priceSek * i.quantity, 0);
}
