/**
 * What UF companies pay UF-Torget – the single place to change prices.
 *
 *  - Registreringsavgift: one-time, paid before the shop is published.
 *  - Bas: included. Plus: monthly subscription (card), cancel any time.
 *  - A share of every card/Klarna sale (application fee). Swish payments go
 *    straight to the UF company's own Swish, so no fee can be taken there.
 *
 * The visible-product limits are also enforced in the database
 * (plan_visible_product_limit in supabase/migrations/004_plans_and_billing.sql).
 */

export type PlanId = "bas" | "plus";

/** What a UF company can pay UF-Torget for: the registration fee or the Plus subscription. */
export type BillingKind = "listing_fee" | "plus";

export const isBillingKind = (value: unknown): value is BillingKind => value === "listing_fee" || value === "plus";

export interface PlanInfo {
  id: PlanId;
  name: string;
  /** Kronor per month; 0 = included with the registration. */
  monthlyPriceSek: number;
  /** Products & services visible in the shop at the same time. */
  visibleProductLimit: number;
  /** UF-Torget's share of card & Klarna sales, in percent. */
  cardFeePercent: number;
  tagline: string;
  features: string[];
}

export const LISTING_FEE_SEK = 149;

/** Products a company can keep in total (visible + hidden), on any plan. */
export const MAX_PRODUCTS = 50;

export const PLANS: Record<PlanId, PlanInfo> = {
  bas: {
    id: "bas",
    name: "Bas",
    monthlyPriceSek: 0,
    visibleProductLimit: 3,
    cardFeePercent: 5,
    tagline: "Allt ni behöver för att börja sälja",
    features: [
      "Egen butikssida med logga, omslag, pitch och team",
      "Upp till 3 produkter och tjänster synliga i butiken",
      "Kort, Klarna och Swish i kassan",
      "Beställningar och meddelanden i UF-panelen",
    ],
  },
  plus: {
    id: "plus",
    name: "Plus",
    monthlyPriceSek: 49,
    visibleProductLimit: 50,
    cardFeePercent: 2,
    tagline: "För er som vill sälja mer och synas mer",
    features: [
      "Upp till 50 produkter och tjänster synliga i butiken",
      "Lägre avgift på kort- och Klarnaförsäljning",
      "Plus-märke och plats först i Utforska",
      "Visas bland Utvalda UF-företag på startsidan",
      "Statistik: besök, produktklick och konvertering",
      "Kampanjbanner högst upp i butiken",
    ],
  },
};

export function planInfo(plan: PlanId): PlanInfo {
  return PLANS[plan];
}

/** UF-Torget's fee on a card/Klarna payment, in öre (Stripe application fee). */
export function cardFeeOre(totalSek: number, plan: PlanId): number {
  return Math.round(totalSek * PLANS[plan].cardFeePercent);
}

/**
 * Card sales per month at which Plus pays for itself through the lower fee:
 * 49 kr / (5 % − 2 %) ≈ 1 634 kr (rounded up).
 */
export function plusBreakEvenSek(): number {
  const saved = PLANS.bas.cardFeePercent - PLANS.plus.cardFeePercent;
  return saved > 0 ? Math.ceil((PLANS.plus.monthlyPriceSek * 100) / saved) : 0;
}

/** Stripe subscription statuses that keep Plus switched on. past_due = Stripe is still retrying the card. */
export function planForSubscriptionStatus(status: string | null | undefined): PlanId {
  return status === "active" || status === "trialing" || status === "past_due" ? "plus" : "bas";
}

/** Same wording as the database trigger (enforce_product_limits). */
export function visibleLimitMessage(plan: PlanId): string {
  const limit = PLANS[plan].visibleProductLimit;
  return plan === "plus"
    ? `Plus visar högst ${limit} produkter och tjänster i butiken. Dölj en annan först.`
    : `Bas visar högst ${limit} produkter och tjänster i butiken. Dölj en annan eller uppgradera till Plus.`;
}

export const MAX_PRODUCTS_MESSAGE = `Ni kan ha högst ${MAX_PRODUCTS} produkter och tjänster. Ta bort några gamla först.`;

export const LISTING_FEE_REQUIRED_MESSAGE = `Betala registreringsavgiften (${LISTING_FEE_SEK} kr) för att publicera butiken.`;
