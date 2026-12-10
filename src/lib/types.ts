import type { PlanId } from "@/lib/plans";

export type CategorySlug = "design-hantverk" | "tech-appar" | "mat-dryck" | "hallbarhet" | "tjanster" | "event";

export type RegionSlug =
  | "stockholm"
  | "uppsala"
  | "sodermanland"
  | "ostergotland"
  | "jonkoping"
  | "kronoberg"
  | "kalmar"
  | "gotland"
  | "blekinge"
  | "skane"
  | "halland"
  | "vastra-gotaland"
  | "varmland"
  | "orebro"
  | "vastmanland"
  | "dalarna"
  | "gavleborg"
  | "vasternorrland"
  | "jamtland"
  | "vasterbotten"
  | "norrbotten";

export type OfferingType = "product" | "service";
export type PaymentMethod = "stripe" | "swish";
export type OrderStatus = "pending" | "pending_swish" | "paid" | "shipped" | "cancelled";
export type DeliveryMethod = "shipping" | "pickup";
export type StripeConnectStatus = "not_connected" | "pending" | "active";
export type CatalogSort = "nyast" | "pris-lag" | "pris-hog";

/** Full company record – only ever handed to its owner (dashboard). */
export interface Company {
  id: string;
  ownerId: string | null;
  slug: string;
  name: string;
  tagline: string;
  about: string;
  category: CategorySlug;
  region: RegionSlug;
  city: string;
  school: string;
  logoUrl: string | null;
  coverUrl: string | null;
  instagramUrl: string | null;
  tiktokUrl: string | null;
  linkedinUrl: string | null;
  websiteUrl: string | null;
  contactEmail: string | null;
  shippingFeeSek: number;
  isSustainable: boolean;
  isFeatured: boolean;
  isPublished: boolean;
  isVerified: boolean;
  schoolYear: string;
  stripeAccountId: string | null;
  stripeChargesEnabled: boolean;
  stripeDetailsSubmitted: boolean;
  stripePayoutsEnabled: boolean;
  swishEnabled: boolean;
  swishNumber: string | null;
  swishRecipientName: string | null;
  plan: PlanId;
  /** null = the registration fee is not paid yet (the shop cannot be published). */
  listingFeePaidAt: string | null;
  /** "Kampanjbanner" text (only shown in the shop on Plus). */
  announcement: string | null;
  createdAt: string;
}

/** What buyers may see about a company (no owner id / Stripe ids / Swish number). */
export interface PublicCompany {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  about: string;
  category: CategorySlug;
  region: RegionSlug;
  city: string;
  school: string;
  logoUrl: string | null;
  coverUrl: string | null;
  instagramUrl: string | null;
  tiktokUrl: string | null;
  linkedinUrl: string | null;
  websiteUrl: string | null;
  contactEmail: string | null;
  shippingFeeSek: number;
  isSustainable: boolean;
  isFeatured: boolean;
  isVerified: boolean;
  isPublished: boolean;
  schoolYear: string;
  acceptsStripe: boolean;
  acceptsSwish: boolean;
  plan: PlanId;
  /** Campaign banner – null unless the company is on Plus. */
  announcement: string | null;
}

export interface CompanyListItem extends PublicCompany {
  offeringTypes: OfferingType[];
  productCount: number;
  minPriceSek: number | null;
}

export interface Product {
  id: string;
  companyId: string;
  name: string;
  description: string;
  type: OfferingType;
  priceSek: number;
  /** null = unlimited (services, made to order) */
  stock: number | null;
  imageUrl: string | null;
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
}

export type ProductCompanySummary = Pick<
  PublicCompany,
  "id" | "slug" | "name" | "city" | "region" | "category" | "isSustainable" | "logoUrl" | "acceptsStripe" | "acceptsSwish"
>;

export interface ProductWithCompany extends Product {
  company: ProductCompanySummary;
}

export interface TeamMember {
  id: string;
  companyId: string;
  name: string;
  role: string;
  avatarUrl: string | null;
  sortOrder: number;
}

export interface Storefront {
  company: PublicCompany;
  products: Product[];
  team: TeamMember[];
  /** True when the viewer is the owner looking at an unpublished draft. */
  isOwnerPreview: boolean;
}

export interface CatalogFilters {
  q?: string;
  region?: RegionSlug;
  category?: CategorySlug;
  type?: OfferingType;
  sustainable?: boolean;
  sort?: CatalogSort;
}

export interface OrderItem {
  id: string;
  productId: string | null;
  productName: string;
  productType: OfferingType;
  unitPriceSek: number;
  quantity: number;
}

export interface Order {
  id: string;
  companyId: string;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  swishReference: string | null;
  buyerName: string;
  buyerEmail: string;
  buyerPhone: string | null;
  deliveryMethod: DeliveryMethod;
  shippingAddress: string | null;
  shippingPostalCode: string | null;
  shippingCity: string | null;
  note: string | null;
  subtotalSek: number;
  shippingSek: number;
  totalSek: number;
  buyerConfirmedAt: string | null;
  paidAt: string | null;
  shippedAt: string | null;
  cancelledAt: string | null;
  createdAt: string;
  items: OrderItem[];
}

/** Buyer-facing order summary (receipt + Swish payment page). */
export interface PublicOrder {
  id: string;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  swishReference: string | null;
  buyerConfirmedAt: string | null;
  subtotalSek: number;
  shippingSek: number;
  totalSek: number;
  deliveryMethod: DeliveryMethod;
  createdAt: string;
  paidAt: string | null;
  company: {
    id: string;
    slug: string;
    name: string;
    logoUrl: string | null;
    contactEmail: string | null;
    swishNumber: string | null;
    swishRecipientName: string | null;
  };
  items: { productId: string | null; name: string; unitPriceSek: number; quantity: number }[];
}

export interface Message {
  id: string;
  companyId: string;
  productId: string | null;
  productName: string | null;
  senderName: string;
  senderEmail: string;
  body: string;
  isRead: boolean;
  createdAt: string;
}

export interface CheckoutInfo {
  company: {
    id: string;
    slug: string;
    name: string;
    logoUrl: string | null;
    city: string;
    shippingFeeSek: number;
    acceptsStripe: boolean;
    acceptsSwish: boolean;
  };
  products: Pick<Product, "id" | "name" | "priceSek" | "stock" | "type" | "imageUrl" | "isActive">[];
}

export interface Viewer {
  userId: string;
  email: string | null;
  isDemo: boolean;
}

/** What a signed-in customer saves to fill in the checkout faster (auth user metadata). */
export interface CustomerProfile {
  name: string;
  phone: string;
  address: string;
  postalCode: string;
  city: string;
}

/** /konto/installningar – the signed-in account. */
export interface AccountInfo {
  userId: string;
  email: string | null;
  createdAt: string | null;
  lastSignInAt: string | null;
  profile: CustomerProfile;
}

/** One of the signed-in customer's own orders (/konto). */
export interface BuyerOrder {
  id: string;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  swishReference: string | null;
  buyerConfirmedAt: string | null;
  deliveryMethod: DeliveryMethod;
  totalSek: number;
  createdAt: string;
  paidAt: string | null;
  shippedAt: string | null;
  cancelledAt: string | null;
  /** Null when the UF company is no longer public. */
  company: { name: string; slug: string; logoUrl: string | null } | null;
  items: { productName: string; quantity: number; unitPriceSek: number }[];
}

export interface CheckoutCustomer {
  name: string;
  email: string;
  phone?: string;
  deliveryMethod: DeliveryMethod;
  address?: string;
  postalCode?: string;
  city?: string;
  note?: string;
}

export interface PlaceOrderInput {
  companyId: string;
  paymentMethod: PaymentMethod;
  items: { productId: string; quantity: number }[];
  customer: CheckoutCustomer;
}

export interface PlacedOrder {
  orderId: string;
  status: OrderStatus;
  totalSek: number;
  swishReference: string | null;
}

/** Something a UF company paid UF-Torget (registration fee or a Plus month). */
export interface PlatformPayment {
  id: string;
  kind: "listing_fee" | "plus";
  amountSek: number;
  description: string;
  receiptUrl: string | null;
  paidAt: string;
}

export interface PlusSubscription {
  /** Stripe status: active, trialing, past_due, canceled, unpaid … */
  status: string;
  currentPeriodEnd: string | null;
  cancelAtPeriodEnd: boolean;
}

/** "Abonnemang" in the dashboard. */
/** The registration fee swished straight to UF-Torget, waiting for an admin (006). */
export type FeeSwishStatus = "pending" | "approved" | "rejected";

export interface FeeSwishRequest {
  id: string;
  /** "UFT-1A2B3C" – in the Swish message, so the payment can be matched. */
  reference: string;
  amountSek: number;
  /** Who the payment came from, as given by the company. */
  payerName: string | null;
  status: FeeSwishStatus;
  /** Why it was rejected. */
  note: string | null;
  createdAt: string;
  decidedAt: string | null;
}

/** For the admin page: the request plus who sent it. */
export interface AdminFeeSwishRequest extends FeeSwishRequest {
  company: {
    id: string;
    name: string;
    slug: string;
    city: string;
    school: string;
    contactEmail: string | null;
    listingFeePaidAt: string | null;
  };
}

export interface CompanyBilling {
  plan: PlanId;
  listingFeePaidAt: string | null;
  subscription: PlusSubscription | null;
  payments: PlatformPayment[];
  /** The latest Swish payment of the registration fee, if any. */
  feeSwishRequest: FeeSwishRequest | null;
}

export interface StatsDay {
  /** YYYY-MM-DD (Swedish time) */
  day: string;
  views: number;
  productClicks: number;
  orders: number;
  revenueSek: number;
}

export interface StorefrontStats {
  days: StatsDay[];
  topProducts: { productId: string; name: string; clicks: number }[];
}
