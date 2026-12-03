import "server-only";

import { cookies } from "next/headers";

import { paymentOptions, toPublicCompany } from "@/lib/company";
import { CATEGORIES, CURRENT_SCHOOL_YEAR } from "@/lib/constants";
import { SEED_COMPANIES, SEED_MESSAGES, SEED_ORDERS } from "@/lib/demo-data";
import type {
  CategorySlug,
  CheckoutInfo,
  Company,
  CompanyListItem,
  Message,
  Order,
  OrderItem,
  PlacedOrder,
  PlaceOrderInput,
  Product,
  ProductWithCompany,
  PublicOrder,
  Storefront,
  TeamMember,
  Viewer,
} from "@/lib/types";
import { slugify } from "@/lib/utils";

import type { DataBackend } from "./backend";
import { matchesQuery, sortProducts } from "./catalog-filter";
import { DataError } from "./errors";

/**
 * In-memory backend used when Supabase isn't configured. State lives on
 * globalThis so it survives hot reloads and is shared by pages, server actions
 * and route handlers in the same Node.js process. It resets on restart.
 */

export const DEMO_SESSION_COOKIE = "uf_demo_user";
const DEMO_USER_PATTERN = /^demo-[a-z0-9-]{3,80}$/;

interface DemoOrder extends Order {
  stripeCheckoutSessionId: string | null;
  stripePaymentIntentId: string | null;
}

interface DemoDb {
  companies: Company[];
  products: Product[];
  team: TeamMember[];
  orders: DemoOrder[];
  messages: Omit<Message, "productName">[];
}

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

export function demoOwnerId(slug: string): string {
  return `demo-owner-${slug}`;
}

function seedDb(): DemoDb {
  const now = Date.now();
  const iso = (msAgo: number) => new Date(now - msAgo).toISOString();

  const companies: Company[] = SEED_COMPANIES.map((seed) => ({
    id: seed.id,
    ownerId: demoOwnerId(seed.slug),
    slug: seed.slug,
    name: seed.name,
    tagline: seed.tagline,
    about: seed.about,
    category: seed.category,
    region: seed.region,
    city: seed.city,
    school: seed.school,
    logoUrl: seed.logoUrl,
    coverUrl: seed.coverUrl,
    instagramUrl: seed.instagramUrl,
    tiktokUrl: seed.tiktokUrl,
    linkedinUrl: seed.linkedinUrl,
    websiteUrl: seed.websiteUrl,
    contactEmail: seed.contactEmail,
    shippingFeeSek: seed.shippingFeeSek,
    isSustainable: seed.isSustainable,
    isFeatured: seed.isFeatured,
    isPublished: true,
    isVerified: true,
    schoolYear: CURRENT_SCHOOL_YEAR,
    stripeAccountId: seed.payments.stripe ? `acct_demo_${seed.slug.replace(/-/g, "_")}` : null,
    stripeChargesEnabled: seed.payments.stripe,
    stripeDetailsSubmitted: seed.payments.stripe,
    stripePayoutsEnabled: seed.payments.stripe,
    swishEnabled: Boolean(seed.payments.swish),
    swishNumber: seed.payments.swish?.number ?? null,
    swishRecipientName: seed.payments.swish?.recipientName ?? null,
    createdAt: iso(seed.createdDaysAgo * DAY),
  }));

  const products: Product[] = SEED_COMPANIES.flatMap((seed) =>
    seed.products.map((p, index) => ({
      id: p.id,
      companyId: seed.id,
      name: p.name,
      description: p.description,
      type: p.type,
      priceSek: p.priceSek,
      stock: p.stock,
      imageUrl: p.imageUrl,
      isActive: true,
      sortOrder: index,
      createdAt: iso(seed.createdDaysAgo * DAY - (index + 1) * 7 * HOUR),
    })),
  );

  const team: TeamMember[] = SEED_COMPANIES.flatMap((seed) =>
    seed.team.map((m, index) => ({ ...m, companyId: seed.id, avatarUrl: null, sortOrder: index })),
  );

  const orders: DemoOrder[] = SEED_ORDERS.map((seed) => {
    const company = companies.find((c) => c.id === seed.companyId)!;
    const items: OrderItem[] = seed.items.map((line) => {
      const product = products.find((p) => p.id === line.productId)!;
      return {
        id: crypto.randomUUID(),
        productId: product.id,
        productName: product.name,
        productType: product.type,
        unitPriceSek: product.priceSek,
        quantity: line.quantity,
      };
    });
    const subtotal = items.reduce((sum, i) => sum + i.unitPriceSek * i.quantity, 0);
    const shipping = seed.deliveryMethod === "shipping" ? company.shippingFeeSek : 0;
    const createdAt = iso(seed.createdHoursAgo * HOUR);
    const paidAt = seed.status === "paid" || seed.status === "shipped" ? iso(seed.createdHoursAgo * HOUR - 20 * 60 * 1000) : null;
    return {
      id: seed.id,
      companyId: seed.companyId,
      status: seed.status,
      paymentMethod: seed.paymentMethod,
      swishReference: seed.swishReference,
      buyerName: seed.buyerName,
      buyerEmail: seed.buyerEmail,
      buyerPhone: seed.buyerPhone,
      deliveryMethod: seed.deliveryMethod,
      shippingAddress: seed.address?.street ?? null,
      shippingPostalCode: seed.address?.postalCode ?? null,
      shippingCity: seed.address?.city ?? null,
      note: seed.note,
      subtotalSek: subtotal,
      shippingSek: shipping,
      totalSek: subtotal + shipping,
      buyerConfirmedAt: seed.buyerConfirmed ? iso(seed.createdHoursAgo * HOUR - 5 * 60 * 1000) : null,
      paidAt,
      shippedAt: seed.status === "shipped" ? iso(Math.max(seed.createdHoursAgo - 24, 1) * HOUR) : null,
      cancelledAt: null,
      createdAt,
      items,
      stripeCheckoutSessionId: null,
      stripePaymentIntentId: null,
    };
  });

  const messages = SEED_MESSAGES.map((m) => ({
    id: m.id,
    companyId: m.companyId,
    productId: m.productId,
    senderName: m.senderName,
    senderEmail: m.senderEmail,
    body: m.body,
    isRead: m.isRead,
    createdAt: iso(m.createdHoursAgo * HOUR),
  }));

  return { companies, products, team, orders, messages };
}

function db(): DemoDb {
  const store = globalThis as typeof globalThis & { __ufTorgetDemoDb?: DemoDb };
  store.__ufTorgetDemoDb ??= seedDb();
  return store.__ufTorgetDemoDb;
}

const nowIso = () => new Date().toISOString();

function companyOf(companyId: string): Company {
  const company = db().companies.find((c) => c.id === companyId);
  if (!company) throw new DataError("not_found", "UF-företaget hittades inte.");
  return company;
}

function ownOrder(companyId: string, orderId: string): DemoOrder {
  const order = db().orders.find((o) => o.id === orderId && o.companyId === companyId);
  if (!order) throw new DataError("not_found", "Ordern hittades inte.");
  return order;
}

function restoreStock(order: DemoOrder) {
  for (const item of order.items) {
    const product = db().products.find((p) => p.id === item.productId);
    if (product && product.stock !== null) product.stock += item.quantity;
  }
}

function toListItem(company: Company): CompanyListItem {
  const products = db().products.filter((p) => p.companyId === company.id && p.isActive);
  return {
    ...toPublicCompany(company),
    offeringTypes: [...new Set(products.map((p) => p.type))],
    productCount: products.length,
    minPriceSek: products.length ? Math.min(...products.map((p) => p.priceSek)) : null,
  };
}

function uniqueSwishReference(): string {
  const taken = new Set(db().orders.map((o) => o.swishReference));
  for (let attempt = 1; attempt <= 75; attempt++) {
    const digits = attempt <= 25 ? 4 : attempt <= 50 ? 5 : 6;
    const min = 10 ** (digits - 1);
    const reference = `UF-${min + Math.floor(Math.random() * 9 * min)}`;
    if (!taken.has(reference)) return reference;
  }
  throw new DataError("conflict", "Kunde inte skapa en unik Swish-referens. Försök igen.");
}

export const demoBackend: DataBackend = {
  async listCompanies(filters, opts = {}) {
    const items = db()
      .companies.filter(
        (c) =>
          c.isPublished &&
          (!filters.region || c.region === filters.region) &&
          (!filters.category || c.category === filters.category) &&
          (!filters.sustainable || c.isSustainable) &&
          (!opts.featuredOnly || c.isFeatured) &&
          matchesQuery(filters.q, c.name, c.tagline, c.about, c.city, c.school),
      )
      .map(toListItem)
      .filter((c) => !filters.type || c.offeringTypes.includes(filters.type))
      .sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured) || a.name.localeCompare(b.name, "sv"));
    return items.slice(0, opts.limit ?? 60);
  },

  async listProducts(filters, opts = {}) {
    const companies = new Map(db().companies.filter((c) => c.isPublished).map((c) => [c.id, c]));
    const matches: ProductWithCompany[] = [];
    for (const product of db().products) {
      const company = companies.get(product.companyId);
      if (!company || !product.isActive) continue;
      if (filters.region && company.region !== filters.region) continue;
      if (filters.category && company.category !== filters.category) continue;
      if (filters.sustainable && !company.isSustainable) continue;
      if (filters.type && product.type !== filters.type) continue;
      if (!matchesQuery(filters.q, product.name, product.description, company.name, company.city, company.school)) continue;
      matches.push({
        ...product,
        company: {
          id: company.id,
          slug: company.slug,
          name: company.name,
          city: company.city,
          region: company.region,
          category: company.category,
          isSustainable: company.isSustainable,
          logoUrl: company.logoUrl,
          ...paymentOptions(company),
        },
      });
    }
    return sortProducts(matches, filters.sort).slice(0, opts.limit ?? 60);
  },

  async getStorefront(slug) {
    const company = db().companies.find((c) => c.slug === slug);
    if (!company) return null;
    let isOwnerPreview = false;
    if (!company.isPublished) {
      const viewer = await demoBackend.getViewer();
      if (!viewer || viewer.userId !== company.ownerId) return null;
      isOwnerPreview = true;
    }
    return {
      company: toPublicCompany(company),
      products: db()
        .products.filter((p) => p.companyId === company.id && p.isActive)
        .sort((a, b) => a.sortOrder - b.sortOrder || a.createdAt.localeCompare(b.createdAt)),
      team: db()
        .team.filter((m) => m.companyId === company.id)
        .sort((a, b) => a.sortOrder - b.sortOrder),
      isOwnerPreview,
    } satisfies Storefront;
  },

  async getCategoryCounts() {
    const counts = Object.fromEntries(CATEGORIES.map((c) => [c.slug, 0])) as Record<CategorySlug, number>;
    for (const company of db().companies) if (company.isPublished) counts[company.category] += 1;
    return counts;
  },

  async getMarketplaceStats() {
    const published = db().companies.filter((c) => c.isPublished);
    const ids = new Set(published.map((c) => c.id));
    return {
      companies: published.length,
      products: db().products.filter((p) => p.isActive && ids.has(p.companyId)).length,
      regions: new Set(published.map((c) => c.region)).size,
    };
  },

  async getCheckoutInfo(companyId) {
    const company = db().companies.find((c) => c.id === companyId && c.isPublished);
    if (!company) return null;
    return {
      company: {
        id: company.id,
        slug: company.slug,
        name: company.name,
        logoUrl: company.logoUrl,
        city: company.city,
        shippingFeeSek: company.shippingFeeSek,
        ...paymentOptions(company),
      },
      products: db()
        .products.filter((p) => p.companyId === company.id)
        .map(({ id, name, priceSek, stock, type, imageUrl, isActive }) => ({
          id,
          name,
          priceSek,
          stock,
          type,
          imageUrl,
          isActive,
        })),
    } satisfies CheckoutInfo;
  },

  async sendMessage(input) {
    const company = db().companies.find((c) => c.id === input.companyId && c.isPublished);
    if (!company) throw new DataError("not_found", "UF-företaget hittades inte.");
    db().messages.unshift({
      id: crypto.randomUUID(),
      companyId: company.id,
      productId: input.productId,
      senderName: input.name,
      senderEmail: input.email,
      body: input.body,
      isRead: false,
      createdAt: nowIso(),
    });
  },

  async placeOrder(input: PlaceOrderInput): Promise<PlacedOrder> {
    const company = db().companies.find((c) => c.id === input.companyId && c.isPublished);
    if (!company) throw new DataError("not_found", "UF-företaget finns inte eller är inte publicerat.");
    const options = paymentOptions(company);
    if (input.paymentMethod === "stripe" && !options.acceptsStripe) {
      throw new DataError("invalid", "Kortbetalning är inte aktiverad för det här UF-företaget.");
    }
    if (input.paymentMethod === "swish" && !options.acceptsSwish) {
      throw new DataError("invalid", "Swish är inte aktiverat för det här UF-företaget.");
    }

    const quantities = new Map<string, number>();
    for (const line of input.items) quantities.set(line.productId, (quantities.get(line.productId) ?? 0) + line.quantity);

    const lines: { product: Product; quantity: number }[] = [];
    for (const [productId, quantity] of quantities) {
      const product = db().products.find((p) => p.id === productId && p.companyId === company.id && p.isActive);
      if (!product) throw new DataError("not_found", "En vara i varukorgen finns inte längre.");
      if (quantity < 1 || quantity > 99) throw new DataError("invalid", "Ogiltigt antal i varukorgen.");
      if (product.stock !== null && product.stock < quantity) {
        throw new DataError("conflict", `Det finns bara ${product.stock} st kvar av "${product.name}".`);
      }
      lines.push({ product, quantity });
    }
    if (lines.length === 0) throw new DataError("invalid", "Varukorgen är tom.");

    const hasPhysical = lines.some((l) => l.product.type === "product");
    const delivery = hasPhysical ? input.customer.deliveryMethod : "pickup";
    const subtotal = lines.reduce((sum, l) => sum + l.product.priceSek * l.quantity, 0);
    const shipping = delivery === "shipping" ? company.shippingFeeSek : 0;
    const isSwish = input.paymentMethod === "swish";

    const order: DemoOrder = {
      id: crypto.randomUUID(),
      companyId: company.id,
      status: isSwish ? "pending_swish" : "pending",
      paymentMethod: input.paymentMethod,
      swishReference: isSwish ? uniqueSwishReference() : null,
      buyerName: input.customer.name,
      buyerEmail: input.customer.email,
      buyerPhone: input.customer.phone || null,
      deliveryMethod: delivery,
      shippingAddress: delivery === "shipping" ? input.customer.address || null : null,
      shippingPostalCode: delivery === "shipping" ? input.customer.postalCode || null : null,
      shippingCity: delivery === "shipping" ? input.customer.city || null : null,
      note: input.customer.note || null,
      subtotalSek: subtotal,
      shippingSek: shipping,
      totalSek: subtotal + shipping,
      buyerConfirmedAt: null,
      paidAt: null,
      shippedAt: null,
      cancelledAt: null,
      createdAt: nowIso(),
      items: lines.map(({ product, quantity }) => ({
        id: crypto.randomUUID(),
        productId: product.id,
        productName: product.name,
        productType: product.type,
        unitPriceSek: product.priceSek,
        quantity,
      })),
      stripeCheckoutSessionId: null,
      stripePaymentIntentId: null,
    };

    for (const { product, quantity } of lines) if (product.stock !== null) product.stock -= quantity;
    db().orders.unshift(order);

    return { orderId: order.id, status: order.status, totalSek: order.totalSek, swishReference: order.swishReference };
  },

  async getPublicOrder(orderId) {
    const order = db().orders.find((o) => o.id === orderId);
    if (!order) return null;
    const company = companyOf(order.companyId);
    const isSwish = order.paymentMethod === "swish";
    return {
      id: order.id,
      status: order.status,
      paymentMethod: order.paymentMethod,
      swishReference: order.swishReference,
      buyerConfirmedAt: order.buyerConfirmedAt,
      subtotalSek: order.subtotalSek,
      shippingSek: order.shippingSek,
      totalSek: order.totalSek,
      deliveryMethod: order.deliveryMethod,
      createdAt: order.createdAt,
      paidAt: order.paidAt,
      company: {
        id: company.id,
        slug: company.slug,
        name: company.name,
        logoUrl: company.logoUrl,
        contactEmail: company.contactEmail,
        swishNumber: isSwish ? company.swishNumber : null,
        swishRecipientName: isSwish ? company.swishRecipientName : null,
      },
      items: order.items.map((i) => ({
        productId: i.productId,
        name: i.productName,
        unitPriceSek: i.unitPriceSek,
        quantity: i.quantity,
      })),
    } satisfies PublicOrder;
  },

  async markSwishSent(orderId) {
    const order = db().orders.find((o) => o.id === orderId);
    if (!order || order.paymentMethod !== "swish" || order.status !== "pending_swish") return false;
    order.buyerConfirmedAt ??= nowIso();
    return true;
  },

  async getViewer(): Promise<Viewer | null> {
    const value = (await cookies()).get(DEMO_SESSION_COOKIE)?.value;
    if (!value || !DEMO_USER_PATTERN.test(value)) return null;
    const company = db().companies.find((c) => c.ownerId === value);
    return { userId: value, email: company?.contactEmail ?? null, isDemo: true };
  },

  async getOwnCompany(viewer) {
    return db().companies.find((c) => c.ownerId === viewer.userId) ?? null;
  },

  async getOwnProducts(companyId) {
    return db()
      .products.filter((p) => p.companyId === companyId)
      .sort((a, b) => a.sortOrder - b.sortOrder || a.createdAt.localeCompare(b.createdAt));
  },

  async getOwnTeam(companyId) {
    return db()
      .team.filter((m) => m.companyId === companyId)
      .sort((a, b) => a.sortOrder - b.sortOrder);
  },

  async createCompany(viewer, input) {
    if (db().companies.some((c) => c.ownerId === viewer.userId)) {
      throw new DataError("conflict", "Du har redan ett UF-företag kopplat till ditt konto.");
    }
    const base = slugify(input.profile.name) || "uf-foretag";
    let slug = base;
    for (let n = 2; db().companies.some((c) => c.slug === slug); n++) slug = `${base}-${n}`;

    const company: Company = {
      id: crypto.randomUUID(),
      ownerId: viewer.userId,
      slug,
      ...input.profile,
      isFeatured: false,
      isPublished: input.publish,
      isVerified: false,
      schoolYear: CURRENT_SCHOOL_YEAR,
      stripeAccountId: null,
      stripeChargesEnabled: false,
      stripeDetailsSubmitted: false,
      stripePayoutsEnabled: false,
      swishEnabled: false,
      swishNumber: null,
      swishRecipientName: null,
      createdAt: nowIso(),
    };
    db().companies.push(company);
    db().team.push(
      ...input.team.map((m, index) => ({ id: crypto.randomUUID(), companyId: company.id, ...m, sortOrder: index })),
    );
    db().products.push(
      ...input.products.map((p, index) => ({
        id: crypto.randomUUID(),
        companyId: company.id,
        ...p,
        sortOrder: index,
        createdAt: nowIso(),
      })),
    );
    return company;
  },

  async updateCompany(companyId, profile, team) {
    Object.assign(companyOf(companyId), profile);
    const state = db();
    state.team = state.team.filter((m) => m.companyId !== companyId);
    state.team.push(...team.map((m, index) => ({ id: crypto.randomUUID(), companyId, ...m, sortOrder: index })));
  },

  async setCompanyPublished(companyId, published) {
    companyOf(companyId).isPublished = published;
  },

  async saveProduct(companyId, input, productId) {
    if (productId) {
      const product = db().products.find((p) => p.id === productId && p.companyId === companyId);
      if (!product) throw new DataError("not_found", "Produkten hittades inte.");
      Object.assign(product, input);
      return product;
    }
    const siblings = db().products.filter((p) => p.companyId === companyId);
    const product: Product = {
      id: crypto.randomUUID(),
      companyId,
      ...input,
      sortOrder: siblings.length ? Math.max(...siblings.map((p) => p.sortOrder)) + 1 : 0,
      createdAt: nowIso(),
    };
    db().products.push(product);
    return product;
  },

  async deleteProduct(companyId, productId) {
    const state = db();
    const exists = state.products.some((p) => p.id === productId && p.companyId === companyId);
    if (!exists) throw new DataError("not_found", "Produkten hittades inte.");
    state.products = state.products.filter((p) => p.id !== productId);
    for (const order of state.orders) for (const item of order.items) if (item.productId === productId) item.productId = null;
  },

  async saveSwishSettings(companyId, input) {
    const company = companyOf(companyId);
    company.swishEnabled = input.enabled;
    company.swishNumber = input.number;
    company.swishRecipientName = input.recipientName;
  },

  async listOwnOrders(companyId) {
    return db()
      .orders.filter((o) => o.companyId === companyId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map(({ stripeCheckoutSessionId: _s, stripePaymentIntentId: _p, ...order }) => order);
  },

  async confirmSwishOrder(companyId, orderId) {
    const order = ownOrder(companyId, orderId);
    if (order.status !== "pending_swish") {
      throw new DataError("conflict", "Ordern väntar inte längre på Swish – den är redan hanterad.");
    }
    order.status = "paid";
    order.paidAt = nowIso();
  },

  async cancelOrder(companyId, orderId) {
    const order = ownOrder(companyId, orderId);
    if (order.paymentMethod !== "swish") {
      throw new DataError("invalid", "Kortordrar avbryts automatiskt om betalningen inte slutförs.");
    }
    if (order.status !== "pending_swish") throw new DataError("conflict", "Endast obetalda ordrar kan avbrytas.");
    order.status = "cancelled";
    order.cancelledAt = nowIso();
    restoreStock(order);
  },

  async markOrderShipped(companyId, orderId) {
    const order = ownOrder(companyId, orderId);
    if (order.status !== "paid") throw new DataError("conflict", "Endast betalda ordrar kan markeras som skickade.");
    order.status = "shipped";
    order.shippedAt = nowIso();
  },

  async listOwnMessages(companyId) {
    return db()
      .messages.filter((m) => m.companyId === companyId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((m) => ({ ...m, productName: db().products.find((p) => p.id === m.productId)?.name ?? null }));
  },

  async markMessageRead(companyId, messageId) {
    const message = db().messages.find((m) => m.id === messageId && m.companyId === companyId);
    if (message) message.isRead = true;
  },

  async getCompanyPaymentAccount(companyId) {
    const company = db().companies.find((c) => c.id === companyId && c.isPublished);
    if (!company) return null;
    return {
      companyId: company.id,
      stripeAccountId: company.stripeAccountId,
      acceptsStripe: paymentOptions(company).acceptsStripe,
    };
  },

  async getOrderPaymentInfo(orderId) {
    const order = db().orders.find((o) => o.id === orderId);
    if (!order) return null;
    return {
      companyId: order.companyId,
      status: order.status,
      paymentMethod: order.paymentMethod,
      totalSek: order.totalSek,
      stripeCheckoutSessionId: order.stripeCheckoutSessionId,
    };
  },

  async setStripeAccount(companyId, accountId) {
    const company = companyOf(companyId);
    company.stripeAccountId = accountId;
  },

  async updateStripeAccountStatus(accountId, status) {
    const company = db().companies.find((c) => c.stripeAccountId === accountId);
    if (!company) return;
    company.stripeChargesEnabled = status.chargesEnabled;
    company.stripeDetailsSubmitted = status.detailsSubmitted;
    company.stripePayoutsEnabled = status.payoutsEnabled;
  },

  async attachCheckoutSession(orderId, sessionId) {
    const order = db().orders.find((o) => o.id === orderId);
    if (order) order.stripeCheckoutSessionId = sessionId;
  },

  async markStripeOrderPaid(orderId, paymentIntentId) {
    const order = db().orders.find((o) => o.id === orderId);
    if (!order || order.status !== "pending") return false;
    order.status = "paid";
    order.paidAt = nowIso();
    order.stripePaymentIntentId = paymentIntentId;
    return true;
  },

  async cancelUnpaidStripeOrder(orderId) {
    const order = db().orders.find((o) => o.id === orderId);
    if (!order || order.status !== "pending") return;
    order.status = "cancelled";
    order.cancelledAt = nowIso();
    restoreStock(order);
  },
};

/** Demo accounts shown on /logga-in in demo mode. */
export function demoAccounts() {
  return db().companies.map((c) => ({
    ownerId: c.ownerId!,
    companyName: c.name,
    city: c.city,
    logoUrl: c.logoUrl,
    ...paymentOptions(c),
  }));
}
