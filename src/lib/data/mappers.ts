import { paymentOptions } from "@/lib/company";
import type { Json, Tables } from "@/lib/supabase/database.types";
import type {
  CategorySlug,
  Company,
  DeliveryMethod,
  Message,
  OfferingType,
  Order,
  OrderStatus,
  PaymentMethod,
  Product,
  PublicCompany,
  PublicOrder,
  RegionSlug,
  TeamMember,
} from "@/lib/types";

/**
 * The uf_companies columns that anon and authenticated may SELECT
 * (supabase/migrations/003_private_company_columns.sql, plus plan and
 * announcement from 004_plans_and_billing.sql): what PublicCompany needs plus
 * the two payment flags. Selecting any other column, or "*", is
 * refused with a permission error. The owner's full row comes from the
 * get_own_company() RPC instead.
 */
export const PUBLIC_COMPANY_COLUMNS =
  "id, slug, name, tagline, about, category, region, city, school, logo_url, cover_url, instagram_url, tiktok_url, linkedin_url, website_url, contact_email, shipping_fee_sek, is_sustainable, is_featured, is_verified, is_published, school_year, stripe_charges_enabled, swish_enabled, plan, announcement";

export type PublicCompanyRow = Pick<
  Tables<"uf_companies">,
  | "id"
  | "slug"
  | "name"
  | "tagline"
  | "about"
  | "category"
  | "region"
  | "city"
  | "school"
  | "logo_url"
  | "cover_url"
  | "instagram_url"
  | "tiktok_url"
  | "linkedin_url"
  | "website_url"
  | "contact_email"
  | "shipping_fee_sek"
  | "is_sustainable"
  | "is_featured"
  | "is_verified"
  | "is_published"
  | "school_year"
  | "stripe_charges_enabled"
  | "swish_enabled"
  | "plan"
  | "announcement"
>;

export function toPublicCompanyFromRow(row: PublicCompanyRow): PublicCompany {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    tagline: row.tagline,
    about: row.about,
    category: row.category as CategorySlug,
    region: row.region as RegionSlug,
    city: row.city,
    school: row.school,
    logoUrl: row.logo_url,
    coverUrl: row.cover_url,
    instagramUrl: row.instagram_url,
    tiktokUrl: row.tiktok_url,
    linkedinUrl: row.linkedin_url,
    websiteUrl: row.website_url,
    contactEmail: row.contact_email,
    shippingFeeSek: row.shipping_fee_sek,
    isSustainable: row.is_sustainable,
    isFeatured: row.is_featured,
    isVerified: row.is_verified,
    isPublished: row.is_published,
    schoolYear: row.school_year,
    ...paymentOptions({ stripeChargesEnabled: row.stripe_charges_enabled, swishEnabled: row.swish_enabled }),
    plan: row.plan === "plus" ? "plus" : "bas",
    // The campaign banner is a Plus feature: kept when downgrading, shown again after re-upgrading.
    announcement: row.plan === "plus" ? row.announcement : null,
  };
}

/** The owner's full row, from get_own_company(). */
export function toCompany(row: Tables<"uf_companies">): Company {
  return {
    id: row.id,
    ownerId: row.owner_id,
    slug: row.slug,
    name: row.name,
    tagline: row.tagline,
    about: row.about,
    category: row.category as CategorySlug,
    region: row.region as RegionSlug,
    city: row.city,
    school: row.school,
    logoUrl: row.logo_url,
    coverUrl: row.cover_url,
    instagramUrl: row.instagram_url,
    tiktokUrl: row.tiktok_url,
    linkedinUrl: row.linkedin_url,
    websiteUrl: row.website_url,
    contactEmail: row.contact_email,
    shippingFeeSek: row.shipping_fee_sek,
    isSustainable: row.is_sustainable,
    isFeatured: row.is_featured,
    isPublished: row.is_published,
    isVerified: row.is_verified,
    schoolYear: row.school_year,
    stripeAccountId: row.stripe_account_id,
    stripeChargesEnabled: row.stripe_charges_enabled,
    stripeDetailsSubmitted: row.stripe_details_submitted,
    stripePayoutsEnabled: row.stripe_payouts_enabled,
    swishEnabled: row.swish_enabled,
    swishNumber: row.swish_number,
    swishRecipientName: row.swish_recipient_name,
    plan: row.plan === "plus" ? "plus" : "bas",
    listingFeePaidAt: row.listing_fee_paid_at,
    announcement: row.announcement,
    createdAt: row.created_at,
  };
}

export function toProduct(row: Tables<"products">): Product {
  return {
    id: row.id,
    companyId: row.company_id,
    name: row.name,
    description: row.description,
    type: row.type as OfferingType,
    priceSek: row.price_sek,
    stock: row.stock,
    imageUrl: row.image_url,
    isActive: row.is_active,
    sortOrder: row.sort_order,
    createdAt: row.created_at,
  };
}

export function toTeamMember(row: Tables<"team_members">): TeamMember {
  return {
    id: row.id,
    companyId: row.company_id,
    name: row.name,
    role: row.role,
    avatarUrl: row.avatar_url,
    sortOrder: row.sort_order,
  };
}

export function toOrder(row: Tables<"orders"> & { order_items: Tables<"order_items">[] }): Order {
  return {
    id: row.id,
    companyId: row.company_id,
    status: row.status as OrderStatus,
    paymentMethod: row.payment_method as PaymentMethod,
    swishReference: row.swish_reference,
    buyerName: row.buyer_name,
    buyerEmail: row.buyer_email,
    buyerPhone: row.buyer_phone,
    deliveryMethod: row.delivery_method as DeliveryMethod,
    shippingAddress: row.shipping_address,
    shippingPostalCode: row.shipping_postal_code,
    shippingCity: row.shipping_city,
    note: row.note,
    subtotalSek: row.subtotal_sek,
    shippingSek: row.shipping_sek,
    totalSek: row.total_sek,
    buyerConfirmedAt: row.buyer_confirmed_at,
    paidAt: row.paid_at,
    shippedAt: row.shipped_at,
    cancelledAt: row.cancelled_at,
    createdAt: row.created_at,
    items: [...row.order_items]
      .sort((a, b) => a.created_at.localeCompare(b.created_at) || a.product_name.localeCompare(b.product_name))
      .map((item) => ({
        id: item.id,
        productId: item.product_id,
        productName: item.product_name,
        productType: item.product_type as OfferingType,
        unitPriceSek: item.unit_price_sek,
        quantity: item.quantity,
      })),
  };
}

export function toMessage(row: Tables<"messages"> & { product: { name: string } | null }): Message {
  return {
    id: row.id,
    companyId: row.company_id,
    productId: row.product_id,
    productName: row.product?.name ?? null,
    senderName: row.sender_name,
    senderEmail: row.sender_email,
    body: row.body,
    isRead: row.is_read,
    createdAt: row.created_at,
  };
}

type JsonObject = { [key: string]: Json | undefined };

function isObject(value: Json | undefined): value is JsonObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

const str = (v: Json | undefined): string | null => (typeof v === "string" ? v : null);
const num = (v: Json | undefined): number => (typeof v === "number" ? v : Number(v ?? 0));

/** Parses the jsonb returned by get_order_public(). */
export function parsePublicOrder(json: Json): PublicOrder | null {
  if (!isObject(json)) return null;
  const company = isObject(json.company) ? json.company : {};
  const items = Array.isArray(json.items) ? json.items.filter(isObject) : [];
  return {
    id: String(json.id),
    status: str(json.status) as OrderStatus,
    paymentMethod: (str(json.payment_method) ?? "stripe") as PaymentMethod,
    swishReference: str(json.swish_reference),
    buyerConfirmedAt: str(json.buyer_confirmed_at),
    subtotalSek: num(json.subtotal_sek),
    shippingSek: num(json.shipping_sek),
    totalSek: num(json.total_sek),
    deliveryMethod: (str(json.delivery_method) ?? "pickup") as DeliveryMethod,
    createdAt: str(json.created_at) ?? new Date(0).toISOString(),
    paidAt: str(json.paid_at),
    company: {
      id: String(company.id ?? ""),
      slug: String(company.slug ?? ""),
      name: String(company.name ?? ""),
      logoUrl: str(company.logo_url),
      contactEmail: str(company.contact_email),
      swishNumber: str(company.swish_number),
      swishRecipientName: str(company.swish_recipient_name),
    },
    items: items.map((item) => ({
      productId: str(item.product_id),
      name: String(item.name ?? ""),
      unitPriceSek: num(item.unit_price_sek),
      quantity: num(item.quantity),
    })),
  };
}
