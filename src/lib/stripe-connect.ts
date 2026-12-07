import "server-only";

import { CURRENT_SCHOOL_YEAR } from "@/lib/constants";
import { DataError, data, getOwnCompany, getViewer } from "@/lib/data";
import { getStripe, isPlaceholderStripeAccount, isStripeSimulated } from "@/lib/stripe";

/**
 * "Koppla Stripe-konto": creates (once) a connected account for the signed-in
 * owner's UF company and returns a Stripe-hosted onboarding link.
 *
 * The account is the UF company's own (full Stripe Dashboard): card and Klarna
 * payments are direct charges on it, so the UF company pays Stripe's fees and
 * carries refunds/disputes itself. UF-Torget only takes its application fee.
 * Stripe requires the account holder to be at least 18.
 */
export async function startStripeOnboarding(origin: string): Promise<string> {
  const viewer = await getViewer();
  if (!viewer) throw new DataError("unauthenticated", "Logga in för att koppla Stripe.");
  const company = await getOwnCompany();
  if (!company) throw new DataError("not_found", "Skapa ditt UF-företag först.");

  if (isStripeSimulated()) {
    // Demo mode: pretend the account was created and is now being reviewed.
    let accountId = company.stripeAccountId;
    if (!accountId) {
      accountId = `acct_demo_${crypto.randomUUID().replace(/-/g, "").slice(0, 14)}`;
      await data.setStripeAccount(company.id, accountId);
    }
    await data.updateStripeAccountStatus(accountId, {
      chargesEnabled: company.stripeChargesEnabled,
      detailsSubmitted: true,
      payoutsEnabled: company.stripePayoutsEnabled,
    });
    return "/dashboard/betalningar?stripe=demo";
  }

  const stripe = getStripe();
  let accountId = company.stripeAccountId;
  if (!accountId || isPlaceholderStripeAccount(accountId)) {
    const account = await stripe.accounts.create(
      {
        country: "SE",
        email: viewer.email ?? company.contactEmail ?? undefined,
        controller: {
          stripe_dashboard: { type: "full" },
          fees: { payer: "account" },
          losses: { payments: "stripe" },
          requirement_collection: "stripe",
        },
        capabilities: {
          card_payments: { requested: true },
          klarna_payments: { requested: true },
        },
        business_profile: {
          name: company.name,
          url: `${origin}/uf/${company.slug}`,
          product_description: company.tagline || `UF-företag läsåret ${CURRENT_SCHOOL_YEAR}`,
        },
        metadata: { company_id: company.id, school_year: CURRENT_SCHOOL_YEAR },
      },
      { idempotencyKey: `uf-torget-account-v2-${company.id}` },
    );
    accountId = account.id;
    await data.setStripeAccount(company.id, accountId);
  }

  const link = await stripe.accountLinks.create({
    account: accountId,
    type: "account_onboarding",
    refresh_url: `${origin}/api/stripe/connect`,
    return_url: `${origin}/api/stripe/connect/return`,
  });
  return link.url;
}

/** Pulls the latest account status from Stripe (after onboarding / "Uppdatera status"). */
export async function syncStripeAccountStatus(): Promise<void> {
  const company = await getOwnCompany();
  if (!company?.stripeAccountId || isStripeSimulated() || isPlaceholderStripeAccount(company.stripeAccountId)) return;
  const account = await getStripe().accounts.retrieve(company.stripeAccountId);
  await data.updateStripeAccountStatus(account.id, {
    chargesEnabled: account.charges_enabled ?? false,
    detailsSubmitted: account.details_submitted ?? false,
    payoutsEnabled: account.payouts_enabled ?? false,
  });
}
