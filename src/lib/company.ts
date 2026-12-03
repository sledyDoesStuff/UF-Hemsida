import type { Company, PublicCompany, StripeConnectStatus } from "@/lib/types";

type PaymentFields = Pick<Company, "stripeAccountId" | "stripeChargesEnabled" | "swishEnabled" | "swishNumber">;

/** Which checkout options a buyer gets for this company. */
export function paymentOptions(company: PaymentFields): { acceptsStripe: boolean; acceptsSwish: boolean } {
  return {
    acceptsStripe: Boolean(company.stripeAccountId) && company.stripeChargesEnabled,
    acceptsSwish: company.swishEnabled && Boolean(company.swishNumber),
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
  };
}
