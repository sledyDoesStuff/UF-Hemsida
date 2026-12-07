/**
 * Made-up but deterministic statistics and billing history for the seeded
 * demo companies, so "Statistik" and "Abonnemang" have something to show.
 * Used by the demo store and scripts/seed.ts.
 */
import { SEED_COMPANIES } from "./demo-data";
import { LISTING_FEE_SEK, PLANS } from "./plans";
import { addDays, stockholmDay } from "./stats";

export interface SeedViewRow {
  companyId: string;
  day: string;
  views: number;
  productClicks: number;
}

export interface SeedClickRow {
  productId: string;
  companyId: string;
  day: string;
  clicks: number;
}

/** 0 ≤ n < 1 from a string (FNV-1a). */
function noise(seed: string): number {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0) / 4294967296;
}

export function buildSeedStats(now = Date.now(), days = 60): { views: SeedViewRow[]; clicks: SeedClickRow[] } {
  const today = stockholmDay(now);
  const views: SeedViewRow[] = [];
  const clicks: SeedClickRow[] = [];

  for (const company of SEED_COMPANIES) {
    const base = company.plan === "plus" ? 34 : 13;
    const visible = company.products.slice(0, PLANS[company.plan].visibleProductLimit);
    for (let ago = Math.min(days, company.createdDaysAgo) - 1; ago >= 0; ago--) {
      const day = addDays(today, -ago);
      const weekday = new Date(`${day}T12:00:00Z`).getUTCDay();
      const weekend = weekday === 0 || weekday === 6 ? 1.35 : 1;
      const growth = 0.65 + 0.35 * (1 - ago / days);
      const dayViews = Math.round(base * weekend * growth * (0.55 + 0.9 * noise(`${company.id}:${day}`)));

      let dayClicks = 0;
      for (const product of visible) {
        const count = Math.round(dayViews * (0.06 + 0.16 * noise(`${product.id}:${day}`)));
        if (count > 0) {
          clicks.push({ productId: product.id, companyId: company.id, day, clicks: count });
          dayClicks += count;
        }
      }
      views.push({ companyId: company.id, day, views: dayViews, productClicks: dayClicks });
    }
  }
  return { views, clicks };
}

export interface SeedPayment {
  companyId: string;
  kind: "listing_fee" | "plus";
  amountSek: number;
  description: string;
  reference: string;
  paidAt: string;
}

export interface SeedSubscription {
  companyId: string;
  stripeCustomerId: string;
  stripeSubscriptionId: string;
  status: "active";
  currentPeriodEnd: string;
}

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Every company paid the registration fee when it joined. Plus companies
 * upgraded a week later and have paid every 30 days since. The Stripe ids are
 * placeholders (cus_demo_…, sub_demo_…).
 */
export function buildSeedBilling(now = Date.now()): { payments: SeedPayment[]; subscriptions: SeedSubscription[] } {
  const iso = (daysAgo: number) => new Date(now - daysAgo * DAY_MS).toISOString();
  const payments: SeedPayment[] = [];
  const subscriptions: SeedSubscription[] = [];
  for (const company of SEED_COMPANIES) {
    const key = company.slug.replace(/-/g, "_");
    payments.push({
      companyId: company.id,
      kind: "listing_fee",
      amountSek: LISTING_FEE_SEK,
      description: "Registreringsavgift",
      reference: `seed_listing_${key}`,
      paidAt: iso(company.createdDaysAgo),
    });
    if (company.plan !== "plus") continue;
    let lastPaid = company.createdDaysAgo - 7;
    for (let daysAgo = lastPaid, month = 1; daysAgo >= 0; daysAgo -= 30, month++) {
      lastPaid = daysAgo;
      payments.push({
        companyId: company.id,
        kind: "plus",
        amountSek: PLANS.plus.monthlyPriceSek,
        description: "UF-Torget Plus – 1 månad",
        reference: `seed_plus_${key}_${month}`,
        paidAt: iso(daysAgo),
      });
    }
    subscriptions.push({
      companyId: company.id,
      stripeCustomerId: `cus_demo_${key}`,
      stripeSubscriptionId: `sub_demo_${key}`,
      status: "active",
      currentPeriodEnd: iso(lastPaid - 30),
    });
  }
  return { payments, subscriptions };
}
