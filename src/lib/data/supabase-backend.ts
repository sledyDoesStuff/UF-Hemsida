import "server-only";

import type { PostgrestError } from "@supabase/supabase-js";

import { paymentOptions } from "@/lib/company";
import { CATEGORIES } from "@/lib/constants";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Json, TablesInsert } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";
import type {
  CategorySlug,
  CheckoutInfo,
  CompanyListItem,
  OfferingType,
  OrderStatus,
  PaymentMethod,
  PlacedOrder,
  ProductWithCompany,
  Storefront,
  Viewer,
} from "@/lib/types";
import { slugify } from "@/lib/utils";

import type { CompanyProfileInput, DataBackend, ProductInput } from "./backend";
import { sanitizeForPostgrest, sortProducts } from "./catalog-filter";
import { DataError } from "./errors";
import {
  PUBLIC_COMPANY_COLUMNS,
  parsePublicOrder,
  toCompany,
  toMessage,
  toOrder,
  toProduct,
  toPublicCompanyFromRow,
  toTeamMember,
} from "./mappers";

/**
 * Supabase implementation. Reads and owner writes go through the cookie-aware
 * client, so Row Level Security from supabase/migrations applies. Only the
 * Stripe methods (checkout, webhook, Connect onboarding) use the service-role
 * client.
 *
 * uf_companies: the API roles may only SELECT PUBLIC_COMPANY_COLUMNS (003), so
 * never select "*" there. The owner's full row (Swish number, Stripe account)
 * comes from the get_own_company() RPC.
 */

type DbError = Pick<PostgrestError, "code" | "message">;

function toDataError(error: DbError, fallback: string): DataError {
  switch (error.code) {
    // Errors raised by our own SQL functions carry Swedish, user-facing messages.
    case "P0002":
      return new DataError("not_found", error.message);
    case "P0001":
      return new DataError("conflict", error.message);
    case "22023":
      return new DataError("invalid", error.message);
    case "42501":
      return new DataError(
        "forbidden",
        /row-level security/i.test(error.message) ? "Du har inte behörighet att göra det här." : error.message,
      );
    case "23505":
      return new DataError("conflict", fallback);
    case "23514":
    case "23502":
      return new DataError("invalid", fallback);
    default:
      console.error("[supabase]", error.code, error.message);
      return new DataError("unavailable", fallback);
  }
}

function check(error: DbError | null, fallback: string): void {
  if (error) throw toDataError(error, fallback);
}

const LIST_LIMIT = 60;

function profileColumns(profile: CompanyProfileInput) {
  return {
    name: profile.name,
    tagline: profile.tagline,
    about: profile.about,
    category: profile.category,
    region: profile.region,
    city: profile.city,
    school: profile.school,
    logo_url: profile.logoUrl,
    cover_url: profile.coverUrl,
    instagram_url: profile.instagramUrl,
    tiktok_url: profile.tiktokUrl,
    linkedin_url: profile.linkedinUrl,
    website_url: profile.websiteUrl,
    contact_email: profile.contactEmail,
    shipping_fee_sek: profile.shippingFeeSek,
    is_sustainable: profile.isSustainable,
  } satisfies Partial<TablesInsert<"uf_companies">>;
}

function productColumns(input: ProductInput) {
  return {
    name: input.name,
    description: input.description,
    type: input.type,
    price_sek: input.priceSek,
    stock: input.stock,
    image_url: input.imageUrl,
    is_active: input.isActive,
  } satisfies Partial<TablesInsert<"products">>;
}

async function replaceTeam(
  supabase: Awaited<ReturnType<typeof createClient>>,
  companyId: string,
  team: { name: string; role: string; avatarUrl: string | null }[],
) {
  const { error: deleteError } = await supabase.from("team_members").delete().eq("company_id", companyId);
  check(deleteError, "Kunde inte spara teamet.");
  if (team.length === 0) return;
  const { error } = await supabase.from("team_members").insert(
    team.map((m, index) => ({
      company_id: companyId,
      name: m.name,
      role: m.role,
      avatar_url: m.avatarUrl,
      sort_order: index,
    })),
  );
  check(error, "Kunde inte spara teamet.");
}

export const supabaseBackend: DataBackend = {
  async listCompanies(filters, opts = {}) {
    const supabase = await createClient();
    let query = supabase
      .from("uf_companies")
      .select(`${PUBLIC_COMPANY_COLUMNS}, products(type, price_sek, is_active)` as const)
      .eq("is_published", true)
      .order("is_featured", { ascending: false })
      .order("name", { ascending: true });

    if (filters.region) query = query.eq("region", filters.region);
    if (filters.category) query = query.eq("category", filters.category);
    if (filters.sustainable) query = query.eq("is_sustainable", true);
    if (opts.featuredOnly) query = query.eq("is_featured", true);
    const q = filters.q ? sanitizeForPostgrest(filters.q) : "";
    if (q) {
      query = query.or(
        ["name", "tagline", "about", "city", "school"].map((column) => `${column}.ilike.*${q}*`).join(","),
      );
    }
    // The product-type filter is applied below, so fetch a little extra.
    query = query.limit(filters.type ? 200 : (opts.limit ?? LIST_LIMIT));

    const { data, error } = await query;
    check(error, "Kunde inte hämta UF-företag.");

    const items: CompanyListItem[] = (data ?? []).map(({ products, ...row }) => {
      const active = (products ?? []).filter((p) => p.is_active);
      return {
        ...toPublicCompanyFromRow(row),
        offeringTypes: [...new Set(active.map((p) => p.type as OfferingType))],
        productCount: active.length,
        minPriceSek: active.length ? Math.min(...active.map((p) => p.price_sek)) : null,
      };
    });
    return items
      .filter((c) => !filters.type || c.offeringTypes.includes(filters.type))
      .slice(0, opts.limit ?? LIST_LIMIT);
  },

  async listProducts(filters, opts = {}) {
    const supabase = await createClient();
    const q = filters.q ? sanitizeForPostgrest(filters.q) : "";

    // A search should also find products from companies whose name/city matches.
    let companyIds: string[] = [];
    if (q) {
      const { data, error } = await supabase
        .from("uf_companies")
        .select("id")
        .eq("is_published", true)
        .or(["name", "city", "school"].map((column) => `${column}.ilike.*${q}*`).join(","))
        .limit(100);
      check(error, "Kunde inte söka bland UF-företag.");
      companyIds = (data ?? []).map((c) => c.id);
    }

    let query = supabase
      .from("products")
      .select(
        "*, company:uf_companies!inner(id, slug, name, city, region, category, is_sustainable, logo_url, is_published, stripe_charges_enabled, swish_enabled)",
      )
      .eq("is_active", true)
      .eq("company.is_published", true);

    if (filters.region) query = query.eq("company.region", filters.region);
    if (filters.category) query = query.eq("company.category", filters.category);
    if (filters.sustainable) query = query.eq("company.is_sustainable", true);
    if (filters.type) query = query.eq("type", filters.type);
    if (q) {
      const conditions = [`name.ilike.*${q}*`, `description.ilike.*${q}*`];
      if (companyIds.length) conditions.push(`company_id.in.(${companyIds.join(",")})`);
      query = query.or(conditions.join(","));
    }

    const sort = filters.sort ?? "nyast";
    query =
      sort === "nyast"
        ? query.order("created_at", { ascending: false })
        : query.order("price_sek", { ascending: sort === "pris-lag" });

    const { data, error } = await query.limit(opts.limit ?? LIST_LIMIT);
    check(error, "Kunde inte hämta produkter.");

    const products: ProductWithCompany[] = (data ?? []).map(({ company, ...row }) => ({
      ...toProduct(row),
      company: {
        id: company.id,
        slug: company.slug,
        name: company.name,
        city: company.city,
        region: company.region as ProductWithCompany["company"]["region"],
        category: company.category as CategorySlug,
        isSustainable: company.is_sustainable,
        logoUrl: company.logo_url,
        ...paymentOptions({
          stripeChargesEnabled: company.stripe_charges_enabled,
          swishEnabled: company.swish_enabled,
        }),
      },
    }));
    return sortProducts(products, sort);
  },

  async getStorefront(slug) {
    const supabase = await createClient();
    // RLS returns unpublished companies only to their owner.
    const { data: row, error } = await supabase
      .from("uf_companies")
      .select(PUBLIC_COMPANY_COLUMNS)
      .eq("slug", slug)
      .maybeSingle();
    check(error, "Kunde inte hämta UF-företaget.");
    if (!row) return null;

    const [products, team] = await Promise.all([
      supabase
        .from("products")
        .select("*")
        .eq("company_id", row.id)
        .eq("is_active", true)
        .order("sort_order")
        .order("created_at"),
      supabase.from("team_members").select("*").eq("company_id", row.id).order("sort_order"),
    ]);
    check(products.error, "Kunde inte hämta produkterna.");
    check(team.error, "Kunde inte hämta teamet.");

    return {
      company: toPublicCompanyFromRow(row),
      products: (products.data ?? []).map(toProduct),
      team: (team.data ?? []).map(toTeamMember),
      isOwnerPreview: !row.is_published,
    } satisfies Storefront;
  },

  async getCategoryCounts() {
    const supabase = await createClient();
    const { data, error } = await supabase.from("uf_companies").select("category").eq("is_published", true);
    check(error, "Kunde inte hämta kategorier.");
    const counts = Object.fromEntries(CATEGORIES.map((c) => [c.slug, 0])) as Record<CategorySlug, number>;
    for (const row of data ?? []) {
      if (row.category in counts) counts[row.category as CategorySlug] += 1;
    }
    return counts;
  },

  async getMarketplaceStats() {
    const supabase = await createClient();
    const [companies, products] = await Promise.all([
      supabase.from("uf_companies").select("region").eq("is_published", true),
      supabase
        .from("products")
        .select("id, company:uf_companies!inner(is_published)", { count: "exact", head: true })
        .eq("is_active", true)
        .eq("company.is_published", true),
    ]);
    check(companies.error, "Kunde inte hämta statistik.");
    check(products.error, "Kunde inte hämta statistik.");
    return {
      companies: companies.data?.length ?? 0,
      products: products.count ?? 0,
      regions: new Set((companies.data ?? []).map((c) => c.region)).size,
    };
  },

  async getCheckoutInfo(companyId) {
    const supabase = await createClient();
    const { data: row, error } = await supabase
      .from("uf_companies")
      .select("id, slug, name, logo_url, city, shipping_fee_sek, stripe_charges_enabled, swish_enabled")
      .eq("id", companyId)
      .eq("is_published", true)
      .maybeSingle();
    check(error, "Kunde inte hämta butiken.");
    if (!row) return null;
    const { data: products, error: productsError } = await supabase
      .from("products")
      .select("id, name, price_sek, stock, type, image_url, is_active")
      .eq("company_id", companyId);
    check(productsError, "Kunde inte hämta produkterna.");
    return {
      company: {
        id: row.id,
        slug: row.slug,
        name: row.name,
        logoUrl: row.logo_url,
        city: row.city,
        shippingFeeSek: row.shipping_fee_sek,
        ...paymentOptions({ stripeChargesEnabled: row.stripe_charges_enabled, swishEnabled: row.swish_enabled }),
      },
      products: (products ?? []).map((p) => ({
        id: p.id,
        name: p.name,
        priceSek: p.price_sek,
        stock: p.stock,
        type: p.type as OfferingType,
        imageUrl: p.image_url,
        isActive: p.is_active,
      })),
    } satisfies CheckoutInfo;
  },

  async sendMessage(input) {
    const supabase = await createClient();
    // No .select(): senders may insert but not read messages.
    const { error } = await supabase.from("messages").insert({
      company_id: input.companyId,
      product_id: input.productId,
      sender_name: input.name,
      sender_email: input.email,
      body: input.body,
    });
    check(error, "Kunde inte skicka meddelandet.");
  },

  async placeOrder(input) {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("place_order", {
      p_company_id: input.companyId,
      p_payment_method: input.paymentMethod,
      p_items: input.items.map((i) => ({ product_id: i.productId, quantity: i.quantity })),
      p_customer: {
        name: input.customer.name,
        email: input.customer.email,
        phone: input.customer.phone ?? "",
        delivery_method: input.customer.deliveryMethod,
        address: input.customer.address ?? "",
        postal_code: input.customer.postalCode ?? "",
        city: input.customer.city ?? "",
        note: input.customer.note ?? "",
      },
    });
    check(error, "Kunde inte skapa ordern. Försök igen.");
    const result = (data ?? {}) as { [key: string]: Json | undefined };
    return {
      orderId: String(result.order_id),
      status: String(result.status) as OrderStatus,
      totalSek: Number(result.total_sek),
      swishReference: typeof result.swish_reference === "string" ? result.swish_reference : null,
    } satisfies PlacedOrder;
  },

  async getPublicOrder(orderId) {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("get_order_public", { p_order_id: orderId });
    check(error, "Kunde inte hämta ordern.");
    return data ? parsePublicOrder(data) : null;
  },

  async markSwishSent(orderId) {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("mark_swish_sent", { p_order_id: orderId });
    check(error, "Kunde inte uppdatera ordern.");
    return Boolean(data);
  },

  async getViewer(): Promise<Viewer | null> {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.getClaims();
    if (error || !data?.claims?.sub) return null;
    const email = typeof data.claims.email === "string" ? data.claims.email : null;
    return { userId: data.claims.sub, email, isDemo: false };
  },

  async getOwnCompany() {
    const supabase = await createClient();
    // SECURITY DEFINER: the full row (incl. Swish number) of auth.uid()'s company.
    const { data, error } = await supabase.rpc("get_own_company").maybeSingle();
    check(error, "Kunde inte hämta ditt UF-företag.");
    return data ? toCompany(data) : null;
  },

  async getOwnProducts(companyId) {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("products")
      .select("*")
      .eq("company_id", companyId)
      .order("sort_order")
      .order("created_at");
    check(error, "Kunde inte hämta produkterna.");
    return (data ?? []).map(toProduct);
  },

  async getOwnTeam(companyId) {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("team_members")
      .select("*")
      .eq("company_id", companyId)
      .order("sort_order");
    check(error, "Kunde inte hämta teamet.");
    return (data ?? []).map(toTeamMember);
  },

  async createCompany(viewer, input) {
    if (await supabaseBackend.getOwnCompany(viewer)) {
      throw new DataError("conflict", "Du har redan ett UF-företag kopplat till ditt konto.");
    }
    const supabase = await createClient();
    const base = slugify(input.profile.name) || "uf-foretag";

    // Drafts from other owners are hidden by RLS, so resolve slug clashes on insert.
    let companyId: string | null = null;
    for (let attempt = 0; attempt < 6 && !companyId; attempt++) {
      const slug = attempt === 0 ? base : `${base}-${attempt === 1 ? 2 : Math.floor(100 + Math.random() * 900)}`;
      const { data, error } = await supabase
        .from("uf_companies")
        .insert({
          ...profileColumns(input.profile),
          owner_id: viewer.userId,
          slug,
          is_published: input.publish,
        })
        .select("id")
        .single();
      if (!error) {
        companyId = data.id;
        break;
      }
      const isSlugClash = error.code === "23505" && /slug/i.test(`${error.message} ${error.details ?? ""}`);
      if (!isSlugClash) {
        if (error.code === "23505") throw new DataError("conflict", "Du har redan ett UF-företag kopplat till ditt konto.");
        throw toDataError(error, "Kunde inte skapa UF-företaget.");
      }
    }
    if (!companyId) throw new DataError("conflict", "Namnet är upptaget – prova ett annat namn.");
    const id = companyId;

    await replaceTeam(supabase, id, input.team);
    if (input.products.length) {
      const { error } = await supabase
        .from("products")
        .insert(input.products.map((p, index) => ({ ...productColumns(p), company_id: id, sort_order: index })));
      check(error, "UF-företaget skapades men produkterna kunde inte sparas. Lägg till dem under Produkter.");
    }
    // The insert may only return public columns; the full row comes from the RPC.
    const company = await supabaseBackend.getOwnCompany(viewer);
    if (!company) throw new DataError("unavailable", "UF-företaget skapades men kunde inte läsas. Ladda om sidan.");
    return company;
  },

  async updateCompany(companyId, profile, team) {
    const supabase = await createClient();
    const { error } = await supabase.from("uf_companies").update(profileColumns(profile)).eq("id", companyId);
    check(error, "Kunde inte spara profilen.");
    await replaceTeam(supabase, companyId, team);
  },

  async setCompanyPublished(companyId, published) {
    const supabase = await createClient();
    const { error } = await supabase.from("uf_companies").update({ is_published: published }).eq("id", companyId);
    check(error, "Kunde inte ändra publiceringen.");
  },

  async saveProduct(companyId, input, productId) {
    const supabase = await createClient();
    if (productId) {
      const { data, error } = await supabase
        .from("products")
        .update(productColumns(input))
        .eq("id", productId)
        .eq("company_id", companyId)
        .select("*")
        .maybeSingle();
      check(error, "Kunde inte spara produkten.");
      if (!data) throw new DataError("not_found", "Produkten hittades inte.");
      return toProduct(data);
    }
    const { data: last } = await supabase
      .from("products")
      .select("sort_order")
      .eq("company_id", companyId)
      .order("sort_order", { ascending: false })
      .limit(1)
      .maybeSingle();
    const { data, error } = await supabase
      .from("products")
      .insert({ ...productColumns(input), company_id: companyId, sort_order: (last?.sort_order ?? -1) + 1 })
      .select("*")
      .single();
    check(error, "Kunde inte spara produkten.");
    return toProduct(data!);
  },

  async deleteProduct(companyId, productId) {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("products")
      .delete()
      .eq("id", productId)
      .eq("company_id", companyId)
      .select("id");
    check(error, "Kunde inte ta bort produkten.");
    if (!data?.length) throw new DataError("not_found", "Produkten hittades inte.");
  },

  async saveSwishSettings(companyId, input) {
    const supabase = await createClient();
    const { error } = await supabase
      .from("uf_companies")
      .update({
        swish_enabled: input.enabled,
        swish_number: input.number,
        swish_recipient_name: input.recipientName,
      })
      .eq("id", companyId);
    check(error, "Kunde inte spara Swish-inställningarna.");
  },

  async listOwnOrders(companyId) {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("orders")
      .select("*, order_items(*)")
      .eq("company_id", companyId)
      .order("created_at", { ascending: false })
      .limit(200);
    check(error, "Kunde inte hämta beställningarna.");
    return (data ?? []).map(toOrder);
  },

  async confirmSwishOrder(companyId, orderId) {
    const supabase = await createClient();
    // pending_swish → paid is allowed for owners by guard_order_update() (002).
    const { data, error } = await supabase
      .from("orders")
      .update({ status: "paid" })
      .eq("id", orderId)
      .eq("company_id", companyId)
      .eq("payment_method", "swish")
      .eq("status", "pending_swish")
      .select("id");
    check(error, "Kunde inte bekräfta betalningen.");
    if (!data?.length) throw new DataError("conflict", "Ordern väntar inte längre på Swish – den är redan hanterad.");
  },

  async cancelOrder(companyId, orderId) {
    const supabase = await createClient();
    const { data: order } = await supabase
      .from("orders")
      .select("id")
      .eq("id", orderId)
      .eq("company_id", companyId)
      .maybeSingle();
    if (!order) throw new DataError("not_found", "Ordern hittades inte.");
    // cancel_order() also restores reserved stock atomically.
    const { error } = await supabase.rpc("cancel_order", { p_order_id: orderId });
    check(error, "Kunde inte avbryta ordern.");
  },

  async markOrderShipped(companyId, orderId) {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("orders")
      .update({ status: "shipped" })
      .eq("id", orderId)
      .eq("company_id", companyId)
      .eq("status", "paid")
      .select("id");
    check(error, "Kunde inte uppdatera ordern.");
    if (!data?.length) throw new DataError("conflict", "Endast betalda ordrar kan markeras som skickade.");
  },

  async listOwnMessages(companyId) {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("messages")
      .select("*, product:products(name)")
      .eq("company_id", companyId)
      .order("created_at", { ascending: false })
      .limit(200);
    check(error, "Kunde inte hämta meddelandena.");
    return (data ?? []).map(toMessage);
  },

  async markMessageRead(companyId, messageId) {
    const supabase = await createClient();
    const { error } = await supabase
      .from("messages")
      .update({ is_read: true })
      .eq("id", messageId)
      .eq("company_id", companyId);
    check(error, "Kunde inte uppdatera meddelandet.");
  },

  // ---------------------------------------------------------------------------
  // Stripe – trusted server code only (service role bypasses RLS)
  // ---------------------------------------------------------------------------

  async getCompanyPaymentAccount(companyId) {
    // stripe_account_id is not readable by the API roles (003). The service
    // role bypasses RLS, so filter on is_published here.
    const { data: row, error } = await createAdminClient()
      .from("uf_companies")
      .select("id, stripe_account_id, stripe_charges_enabled")
      .eq("id", companyId)
      .eq("is_published", true)
      .maybeSingle();
    check(error, "Kunde inte hämta butikens betalningsuppgifter.");
    if (!row) return null;
    return {
      companyId: row.id,
      stripeAccountId: row.stripe_account_id,
      acceptsStripe: Boolean(row.stripe_account_id) && row.stripe_charges_enabled,
    };
  },

  async getOrderPaymentInfo(orderId) {
    const { data: row, error } = await createAdminClient()
      .from("orders")
      .select("company_id, status, payment_method, total_sek, stripe_checkout_session_id")
      .eq("id", orderId)
      .maybeSingle();
    check(error, "Kunde inte läsa ordern.");
    if (!row) return null;
    return {
      companyId: row.company_id,
      status: row.status as OrderStatus,
      paymentMethod: row.payment_method as PaymentMethod,
      totalSek: row.total_sek,
      stripeCheckoutSessionId: row.stripe_checkout_session_id,
    };
  },

  async setStripeAccount(companyId, accountId) {
    const { error } = await createAdminClient()
      .from("uf_companies")
      .update({ stripe_account_id: accountId })
      .eq("id", companyId);
    check(error, "Kunde inte spara Stripe-kontot.");
  },

  async updateStripeAccountStatus(accountId, status) {
    const { error } = await createAdminClient()
      .from("uf_companies")
      .update({
        stripe_charges_enabled: status.chargesEnabled,
        stripe_details_submitted: status.detailsSubmitted,
        stripe_payouts_enabled: status.payoutsEnabled,
      })
      .eq("stripe_account_id", accountId);
    check(error, "Kunde inte uppdatera Stripe-status.");
  },

  async attachCheckoutSession(orderId, sessionId) {
    const { error } = await createAdminClient()
      .from("orders")
      .update({ stripe_checkout_session_id: sessionId })
      .eq("id", orderId);
    check(error, "Kunde inte koppla betalningen till ordern.");
  },

  async markStripeOrderPaid(orderId, paymentIntentId) {
    const { data, error } = await createAdminClient()
      .from("orders")
      .update({ status: "paid", stripe_payment_intent_id: paymentIntentId })
      .eq("id", orderId)
      .eq("payment_method", "stripe")
      .eq("status", "pending")
      .select("id");
    check(error, "Kunde inte markera ordern som betald.");
    return Boolean(data?.length);
  },

  async cancelUnpaidStripeOrder(orderId) {
    const admin = createAdminClient();
    const { data: order, error: readError } = await admin
      .from("orders")
      .select("status, payment_method")
      .eq("id", orderId)
      .maybeSingle();
    check(readError, "Kunde inte läsa ordern.");
    if (!order || order.status !== "pending" || order.payment_method !== "stripe") return;
    const { error } = await admin.rpc("cancel_order", { p_order_id: orderId });
    if (error && error.code !== "P0001") check(error, "Kunde inte avbryta ordern.");
  },
};
