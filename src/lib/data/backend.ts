import type {
  CatalogFilters,
  CategorySlug,
  CheckoutInfo,
  Company,
  CompanyListItem,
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
}

export interface CompanyPaymentAccount {
  companyId: string;
  stripeAccountId: string | null;
  acceptsStripe: boolean;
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

  // Signed-in UF owner
  getViewer(): Promise<Viewer | null>;
  getOwnCompany(viewer: Viewer): Promise<Company | null>;
  getOwnProducts(companyId: string): Promise<Product[]>;
  getOwnTeam(companyId: string): Promise<TeamMember[]>;
  createCompany(
    viewer: Viewer,
    input: { profile: CompanyProfileInput; team: TeamMemberInput[]; products: ProductInput[]; publish: boolean },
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
}
