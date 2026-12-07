/**
 * Turns src/lib/demo-data.ts into database rows. Pure (no I/O) so the rows can
 * be verified against the real migrations in supabase/tests/seed.test.mts.
 */
import { randomUUID } from "node:crypto";

import { CURRENT_SCHOOL_YEAR } from "../src/lib/constants";
import { SEED_COMPANIES, SEED_MESSAGES, SEED_ORDERS, type SeedCompany } from "../src/lib/demo-data";
import { buildSeedBilling, buildSeedStats } from "../src/lib/demo-stats";
import { PLANS } from "../src/lib/plans";
import type { Database } from "../src/lib/supabase/database.types";

type Tables = Database["public"]["Tables"];

export interface SeedRows {
  companies: Tables["uf_companies"]["Insert"][];
  products: Tables["products"]["Insert"][];
  team: Tables["team_members"]["Insert"][];
  orders: Tables["orders"]["Insert"][];
  orderItems: Tables["order_items"]["Insert"][];
  messages: Tables["messages"]["Insert"][];
  billing: Tables["company_billing"]["Insert"][];
  payments: Tables["platform_payments"]["Insert"][];
  storefrontStats: Tables["storefront_daily_stats"]["Insert"][];
  productStats: Tables["product_daily_stats"]["Insert"][];
}

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

/**
 * Stripe companies get placeholder accounts (acct_demo_…). A real connected
 * test account can be attached to the first Stripe company (EcoWrap UF).
 */
export function stripeAccountFor(company: SeedCompany, realStripeAccount: string | null): string | null {
  if (!company.payments.stripe) return null;
  const first = SEED_COMPANIES.find((c) => c.payments.stripe);
  if (realStripeAccount && first?.id === company.id) return realStripeAccount;
  return `acct_demo_${company.slug.replace(/-/g, "_")}`;
}

export function buildSeedRows({
  ownerIds,
  realStripeAccount = null,
  now = Date.now(),
}: {
  /** company id → auth.users id of its owner */
  ownerIds: Record<string, string>;
  realStripeAccount?: string | null;
  now?: number;
}): SeedRows {
  const iso = (msAgo: number) => new Date(now - msAgo).toISOString();

  const companies: SeedRows["companies"] = SEED_COMPANIES.map((company) => {
    const stripeAccountId = stripeAccountFor(company, realStripeAccount);
    const ownerId = ownerIds[company.id];
    if (!ownerId) throw new Error(`Ägare saknas för ${company.name}`);
    return {
      id: company.id,
      owner_id: ownerId,
      slug: company.slug,
      name: company.name,
      tagline: company.tagline,
      about: company.about,
      category: company.category,
      region: company.region,
      city: company.city,
      school: company.school,
      logo_url: company.logoUrl,
      cover_url: company.coverUrl,
      instagram_url: company.instagramUrl,
      tiktok_url: company.tiktokUrl,
      linkedin_url: company.linkedinUrl,
      website_url: company.websiteUrl,
      contact_email: company.contactEmail,
      shipping_fee_sek: company.shippingFeeSek,
      is_sustainable: company.isSustainable,
      is_featured: company.isFeatured,
      is_published: true,
      is_verified: true,
      school_year: CURRENT_SCHOOL_YEAR,
      stripe_account_id: stripeAccountId,
      stripe_charges_enabled: Boolean(stripeAccountId),
      stripe_details_submitted: Boolean(stripeAccountId),
      stripe_payouts_enabled: Boolean(stripeAccountId),
      swish_enabled: Boolean(company.payments.swish),
      swish_number: company.payments.swish?.number ?? null,
      swish_recipient_name: company.payments.swish?.recipientName ?? null,
      plan: company.plan,
      listing_fee_paid_at: iso(company.createdDaysAgo * DAY),
      announcement: company.announcement,
      created_at: iso(company.createdDaysAgo * DAY),
    };
  });

  const products: SeedRows["products"] = SEED_COMPANIES.flatMap((company) =>
    company.products.map((p, sortOrder) => ({
      id: p.id,
      company_id: company.id,
      name: p.name,
      description: p.description,
      type: p.type,
      price_sek: p.priceSek,
      stock: p.stock,
      image_url: p.imageUrl,
      // Bas shows 3 – the seeded Bas companies keep their 4th product hidden.
      is_active: sortOrder < PLANS[company.plan].visibleProductLimit,
      sort_order: sortOrder,
      created_at: iso(company.createdDaysAgo * DAY - (sortOrder + 1) * 7 * HOUR),
    })),
  );

  const team: SeedRows["team"] = SEED_COMPANIES.flatMap((company) =>
    company.team.map((m, sortOrder) => ({
      id: m.id,
      company_id: company.id,
      name: m.name,
      role: m.role,
      avatar_url: null,
      sort_order: sortOrder,
    })),
  );

  const orders: SeedRows["orders"] = [];
  const orderItems: SeedRows["orderItems"] = [];
  for (const order of SEED_ORDERS) {
    const company = SEED_COMPANIES.find((c) => c.id === order.companyId);
    if (!company) throw new Error(`Okänt företag i order ${order.id}`);
    const lines = order.items.map((line) => {
      const product = company.products.find((p) => p.id === line.productId);
      if (!product) throw new Error(`Okänd produkt ${line.productId} i order ${order.id}`);
      return { product, quantity: line.quantity };
    });
    const subtotal = lines.reduce((sum, { product, quantity }) => sum + product.priceSek * quantity, 0);
    const shipping = order.deliveryMethod === "shipping" ? company.shippingFeeSek : 0;
    const createdMsAgo = order.createdHoursAgo * HOUR;
    const paid = order.status === "paid" || order.status === "shipped";

    orders.push({
      id: order.id,
      company_id: order.companyId,
      status: order.status,
      payment_method: order.paymentMethod,
      swish_reference: order.swishReference,
      buyer_name: order.buyerName,
      buyer_email: order.buyerEmail,
      buyer_phone: order.buyerPhone,
      delivery_method: order.deliveryMethod,
      shipping_address: order.address?.street ?? null,
      shipping_postal_code: order.address?.postalCode ?? null,
      shipping_city: order.address?.city ?? null,
      note: order.note,
      subtotal_sek: subtotal,
      shipping_sek: shipping,
      total_sek: subtotal + shipping,
      buyer_confirmed_at: order.buyerConfirmed ? iso(createdMsAgo - 5 * 60 * 1000) : null,
      paid_at: paid ? iso(createdMsAgo - 20 * 60 * 1000) : null,
      shipped_at: order.status === "shipped" ? iso(Math.max(order.createdHoursAgo - 24, 1) * HOUR) : null,
      cancelled_at: order.status === "cancelled" ? iso(Math.max(order.createdHoursAgo - 2, 1) * HOUR) : null,
      created_at: iso(createdMsAgo),
    });
    for (const { product, quantity } of lines) {
      orderItems.push({
        id: randomUUID(),
        order_id: order.id,
        product_id: product.id,
        product_name: product.name,
        product_type: product.type,
        unit_price_sek: product.priceSek,
        quantity,
      });
    }
  }

  const messages: SeedRows["messages"] = SEED_MESSAGES.map((m) => ({
    id: m.id,
    company_id: m.companyId,
    product_id: m.productId,
    sender_name: m.senderName,
    sender_email: m.senderEmail,
    body: m.body,
    is_read: m.isRead,
    created_at: iso(m.createdHoursAgo * HOUR),
  }));

  const seededBilling = buildSeedBilling(now);
  const billing: SeedRows["billing"] = seededBilling.subscriptions.map((sub) => ({
    company_id: sub.companyId,
    stripe_customer_id: sub.stripeCustomerId,
    stripe_subscription_id: sub.stripeSubscriptionId,
    subscription_status: sub.status,
    current_period_end: sub.currentPeriodEnd,
    cancel_at_period_end: false,
  }));
  const payments: SeedRows["payments"] = seededBilling.payments.map((p) => ({
    company_id: p.companyId,
    kind: p.kind,
    amount_sek: p.amountSek,
    description: p.description,
    stripe_reference: p.reference,
    receipt_url: null,
    paid_at: p.paidAt,
  }));

  const stats = buildSeedStats(now);
  const storefrontStats: SeedRows["storefrontStats"] = stats.views.map((v) => ({
    company_id: v.companyId,
    day: v.day,
    views: v.views,
    product_clicks: v.productClicks,
  }));
  const productStats: SeedRows["productStats"] = stats.clicks.map((c) => ({
    product_id: c.productId,
    company_id: c.companyId,
    day: c.day,
    clicks: c.clicks,
  }));

  return { companies, products, team, orders, orderItems, messages, billing, payments, storefrontStats, productStats };
}
