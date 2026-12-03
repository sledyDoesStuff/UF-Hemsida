import "server-only";

import Stripe from "stripe";

import { DataError } from "@/lib/data/errors";
import { isDemoMode, isStripeConfigured } from "@/lib/env";

let client: Stripe | null = null;

/** Server-side Stripe client. Throws a user-facing error if STRIPE_SECRET_KEY is missing. */
export function getStripe(): Stripe {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new DataError("unavailable", "Kortbetalning är inte konfigurerad på servern ännu.");
  client ??= new Stripe(key, {
    apiVersion: "2026-11-18.endive",
    appInfo: { name: "UF-Torget" },
  });
  return client;
}

/**
 * Stripe is simulated only in pure demo mode (no Supabase, no Stripe keys):
 * everything is in memory there anyway. With a real database but no Stripe
 * keys, card checkout is unavailable rather than faked – a simulated payment
 * must never mark a real order as paid.
 */
export function isStripeSimulated(): boolean {
  return isDemoMode() && !isStripeConfigured();
}

/** Seeded companies get placeholder accounts until a real one is connected. */
export function isPlaceholderStripeAccount(accountId: string | null): boolean {
  return Boolean(accountId?.startsWith("acct_demo_"));
}

/** Stripe amounts are in öre. */
export const toOre = (sek: number) => Math.round(sek * 100);
