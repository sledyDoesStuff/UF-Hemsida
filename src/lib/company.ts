import type { Company, PublicCompany, StripeConnectStatus } from "@/lib/types";

type PaymentFlags = Pick<Company, "stripeChargesEnabled" | "swishEnabled">;

/**
 * Which checkout options a buyer gets for this company. The two flags decide
 * on their own: the database only allows them together with a Stripe account
 * and a Swish number (constraints in migrations 002 and 003), and those
 * columns are not readable on the public storefront.
 */
export function paymentOptions(company: PaymentFlags): { acceptsStripe: boolean; acceptsSwish: boolean } {
  return {
    acceptsStripe: company.stripeChargesEnabled,
    acceptsSwish: company.swishEnabled,
  };
}

/** Badge state in the dashboard: "Ej kopplad" / "Under granskning" / "Aktiv". */
export function stripeConnectStatus(
  company: Pick<Company, "stripeAccountId" | "stripeChargesEnabled">,
): StripeConnectStatus {
  if (!company.stripeAccountId) return "not_connected";
  return company.stripeChargesEnabled ? "active" : "pending";
}

export function toPublicCompany(company: Company): PublicCompany {
  return {
    id: company.id,
    slug: company.slug,
    name: company.name,
    tagline: company.tagline,
    about: company.about,
    category: company.category,
    region: company.region,
    city: company.city,
    school: company.school,
    logoUrl: company.logoUrl,
    coverUrl: company.coverUrl,
    instagramUrl: company.instagramUrl,
    tiktokUrl: company.tiktokUrl,
    linkedinUrl: company.linkedinUrl,
    websiteUrl: company.websiteUrl,
    contactEmail: company.contactEmail,
    shippingFeeSek: company.shippingFeeSek,
    isSustainable: company.isSustainable,
    isFeatured: company.isFeatured,
    isVerified: company.isVerified,
    isPublished: company.isPublished,
    schoolYear: company.schoolYear,
    ...paymentOptions(company),
    plan: company.plan,
    announcement: company.plan === "plus" ? company.announcement : null,
  };
}
