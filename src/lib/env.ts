/**
 * Runtime configuration. The app runs in two modes:
 *  - "supabase": NEXT_PUBLIC_SUPABASE_URL + a publishable/anon key are set.
 *  - "demo":     no Supabase configured – an in-memory store seeded with the
 *                same data as scripts/seed.ts, so the prototype works instantly.
 */

export function supabaseUrl(): string | undefined {
  return process.env.NEXT_PUBLIC_SUPABASE_URL || undefined;
}

export function supabasePublishableKey(): string | undefined {
  return (
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || undefined
  );
}

export function supabaseSecretKey(): string | undefined {
  return process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || undefined;
}

export function isSupabaseConfigured(): boolean {
  return Boolean(supabaseUrl() && supabasePublishableKey());
}

export function isDemoMode(): boolean {
  return !isSupabaseConfigured();
}

export function isStripeConfigured(): boolean {
  return Boolean(process.env.STRIPE_SECRET_KEY);
}

/** Optional platform fee in percent (e.g. "2.5"). Defaults to 0 – UF-Torget is free for students. */
export function platformFeePercent(): number {
  const raw = Number(process.env.STRIPE_PLATFORM_FEE_PERCENT ?? "0");
  return Number.isFinite(raw) && raw > 0 ? Math.min(raw, 20) : 0;
}

/** Absolute origin for redirects (Stripe, auth e-mails). */
export function siteUrl(fallbackOrigin?: string): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL;
  if (configured) return configured.replace(/\/+$/, "");
  if (fallbackOrigin) return fallbackOrigin.replace(/\/+$/, "");
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  return "http://localhost:3000";
}
