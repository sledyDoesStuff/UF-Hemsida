import type { PlanId } from "@/lib/plans";
import type {
  AccountInfo,
  AdminFeeSwishRequest,
  BuyerOrder,
  CatalogFilters,
  CategorySlug,
  CheckoutInfo,
  Company,
  CompanyBilling,
  CompanyListItem,
  CustomerProfile,
  Message,
  Order,
  OrderStatus,
  PaymentMethod,
  PlacedOrder,
  PlaceOrderInput,
  Product,
  ProductWithCompany,
  PublicOrder,
  Storefront,
  StorefrontStats,
  TeamMember,
  Viewer,
} from "@/lib/types";
import type { CompanyProfileValues, ProductValues } from "@/lib/validation";

/** Normalised profile – social handles already turned into URLs. */
export interface CompanyProfileInput
  extends Omit<CompanyProfileValues, "instagram" | "tiktok" | "linkedin" | "website" | "contactEmail"> {
  instagramUrl: string | null;
  tiktokUrl: string | null;
  linkedinUrl: string | null;
  websiteUrl: string | null;
  contactEmail: string | null;
}

export interface TeamMemberInput {
  name: string;
  role: string;
  avatarUrl: string | null;
}

export type ProductInput = ProductValues;

export interface MessageInput {
  companyId: string;
  productId: string | null;
  name: string;
  email: string;
  body: string;
}

export interface StripeAccountStatus {
  chargesEnabled: boolean;
  detailsSubmitted: boolean;
  payoutsEnabled: boolean;
}

/** Payment bookkeeping for an order – trusted server code only. */
export interface OrderPaymentInfo {
  companyId: string;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  totalSek: number;
  stripeCheckoutSessionId: string | null;
  /** The UF company's connected account – Checkout Sessions live there (direct charges). */
  stripeAccountId: string | null;
}

export interface CompanyPaymentAccount {
  companyId: string;
  stripeAccountId: string | null;
  acceptsStripe: boolean;
  /** Decides UF-Torget's share of card sales (src/lib/plans.ts). */
  plan: PlanId;
}

/** Stripe ids for what a UF company pays UF-Torget – trusted server code only. */
export interface BillingAccount {
  companyId: string;
  stripeCustomerId: string | null;
  stripeSubscriptionId: string | null;
}

export interface SubscriptionUpdate {
  subscriptionId: string;
  customerId: string | null;
  status: string;
  currentPeriodEnd: string | null;
  cancelAtPeriodEnd: boolean;
}

export interface PaymentRecord {
  amountSek: number;
  /** Checkout Session id or invoice id – recording the same one twice is a no-op. */
  reference: string;
  receiptUrl: string | null;
}

export interface FeeSwishInput {
  amountSek: number;
  reference: string;
  payerName: string | null;
}

export interface MarketplaceStats {
  companies: number;
  products: number;
  regions: number;
}

/**
 * Everything the app reads or writes. Implemented twice:
 *  - supabase-backend.ts (RLS + RPCs from supabase/migrations)
 *  - demo-backend.ts     (in-memory, seeded from src/lib/demo-data.ts)
 * Owner methods take the owner's companyId, resolved from the session first.
 */
export interface DataBackend {
  // Public catalogue
  listCompanies(filters: CatalogFilters, opts?: { featuredOnly?: boolean; limit?: number }): Promise<CompanyListItem[]>;
  listProducts(filters: CatalogFilters, opts?: { limit?: number }): Promise<ProductWithCompany[]>;
  getStorefront(slug: string): Promise<Storefront | null>;
  getCategoryCounts(): Promise<Record<CategorySlug, number>>;
  getMarketplaceStats(): Promise<MarketplaceStats>;
  getCheckoutInfo(companyId: string): Promise<CheckoutInfo | null>;
  sendMessage(input: MessageInput): Promise<void>;

  // Buyer orders
  placeOrder(input: PlaceOrderInput): Promise<PlacedOrder>;
  getPublicOrder(orderId: string): Promise<PublicOrder | null>;
  markSwishSent(orderId: string): Promise<boolean>;

  // Signed-in customer (any account – UF owners can shop too)
  /** The viewer's own orders, newest first. */
  listBuyerOrders(viewer: Viewer): Promise<BuyerOrder[]>;
  getAccount(viewer: Viewer): Promise<AccountInfo>;
  saveCustomerProfile(viewer: Viewer, profile: CustomerProfile): Promise<void>;
  /** Deletes the account. Refused for accounts that run a UF company. */
  deleteAccount(viewer: Viewer): Promise<void>;

  // Signed-in UF owner
  getViewer(): Promise<Viewer | null>;
  getOwnCompany(viewer: Viewer): Promise<Company | null>;
  getOwnProducts(companyId: string): Promise<Product[]>;
  getOwnTeam(companyId: string): Promise<TeamMember[]>;
  /** Always created as an unpublished draft: publishing needs the registration fee. */
  createCompany(
    viewer: Viewer,
    input: { profile: CompanyProfileInput; team: TeamMemberInput[]; products: ProductInput[] },
  ): Promise<Company>;
  updateCompany(companyId: string, profile: CompanyProfileInput, team: TeamMemberInput[]): Promise<void>;
  setCompanyPublished(companyId: string, published: boolean): Promise<void>;
  saveProduct(companyId: string, input: ProductInput, productId?: string): Promise<Product>;
  deleteProduct(companyId: string, productId: string): Promise<void>;
  saveSwishSettings(
    companyId: string,
    input: { enabled: boolean; number: string | null; recipientName: string | null },
  ): Promise<void>;
  listOwnOrders(companyId: string): Promise<Order[]>;
  confirmSwishOrder(companyId: string, orderId: string): Promise<void>;
  cancelOrder(companyId: string, orderId: string): Promise<void>;
  markOrderShipped(companyId: string, orderId: string): Promise<void>;
  listOwnMessages(companyId: string): Promise<Message[]>;
  markMessageRead(companyId: string, messageId: string): Promise<void>;
  getBilling(companyId: string): Promise<CompanyBilling>;
  getStorefrontStats(companyId: string, days?: number): Promise<StorefrontStats>;
  saveAnnouncement(companyId: string, text: string | null): Promise<void>;

  // Statistics from the storefront (anyone)
  recordStorefrontView(companyId: string, productId: string | null): Promise<void>;

  // Stripe (trusted server code only: checkout, webhook, Connect onboarding)
  getCompanyPaymentAccount(companyId: string): Promise<CompanyPaymentAccount | null>;
  getOrderPaymentInfo(orderId: string): Promise<OrderPaymentInfo | null>;
  setStripeAccount(companyId: string, accountId: string): Promise<void>;
  updateStripeAccountStatus(accountId: string, status: StripeAccountStatus): Promise<void>;
  attachCheckoutSession(orderId: string, sessionId: string): Promise<void>;
  /** pending → paid. Returns false if the order was not pending (already handled). */
  markStripeOrderPaid(orderId: string, paymentIntentId: string | null): Promise<boolean>;
  /** pending → cancelled + restore stock (Checkout Session expired / failed). */
  cancelUnpaidStripeOrder(orderId: string): Promise<void>;

  // What UF companies pay UF-Torget (trusted server code: checkout, return route, webhook)
  getBillingAccount(companyId: string): Promise<BillingAccount | null>;
  findCompanyIdByCustomer(customerId: string): Promise<string | null>;
  saveStripeCustomer(companyId: string, customerId: string): Promise<void>;
  /** Records the registration fee and publishes the shop. False if it was already paid. */
  recordListingFee(companyId: string, payment: PaymentRecord): Promise<boolean>;
  /** Stores the subscription and switches the plan (Plus ↔ Bas). Returns the resulting plan. */
  syncPlusSubscription(companyId: string, update: SubscriptionUpdate): Promise<PlanId>;
  recordPlusPayment(companyId: string, payment: PaymentRecord): Promise<void>;

  // The registration fee swished to UF-Torget (trusted server code: owner and admin actions)
  /** "Vi har swishat" → a pending request. Fails if the fee is paid or one is already pending. */
  submitFeeSwishRequest(companyId: string, input: FeeSwishInput): Promise<void>;
  /** Pending requests first (oldest first), then the latest handled ones. */
  listFeeSwishRequests(opts?: { handledLimit?: number }): Promise<AdminFeeSwishRequest[]>;
  /** Marks the fee paid and publishes the shop. Returns the company id. */
  approveFeeSwishRequest(requestId: string): Promise<string>;
  /** Returns the company id. */
  rejectFeeSwishRequest(requestId: string, note: string | null): Promise<string>;
}
