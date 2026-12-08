import "server-only";

import { headers } from "next/headers";
import type Stripe from "stripe";

import { CURRENT_SCHOOL_YEAR } from "@/lib/constants";
import { DataError, data, getOwnCompany, getViewer } from "@/lib/data";
import type { SubscriptionUpdate } from "@/lib/data/backend";
import { isStripeConfigured, siteUrl } from "@/lib/env";
import { type BillingKind, LISTING_FEE_SEK, PLANS, type PlanId, isBillingKind } from "@/lib/plans";
import { getStripe, isStripeSimulated, toOre } from "@/lib/stripe";
import { feeSwishConfig } from "@/lib/swish-fee";
import type { Company } from "@/lib/types";

/**
 * What UF companies pay UF-Torget, charged on the *platform's* Stripe account:
 *  - "listing_fee": the one-time registration fee (card or Swish) → publishes the shop
 *  - "plus":        the monthly Plus subscription (card)
 *
 * Payment methods come from the platform's Stripe Dashboard (Settings →
 * Payment methods), so Swish shows up for the registration fee once it is
 * switched on there. Subscriptions can only be paid by card.
 */
const DEMO_CHECKOUT_PATH: Record<BillingKind, string> = {
  listing_fee: "/dashboard/abonnemang/demo-betalning?avgift=registrering",
  plus: "/dashboard/abonnemang/demo-betalning?avgift=plus",
};

/**
 * Whether UF companies can pay UF-Torget by card: Stripe keys are set, or the
 * local stand-in in pure demo mode. Otherwise only Swish (FEE_SWISH_NUMBER) is offered.
 */
export function canPayFeeByCard(): boolean {
  return isStripeSimulated() || isStripeConfigured();
}

/**
 * Whether "Betala 19 kr och publicera" can go straight to the card checkout:
 * card is the only way to pay. With Swish to UF-Torget on (or no card
 * payments) the method is chosen on /dashboard/abonnemang instead.
 */
export function feeCheckoutIsDirect(): boolean {
  return canPayFeeByCard() && !feeSwishConfig();
}

/** Absolute origin inside server actions, where there is no Request object. */
export async function actionOrigin(): Promise<string> {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? (host?.startsWith("localhost") ? "http" : "https");
  return siteUrl(host ? `${proto}://${host}` : undefined);
}

async function requireOwner(): Promise<{ email: string | null; company: Company }> {
  const viewer = await getViewer();
  if (!viewer) throw new DataError("unauthenticated", "Logga in för att fortsätta.");
  const company = await getOwnCompany();
  if (!company) throw new DataError("not_found", "Skapa ditt UF-företag först.");
  return { email: viewer.email ?? company.contactEmail ?? null, company };
}

function assertCanBuy(kind: BillingKind, company: Company) {
  if (kind === "listing_fee" && company.listingFeePaidAt) {
    throw new DataError("conflict", "Registreringsavgiften är redan betald.");
  }
  if (kind === "plus") {
    if (!company.listingFeePaidAt) throw new DataError("invalid", "Betala registreringsavgiften innan ni uppgraderar.");
    if (company.plan === "plus") throw new DataError("conflict", "Ni har redan Plus.");
  }
}

/** The UF company as a Stripe customer on the platform account (created once). */
async function ensureCustomer(company: Company, email: string | null): Promise<string> {
  const account = await data.getBillingAccount(company.id);
  if (account?.stripeCustomerId && !account.stripeCustomerId.startsWith("cus_demo_")) return account.stripeCustomerId;
  const customer = await getStripe().customers.create(
    {
      name: company.name,
      email: email ?? undefined,
      metadata: { company_id: company.id },
    },
    { idempotencyKey: `uf-torget-customer-${company.id}` },
  );
  await data.saveStripeCustomer(company.id, customer.id);
  return customer.id;
}

/**
 * Starts paying the registration fee or Plus and returns where to send the
 * owner: Stripe Checkout, or the local demo payment page in demo mode.
 */
export async function startBillingCheckout(kind: BillingKind, origin: string): Promise<string> {
  const { email, company } = await requireOwner();
  return startBillingCheckoutFor(company, email, kind, origin);
}

/** Same, for a company the caller already holds (e.g. the one onboarding just created). */
export async function startBillingCheckoutFor(
  company: Company,
  email: string | null,
  kind: BillingKind,
  origin: string,
): Promise<string> {
  assertCanBuy(kind, company);
  if (isStripeSimulated()) return DEMO_CHECKOUT_PATH[kind];

  const customer = await ensureCustomer(company, email);
  const metadata = { kind, company_id: company.id };
  const common = {
    customer,
    client_reference_id: company.id,
    locale: "sv" as const,
    metadata,
    success_url: `${origin}/api/billing/return?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${origin}/dashboard/abonnemang?betalning=avbruten`,
  };

  let session: Stripe.Checkout.Session;
  try {
    session =
      kind === "listing_fee"
        ? await getStripe().checkout.sessions.create({
            ...common,
            mode: "payment",
            line_items: [
              {
                quantity: 1,
                price_data: {
                  currency: "sek",
                  unit_amount: toOre(LISTING_FEE_SEK),
                  product_data: {
                    name: "Registreringsavgift UF-Torget",
                    description: `Publicering av ${company.name} på UF-Torget läsåret ${CURRENT_SCHOOL_YEAR}`,
                  },
                },
              },
            ],
            payment_intent_data: { description: `Registreringsavgift – ${company.name}`, metadata },
          })
        : await getStripe().checkout.sessions.create({
            ...common,
            mode: "subscription",
            line_items: [
              {
                quantity: 1,
                price_data: {
                  currency: "sek",
                  unit_amount: toOre(PLANS.plus.monthlyPriceSek),
                  recurring: { interval: "month" },
                  product_data: { name: "UF-Torget Plus" },
                },
              },
            ],
            subscription_data: { description: `UF-Torget Plus – ${company.name}`, metadata },
          });
  } catch (error) {
    console.error(`[billing] checkout.sessions.create (${kind}) failed`, error);
    throw new DataError("unavailable", "Kunde inte starta betalningen. Försök igen om en stund.");
  }
  if (!session.url) throw new DataError("unavailable", "Stripe returnerade ingen betalningslänk.");
  return session.url;
}

const idOf = (value: string | { id: string } | null | undefined) =>
  typeof value === "string" ? value : (value?.id ?? null);

const isoFromUnix = (seconds: number | null | undefined) => (seconds ? new Date(seconds * 1000).toISOString() : null);

export function billingKindOf(session: Stripe.Checkout.Session): BillingKind | null {
  const kind = session.metadata?.kind;
  return isBillingKind(kind) ? kind : null;
}

/**
 * A finished billing Checkout Session (webhook or the return route – both may
 * run, everything here is idempotent). Returns what was paid for, or null if
 * the payment has not gone through yet.
 */
export async function completeBillingSession(
  session: Stripe.Checkout.Session,
): Promise<{ kind: BillingKind; companyId: string } | null> {
  const kind = billingKindOf(session);
  const companyId = session.metadata?.company_id;
  if (!kind || !companyId || session.payment_status !== "paid") return null;
  const stripe = getStripe();

  if (kind === "listing_fee") {
    let receiptUrl: string | null = null;
    const paymentIntentId = idOf(session.payment_intent);
    if (paymentIntentId) {
      const intent = await stripe.paymentIntents.retrieve(paymentIntentId, { expand: ["latest_charge"] });
      const charge = intent.latest_charge;
      receiptUrl = charge && typeof charge !== "string" ? charge.receipt_url : null;
    }
    await data.recordListingFee(companyId, {
      amountSek: (session.amount_total ?? toOre(LISTING_FEE_SEK)) / 100,
      reference: session.id,
      receiptUrl,
    });
    return { kind, companyId };
  }

  const subscriptionId = idOf(session.subscription);
  if (subscriptionId) await syncSubscription(await stripe.subscriptions.retrieve(subscriptionId));
  const invoiceId = idOf(session.invoice);
  if (invoiceId) await recordPlusInvoice(await stripe.invoices.retrieve(invoiceId));
  return { kind, companyId };
}

/** customer.subscription.created / updated / deleted → Plus on or off. */
export async function syncSubscription(subscription: Stripe.Subscription): Promise<PlanId | null> {
  const customerId = idOf(subscription.customer);
  const companyId =
    subscription.metadata?.company_id ?? (customerId ? await data.findCompanyIdByCustomer(customerId) : null);
  if (!companyId) return null;
  return data.syncPlusSubscription(companyId, {
    subscriptionId: subscription.id,
    customerId,
    status: subscription.status,
    currentPeriodEnd: isoFromUnix(subscription.items.data[0]?.current_period_end),
    cancelAtPeriodEnd: subscription.cancel_at_period_end || Boolean(subscription.cancel_at),
  });
}

/** invoice.paid → a Plus month on the receipt list. */
export async function recordPlusInvoice(invoice: Stripe.Invoice): Promise<void> {
  const details = invoice.parent?.subscription_details;
  if (!details || !invoice.id || invoice.amount_paid <= 0) return;
  const customerId = idOf(invoice.customer);
  const companyId =
    details.metadata?.company_id ?? (customerId ? await data.findCompanyIdByCustomer(customerId) : null);
  if (!companyId) return;
  await data.recordPlusPayment(companyId, {
    amountSek: invoice.amount_paid / 100,
    reference: invoice.id,
    receiptUrl: invoice.hosted_invoice_url ?? null,
  });
}

/** "Säg upp Plus" (at the end of the paid month) and "Ångra uppsägningen". */
export async function setPlusCancellation(cancel: boolean): Promise<void> {
  const { company } = await requireOwner();
  const [account, billing] = await Promise.all([data.getBillingAccount(company.id), data.getBilling(company.id)]);
  const subscriptionId = account?.stripeSubscriptionId;
  if (!subscriptionId || !billing.subscription || billing.plan !== "plus") {
    throw new DataError("not_found", "Ni har inget aktivt Plus-abonnemang.");
  }

  if (isStripeSimulated() || subscriptionId.startsWith("sub_demo_")) {
    // Seeded / demo subscriptions only exist in our database.
    await data.syncPlusSubscription(company.id, {
      subscriptionId,
      customerId: account.stripeCustomerId,
      status: billing.subscription.status,
      currentPeriodEnd: billing.subscription.currentPeriodEnd,
      cancelAtPeriodEnd: cancel,
    });
    return;
  }

  let updated: Stripe.Subscription;
  try {
    updated = await getStripe().subscriptions.update(subscriptionId, { cancel_at_period_end: cancel });
  } catch (error) {
    console.error("[billing] subscriptions.update failed", error);
    throw new DataError("unavailable", "Kunde inte ändra abonnemanget hos Stripe. Försök igen.");
  }
  await syncSubscription(updated);
}

/** Demo mode only: completes the local stand-in for Stripe Checkout. */
export async function completeDemoBilling(kind: BillingKind): Promise<void> {
  if (!isStripeSimulated()) throw new DataError("forbidden", "Finns bara i demoläget.");
  const { company } = await requireOwner();
  assertCanBuy(kind, company);
  const ref = crypto.randomUUID().replace(/-/g, "").slice(0, 14);

  if (kind === "listing_fee") {
    await data.recordListingFee(company.id, { amountSek: LISTING_FEE_SEK, reference: `demo_listing_${ref}`, receiptUrl: null });
    return;
  }
  const account = await data.getBillingAccount(company.id);
  const update: SubscriptionUpdate = {
    subscriptionId: `sub_demo_${ref}`,
    customerId: account?.stripeCustomerId ?? `cus_demo_${ref}`,
    status: "active",
    currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
    cancelAtPeriodEnd: false,
  };
  await data.syncPlusSubscription(company.id, update);
  await data.recordPlusPayment(company.id, {
    amountSek: PLANS.plus.monthlyPriceSek,
    reference: `demo_plus_${ref}`,
    receiptUrl: null,
  });
}
